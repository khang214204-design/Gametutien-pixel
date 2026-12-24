import * as Phaser from 'phaser';
import { HERO_LOOKS } from '../assets.ts';
import { TILE } from '../core/layout.ts';
import {
  color,
  OBJECT_TYPES,
  PLAYER,
  ROOMS,
  type Facing,
  type Interaction,
  type ObjectType,
  type Room,
} from '../data/index.ts';
import { FACING_VECTOR, Player } from '../entities/Player.ts';
import { playEffect } from '../gfx/effects.ts';
import { LIGHT_SCALE, makeGlow, makeShadow, makeSunset, SHADOW_ALPHA, shadowPivot } from '../gfx/light.ts';
import { OBJECT_FOOT, TILE_INDEX } from '../gfx/placeholders.ts';
import type { Controls } from '../input/index.ts';
import { PixelText } from '../ui/PixelText.ts';
import { SpeechBubble } from '../ui/SpeechBubble.ts';
import type { HudSource } from './HudScene.ts';

interface Prop {
  type: ObjectType;
  interact: Interaction | undefined;
  image: Phaser.GameObjects.Image;
  /** Vùng chân dùng cho va chạm và tính trúng đòn. */
  base: Phaser.Geom.Rectangle;
  homeX: number;
  footY: number;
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

/** Điểm đặt chân trong ô, theo quy ước của assets/sprites/hero_idle.json. */
const footOf = (x: number, y: number) => ({ x: x * TILE + TILE / 2, y: y * TILE + 28 });

/** Phòng thử: di chuyển, va chạm, đánh, né, chiêu, tương tác. */
export class TestRoomScene extends Phaser.Scene {
  private controls!: Controls;
  private room!: Room;
  private player!: Player;
  private walls!: Phaser.Tilemaps.TilemapLayer;
  private props: Prop[] = [];
  private orbs: Orb[] = [];
  private bubble!: SpeechBubble;
  private prompt!: Phaser.GameObjects.Image;
  private near: Prop | null = null;
  private talk: { prop: Prop; line: number } | null = null;
  private ghostMs = 0;
  private dustMs = 0;

  constructor() {
    super('TestRoom');
  }

  create(): void {
    this.controls = this.registry.get('controls') as Controls;
    this.controls.state.clear();
    this.controls.pointers.enabled = true;
    this.room = ROOMS.phong_thu!;
    this.props = [];
    this.orbs = [];
    this.near = null;
    this.talk = null;

    this.buildTiles();
    const solids = this.physics.add.staticGroup();
    for (const object of this.room.objects) this.buildProp(object, solids);

    const spawn = footOf(this.room.spawn.x, this.room.spawn.y);
    this.player = new Player(this, spawn.x, spawn.y, this.room.spawn.facing, PLAYER, {
      onAttack: () => this.playSlash(),
      onStrike: () => this.strike(),
      onDodge: () => this.puff(this.player.footX, this.player.footY, 4),
      onCast: () => this.cast(),
      onNotEnoughQi: () => this.events.emit('toast', 'Không đủ linh lực'),
    });
    this.physics.add.collider(this.player.feet, this.walls);
    this.physics.add.collider(this.player.feet, solids);

    this.prompt = this.add.image(0, 0, 'ui-prompt').setDepth(FX_DEPTH + 10).setVisible(false);
    this.bubble = new SpeechBubble(this);

    const width = this.room.rows[0]!.length * TILE;
    const height = this.room.rows.length * TILE;
    const camera = this.cameras.main;
    camera.setBounds(0, 0, width, height);
    this.player.syncSprite();
    camera.startFollow(this.player.sprite, true, 1, 1, 0, CHEST);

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
    this.player.update(dt, this.controls.state);
    this.updateTrails(dt);
    this.updateOrbs(dt);
    this.updateInteraction(time);
  }

  private afterPhysics(): void {
    this.player.syncSprite();
    this.bubble.place();
  }

  // --- Dựng phòng ---

  private isWall(x: number, y: number): boolean {
    const cell = this.room.legend[this.room.rows[y]?.[x] ?? ''];
    return cell ? cell.solid : true;
  }

