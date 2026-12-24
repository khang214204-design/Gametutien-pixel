import * as Phaser from 'phaser';
import { HERO_LOOKS } from '../assets.ts';
import type { GameAudio } from '../audio/GameAudio.ts';
import { TILE, view } from '../core/layout.ts';
import type { QuestLog } from '../core/QuestLog.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import {
  color,
  ITEMS,
  OBJECT_TYPES,
  PLAYER,
  QUESTS,
  ROOMS,
  START_ROOM,
  type ColorName,
  type EnemyId,
  type Facing,
  type Interaction,
  type ItemId,
  type ObjectType,
  type QuestId,
  type Room,
  type SfxName,
} from '../data/index.ts';
import { Enemy } from '../entities/Enemy.ts';
import { FACING_VECTOR, Player } from '../entities/Player.ts';
import { Ambience } from '../gfx/ambience.ts';
import { playEffect } from '../gfx/effects.ts';
import { groundField } from '../gfx/ground.ts';
import { hasSwordArt } from '../gfx/hero.ts';
import { LIGHT_SCALE, makeGlow, makeShadow, makeSunset, SHADOW_ALPHA, shadowPivot } from '../gfx/light.ts';
import { OBJECT_FOOT, TILE_INDEX } from '../gfx/placeholders.ts';
import { buildTerrain, plantForest, propPivot } from '../gfx/world.ts';
import type { Controls } from '../input/index.ts';
import { PixelText } from '../ui/PixelText.ts';
import { SpeechBubble } from '../ui/SpeechBubble.ts';
import type { HudSource } from './HudScene.ts';

interface Prop {
  type: ObjectType;
  interact: Interaction | undefined;
  image: Phaser.GameObjects.Sprite;
  /** Vùng chân dùng cho va chạm và tính trúng đòn. */
  base: Phaser.Geom.Rectangle;
  homeX: number;
  footY: number;
}

/** Đồ quái rơi ra, đi ngang qua là nhặt. */
interface Drop {
  item: ItemId;
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  ageMs: number;
}

interface Orb {
  image: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
  dir: { x: number; y: number };
  left: number;
}

/** Độ cao vẽ hiệu ứng so với mặt đất, ngang ngực nhân vật. */
const CHEST = 18;
const INTERACT_RANGE = 46;
const FX_DEPTH = 8000;
const PICKUP_RANGE = 28;
/** Đồ nảy lên rồi rơi xuống xong mới nhặt được, để kịp nhìn thấy. */
const DROP_MS = 450;
/** Dừng hình rất ngắn khi đòn trúng quái (docs/SO_TAY_THAM_KHAO.md). */
const HIT_STOP_MS = 50;
/** Vật cao hơn mức này sẽ mờ đi khi nhân vật đứng khuất phía sau. */
const TALL = 56;
const NPC_FRAME_MS = 420;
/** Tiếng của từng thế trong chuỗi ba thế đánh. */
const SWING_SFX: readonly SfxName[] = ['swing_1', 'swing_2', 'swing_3'];
const IMPACT_SFX: readonly SfxName[] = ['impact_1', 'impact_2', 'impact_3'];

/** Khi cầm dọc: chiều cao phần trên và phần dưới màn hình bị giao diện che. */
const HUD_TOP = 100;
const PAD_BOTTOM = 210;
/** Vẽ thêm chừng này hàng dưới mép phòng, đủ lấp phần nằm sau cụm nút khi cầm dọc. */
const EXTRA_ROWS = 10;

/** Điểm đặt chân trong ô, theo quy ước của assets/sprites/hero_idle.json. */
const footOf = (x: number, y: number) => ({ x: x * TILE + TILE / 2, y: y * TILE + 28 });

/** Điểm chân và chiều cao phần hình của nhân vật phụ trong khung 64x64. */
const NPC_FOOT = { x: 32, y: 52 };
const NPC_HEIGHT = 48;

