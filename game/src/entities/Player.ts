import * as Phaser from 'phaser';
import type { HeroLook } from '../assets.ts';
import type { Stats } from '../core/cultivation.ts';
import { PLAYER, type Facing, type PlayerData } from '../data/index.ts';
import { COMBO, hasSwordArt, heroActionFrame, heroFrame, heroPivot, heroShadow, heroTexture } from '../gfx/hero.ts';
import { SHADOW_ALPHA, shadowPivot } from '../gfx/light.ts';
import type { Action, InputState, Vec } from '../input/InputState.ts';

export const FACING_VECTOR: Record<Facing, Vec> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
};

type State = 'free' | 'attack' | 'dodge' | 'cast' | 'hurt' | 'dead';
type Timed = Exclude<Action, 'interact'>;

export interface PlayerHooks {
  /** `combo` là thứ tự thế đánh trong chuỗi ba thế: 0, 1, 2. */
  onAttack(combo: number): void;
  /** Đúng khoảnh khắc đòn chém gây sát thương. */
  onStrike(combo: number): void;
  onDodge(): void;
  onCast(): void;
  onNotEnoughQi(): void;
  /** Bấm Chiêu khi chưa học chiêu nào. */
  onNoSkill(): void;
  /** Hết máu và đã nằm xuống xong. */
  onDefeated(): void;
}

/** Phần thân va chạm nằm quanh bàn chân; chân sprite thấp hơn tâm thân một chút. */
const FOOT_BELOW_CENTER = 3;
/** Đánh tiếp trong khoảng này thì chuyển sang thế kế trong chuỗi ba thế. */
const COMBO_WINDOW_MS = 700;

/** Nhân vật chính: đi, đánh, né, dùng chiêu. Hiệu ứng do phòng vẽ qua `hooks`. */
export class Player {
  readonly feet: Phaser.GameObjects.Zone;
  readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  readonly body: Phaser.Physics.Arcade.Body;
  facing: Facing;
  look: HeroLook;
  hp: number;
  qi: number;
  stats: Stats;
  hasSkill = false;
  /** Đang cầm kiếm; chưa có kiếm thì đánh tay không, không có vệt chém. */
  armed = false;
  /** Đang ngồi thiền: đứng yên, người khẽ nhấc khỏi mặt đất. */
  meditating = false;

  private state: State = 'free';
  private stateMs = 0;
  private struck = false;
  private combo = 0;
  private sinceAttackMs = Infinity;
  private graceMs = 0;
  private pushDir: Vec = { x: 0, y: 0 };
  private walkMs = 0;
  private floatMs = 0;
  private dodgeDir: Vec = { x: 0, y: 1 };
  private readonly cooldowns: Record<Timed, number> = { attack: 0, dodge: 0, skill: 0 };
  private readonly data: PlayerData;
  private readonly hooks: PlayerHooks;

  constructor(
    scene: Phaser.Scene,
    footX: number,
    footY: number,
    facing: Facing,
    data: PlayerData,
    stats: Stats,
    hooks: PlayerHooks,
  ) {
    this.data = data;
    this.hooks = hooks;
    this.facing = facing;
    this.look = data.defaultLook as HeroLook;
    this.stats = stats;
    this.hp = stats.maxHp;
    this.qi = stats.maxQi;
    this.feet = scene.add.zone(footX, footY - FOOT_BELOW_CENTER, data.body.width, data.body.height);
    scene.physics.add.existing(this.feet);
    this.body = this.feet.body as Phaser.Physics.Arcade.Body;
    this.shadow = scene.add.image(footX, footY, heroShadow(this.look), facing).setAlpha(SHADOW_ALPHA).setDepth(-8);
    this.sprite = scene.add.image(footX, footY, heroTexture(this.look), facing);
    this.setLook(this.look);
  }

  /** Vùng thân chiếm trên mặt đất khi chân ở (footX, footY). */
  static bodyAt(footX: number, footY: number): Phaser.Geom.Rectangle {
    const { width, height } = PLAYER.body;
    return new Phaser.Geom.Rectangle(footX - width / 2, footY - FOOT_BELOW_CENTER - height / 2, width, height);
  }

  get footX(): number {
    return Math.round(this.feet.x);
  }

  get footY(): number {
    return Math.round(this.feet.y) + FOOT_BELOW_CENTER;
  }