  private buildTiles(): void {
    const data = this.room.rows.map((row, y) =>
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

    if (this.room.light === 'sunset') {
      const key = `light-${this.room.id}`;
      makeSunset(this.textures, key, this.room.rows[0]!.length, this.room.rows.length);
      this.add.image(0, 0, key).setOrigin(0).setScale(LIGHT_SCALE).setDepth(-9);
    }

    // Bóng đổ ngay dưới chân tường cho thấy tường cao hơn mặt đất.
    const shade = this.add.graphics().setDepth(-9).fillStyle(color('ink_1'), 0.35);
    data.forEach((row, y) => {
      row.forEach((index, x) => {
        if (TILE_INDEX.wallFace.includes(index)) shade.fillRect(x * TILE, (y + 1) * TILE, TILE, 6);
      });
    });
  }

  private buildProp(object: Room['objects'][number], solids: Phaser.Physics.Arcade.StaticGroup): void {
    const type = OBJECT_TYPES[object.type]!;
    const foot = footOf(object.x, object.y);
    const image = this.add.image(foot.x, foot.y, type.texture).setDepth(foot.y);
    image.setDisplayOrigin(Math.floor(image.width / 2), image.height - OBJECT_FOOT);
    const pivot = { x: Math.floor(image.width / 2), y: image.height - OBJECT_FOOT };
    if (this.room.light === 'sunset') {
      const key = `${type.texture}-shadow`;
      makeShadow(this.textures, type.texture, key, pivot);
      const origin = shadowPivot(pivot);
      this.add.image(foot.x, foot.y, key).setDisplayOrigin(origin.x, origin.y).setAlpha(SHADOW_ALPHA).setDepth(-8);
    }
    if (type.glowHeight !== undefined) this.addGlow(foot.x, foot.y - type.glowHeight);
    const { width, height } = type.body;
    const base = new Phaser.Geom.Rectangle(foot.x - width / 2, foot.y - height + 2, width, height);
    solids.add(this.add.zone(base.centerX, base.centerY, width, height));
    this.props.push({ type, interact: object.interact, image, base, homeX: foot.x, footY: foot.y });
  }

  private addGlow(x: number, y: number): void {
    makeGlow(this.textures, 'fx-glow', 56);
    const glow = this.add.image(x, y, 'fx-glow').setBlendMode(Phaser.BlendModes.ADD).setDepth(FX_DEPTH - 1);
    // Lửa đèn chập chờn nhẹ, mỗi đèn một nhịp.
    this.tweens.add({ targets: glow, alpha: 0.78, duration: 900 + ((x * 7) % 400), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // --- Đánh, né, chiêu ---

  private playSlash(): void {
    const { footX, footY, facing } = this.player;
    const dir = FACING_VECTOR[facing];
    const depth = facing === 'up' ? footY - 1 : footY + 1;
    playEffect(this, `slash_${facing}`, footX + dir.x * 6, footY - CHEST + dir.y * 6, depth);
  }

  private strike(): void {
    const { reach, halfWidth, damage } = PLAYER.attack;
    const area = this.areaInFront(this.player.facing, reach, halfWidth);
    for (const prop of this.props) {
      if (!prop.type.hittable || !Phaser.Geom.Rectangle.Overlaps(area, prop.base)) continue;
      this.hit(prop, damage);
      const spark = playEffect(this, 'hit', prop.homeX, prop.footY - CHEST, FX_DEPTH);
      // Tia lửa văng theo hướng chém; hình gốc quay sang phải.
      if (this.player.footX > prop.homeX) spark.setFlipX(true).setDisplayOrigin(spark.width - spark.displayOriginX, spark.displayOriginY);
    }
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

    const label = new PixelText(this, homeX, footY - 42, String(damage), {
      font: 'body',
      color: 'danger_3',
      align: 'center',
    });
    label.setDepth(FX_DEPTH + 1);
    this.tweens.add({ targets: label, y: footY - 62, duration: 500, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
  }

  private cast(): void {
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

      const target = this.props.find((p) =>
        Phaser.Geom.Rectangle.Overlaps(p.base, new Phaser.Geom.Rectangle(orb.x - 7, orb.y - 7, 14, 14)),
      );
      const wall = this.isWall(Math.floor(orb.x / TILE), Math.floor(orb.y / TILE));
      if (!target && !wall && orb.left > 0) return true;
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

  // --- Tương tác ---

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

    const prop = this.near;
    this.prompt.setVisible(prop !== null && !this.bubble.visible);
    if (!prop?.interact) return;
    const top = prop.footY - prop.image.height;
    this.prompt.setPosition(prop.homeX, top - 6 + (Math.floor(time / 350) % 2));
    if (this.controls.state.consume('interact')) this.interact(prop, prop.interact, top);
  }

  private interact(prop: Prop, interaction: Interaction, top: number): void {
    const line = this.talk ? this.talk.line + 1 : 0;
    if (line >= interaction.lines.length) {
      this.endTalk();
      return;
    }
    if (line === 0 && interaction.action === 'change_look') {
      const next = (HERO_LOOKS.indexOf(this.player.look) + 1) % HERO_LOOKS.length;
      this.player.setLook(HERO_LOOKS[next]!);
      playEffect(this, 'qi_burst', this.player.footX, this.player.footY - CHEST, FX_DEPTH);
    }
    this.talk = { prop, line };
    this.bubble.show(prop.homeX, top - 2, interaction.lines[line]!);
  }

  private endTalk(): void {
    this.talk = null;
    this.bubble.hide();
  }

  private hudSource(): HudSource {
    const { player, room } = this;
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
      }),
      cooldown: (action) => player.cooldownRatio(action),
    };
  }
}