const enemyBase = (enemy: Enemy) => {
  const { width, height } = enemy.data.body;
  return new Phaser.Geom.Rectangle(enemy.footX - width / 2, enemy.footY - height / 2, width, height);
};

/** Phòng chơi dựng từ JSON: di chuyển, va chạm, đánh, né, chiêu, quái, tương tác. */
export class TestRoomScene extends Phaser.Scene {
  private controls!: Controls;
  private audio!: GameAudio;
  private room!: Room;
  private player!: Player;
  private walls!: Phaser.Tilemaps.TilemapLayer;
  private ambience: Ambience | null = null;
  private props: Prop[] = [];
  private orbs: Orb[] = [];
  private enemies: Enemy[] = [];
  private drops: Drop[] = [];
  private quests!: QuestLog;
  private freezeMs = 0;
  private bubble!: SpeechBubble;
  private prompt!: Phaser.GameObjects.Image;
  private near: Prop | null = null;
  private questMark!: Phaser.GameObjects.Image;
  private talk: { prop: Prop; lines: string[]; line: number } | null = null;
  private ghostMs = 0;
  private dustMs = 0;

  constructor() {
    super('TestRoom');
  }

  create(): void {
    this.controls = this.registry.get('controls') as Controls;
    this.audio = this.registry.get('audio') as GameAudio;
    this.quests = this.registry.get('quests') as QuestLog;
    this.controls.state.clear();
    this.controls.pointers.enabled = true;
    this.room = ROOMS[this.registry.get('room') as string] ?? ROOMS[START_ROOM]!;
    void this.audio.playMusic(this.room.music ?? null);
    this.props = [];
    this.orbs = [];
    this.enemies = [];
    this.drops = [];
    this.freezeMs = 0;
    this.near = null;
    this.talk = null;

    this.ambience = this.room.light === 'sunset' ? new Ambience(this) : null;
    const rows = this.buildTiles();
    const solids = this.physics.add.staticGroup();
    for (const object of this.room.objects) this.buildProp(object, solids);
    this.ambience?.dress(this.room, rows, this.props.map((prop) => prop.base));

    const spawn = footOf(this.room.spawn.x, this.room.spawn.y);
    this.player = new Player(this, spawn.x, spawn.y, this.room.spawn.facing, PLAYER, {
      onAttack: (combo) => {
        this.audio.play(SWING_SFX[combo]!);
        this.playSlash();
      },
      onStrike: (combo) => this.strike(combo),
      onDodge: () => {
        this.audio.play('dodge');
        this.puff(this.player.footX, this.player.footY, 4);
      },
      onCast: () => this.cast(),
      onNotEnoughQi: () => this.events.emit('toast', 'Không đủ linh lực'),
      onDefeated: () => this.restart(),
    });
    this.physics.add.collider(this.player.feet, this.walls);
    this.physics.add.collider(this.player.feet, solids);
    for (const spot of this.room.enemies ?? []) this.buildEnemy(spot, solids);
    for (const image of [this.player.sprite, ...this.enemies.map((enemy) => enemy.sprite)]) this.ambience?.addRim(image);

    this.prompt = this.add.image(0, 0, 'ui-prompt').setDepth(FX_DEPTH + 10).setVisible(false);
    this.questMark = this.add.image(0, 0, 'ui-quest-available').setDepth(FX_DEPTH + 9).setVisible(false);
    this.bubble = new SpeechBubble(this);

    this.player.syncSprite();
    this.cameras.main.startFollow(this.player.sprite, true);
    this.frameCamera();
    onViewChanged(this, () => this.frameCamera());

    // Chạy sau bước vật lý của Phaser nên hình không bị trễ một khung so với thân.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    });
    this.scene.launch('Hud', { source: this.hudSource() });
  }