  get invulnerable(): boolean {
    return this.state === 'dodge' || this.state === 'dead' || this.graceMs > 0;
  }

  get alive(): boolean {
    return this.state !== 'dead';
  }

  get dodging(): boolean {
    return this.state === 'dodge';
  }

  /** 1 = vừa dùng xong, 0 = sẵn sàng. */
  cooldownRatio(action: Action): number {
    if (action === 'interact') return 0;
    return Math.max(0, this.cooldowns[action] / this.data[action].cooldownMs);
  }

  setLook(look: HeroLook): void {
    this.look = look;
    this.sprite.setTexture(heroTexture(look), this.facing);
    const pivot = heroPivot(look);
    this.sprite.setDisplayOrigin(pivot.x, pivot.y);
    const foot = shadowPivot(pivot);
    this.shadow.setTexture(heroShadow(look), this.facing).setDisplayOrigin(foot.x, foot.y);
  }

  /** Trúng đòn theo hướng `dir`; trả về false nếu đang bất tử. */
  takeHit(damage: number, dir: Vec): boolean {
    if (this.invulnerable) return false;
    this.hp = Math.max(0, this.hp - damage);
    this.pushDir = dir;
    this.graceMs = this.data.hurt.graceMs;
    this.enter(this.hp > 0 ? 'hurt' : 'dead');
    return true;
  }

  /** Đứng dậy ở điểm xuất phát, đầy máu và linh lực. */
  revive(footX: number, footY: number, facing: Facing): void {
    this.refill();
    this.facing = facing;
    this.graceMs = this.data.hurt.graceMs;
    this.body.reset(footX, footY - FOOT_BELOW_CENTER);
    this.enter('free');
  }

  /** Hồi đầy máu và linh lực. */
  refill(): void {
    this.hp = this.stats.maxHp;
    this.qi = this.stats.maxQi;
  }

  /** Đang rảnh tay và đứng yên. */
  get still(): boolean {
    return this.state === 'free' && this.walkMs === 0;
  }

  update(dt: number, input: InputState): void {
    this.graceMs = Math.max(0, this.graceMs - dt);
    this.sinceAttackMs += dt;
    for (const key of ['attack', 'dodge', 'skill'] as const) {
      this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }
    this.qi = Math.min(this.stats.maxQi, this.qi + (this.data.qiRegenPerSec * dt) / 1000);

    this.advanceState(dt);
    this.startActions(input);

    const move = input.move;
    if (this.state === 'free') this.face(move);
    this.applyVelocity(move);

    const walking = this.state === 'free' && (move.x !== 0 || move.y !== 0);
    this.walkMs = walking ? this.walkMs + dt : 0;
    this.floatMs = this.meditating ? this.floatMs + dt : 0;
  }

  /** Gọi sau bước vật lý để hình khớp đúng vị trí thân. */
  syncSprite(): void {
    // Ra đòn thì nhích theo hướng đánh.
    const lunge = this.state === 'attack' && this.stateMs < this.data.attack.durationMs * 0.6 ? 3 : 0;
    const dir = FACING_VECTOR[this.facing];
    const lift = Math.round(Math.min(1, this.floatMs / 400) * (5 + Math.sin(this.floatMs / 420) * 1.5));
    this.sprite.setPosition(this.footX + dir.x * lunge, this.footY + dir.y * lunge - lift);
    const frame = heroFrame(this.look, this.facing, this.walkMs);
    this.sprite.setFrame(this.actionFrame() ?? frame, false, false);
    // Dáng chưa có hình trúng đòn, gục ngã thì báo bằng màu và độ mờ.
    const blink = this.alive && this.graceMs > 0 && Math.floor(this.graceMs / 70) % 2 === 1;
    this.sprite.setAlpha(blink ? 0.45 : 1);
    if (this.state === 'hurt' && this.stateMs < 80) this.sprite.setTintFill(0xffffff);
    else if (!this.alive && !hasSwordArt(this.look)) this.sprite.setTint(0x7a6a68);
    else this.sprite.clearTint();
    this.shadow.setFrame(frame, false, false).setPosition(this.footX + dir.x * lunge, this.footY + dir.y * lunge);
    this.sprite.setDepth(this.footY);
  }

