import type * as Phaser from 'phaser';
import { ENEMIES, type EnemyData, type EnemyId, type Facing } from '../data/index.ts';
import { enemyFrame, ENEMY_SHEET, type EnemyPose } from '../gfx/enemy.ts';
import type { Vec } from '../input/InputState.ts';

type State = 'idle' | 'chase' | 'telegraph' | 'attack' | 'rest' | 'return' | 'dead';

const POSE: Record<State, EnemyPose> = {
  idle: 'idle',
  chase: 'run',
  telegraph: 'telegraph',
  attack: 'attack',
  rest: 'idle',
  return: 'run',
  dead: 'death',
};
const DEATH_MS = 700;
/** Vướng gốc cây, tảng đá: đi vòng sang một bên chừng này rồi mới đuổi tiếp. */
const DETOUR_MS = 500;
const STUCK_MS = 160;

export interface EnemyHooks {
  /** Bắt đầu gồng người báo đòn. */
  onWarn(): void;
  /** Gọi mỗi khung hình khi cú lao đang có thể trúng; trả về true nếu đã trúng. */
  onBite(enemy: Enemy, dir: Vec): boolean;
}

/** Quái thường: đứng canh, đuổi, báo đòn, lao cắn, nghỉ; bị kéo đi xa thì quay về chỗ cũ. */
export class Enemy {
  readonly feet: Phaser.GameObjects.Zone;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly body: Phaser.Physics.Arcade.Body;
  readonly type: EnemyId;
  readonly data: EnemyData;
  /** Đã dọn xong theo nhiệm vụ: nằm luôn, không xuất hiện lại. */
  cleared = false;
  /** Hạ một lần là thôi. */
  once = false;
  /** Dấu ghi vào sổ khi đã dọn hẳn con này. */
  flag = '';
  hp: number;

  private state: State = 'idle';
  private stateMs = 0;
  private facing: Facing = 'left';
  private lungeDir: Vec = { x: -1, y: 0 };
  private pushMs = 0;
  private push: Vec = { x: 0, y: 0 };
  private flashMs = 0;
  private stuckMs = 0;
  private detourMs = 0;
  private detourSide = 1;
  private last: Vec;
  private lungeFrom: Vec = { x: 0, y: 0 };
  private readonly home: Vec;
  private readonly hooks: EnemyHooks;

  constructor(
    scene: Phaser.Scene,
    footX: number,
    footY: number,
    type: EnemyId,
    hooks: EnemyHooks,
  ) {
    const data = ENEMIES[type];
    this.type = type;
    this.data = data;
    this.hooks = hooks;
    this.home = { x: footX, y: footY };
    this.last = { x: footX, y: footY };
    this.hp = data.maxHp;
    this.feet = scene.add.zone(footX, footY, data.body.width, data.body.height);
    scene.physics.add.existing(this.feet);
    this.body = this.feet.body as Phaser.Physics.Arcade.Body;
    this.sprite = scene.add.sprite(footX, footY, `enemy-${type}`, 0);
    this.sprite.setDisplayOrigin(ENEMY_SHEET.pivot.x, ENEMY_SHEET.pivot.y);
  }

  get footX(): number {
    return Math.round(this.feet.x);
  }

  get footY(): number {
    return Math.round(this.feet.y);
  }

  get alive(): boolean {
    return this.state !== 'dead';
  }