  override update(time: number, delta: number): void {
    // Máy bị khựng thì không cho thời gian nhảy cóc.
    const dt = Math.min(delta, 50);
    if (this.freezeMs > 0) {
      this.freezeMs -= dt;
      if (this.freezeMs <= 0) this.physics.resume();
      return;
    }
    this.ambience?.update(dt, this.bubble.visible);
    this.player.update(dt, this.controls.state);
    const target = { x: this.player.footX, y: this.player.footY };
    for (const enemy of this.enemies) enemy.update(dt, target, this.player.alive);
    this.updateTrails(dt);
    this.updateOrbs(dt);
    this.updateDrops(dt);
    this.updateInteraction(time);
    this.updateProps(time);
  }

  private afterPhysics(): void {
    this.player.syncSprite();
    for (const enemy of this.enemies) enemy.syncSprite();
    this.ambience?.syncRims();
    this.bubble.place();
  }

  /**
   * Cầm dọc thì cho camera xuống quá mép dưới phòng, để cụm nút không che nhân vật,
   * và đặt nhân vật ở giữa phần màn hình còn trống.
   */
  private frameCamera(): void {
    const camera = this.cameras.main;
    const width = this.room.rows[0]!.length * TILE;
    const height = this.room.rows.length * TILE;
    const below = view.portrait ? Math.max(PAD_BOTTOM, view.h - height) : 0;
    camera.setBounds(0, 0, width, height + Math.min(below, EXTRA_ROWS * TILE));
    camera.setFollowOffset(0, CHEST - (view.portrait ? (PAD_BOTTOM - HUD_TOP) / 2 : 0));
  }

  // --- Dựng phòng ---

  private isWall(x: number, y: number): boolean {
    const cell = this.room.legend[this.room.rows[y]?.[x] ?? ''];
    return cell ? cell.solid : true;
  }

  /** Mặt nước cản đường đi nhưng chiêu vẫn bay qua được. */
  private blocksShots(x: number, y: number): boolean {
    return this.isWall(x, y) && this.room.legend[this.room.rows[y]?.[x] ?? '']?.tile !== 'water';
  }

  /** Trả về các hàng ô đã vẽ, kể cả phần thêm dưới mép phòng. */
  private buildTiles(): string[] {
    // Hàng cuối luôn là rừng hoặc tường nên lặp lại là liền cảnh.
    const rows = [...this.room.rows, ...Array<string>(EXTRA_ROWS).fill(this.room.rows.at(-1)!)];
    if (this.room.terrain) {
      const shown = { ...this.room, rows };
      this.walls = buildTerrain(this, shown);
      for (const { image, pivot } of plantForest(this, shown)) this.ambience?.sway(image, pivot);
      // Nắng vàng phủ dày lên nước thì thành màu bùn nên phủ mỏng thôi.
      const { inside } = groundField(shown);
      this.addSunset(rows.length, (x, y) => (inside('water', x, y) > 0.5 ? 0.35 : 1));
      return rows;
    }
    const data = rows.map((row, y) =>
      [...row].map((ch, x) => {
        const tile = this.room.legend[ch]!.tile;
        if (tile === 'wall') return (this.isWall(x, y + 1) ? TILE_INDEX.wallTop : TILE_INDEX.wallFace)[0]!;
        const options = tile === 'dirt' ? TILE_INDEX.dirt : TILE_INDEX.grass;
        return options[(x * 7 + y * 13 + ((x * y) % 5)) % options.length]!;
      }),
    );
    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tiles = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0);
    const layer = tiles && map.createLayer(0, tiles, 0, 0);
    if (!layer) throw new Error('Không dựng được bản đồ phòng thử');
    layer.setCollision([...TILE_INDEX.wallTop, ...TILE_INDEX.wallFace]);
    this.walls = layer.setDepth(-10);

    this.addSunset(rows.length);