  private actionFrame(): string | null {
    const { attack, hurt, deathMs } = this.data;
    switch (this.state) {
      case 'attack':
        return heroActionFrame(this.look, this.facing, COMBO[this.combo]!, this.stateMs / attack.durationMs);
      case 'hurt':
        return heroActionFrame(this.look, this.facing, 'hurt', this.stateMs / hurt.stunMs);
      case 'dead':
        return heroActionFrame(this.look, this.facing, 'death', this.stateMs / (deathMs * 0.5));
      default:
        return null;
    }
  }

  private advanceState(dt: number): void {
    if (this.state === 'free') return;
    this.stateMs += dt;
    const { attack, dodge, skill, hurt, deathMs } = this.data;
    if (this.state === 'dead') {
      if (this.stateMs >= deathMs) this.hooks.onDefeated();
      return;
    }
    if (this.state === 'attack' && !this.struck && this.stateMs >= attack.hitAtMs) {
      this.struck = true;
      this.hooks.onStrike(this.combo);
    }
    const total = {
      attack: attack.durationMs,
      dodge: dodge.durationMs,
      cast: skill.castMs,
      hurt: hurt.stunMs,
    }[this.state];
    if (this.stateMs >= total) this.enter('free');
  }

  private startActions(input: InputState): void {
    if (this.state === 'dead' || this.state === 'hurt') return;
    // Né được phép ngắt đòn đánh hoặc lúc vận chiêu để điều khiển không bị "dính".
    if (this.state !== 'dodge' && this.cooldowns.dodge === 0 && input.consume('dodge')) {
      const move = input.move;
      const len = Math.hypot(move.x, move.y);
      this.dodgeDir = len > 0 ? { x: move.x / len, y: move.y / len } : FACING_VECTOR[this.facing];
      this.face(this.dodgeDir);
      this.cooldowns.dodge = this.data.dodge.cooldownMs;
      this.enter('dodge');
      this.hooks.onDodge();
      return;
    }
    if (this.state !== 'free') return;

    if (this.cooldowns.skill === 0 && input.consume('skill')) {
      if (!this.hasSkill) {
        this.hooks.onNoSkill();
        return;
      }
      if (this.qi < this.data.skill.qiCost) {
        this.hooks.onNotEnoughQi();
        return;
      }
      this.face(input.move);
      this.qi -= this.data.skill.qiCost;
      this.cooldowns.skill = this.data.skill.cooldownMs;
      this.enter('cast');
      this.hooks.onCast();
      return;
    }
    // Giữ nút Đánh thì đánh liên tục.
    if (this.cooldowns.attack === 0 && (input.consume('attack') || input.isHeld('attack'))) {
      this.face(input.move);
      this.cooldowns.attack = this.data.attack.cooldownMs;
      this.struck = false;
      this.combo = this.sinceAttackMs <= COMBO_WINDOW_MS ? (this.combo + 1) % COMBO.length : 0;
      this.sinceAttackMs = 0;
      this.enter('attack');
      this.hooks.onAttack(this.combo);
    }
  }

  private applyVelocity(move: Vec): void {
    const { moveSpeed, attack, dodge, hurt } = this.data;
    if (this.state === 'hurt') {
      this.body.setVelocity(this.pushDir.x * hurt.pushSpeed, this.pushDir.y * hurt.pushSpeed);
      return;
    }
    if (this.state === 'dodge') {
      this.body.setVelocity(this.dodgeDir.x * dodge.speed, this.dodgeDir.y * dodge.speed);
      return;
    }
    const factor = this.state === 'attack' ? attack.moveFactor : this.state === 'cast' || this.state === 'dead' ? 0 : 1;
    this.body.setVelocity(move.x * moveSpeed * factor, move.y * moveSpeed * factor);
  }

  /** Chọn 1 trong 4 hướng; khi đi gần đúng đường chéo thì giữ hướng cũ để hình không nhấp nháy. */
  private face(dir: Vec): void {
    const ax = Math.abs(dir.x);
    const ay = Math.abs(dir.y);
    if (ax === 0 && ay === 0) return;
    const current = FACING_VECTOR[this.facing];
    const stillValid = current.x * dir.x + current.y * dir.y > 0;
    const nearDiagonal = Math.min(ax, ay) / Math.max(ax, ay) > 0.7;
    if (nearDiagonal && stillValid) return;
    if (ax >= ay) this.facing = dir.x > 0 ? 'right' : 'left';
    else this.facing = dir.y > 0 ? 'down' : 'up';
  }

  private enter(state: State): void {
    this.state = state;
    this.stateMs = 0;
  }
}