  update(dt: number, target: Vec, targetAlive: boolean): void {
    this.stateMs += dt;
    this.flashMs = Math.max(0, this.flashMs - dt);
    this.body.setVelocity(0, 0);
    if (this.state === 'dead') {
      if (this.stateMs >= this.data.respawnMs) this.reset();
      return;
    }
    const { data } = this;
    const toTarget = { x: target.x - this.feet.x, y: target.y - this.feet.y };
    const distance = Math.hypot(toTarget.x, toTarget.y);
    const fromHome = Math.hypot(this.home.x - this.feet.x, this.home.y - this.feet.y);
    const moved = Math.hypot(this.feet.x - this.last.x, this.feet.y - this.last.y);
    this.last = { x: this.feet.x, y: this.feet.y };

    switch (this.state) {
      case 'idle':
        if (targetAlive && distance < data.sightRange) this.enter('chase');
        break;
      case 'chase':
        if (!targetAlive || fromHome > data.leashRange) this.enter('return');
        else if (this.detourMs > 0) {
          this.detourMs -= dt;
          const side = { x: -toTarget.y * this.detourSide + toTarget.x * 0.3, y: toTarget.x * this.detourSide + toTarget.y * 0.3 };
          this.moveBy(side, Math.hypot(side.x, side.y), data.moveSpeed);
        } else if (distance < data.attackRange) {
          this.face(toTarget);
          this.enter('telegraph');
          this.hooks.onWarn();
        } else {
          this.moveBy(toTarget, distance, data.moveSpeed);
          const stuck = this.pushMs <= 0 && moved < (data.moveSpeed * dt) / 4000;
          this.stuckMs = stuck ? this.stuckMs + dt : 0;
          if (this.stuckMs > STUCK_MS) this.detour();
        }
        break;
      case 'telegraph':
        // Chốt hướng lao từ lúc báo đòn để người chơi né được.
        if (this.stateMs <= dt) this.lungeDir = distance > 0 ? { x: toTarget.x / distance, y: toTarget.y / distance } : { x: 1, y: 0 };
        if (this.stateMs >= data.telegraphMs) {
          this.lungeFrom = { x: this.feet.x, y: this.feet.y };
          this.enter('attack');
        }
        break;
      case 'attack':
        this.body.setVelocity(this.lungeDir.x * data.lunge.speed, this.lungeDir.y * data.lunge.speed);
        // Cắn trúng thì khựng lại ngay, không lao xuyên qua người chơi.
        if (this.hooks.onBite(this, this.lungeDir)) {
          this.body.setVelocity(0, 0);
          this.enter('rest');
        } else if (this.stateMs >= data.lunge.durationMs) {
          // Lao mà gần như không nhích được là đang húc vào vật cản.
          const went = Math.hypot(this.feet.x - this.lungeFrom.x, this.feet.y - this.lungeFrom.y);
          if (went < (data.lunge.speed * data.lunge.durationMs) / 3000) this.detour();
          this.enter('rest');
        }
        break;
      case 'rest':
        if (this.stateMs >= data.restMs) this.enter('chase');
        break;
      case 'return':
        if (fromHome < 6 || this.stateMs > 6000) {
          this.hp = data.maxHp;
          this.enter('idle');
        } else this.moveBy({ x: this.home.x - this.feet.x, y: this.home.y - this.feet.y }, fromHome, data.moveSpeed);
        break;
    }
    if (this.pushMs > 0) {
      this.pushMs -= dt;
      this.body.setVelocity(this.push.x, this.push.y);
    }
  }

  /** Trúng đòn theo hướng `dir`; trả về true nếu bị hạ. */
  takeHit(damage: number, dir: Vec): boolean {
    this.hp -= damage;
    this.flashMs = 70;
    const { distance, durationMs } = this.data.knockback;
    const speed = (distance * 1000) / durationMs;
    this.push = { x: dir.x * speed, y: dir.y * speed };
    this.pushMs = durationMs;
    if (this.hp <= 0) {
      this.enter('dead');
      return true;
    }
    if (this.state === 'idle' || this.state === 'return') this.enter('chase');
    return false;
  }

  /** Đưa về chỗ cũ, đầy máu; con đã dọn xong thì thôi. */
  reset(): void {
    if (this.cleared) return;
    this.hp = this.data.maxHp;
    this.pushMs = 0;
    this.stuckMs = 0;
    this.detourMs = 0;
    this.body.reset(this.home.x, this.home.y);
    this.enter('idle');
  }

  /** Gọi sau bước vật lý để hình khớp đúng vị trí thân. */
  syncSprite(): void {
    this.sprite.setPosition(this.footX, this.footY).setDepth(this.footY);
    this.sprite.setFrame(enemyFrame(POSE[this.state], this.facing, this.stateMs), false, false);
    if (this.flashMs > 0) this.sprite.setTintFill(0xffffff);
    else this.sprite.clearTint();
    const gone = this.state === 'dead' ? Math.min(1, Math.max(0, (this.stateMs - DEATH_MS) / 300)) : 0;
    this.sprite.setAlpha(1 - gone);
  }

  /** Lần sau đuổi thì vòng sang bên; mỗi lần vướng lại đổi bên. */
  private detour(): void {
    this.detourSide = -this.detourSide;
    this.detourMs = DETOUR_MS;
    this.stuckMs = 0;
  }

  private moveBy(dir: Vec, length: number, speed: number): void {
    if (length <= 0) return;
    this.face(dir);
    this.body.setVelocity((dir.x / length) * speed, (dir.y / length) * speed);
  }

  private face(dir: Vec): void {
    // Hình nhìn ngang rõ hơn nên chỉ quay dọc khi hướng đi gần như thẳng đứng.
    if (Math.abs(dir.x) * 1.6 >= Math.abs(dir.y)) this.facing = dir.x > 0 ? 'right' : 'left';
    else this.facing = dir.y > 0 ? 'down' : 'up';
  }

  private enter(state: State): void {
    this.state = state;
    this.stateMs = 0;
  }
}