    // Bóng đổ ngay dưới chân tường cho thấy tường cao hơn mặt đất.
    const shade = this.add.graphics().setDepth(-9).fillStyle(color('ink_1'), 0.35);
    data.forEach((row, y) => {
      row.forEach((index, x) => {
        if (TILE_INDEX.wallFace.includes(index)) shade.fillRect(x * TILE, (y + 1) * TILE, TILE, 6);
      });
    });
    return rows;
  }

  private addSunset(rows: number, strength?: (x: number, y: number) => number): void {
    if (this.room.light !== 'sunset') return;
    const key = `light-${this.room.id}`;
    makeSunset(this.textures, key, this.room.rows[0]!.length, rows, strength);
    this.add.image(0, 0, key).setOrigin(0).setScale(LIGHT_SCALE).setDepth(-9);
  }

  private buildEnemy(spot: { type: string; x: number; y: number }, solids: Phaser.Physics.Arcade.StaticGroup): void {
    const foot = footOf(spot.x, spot.y);
    const enemy = new Enemy(this, foot.x, foot.y, spot.type as EnemyId, {
      onWarn: () => this.audio.play('wolf_warn'),
      onBite: (from, dir) => this.bitePlayer(from, dir),
    });
    this.physics.add.collider(enemy.feet, this.walls);
    this.physics.add.collider(enemy.feet, solids);
    this.enemies.push(enemy);
  }

  private buildProp(object: Room['objects'][number], solids: Phaser.Physics.Arcade.StaticGroup): void {
    const type = OBJECT_TYPES[object.type]!;
    const foot = footOf(object.x, object.y);
    const image = this.add.sprite(foot.x, foot.y, type.texture, type.frames ? 0 : undefined);
    const pivot =
      propPivot(type.texture) ??
      (type.frames ? { x: NPC_FOOT.x, y: type.foot ?? NPC_FOOT.y } : { x: Math.floor(image.width / 2), y: image.height - OBJECT_FOOT });
    image.setDisplayOrigin(pivot.x, pivot.y).setDepth(foot.y);
    if (type.frames) this.add.ellipse(foot.x, foot.y, 24, 7, color('ink_0'), SHADOW_ALPHA).setDepth(-8);
    else if (this.room.light === 'sunset') {
      const key = `${type.texture}-shadow`;
      makeShadow(this.textures, type.texture, key, pivot);
      const origin = shadowPivot(pivot);
      this.add.image(foot.x, foot.y, key).setDisplayOrigin(origin.x, origin.y).setAlpha(SHADOW_ALPHA).setDepth(-8);
    }
    if (type.frames) this.ambience?.addRim(image);
    else this.ambience?.sway(image, pivot);
    for (const [x, up] of type.windows ?? []) this.addGlow(foot.x + x!, foot.y - up!, 26);
    if (type.smoke) this.ambience?.addSmoke(foot.x + type.smoke[0]!, foot.y - type.smoke[1]!);
    if (type.glowHeight !== undefined) this.addGlow(foot.x + (type.glowX ?? 0), foot.y - type.glowHeight);
    const { width, height } = type.body;
    const base = new Phaser.Geom.Rectangle(foot.x - width / 2, foot.y - height + 2, width, height);
    if (width > 0) solids.add(this.add.zone(base.centerX, base.centerY, width, height));
    this.props.push({ type, interact: object.interact, image, base, homeX: foot.x, footY: foot.y });
  }

  private addGlow(x: number, y: number, radius = 56): void {
    const key = `fx-glow-${radius}`;
    makeGlow(this.textures, key, radius);
    const glow = this.add.image(x, y, key).setBlendMode(Phaser.BlendModes.ADD).setDepth(FX_DEPTH - 1);
    // Lửa đèn chập chờn nhẹ, mỗi đèn một nhịp.
    this.tweens.add({ targets: glow, alpha: 0.78, duration: 900 + ((x * 7) % 400), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // --- Đánh, né, chiêu ---

  private playSlash(): void {
    const { footX, footY, facing, look } = this.player;
    if (hasSwordArt(look)) return;
    const dir = FACING_VECTOR[facing];
    const depth = facing === 'up' ? footY - 1 : footY + 1;
    playEffect(this, `slash_${facing}`, footX + dir.x * 6, footY - CHEST + dir.y * 6, depth);
  }

  private strike(combo: number): void {
    const { reach, halfWidth, damage } = PLAYER.attack;
    const area = this.areaInFront(this.player.facing, reach, halfWidth);
    let landed = false;
    for (const prop of this.props) {
      if (!prop.type.hittable || !Phaser.Geom.Rectangle.Overlaps(area, prop.base)) continue;
      landed = true;
      this.hit(prop, damage);
      const spark = playEffect(this, 'hit', prop.homeX, prop.footY - CHEST, FX_DEPTH);
      // Tia lửa văng theo hướng chém; hình gốc quay sang phải.
      if (this.player.footX > prop.homeX) spark.setFlipX(true).setDisplayOrigin(spark.width - spark.displayOriginX, spark.displayOriginY);
    }
    for (const enemy of this.enemies) {
      if (!enemy.alive || !Phaser.Geom.Rectangle.Overlaps(area, enemyBase(enemy))) continue;
      landed = true;
      this.hitEnemy(enemy, damage, FACING_VECTOR[this.player.facing]);
      playEffect(this, 'hit', enemy.footX, enemy.footY - CHEST, FX_DEPTH);
    }
    if (landed) this.audio.play(IMPACT_SFX[combo]!);
  }

  private hitEnemy(enemy: Enemy, damage: number, dir: { x: number; y: number }): void {
    const defeated = enemy.takeHit(damage, dir);
    this.showDamage(enemy.footX, enemy.footY, damage, 'danger_3');
    this.cameras.main.shake(90, 0.004);
    this.freezeMs = HIT_STOP_MS;
    this.physics.pause();
    if (!defeated) return;
    this.puff(enemy.footX, enemy.footY, 5);
    this.dropFor(enemy);
  }

  /** Cú lao của quái; trả về true khi đã chạm người chơi. */
  private bitePlayer(enemy: Enemy, dir: { x: number; y: number }): boolean {
    const { player } = this;
    const gap = Math.hypot(player.footX - enemy.footX, player.footY - enemy.footY);
    if (gap > enemy.data.lunge.hitRadius || !player.takeHit(enemy.data.damage, dir)) return false;
    this.audio.play('hurt');
    this.showDamage(player.footX, player.footY - 14, enemy.data.damage, 'crimson_3');
    this.cameras.main.shake(100, 0.005);
    return true;
  }

  /** Gục ngã thì tỉnh lại ở điểm xuất phát của phòng, quái về chỗ cũ. */
  private restart(): void {
    const { spawn } = this.room;
    const foot = footOf(spawn.x, spawn.y);
    this.player.revive(foot.x, foot.y, spawn.facing);
    for (const enemy of this.enemies) enemy.reset();
    this.events.emit('toast', 'Ngươi tỉnh lại, vết thương đã lành');
  }

  /** Vùng trúng đòn trên mặt đất, tính từ chân nhân vật về phía trước. */
  private areaInFront(facing: Facing, reach: number, halfWidth: number): Phaser.Geom.Rectangle {
    const { footX: x, footY: y } = this.player;
    const behind = 6;
    const long = reach + behind;
    const wide = halfWidth * 2;
    switch (facing) {
      case 'right':
        return new Phaser.Geom.Rectangle(x - behind, y - halfWidth, long, wide);
      case 'left':
        return new Phaser.Geom.Rectangle(x - reach, y - halfWidth, long, wide);
      case 'down':
        return new Phaser.Geom.Rectangle(x - halfWidth, y - behind, wide, long);
      case 'up':
        return new Phaser.Geom.Rectangle(x - halfWidth, y - reach, wide, long);
    }
  }

  private hit(prop: Prop, damage: number): void {
    const { image, homeX, footY } = prop;
    this.tweens.killTweensOf(image);
    image.setX(homeX).setTintFill(0xffffff);
    this.time.delayedCall(70, () => image.clearTint());
    this.tweens.add({ targets: image, x: homeX + 3, duration: 40, yoyo: true, repeat: 2, onComplete: () => image.setX(homeX) });
    this.cameras.main.shake(70, 0.004);

    this.showDamage(homeX, footY, damage, 'danger_3');
  }

  private showDamage(x: number, footY: number, damage: number, tone: ColorName): void {
    this.floatText(x, footY - 42, String(damage), tone, 500);
  }

  private floatText(x: number, y: number, text: string, tone: ColorName, duration: number): void {
    const label = new PixelText(this, x, y, text, { font: 'body', color: tone, align: 'center' });
    label.setDepth(FX_DEPTH + 1);
    this.tweens.add({ targets: label, y: y - 20, duration, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }

  private cast(): void {
    this.audio.play('qi_skill');
    const { footX, footY, facing } = this.player;
    const dir = FACING_VECTOR[facing];
    const circle = playEffect(this, 'qi_circle', footX, footY, footY - 1);
    this.tweens.add({ targets: circle, alpha: 0, delay: 350, duration: 250 });
    this.orbs.push({
      image: playEffect(this, 'qi_orb', footX, footY - CHEST, footY + 1),
      x: footX + dir.x * 14,
      y: footY + dir.y * 10,
      dir,
      left: PLAYER.skill.range,
    });
  }

  private updateOrbs(dt: number): void {
    this.orbs = this.orbs.filter((orb) => {
      const step = (PLAYER.skill.speed * dt) / 1000;
      orb.x += orb.dir.x * step;
      orb.y += orb.dir.y * step;
      orb.left -= step;
      orb.image.setPosition(Math.round(orb.x), Math.round(orb.y) - CHEST).setDepth(orb.y + 1);

      const area = new Phaser.Geom.Rectangle(orb.x - 7, orb.y - 7, 14, 14);
      const target = this.props.find((p) => Phaser.Geom.Rectangle.Overlaps(p.base, area));
      const enemy = this.enemies.find((e) => e.alive && Phaser.Geom.Rectangle.Overlaps(enemyBase(e), area));
      const wall = this.blocksShots(Math.floor(orb.x / TILE), Math.floor(orb.y / TILE));
      if (!target && !enemy && !wall && orb.left > 0) return true;
      if (enemy || target?.type.hittable) this.audio.play('impact_3');
      if (enemy) this.hitEnemy(enemy, PLAYER.skill.damage, orb.dir);
      if (target?.type.hittable) this.hit(target, PLAYER.skill.damage);
      playEffect(this, 'qi_burst', orb.image.x, orb.image.y, FX_DEPTH);
      orb.image.destroy();
      return false;
    });
  }

  private updateTrails(dt: number): void {
    const { player } = this;
    this.ghostMs = player.dodging ? this.ghostMs + dt : 100;
    if (player.dodging && this.ghostMs >= 35) {
      this.ghostMs = 0;
      const { sprite } = player;
      const ghost = this.add.image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name);
      ghost.setDisplayOrigin(sprite.displayOriginX, sprite.displayOriginY).setDepth(player.footY - 1);
      ghost.setTintFill(color('aura_2')).setAlpha(0.6);
      this.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
    }
    const moving = !player.dodging && player.body.velocity.length() > 60;
    this.dustMs = moving ? this.dustMs + dt : 0;
    if (this.dustMs > 260) {
      this.dustMs = 0;
      this.puff(player.footX, player.footY, 1);
    }
  }

  private puff(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const dust = this.add.image(x + (i - (count - 1) / 2) * 7, y, 'fx-dust').setDepth(y - 2).setAlpha(0.7);
      this.tweens.add({ targets: dust, y: y - 6, alpha: 0, duration: 300, onComplete: () => dust.destroy() });
    }
  }

  // --- Nhiệm vụ ---

  /** Quái thuộc nhiệm vụ đang làm thì rơi một món và không xuất hiện lại. */
  private dropFor(enemy: Enemy): void {
    const { current } = this.quests;
    if (current?.state !== 'active' || current.quest.collect.dropFrom !== enemy.type) return;
    const { item, count } = current.quest.collect;
    const lying = this.drops.filter((drop) => drop.item === item).length;
    if (this.quests.count(item) + lying >= count) return;
    enemy.cleared = true;
    const { footX: x, footY: y } = enemy;
    const image = this.add.image(x, y - 6, ITEMS[item].texture).setDepth(y);
    this.tweens.add({ targets: image, y: y - 26, duration: DROP_MS / 2, yoyo: true, ease: 'Quad.easeOut' });
    this.drops.push({ item, image, x, y, ageMs: 0 });
  }

  private updateDrops(dt: number): void {
    const { player } = this;
    this.drops = this.drops.filter((drop) => {
      drop.ageMs += dt;
      if (drop.ageMs < DROP_MS) return true;
      if (!player.alive || Math.hypot(player.footX - drop.x, player.footY - drop.y) > PICKUP_RANGE) return true;
      this.quests.addItem(drop.item);
      this.audio.play('pickup');
      this.floatText(drop.x, drop.y - 20, `+1 ${ITEMS[drop.item].name}`, 'sun_2', 900);
      drop.image.destroy();
      const { tracker } = this.quests;
      if (tracker?.ready) this.events.emit('banner', tracker.title, `Đã đủ. ${tracker.goal}`);
      return false;
    });
  }

  /** Các chỗ cần tới, để chấm trên bản đồ nhỏ. */
  private questTargets(): { x: number; y: number }[] {
    const { current } = this.quests;
    if (current?.state === 'active') {
      const { dropFrom } = current.quest.collect;
      const prey = this.enemies.filter((enemy) => enemy.alive && enemy.type === dropFrom);
      return [...prey.map((enemy) => ({ x: enemy.footX, y: enemy.footY })), ...this.drops];
    }
    const giver = this.questGiver();
    return giver ? [{ x: giver.prop.homeX, y: giver.prop.footY }] : [];
  }

  /** Người đang có việc để nhận hoặc để trả. */
  private questGiver(): { prop: Prop; state: 'available' | 'ready' } | null {
    for (const prop of this.props) {
      if (prop.interact?.action !== 'quest') continue;
      const state = this.quests.state(prop.interact.quest);
      if (state === 'available' || state === 'ready') return { prop, state };
    }
    return null;
  }

  private updateQuestMark(time: number): void {
    const giver = this.questGiver();
    const show = giver !== null && giver.prop !== this.near;
    this.questMark.setVisible(show);
    if (!show) return;
    const { homeX, footY, type } = giver.prop;
    this.questMark.setTexture(`ui-quest-${giver.state}`).setPosition(homeX, footY - (type.height ?? NPC_HEIGHT) - 12 + (Math.floor(time / 350) % 2) * 2);
  }

  /** Nghe hết lời của người giao việc thì nhận hoặc trả nhiệm vụ. */
  private finishQuestTalk(id: QuestId): void {
    const { name, reward } = QUESTS[id];
    if (this.quests.accept(id)) {
      this.audio.play('ui_button');
      this.events.emit('banner', 'Nhiệm vụ mới', name);
    } else if (this.quests.turnIn(id)) {
      this.audio.play('pickup');
      playEffect(this, 'qi_burst', this.player.footX, this.player.footY - CHEST, FX_DEPTH);
      this.events.emit('banner', 'Hoàn thành', `+${reward.linhThach} linh thạch · +${reward.linhKhi} linh khí`);
    }
  }

  // --- Tương tác ---

  /** Nhân vật phụ cử động; cây và nhà mờ đi khi che mất người chơi. */
  private updateProps(time: number): void {
    const { footX, footY } = this.player;
    for (const { image, type, footY: base } of this.props) {
      if (type.frames) image.setFrame(Math.floor(time / NPC_FRAME_MS) % type.frames);
      if (image.height < TALL || type.frames) continue;
      const hidden =
        footY < base &&
        footY > base - image.displayOriginY + 12 &&
        Math.abs(footX - image.x) < image.width / 2 - 4;
      image.setAlpha(Phaser.Math.Linear(image.alpha, hidden ? 0.45 : 1, 0.2));
    }
  }

  private updateInteraction(time: number): void {
    const { footX, footY } = this.player;
    this.near = null;
    let best = INTERACT_RANGE;
    for (const prop of this.props) {
      if (!prop.interact) continue;
      const distance = Math.hypot(prop.base.centerX - footX, prop.base.centerY - footY);
      if (distance <= best) {
        best = distance;
        this.near = prop;
      }
    }
    if (this.talk && this.talk.prop !== this.near) this.endTalk();
    this.updateQuestMark(time);

    const prop = this.near;
    this.prompt.setVisible(prop !== null && !this.bubble.visible);
    if (!prop?.interact) return;
    const top = prop.footY - (prop.type.frames ? prop.type.height ?? NPC_HEIGHT : prop.image.height);
    this.prompt.setPosition(prop.homeX, top - 6 + (Math.floor(time / 350) % 2));
    if (this.controls.state.consume('interact')) this.interact(prop, prop.interact, top);
  }

  private interact(prop: Prop, interaction: Interaction, top: number): void {
    const line = this.talk ? this.talk.line + 1 : 0;
    const lines = this.talk?.lines ?? this.linesOf(interaction);
    if (line >= lines.length) {
      this.endTalk();
      if (interaction.action === 'quest') this.finishQuestTalk(interaction.quest);
      return;
    }
    if (line === 0 && interaction.action === 'change_look') {
      const next = (HERO_LOOKS.indexOf(this.player.look) + 1) % HERO_LOOKS.length;
      this.player.setLook(HERO_LOOKS[next]!);
      playEffect(this, 'qi_burst', this.player.footX, this.player.footY - CHEST, FX_DEPTH);
    }
    this.audio.play('dialogue');
    this.events.emit('talk');
    this.talk = { prop, lines, line };
    this.bubble.show(prop.homeX, top - 2, lines[line]!);
  }

  private linesOf(interaction: Interaction): string[] {
    if (interaction.action !== 'quest') {
      const { after, lines } = interaction;
      return after && this.quests.state(after.quest) === 'done' ? after.lines : lines;
    }
    const state = this.quests.state(interaction.quest);
    const lines = QUESTS[interaction.quest].lines[state];
    const hint = { available: 'nhận việc', ready: 'giao đồ', active: '', done: '' }[state];
    return hint ? lines.map((line, i) => (i === lines.length - 1 ? `${line}\n[Tương tác: ${hint}]` : line)) : lines;
  }

  private endTalk(): void {
    this.talk = null;
    this.bubble.hide();
  }

  private hudSource(): HudSource {
    const { player, quests, room } = this;
    return {
      room,
      name: PLAYER.name,
      realm: PLAYER.realm,
      maxHp: PLAYER.maxHp,
      maxQi: PLAYER.maxQi,
      events: this.events,
      isWall: (x, y) => this.isWall(x, y),
      read: () => ({
        hp: player.hp,
        qi: player.qi,
        tileX: player.footX / TILE,
        tileY: player.footY / TILE,
        canInteract: this.near !== null,
        linhThach: quests.linhThach,
        linhKhi: quests.linhKhi,
        tracker: quests.tracker,
        targets: this.questTargets().map(({ x, y }) => ({ x: x / TILE, y: y / TILE })),
      }),
      cooldown: (action) => player.cooldownRatio(action),
    };
  }
}
