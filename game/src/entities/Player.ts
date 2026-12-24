import type * as Phaser from 'phaser';
import type { HeroLook } from '../assets.ts';
import type { Facing, PlayerData } from '../data/index.ts';
import { hasWalk, heroFrame, heroPivot, heroShadow, heroTexture } from '../gfx/hero.ts';
import { SHADOW_ALPHA, shadowPivot } from '../gfx/light.ts';
import type { Action, InputState, Vec } from '../input/InputState.ts';

export const FACING_VECTOR: Record<Facing, Vec> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  left: { x: -1, y: 0 },
};

type State = 'free' | 'attack' | 'dodge' | 'cast';
type Timed = Exclude<Action, 'interact'>;

export interface PlayerHooks {
  onAttack(): void;
  /** Đúng khoảnh khắc đòn chém gây sát thương. */
  onStrike(): void;
  onDodge(): void;
  onCast(): void;
  onNotEnoughQi(): void;
}

/** Phần thân va chạm nằm quanh bàn chân; chân sprite thấp hơn tâm thân một chút. */
const FOOT_BELOW_CENTER = 3;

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

  private state: State = 'free';
  private stateMs = 0;
  private struck = false;
  private walkMs = 0;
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
    hooks: PlayerHooks,
  ) {
    this.data = data;
    this.hooks = hooks;
    this.facing = facing;
    this.look = data.defaultLook as HeroLook;
    this.hp = data.maxHp;
    this.qi = data.maxQi;
    this.feet = scene.add.zone(footX, footY - FOOT_BELOW_CENTER, data.body.width, data.body.height);
    scene.physics.add.existing(this.feet);
    this.body = this.feet.body as Phaser.Physics.Arcade.Body;
    this.shadow = scene.add.image(footX, footY, heroShadow(this.look), facing).setAlpha(SHADOW_ALPHA).setDepth(-8);
    this.sprite = scene.add.image(footX, footY, heroTexture(this.look), facing);
    this.setLook(this.look);
  }

  get footX(): number {
    return Math.round(this.feet.x);
  }

  get footY(): number {
    return Math.round(this.feet.y) + FOOT_BELOW_CENTER;
  }

  get invulnerable(): boolean {
    return this.state === 'dodge';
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

  update(dt: number, input: InputState): void {
    for (const key of ['attack', 'dodge', 'skill'] as const) {
      this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }
    this.qi = Math.min(this.data.maxQi, this.qi + (this.data.qiRegenPerSec * dt) / 1000);

    this.advanceState(dt);
    this.startActions(input);

    const move = input.move;
    if (this.state === 'free') this.face(move);
    this.applyVelocity(move);

    const walking = this.state === 'free' && (move.x !== 0 || move.y !== 0);
    this.walkMs = walking ? this.walkMs + dt : 0;
  }

  /** Gọi sau bước vật lý để hình khớp đúng vị trí thân. */
  syncSprite(): void {
    // Dáng chưa có hình bước chân thì tạm nhún 1 px khi đi; ra đòn thì nhích theo hướng đánh.
    const bob = hasWalk(this.look) ? 0 : Math.floor(this.walkMs / 120) % 2;
    const lunge = this.state === 'attack' && this.stateMs < this.data.attack.durationMs * 0.6 ? 3 : 0;
    const dir = FACING_VECTOR[this.facing];
    this.sprite.setPosition(this.footX + dir.x * lunge, this.footY + dir.y * lunge - bob);
    const frame = heroFrame(this.look, this.facing, this.walkMs);
    this.sprite.setFrame(frame, false, false);
    this.shadow.setFrame(frame, false, false).setPosition(this.footX + dir.x * lunge, this.footY + dir.y * lunge);
    this.sprite.setDepth(this.footY);
  }

  private advanceState(dt: number): void {
    if (this.state === 'free') return;
    this.stateMs += dt;
    const { attack, dodge, skill } = this.data;
    if (this.state === 'attack' && !this.struck && this.stateMs >= attack.hitAtMs) {
      this.struck = true;
      this.hooks.onStrike();
    }
    const total =
      this.state === 'attack' ? attack.durationMs : this.state === 'dodge' ? dodge.durationMs : skill.castMs;
    if (this.stateMs >= total) this.enter('free');
  }

  private startActions(input: InputState): void {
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
      this.enter('attack');
      this.hooks.onAttack();
    }
  }

  private applyVelocity(move: Vec): void {
    const { moveSpeed, attack, dodge } = this.data;
    if (this.state === 'dodge') {
      this.body.setVelocity(this.dodgeDir.x * dodge.speed, this.dodgeDir.y * dodge.speed);
      return;
    }
    const factor = this.state === 'attack' ? attack.moveFactor : this.state === 'cast' ? 0 : 1;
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
