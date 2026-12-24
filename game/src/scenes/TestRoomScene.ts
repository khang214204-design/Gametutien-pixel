import * as Phaser from 'phaser';
import { HERO_LOOKS, type HeroLook } from '../assets.ts';
import type { GameAudio } from '../audio/GameAudio.ts';
import { TILE, view } from '../core/layout.ts';
import { realmName, statsAt } from '../core/cultivation.ts';
import type { Progress, QuestLog } from '../core/QuestLog.ts';
import { nextRoom, reachable, roomFor, roomWithQi } from '../core/route.ts';
import type { SavedHero, SaveSlot } from '../core/save.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import {
  color,
  interactionsOf,
  isCollect,
  isDebt,
  isStory,
  ITEMS,
  OBJECT_TYPES,
  PLAYER,
  QUESTS,
  ROOMS,
  SHOPS,
  START_ROOM,
  tierMark,
  type ColorName,
  type EnemyId,
  type EnemySpawn,
  type Facing,
  type Interaction,
  type ItemId,
  type ObjectType,
  type QuestId,
  type Reward,
  type Room,
  type RoomObject,
  type SfxName,
  type ShopId,
  type Spot,
} from '../data/index.ts';
import { Enemy } from '../entities/Enemy.ts';
import { FACING_VECTOR, Player } from '../entities/Player.ts';
import { Ambience } from '../gfx/ambience.ts';
import { DARK, Darkness, type Lamp } from '../gfx/darkness.ts';
import { playEffect } from '../gfx/effects.ts';
import { groundField } from '../gfx/ground.ts';
import { hasSwordArt } from '../gfx/hero.ts';
import { isOutdoor, LIGHT_SCALE, makeGlow, makeShadow, makeSunlight, SHADOW_ALPHA, shadowPivot } from '../gfx/light.ts';
import { scatterMotes } from '../gfx/motes.ts';
import { OBJECT_FOOT, TILE_INDEX } from '../gfx/placeholders.ts';
import { buildTerrain, plantForest, propPivot } from '../gfx/world.ts';
import type { Controls } from '../input/index.ts';
import { InputState } from '../input/InputState.ts';
import { Curtain } from '../ui/Curtain.ts';
import { PixelText } from '../ui/PixelText.ts';
import { SpeechBubble } from '../ui/SpeechBubble.ts';
import type { HudSource } from './HudScene.ts';
import type { Choice, ChoiceSource } from './ChoiceScene.ts';
import type { SystemSource } from './SystemScene.ts';

interface Prop {
  object: RoomObject;
  type: ObjectType;
  /** Mọi hình và thân va chạm của vật, để xóa cùng lúc. */
  parts: Phaser.GameObjects.GameObject[];
  lamp: Lamp | null;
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

/** Dữ liệu mang theo khi sang phòng khác hoặc chơi tiếp từ bản lưu. */
export interface Arrival {
  at?: Spot;
  /** Chỗ đứng trong bản lưu, tính bằng pixel; dùng thay cho `at` nếu vẫn đứng được. */
  resume?: Pick<SavedHero, 'x' | 'y' | 'facing'>;
  hp?: number;
  qi?: number;
  look?: HeroLook;
  /** Dòng kể trên nền đen trước khi vào phòng. */
  cut?: string;
}

interface Talk {
  /** null là nhân vật tự nói; khi đó phải nghe hết mới đi tiếp được. */
  prop: Prop | null;
  lines: string[];
  line: number;
  /** Gọi khi nghe hết câu cuối. */
  done(): void;
}

/** Độ cao vẽ hiệu ứng so với mặt đất, ngang ngực nhân vật. */
const CHEST = 18;
/** Khoảng cách tới mép gần nhất của vật, để vật to như cửa hang cũng dễ bấm như người. */
const INTERACT_RANGE = 36;
const FX_DEPTH = 8000;
/** Vật nằm sát đất: trên mặt đất và nắng, dưới mọi thứ khác. */
const FLAT_DEPTH = -8.5;
const PICKUP_RANGE = 28;
/** Đồ nảy lên rồi rơi xuống xong mới nhặt được, để kịp nhìn thấy. */
const DROP_MS = 450;
/** Dừng hình rất ngắn khi đòn trúng quái (docs/SO_TAY_THAM_KHAO.md). */
const HIT_STOP_MS = 50;
/** Vật cao hơn mức này sẽ mờ đi khi nhân vật đứng khuất phía sau. */
const TALL = 56;
const NPC_FRAME_MS = 420;
/** Tự lưu cách nhau chừng này, và lưu thêm khi rời trang. */
const AUTOSAVE_MS = 2000;
/** Giữ nút thiền chừng này thì đột phá được. */
const BREAK_MS = 3000;
const WAKE_LINES = [
  'Ui… đầu đau như búa bổ.',
  'Xe tải đâu? Đường phố đâu? Sao toàn là cây thế này?',
  'Bộ đồ này, đôi tay này… không phải của mình.',
];
const FIRST_TIER_LINES = [
  `${PLAYER.name}: Ấm quá. Như có dòng nước chảy khắp người.`,
  'Hệ thống: Đã học Linh Chưởng. Bấm nút Chiêu để tung chưởng.',
  `${PLAYER.name}: Ngủ một giấc đã. Sáng mai tìm đường về làng.`,
];
/** Lúc nhẫn sẵn sàng mở, chỉ nói một lần. */
const RING_LINES = [
  'Chiếc nhẫn trên tay bỗng nóng lên, lóe sáng một cái.',
  'Hệ thống: Cảnh giới đã đủ. Mở nhẫn trong túi đồ của Bảng hệ thống.',
];
const RING_SEEN = 'cut:nhan_nong';
/** Tiếng của từng thế trong chuỗi ba thế đánh. */
const SWING_SFX: readonly SfxName[] = ['swing_1', 'swing_2', 'swing_3'];
const IMPACT_SFX: readonly SfxName[] = ['impact_1', 'impact_2', 'impact_3'];

/** Khi cầm dọc: chiều cao phần trên và phần dưới màn hình bị giao diện che. */
const HUD_TOP = 100;
const PAD_BOTTOM = 210;
/** Vẽ thêm chừng này hàng dưới mép phòng, đủ lấp phần nằm sau cụm nút khi cầm dọc. */
const EXTRA_ROWS = 10;

/** Quầng sáng: bán kính và màu. */
const GLOWS = { sun: [56, 'sun_1'], window: [26, 'sun_1'], aura: [40, 'aura_1'] } as const;

/** Điểm đặt chân trong ô, theo quy ước của assets/sprites/hero_idle.json. */
const footOf = (x: number, y: number) => ({ x: x * TILE + TILE / 2, y: y * TILE + 28 });

/** Điểm chân và chiều cao phần hình của nhân vật phụ trong khung 64x64. */
const NPC_FOOT = { x: 32, y: 52 };
const NPC_HEIGHT = 48;
const HERO_HEIGHT = 52;
/** Lời thoại của vật cao như cửa hang vẫn hiện ngang tầm mắt. */
const TALK_TOP = 60;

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
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private props: Prop[] = [];
  private orbs: Orb[] = [];
  private enemies: Enemy[] = [];
  private drops: Drop[] = [];
  private quests!: QuestLog;
  private freezeMs = 0;
  private bubble!: SpeechBubble;
  private prompt!: Phaser.GameObjects.Image;
  private near: Prop | null = null;
  private questMarks: Phaser.GameObjects.Image[] = [];
  private talk: Talk | null = null;
  private curtain!: Curtain;
  private darkness: Darkness | null = null;
  /** Đang chuyển cảnh: không nhận điều khiển. */
  private busy = false;
  private readonly noInput = new InputState();
  private meditation = { ms: 0, ticks: 0, sparkMs: 0 };
  private qiBar!: { back: Phaser.GameObjects.Rectangle; fill: Phaser.GameObjects.Rectangle };
  private ghostMs = 0;
  private dustMs = 0;
  /** null khi chơi thử bằng ?quest= hoặc ?room=: không đụng tới bản lưu thật. */
  private saveSlot: SaveSlot | null = null;
  private autosaveMs = 0;

  constructor() {
    super('TestRoom');
  }

  create(arrival: Arrival): void {
    this.controls = this.registry.get('controls') as Controls;
    this.audio = this.registry.get('audio') as GameAudio;
    this.quests = this.registry.get('quests') as QuestLog;
    this.controls.state.clear();
    this.controls.pointers.enabled = true;
    this.room = ROOMS[this.registry.get('room') as string] ?? ROOMS[START_ROOM]!;
    void this.audio.playMusic(this.mood.music ?? null);
    this.props = [];
    this.orbs = [];
    this.enemies = [];
    this.drops = [];
    this.freezeMs = 0;
    this.near = null;
    this.talk = null;

    const { light } = this.mood;
    this.ambience = light ? new Ambience(this, light) : null;
    const rows = this.buildTiles();
    this.solids = this.physics.add.staticGroup();
    this.refreshProps();
    this.ambience?.dress(this.room, rows, this.props.map((prop) => prop.base));

    const at = arrival.at ?? this.room.spawn;
    const { resume } = arrival;
    const start = resume && this.canStand(resume) ? resume : { ...footOf(at.x, at.y), facing: at.facing };
    this.player = new Player(this, start.x, start.y, start.facing, PLAYER, statsAt(this.quests.tier), {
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
      onNoSkill: () => this.events.emit('toast', 'Chưa học được chiêu nào'),
      onDefeated: () => this.restart(),
    });
    this.player.hasSkill = this.quests.knows('linh_chuong');
    const { maxHp, maxQi } = this.player.stats;
    this.player.hp = Math.min(maxHp, arrival.hp ?? maxHp);
    this.player.qi = Math.min(maxQi, arrival.qi ?? maxQi);
    if (arrival.look) this.player.setLook(arrival.look);
    this.physics.add.collider(this.player.feet, this.walls);
    this.physics.add.collider(this.player.feet, this.solids);
    (this.room.enemies ?? []).forEach((spot, i) => this.buildEnemy(spot, `${this.room.id}#${i}`));
    for (const image of [this.player.sprite, ...this.enemies.map((enemy) => enemy.sprite)]) this.ambience?.addRim(image);

    this.prompt = this.add.image(0, 0, 'ui-prompt').setDepth(FX_DEPTH + 10).setVisible(false);
    this.questMarks = [];
    this.meditation = { ms: 0, ticks: 0, sparkMs: 0 };
    const bar = (tone: ColorName) => this.add.rectangle(0, 0, 44, 4, color(tone)).setOrigin(0, 0.5).setDepth(FX_DEPTH + 8).setVisible(false);
    this.qiBar = { back: bar('ink_1').setSize(46, 6), fill: bar('aura_2') };
    this.bubble = new SpeechBubble(this);
    this.curtain = new Curtain(this);
    this.addMood();

    this.player.syncSprite();
    this.cameras.main.startFollow(this.player.sprite, true);
    this.frameCamera();
    onViewChanged(this, () => {
      this.frameCamera();
      this.addDarkness();
    });

    // Chạy sau bước vật lý của Phaser nên hình không bị trễ một khung so với thân.
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
    // Điện thoại có thể tắt hẳn trang khi chuyển ứng dụng, nên lưu ngay lúc trang bị ẩn.
    const saveNow = () => this.save();
    this.saveSlot = this.registry.get('save') as SaveSlot | null;
    this.game.events.on(Phaser.Core.Events.HIDDEN, saveNow);
    window.addEventListener('pagehide', saveNow);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, this.afterPhysics, this);
      this.game.events.off(Phaser.Core.Events.HIDDEN, saveNow);
      window.removeEventListener('pagehide', saveNow);
    });
    this.scene.launch('Hud', { source: this.hudSource() });
    this.busy = true;
    if (this.quests.pending('C1-01').includes('he_thong')) this.curtain.wake(() => this.beginStory());
    else this.curtain.open(() => (this.busy = false), arrival.cut);
  }

  /** Tỉnh lại sau cảnh mở đầu: nói vài câu rồi bảng hệ thống tự hiện ra. */
  private beginStory(): void {
    this.busy = false;
    this.say(WAKE_LINES, () => this.openSystem());
  }

  /** Ánh sáng và nhạc của phòng ở thời điểm này trong truyện. */
  private get mood(): Pick<Room, 'light' | 'music'> {
    const { room } = this;
    return room.later && this.quests.has(room.later.after) ? room.later : room;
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
    const frozen = this.busy || (this.talk !== null && this.talk.prop === null);
    this.player.update(dt, frozen || this.player.meditating ? this.noInput : this.controls.state);
    const target = { x: this.player.footX, y: this.player.footY };
    for (const enemy of this.enemies) enemy.update(dt, target, this.player.alive);
    this.updateTrails(dt);
    this.updateOrbs(dt);
    this.updateDrops(dt);
    this.updateInteraction(time);
    this.updateMeditation(dt);
    this.updateProps(time);
    this.autosaveMs += dt;
    if (this.autosaveMs >= AUTOSAVE_MS && !this.busy && !this.talk) this.save();
  }

  private save(): void {
    this.autosaveMs = 0;
    if (!this.saveSlot) return;
    const { player, room } = this;
    // Đang gục thì lưu như đã tỉnh lại, đúng như khi chờ thêm một chút.
    const spot = player.alive ? { x: player.footX, y: player.footY, facing: player.facing } : { ...footOf(room.spawn.x, room.spawn.y), facing: room.spawn.facing };
    const { hp, qi } = player.alive ? player : { hp: player.stats.maxHp, qi: player.stats.maxQi };
    const quests = this.quests.save();
    // Quái đã rơi đồ thì không quay lại, nên đồ còn nằm dưới đất tính luôn là của người chơi.
    for (const { item } of this.drops) quests.bag[item] = (quests.bag[item] ?? 0) + 1;
    if (this.saveSlot.write({ room: room.id, ...spot, hp, qi: Math.floor(qi), look: player.look }, quests)) return;
    this.saveSlot = null;
    this.registry.set('save', null);
    this.events.emit('banner', 'Trình duyệt không cho lưu', 'Đóng trang là mất tiến trình');
  }

  /** Bản đồ có thể đã đổi từ lần lưu trước: chỗ cũ phải trống và đi tới được. */
  private canStand({ x, y }: { x: number; y: number }): boolean {
    const body = Player.bodyAt(x, y);
    const open = reachable(this.room);
    const corners = [[body.left, body.top], [body.right - 1, body.top], [body.left, body.bottom - 1], [body.right - 1, body.bottom - 1]] as const;
    return (
      corners.every(([cx, cy]) => open.has(`${Math.floor(cx / TILE)},${Math.floor(cy / TILE)}`)) &&
      !this.props.some(({ type, base }) => !type.flat && Phaser.Geom.Rectangle.Overlaps(base, body))
    );
  }

  private afterPhysics(): void {
    this.player.syncSprite();
    for (const enemy of this.enemies) enemy.syncSprite();
    this.ambience?.syncRims();
    this.bubble.place();
    const { footX, footY } = this.player;
    const lamps = this.props.flatMap(({ lamp }) => lamp ?? []);
    for (const { x, y } of this.orbs) lamps.push({ x, y: y - CHEST, radius: 70 });
    this.darkness?.update(this.cameras.main, { x: footX, y: footY - CHEST }, lamps);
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
      this.addSunlight(rows.length, (x, y) => (inside('water', x, y) > 0.5 ? 0.35 : 1));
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

    this.addSunlight(rows.length);

    // Bóng đổ ngay dưới chân tường cho thấy tường cao hơn mặt đất.
    const shade = this.add.graphics().setDepth(-9).fillStyle(color('ink_1'), 0.35);
    data.forEach((row, y) => {
      row.forEach((index, x) => {
        if (TILE_INDEX.wallFace.includes(index)) shade.fillRect(x * TILE, (y + 1) * TILE, TILE, 6);
      });
    });
    return rows;
  }

  /** Bóng tối và đốm sáng bay, tùy ánh sáng của phòng. */
  private addMood(): void {
    this.darkness = null;
    this.addDarkness();
    const { light } = this.mood;
    if (light) scatterMotes(this, light, this.room.rows[0]!.length * TILE, this.room.rows.length * TILE, FX_DEPTH - 1);
  }

  private addDarkness(): void {
    this.darkness?.destroy();
    const dark = this.mood.light && DARK[this.mood.light];
    // Tối phủ lên nhân vật và cây, nhưng nằm dưới hiệu ứng và quầng sáng.
    this.darkness = dark ? new Darkness(this, dark, FX_DEPTH - 10) : null;
  }

  private addSunlight(rows: number, strength?: (x: number, y: number) => number): void {
    const { light } = this.mood;
    if (!light || !isOutdoor(light)) return;
    const key = `light-${this.room.id}-${light}`;
    makeSunlight(this.textures, key, light, this.room.rows[0]!.length, rows, strength);
    this.add.image(0, 0, key).setOrigin(0).setScale(LIGHT_SCALE).setDepth(-9);
  }

  private buildEnemy(spot: EnemySpawn, flag: string): void {
    if (this.quests.has(flag)) return;
    const foot = footOf(spot.x, spot.y);
    const enemy = new Enemy(this, foot.x, foot.y, spot.type as EnemyId, {
      onWarn: () => this.audio.play('wolf_warn'),
      onBite: (from, dir) => this.bitePlayer(from, dir),
    });
    this.physics.add.collider(enemy.feet, this.walls);
    enemy.flag = flag;
    enemy.once = spot.once ?? false;
    this.physics.add.collider(enemy.feet, this.solids);
    this.enemies.push(enemy);
  }

  /** Dựng vật vừa xuất hiện, xóa vật đã hết phần theo cốt truyện. */
  private refreshProps(): void {
    const { quests } = this;
    const shown = (o: RoomObject) =>
      (!o.after || quests.has(o.after)) &&
      (!o.until || !quests.has(o.until)) &&
      !interactionsOf(o).some((use) => use.action === 'gather' && quests.has(use.id));
    this.props = this.props.filter((prop) => {
      if (shown(prop.object)) return true;
      for (const part of prop.parts) part.destroy();
      return false;
    });
    for (const object of this.room.objects) {
      if (shown(object) && !this.props.some((prop) => prop.object === object)) this.props.push(this.buildProp(object));
    }
  }

  private buildProp(object: RoomObject): Prop {
    const type = OBJECT_TYPES[object.type]!;
    const foot = footOf(object.x, object.y);
    const image = this.add.sprite(foot.x, foot.y, type.texture, type.frames ? 0 : undefined);
    const parts: Phaser.GameObjects.GameObject[] = [image];
    const pivot =
      propPivot(type.texture) ??
      (type.frames ? { x: NPC_FOOT.x, y: type.foot ?? NPC_FOOT.y } : { x: Math.floor(image.width / 2), y: image.height - OBJECT_FOOT });
    image.setDisplayOrigin(pivot.x, pivot.y).setDepth(type.flat ? FLAT_DEPTH : foot.y);
    const { light } = this.mood;
    if (type.frames) parts.push(this.add.ellipse(foot.x, foot.y, 24, 7, color('ink_0'), SHADOW_ALPHA).setDepth(-8));
    else if (!type.flat && light && isOutdoor(light)) {
      const key = `${type.texture}-shadow`;
      makeShadow(this.textures, type.texture, key, pivot);
      const origin = shadowPivot(pivot);
      parts.push(this.add.image(foot.x, foot.y, key).setDisplayOrigin(origin.x, origin.y).setAlpha(SHADOW_ALPHA).setDepth(-8));
    }
    let lamp: Lamp | null = null;
    // Đèn lồng tắt khi trời đã sáng.
    if (type.glow && !(type.glow === 'sun' && light === 'morning')) {
      lamp = { x: foot.x + (type.glowX ?? 0), y: foot.y - (type.glowHeight ?? 0), radius: type.glow === 'sun' ? 84 : 62 };
      parts.push(this.addGlow(lamp.x, lamp.y, type.glow));
    }
    if (type.frames) this.ambience?.addRim(image);
    else this.ambience?.sway(image, pivot);
    if (light !== 'morning') for (const [x, up] of type.windows ?? []) parts.push(this.addGlow(foot.x + x!, foot.y - up!, 'window'));
    if (type.smoke) this.ambience?.addSmoke(foot.x + type.smoke[0]!, foot.y - type.smoke[1]!);
    const { width, height } = type.body;
    const base = new Phaser.Geom.Rectangle(foot.x - width / 2, foot.y - height + 2, width, height);
    if (!type.flat && width > 0) {
      const zone = this.add.zone(base.centerX, base.centerY, width, height);
      this.solids.add(zone);
      parts.push(zone);
    }
    return { object, type, parts, lamp, image, base, homeX: foot.x, footY: foot.y };
  }

  private addGlow(x: number, y: number, kind: keyof typeof GLOWS): Phaser.GameObjects.Image {
    const key = `fx-glow-${kind}`;
    const [radius, tone] = GLOWS[kind];
    makeGlow(this.textures, key, radius, tone);
    const glow = this.add.image(x, y, key).setBlendMode(Phaser.BlendModes.ADD).setDepth(FX_DEPTH - 1);
    // Lửa đèn chập chờn nhẹ, mỗi đèn một nhịp.
    this.tweens.add({ targets: glow, alpha: 0.78, duration: 900 + ((x * 7) % 400), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return glow;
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
    const { reach, halfWidth } = PLAYER.attack;
    const { damage } = this.player.stats;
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
    if (enemy.once) this.clear(enemy);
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
      const target = this.props.find((p) => !p.type.flat && Phaser.Geom.Rectangle.Overlaps(p.base, area));
      const enemy = this.enemies.find((e) => e.alive && Phaser.Geom.Rectangle.Overlaps(enemyBase(e), area));
      const wall = this.blocksShots(Math.floor(orb.x / TILE), Math.floor(orb.y / TILE));
      if (!target && !enemy && !wall && orb.left > 0) return true;
      if (enemy || target?.type.hittable) this.audio.play('impact_3');
      if (enemy) this.hitEnemy(enemy, this.player.stats.skillDamage, orb.dir);
      if (target?.type.hittable) this.hit(target, this.player.stats.skillDamage);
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

  /** Quái này không xuất hiện lại nữa, kể cả khi quay lại phòng. */
  private clear(enemy: Enemy): void {
    enemy.cleared = true;
    this.quests.setFlag(enemy.flag);
  }

  /** Quái thuộc nhiệm vụ đang làm thì rơi một món và không xuất hiện lại. */
  private dropFor(enemy: Enemy): void {
    const hunt = this.quests.wanted.find(({ dropFrom }) => dropFrom === enemy.type);
    if (!hunt) return;
    const { item, count } = hunt;
    const lying = this.drops.filter((drop) => drop.item === item).length;
    if (this.quests.count(item) + lying >= count) return;
    this.clear(enemy);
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
      this.reportItem(drop.item, drop.x, drop.y - 20);
      drop.image.destroy();
      return false;
    });
  }

  /** Báo vừa gom được một món, và báo thêm khi đã đủ để đem trả. */
  private reportItem(item: ItemId, x: number, y: number): void {
    const { quests } = this;
    this.audio.play('pickup');
    this.floatText(x, y, `+1 ${ITEMS[item].name}`, 'sun_2', 900);
    for (const id of quests.open) {
      const quest = QUESTS[id];
      const tracker = quests.trackerOf(id);
      if (isCollect(quest) && quest.collect.item === item && tracker?.ready) this.events.emit('banner', tracker.title, `Đã đủ. ${tracker.goal}`);
    }
  }

  private gather(use: Extract<Interaction, { action: 'gather' }>, prop: Prop): void {
    const quest = QUESTS[use.quest];
    if (!isCollect(quest) || !this.quests.gather(use.quest, use.id)) return;
    this.reportItem(quest.collect.item, prop.homeX, prop.footY - 20);
    this.refreshProps();
  }

  /** Việc dùng được ngay lúc này của một vật; null nếu chỉ để ngắm. */
  private usable(prop: Prop): Interaction | null {
    const { quests } = this;
    const ready = (i: Interaction) => {
      if (i.action === 'step') return quests.pending(i.quest).includes(i.mark);
      return i.action !== 'gather' || quests.state(i.quest) === 'active';
    };
    return interactionsOf(prop.object).find(ready) ?? null;
  }

  /** Các vật và người cần tới, để treo dấu trên đầu và chấm trên bản đồ nhỏ. */
  private objectives(): { prop: Prop; mark: 'available' | 'ready' }[] {
    const { quests, room } = this;
    const { current } = quests;
    const found: { prop: Prop; mark: 'available' | 'ready' }[] = [];
    let goalRoom: string | null = null;
    if (current && isStory(current.quest)) {
      const [next] = quests.pending(current.id);
      const { tier } = current.quest;
      const toMeditate = tier !== undefined && next === tierMark(tier);
      for (const prop of this.props) {
        const use = this.usable(prop);
        const here =
          use?.action === 'meditate'
            ? toMeditate && quests.hasQiAt(use.spot, use.pool)
            : (use?.action === 'step' || use?.action === 'travel') && use.quest === current.id && quests.pending(current.id).includes(use.mark!);
        if (here) found.push({ prop, mark: 'available' });
      }
      goalRoom = toMeditate ? roomWithQi(room.id, (spot, pool) => quests.hasQiAt(spot, pool)) : roomFor(`${current.id}/${next}`);
    } else {
      for (const prop of this.props) {
        const use = this.usable(prop);
        if (use?.action === 'gather') found.push({ prop, mark: 'available' });
        if (use?.action !== 'quest') continue;
        const state = quests.state(use.quest);
        if (state === 'available' || state === 'ready') found.push({ prop, mark: state });
      }
      const open = current?.id ?? (Object.keys(QUESTS) as QuestId[]).find((id) => quests.state(id) === 'available');
      goalRoom = open ? roomFor(open) : null;
    }
    if (found.length > 0 || goalRoom === null) return found;
    // Việc nằm ở phòng khác thì chỉ lối đi sang đó.
    const next = nextRoom(room.id, goalRoom);
    const exit = this.props.find((prop) => {
      const use = this.usable(prop);
      return use?.action === 'travel' && use.to === next && (!use.needs || quests.has(use.needs));
    });
    return exit ? [{ prop: exit, mark: 'available' }] : [];
  }

  /** Các chỗ cần tới, để chấm trên bản đồ nhỏ. */
  private questTargets(): { x: number; y: number }[] {
    const { wanted } = this.quests;
    const prey = this.enemies.filter((enemy) => enemy.alive && wanted.some(({ dropFrom }) => dropFrom === enemy.type));
    const spots = [...prey.map((enemy) => ({ x: enemy.footX, y: enemy.footY })), ...this.drops];
    // Đang đi săn thì chỉ chấm con mồi và chỗ hái, không chấm lối sang phòng khác.
    const props = this.objectives().filter(({ prop }) => spots.length === 0 || this.usable(prop)?.action !== 'travel');
    return [...spots, ...props.map(({ prop }) => ({ x: prop.homeX, y: prop.footY }))];
  }

  private updateQuestMarks(time: number): void {
    const spots = this.busy ? [] : this.objectives().filter(({ prop }) => prop !== this.near);
    while (this.questMarks.length < spots.length) this.questMarks.push(this.add.image(0, 0, 'ui-quest-available').setDepth(FX_DEPTH + 9));
    this.questMarks.forEach((image, i) => {
      const spot = spots[i];
      image.setVisible(spot !== undefined);
      if (!spot) return;
      const bob = (Math.floor(time / 350) % 2) * 2;
      image.setTexture(`ui-quest-${spot.mark}`).setPosition(spot.prop.homeX, topOf(spot.prop) - 12 + bob);
    });
  }

  /** Nghe hết lời của người giao việc thì nhận hoặc trả nhiệm vụ. */
  private finishQuestTalk(id: QuestId): void {
    if (this.quests.accept(id)) this.announce({ done: [], started: [id] });
    else this.announce(this.quests.turnIn(id));
  }

  /** Nói chuyện với chủ nợ: trả, khất, hoặc để sau. */
  private talkDebt(prop: Prop, id: QuestId): void {
    const quest = QUESTS[id];
    if (!isDebt(quest)) return;
    const { quests } = this;
    const { lines, debt, paidReward, shop } = quest;
    const state = quests.state(id);
    const owing = quests.owed(id) > 0;
    const first = state === 'available';
    const enough = quests.linhThach >= debt;
    const settle = (say: string[], act: () => Progress | null) => () =>
      this.startTalk(prop, say, () => {
        const before = quests.items;
        const { uyTin } = quests;
        const progress = act();
        this.showNewItems(before);
        this.announce(progress);
        if (quests.uyTin > uyTin) this.events.emit('banner', 'Đã trả hết nợ', describeReward(paidReward));
      });
    // Tính lại mỗi lần mở bảng, vì mua hàng xong có thể không còn đủ tiền trả.
    const pay = (): Choice => {
      const choice: Choice = { label: `Trả nợ ${debt} linh thạch`, pick: settle(first ? lines.pay : lines.settle, () => quests.payDebt(id)) };
      if (quests.linhThach < debt) choice.blocked = 'chưa đủ';
      return choice;
    };
    const defer: Choice = { label: 'Xin khất, không tính lãi', pick: settle(lines.defer, () => quests.deferDebt(id)) };
    const later: Choice = { label: 'Để sau', pick: () => {} };
    this.startTalk(prop, owing ? lines.owing : first ? lines.available : state === 'done' ? lines.done : lines.locked, () => {
      if (first) this.choose(`Nợ ${quest.giver}`, [pay(), defer]);
      else if (state === 'done' && shop) this.openShop(shop, () => (owing ? [pay()] : []));
      else if (owing && enough) this.choose(`Nợ ${quest.giver}`, [pay(), later]);
    });
  }

  /** Bảng mua hàng; mua xong thì mở lại để mua tiếp. */
  private openShop(id: ShopId, extra: () => Choice[]): void {
    const { quests } = this;
    const { name, sells } = SHOPS[id];
    const goods = sells.map(({ item, price }): Choice => {
      const choice: Choice = {
        label: `${ITEMS[item].name}: ${price} linh thạch`,
        pick: () => {
          if (!quests.buy(id, item)) return;
          this.audio.play('pickup');
          this.openShop(id, extra);
        },
      };
      if (quests.linhThach < price) choice.blocked = 'chưa đủ';
      return choice;
    });
    this.choose(name, [...extra(), ...goods, { label: 'Thôi, không mua', pick: () => {} }], `Trong túi có ${quests.linhThach} linh thạch`);
  }

  private choose(title: string, choices: Choice[], note?: string): void {
    const close = this.openOverlay();
    const source: ChoiceSource = { title, choices, close, ...(note === undefined ? {} : { note }) };
    this.scene.launch('Choice', { source });
  }

  /** Dừng phòng để mở một bảng lên trên; trả về hàm gọi khi bảng đóng. */
  private openOverlay(): () => void {
    this.controls.pad.reset();
    this.controls.state.clear();
    this.controls.pointers.enabled = false;
    this.audio.play('ui_button');
    this.scene.pause();
    return () => {
      this.audio.play('ui_button');
      this.controls.state.clear();
      this.controls.pointers.enabled = true;
      this.scene.resume();
    };
  }

  /** Làm xong một việc của nhiệm vụ cốt truyện. */
  private finishStep(quest: QuestId, mark: string): void {
    const before = this.quests.items;
    const progress = this.quests.mark(quest, mark);
    if (!progress) return;
    this.showNewItems(before, this.quests.gain(quest, mark).linhThach);
    this.refreshProps();
    this.announce(progress);
    this.checkRing();
  }

  /** Đủ tầng để mở nhẫn thì báo cho người chơi biết. */
  private checkRing(): void {
    if (this.quests.has(RING_SEEN) || !this.quests.pending('C1-10').includes('mo_nhan')) return;
    this.quests.setFlag(RING_SEEN);
    this.say(RING_LINES, () => {});
  }

  /** Hiện chữ cho những món vừa có thêm so với `before`. */
  private showNewItems(before: QuestLog['items'], linhThach = 0): void {
    const news = this.quests.items.flatMap(({ id, count }) => {
      const more = count - (before.find((item) => item.id === id)?.count ?? 0);
      return more > 0 ? [`+${more} ${ITEMS[id].name}`] : [];
    });
    if (linhThach > 0) news.push(`+${linhThach} linh thạch`);
    if (news.length > 0) this.audio.play('pickup');
    // Nhiều món thì xếp chồng lên nhau cho dễ đọc.
    news.forEach((text, i) => this.floatText(this.player.footX, this.player.footY - HERO_HEIGHT - i * 18, text, 'sun_2', 1100 + i * 250));
  }

  /** Báo nhiệm vụ vừa xong và vừa mở. */
  private announce(progress: Progress | null): void {
    if (!progress) return;
    const intro = progress.started.flatMap((id) => {
      const quest = QUESTS[id];
      return (isStory(quest) && quest.intro) || [];
    });
    if (intro.length > 0) this.say(intro, () => this.showProgress(progress));
    else this.showProgress(progress);
  }

  private showProgress(progress: Progress): void {
    for (const id of progress.done) {
      this.audio.play('pickup');
      playEffect(this, 'qi_burst', this.player.footX, this.player.footY - CHEST, FX_DEPTH);
      this.events.emit('banner', `Hoàn thành: ${QUESTS[id].name}`, describeReward(QUESTS[id].reward));
    }
    for (const id of progress.started) {
      if (progress.done.length === 0) this.audio.play('ui_button');
      this.events.emit('banner', 'Nhiệm vụ mới', QUESTS[id].name);
    }
  }

  // --- Thiền và đột phá ---

  private updateMeditation(dt: number): void {
    const { player, quests, near, meditation } = this;
    const use = near && this.usable(near);
    const can = use?.action === 'meditate' && !this.busy && !this.talk && (player.meditating || player.still);
    const { move } = this.controls.state;
    if (!can || !this.controls.state.isHeld('interact') || Math.hypot(move.x, move.y) > 0.4) {
      if (player.meditating && meditation.ms < 700) this.events.emit('toast', 'Giữ nút để thiền');
      player.meditating = false;
      this.meditation = { ms: 0, ticks: 0, sparkMs: 0 };
      this.showQiBar(false);
      return;
    }
    player.meditating = true;
    meditation.ms += dt;
    meditation.sparkMs += dt;
    if (meditation.sparkMs > 90) {
      meditation.sparkMs = 0;
      this.drawInQi();
    }
    this.showQiBar(true);
    if (meditation.ms < (meditation.ticks + 1) * 1000) return;
    meditation.ticks += 1;
    if (meditation.ticks % 2 === 1) playEffect(this, 'qi_circle', player.footX, player.footY, player.footY - 1).setAlpha(0.7);
    const gained = quests.absorb(use.spot, use.perSec, use.pool);
    if (gained > 0) {
      this.audio.play('ui_button');
      this.floatText(player.footX, player.footY - HERO_HEIGHT - 8, `+${gained} linh khí`, 'aura_3', 800);
    }
    if (quests.canBreakThrough && meditation.ms >= BREAK_MS) this.breakThrough();
    else if (gained === 0 && !quests.canBreakThrough && meditation.ticks % 3 === 1) {
      const lack = (quests.nextCost ?? 0) - quests.linhKhi;
      this.events.emit('toast', lack > 0 ? `Linh khí nơi này đã cạn. Còn thiếu ${lack} để đột phá` : 'Linh khí nơi này đã cạn');
    }
  }

  /** Đốm linh khí từ xung quanh bay vào người. */
  private drawInQi(): void {
    const { footX, footY } = this.player;
    const angle = Math.random() * Math.PI * 2;
    const far = 38 + Math.random() * 30;
    const mote = this.add.image(footX + Math.cos(angle) * far, footY - CHEST + Math.sin(angle) * far * 0.7, 'fx-mote');
    mote.setBlendMode(Phaser.BlendModes.ADD).setDepth(FX_DEPTH).setAlpha(0);
    this.tweens.add({ targets: mote, x: footX, y: footY - CHEST, duration: 620, ease: 'Quad.easeIn', onComplete: () => mote.destroy() });
    this.tweens.add({ targets: mote, alpha: 1, duration: 200 });
  }

  /** Thanh linh khí trên đầu, đầy là đủ để đột phá. */
  private showQiBar(visible: boolean): void {
    const { back, fill } = this.qiBar;
    const { nextCost, linhKhi } = this.quests;
    const show = visible && nextCost !== null;
    back.setVisible(show).setPosition(this.player.footX - 23, this.player.footY - HERO_HEIGHT - 12);
    fill.setVisible(show).setPosition(back.x + 1, back.y);
    if (show) fill.setSize(Math.round(44 * Math.min(1, linhKhi / nextCost)), 4);
  }

  private breakThrough(): void {
    const { player, quests } = this;
    const before = player.stats;
    const progress = quests.breakThrough();
    if (!progress) return;
    player.stats = statsAt(quests.tier);
    player.hasSkill = quests.knows('linh_chuong');
    player.refill();
    // Bắt nhả nút rồi giữ lại, để không vô tình thiền tiếp.
    player.meditating = false;
    this.controls.state.clear();
    this.meditation = { ms: 0, ticks: 0, sparkMs: 0 };
    this.showQiBar(false);
    this.audio.play('breakthrough');
    this.cameras.main.flash(500, 196, 245, 223);
    this.cameras.main.shake(260, 0.006);
    playEffect(this, 'qi_circle', player.footX, player.footY, player.footY - 1);
    for (const lift of [0, 16, 32]) playEffect(this, 'qi_burst', player.footX, player.footY - lift, FX_DEPTH);
    this.floatText(player.footX, player.footY - HERO_HEIGHT - 10, realmName(quests.tier), 'aura_3', 1600);
    this.refreshProps();
    const { maxHp, damage } = player.stats;
    const report = () => {
      this.events.emit('banner', `Đột phá: ${realmName(quests.tier)}`, `Máu +${maxHp - before.maxHp} · Sức đánh +${damage - before.damage}`);
      this.announce(progress);
      this.checkRing();
    };
    if (quests.tier === 1) this.say(FIRST_TIER_LINES, report);
    else report();
  }

  // --- Bảng hệ thống ---

  private openSystem(): void {
    if (this.busy || this.talk || !this.player.alive) return;
    const { player, quests } = this;
    const close = this.openOverlay();
    const source: SystemSource = {
      quests,
      stats: player.stats,
      read: () => ({ hp: player.hp, qi: player.qi }),
      use: (item) => {
        const { restoreQi = 0, restoreHp = 0 } = ITEMS[item];
        const { maxQi, maxHp } = player.stats;
        const useful = (restoreQi > 0 && player.qi < maxQi) || (restoreHp > 0 && player.hp < maxHp);
        if (!useful || !quests.takeItem(item)) return false;
        player.qi = Math.min(maxQi, player.qi + restoreQi);
        player.hp = Math.min(maxHp, player.hp + restoreHp);
        this.audio.play('pickup');
        return true;
      },
      close: () => {
        close();
        this.finishStep('C1-01', 'he_thong');
      },
      open: (item) => {
        const { open } = ITEMS[item];
        if (!open) return;
        close();
        playEffect(this, 'qi_burst', player.footX, player.footY - CHEST, FX_DEPTH);
        this.say(open.lines, () => this.finishStep(open.quest, open.mark));
      },
    };
    this.scene.launch('System', { source });
  }

  // --- Tương tác ---

  /** Nhân vật phụ cử động; cây và nhà mờ đi khi che mất người chơi. */
  private updateProps(time: number): void {
    const { footX, footY } = this.player;
    for (const { image, type, footY: base } of this.props) {
      if (type.frames) image.setFrame(Math.floor(time / NPC_FRAME_MS) % type.frames);
      if (image.height < TALL || type.frames || type.flat) continue;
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
    for (const prop of this.busy ? [] : this.props) {
      if (!this.usable(prop)) continue;
      const distance = Phaser.Math.Distance.BetweenPoints(
        { x: footX, y: footY },
        { x: Phaser.Math.Clamp(footX, prop.base.left, prop.base.right), y: Phaser.Math.Clamp(footY, prop.base.top, prop.base.bottom) },
      );
      if (distance <= best) {
        best = distance;
        this.near = prop;
      }
    }
    if (this.talk?.prop && this.talk.prop !== this.near) this.endTalk();
    this.updateQuestMarks(time);

    const { near: prop, talk } = this;
    this.prompt.setVisible(prop !== null && !this.bubble.visible && !this.player.meditating);
    if (prop) this.prompt.setPosition(prop.homeX, topOf(prop) - 6 + (Math.floor(time / 350) % 2));
    if (this.busy || !this.player.alive || !(talk || prop) || !this.controls.state.consume('interact')) return;
    if (talk) this.nextLine();
    else this.interact(prop!, this.usable(prop!)!);
  }

  private interact(prop: Prop, use: Interaction): void {
    switch (use.action) {
      case 'quest':
        if (isDebt(QUESTS[use.quest])) this.talkDebt(prop, use.quest);
        else this.startTalk(prop, this.questLines(use.quest), () => this.finishQuestTalk(use.quest));
        break;
      case 'step':
        this.startTalk(prop, use.lines, () => (use.cut ? this.cutStep(use.quest, use.mark, use.cut) : this.finishStep(use.quest, use.mark)));
        break;
      case 'travel':
        if (use.needs && !this.quests.has(use.needs)) this.startTalk(prop, use.blocked ?? [], () => {});
        else this.travel(use);
        break;
      case 'gather':
        this.gather(use, prop);
        break;
      case 'meditate':
        break;
      default: {
        const { after, lines } = use;
        if (use.action === 'change_look') {
          const next = (HERO_LOOKS.indexOf(this.player.look) + 1) % HERO_LOOKS.length;
          this.player.setLook(HERO_LOOKS[next]!);
          playEffect(this, 'qi_burst', this.player.footX, this.player.footY - CHEST, FX_DEPTH);
        }
        this.startTalk(prop, after && this.quests.state(after.quest) === 'done' ? after.lines : lines, () => {});
      }
    }
  }

  private questLines(id: QuestId): string[] {
    const quest = QUESTS[id];
    if (!isCollect(quest)) return [];
    const state = this.quests.state(id);
    const hint = { locked: '', available: 'nhận việc', ready: 'giao đồ', active: '', done: '' }[state];
    return quest.lines[state].map((line, i, all) => (hint && i === all.length - 1 ? `${line}\n[Tương tác: ${hint}]` : line));
  }

  /** Màn hình tối đi trong lúc làm việc nặng như đào mộ, rồi sáng lại. */
  private cutStep(quest: QuestId, mark: string, text: string): void {
    this.busy = true;
    this.scene.setVisible(false, 'Hud');
    this.curtain.close(() => {
      for (const delay of [200, 750, 1300]) this.time.delayedCall(delay, () => this.audio.play('dig'));
      this.finishStep(quest, mark);
      this.curtain.open(() => {
        this.busy = false;
        this.scene.setVisible(true, 'Hud');
      }, text);
    });
  }

  private travel(way: Extract<Interaction, { action: 'travel' }>): void {
    this.busy = true;
    this.player.meditating = false;
    this.audio.play('dodge');
    // Đồ rơi chưa kịp nhặt thì mang theo luôn, vì quái đã dọn sẽ không rơi lại.
    for (const { item } of this.drops) this.quests.addItem(item);
    this.drops = [];
    const seen = `cut:${this.room.id}>${way.to}`;
    const cut = way.cut !== undefined && !this.quests.has(seen) ? way.cut : undefined;
    this.quests.setFlag(seen);
    if (way.quest && way.mark) this.finishStep(way.quest, way.mark);
    this.scene.setVisible(false, 'Hud');
    this.curtain.close(() => {
      this.registry.set('room', way.to);
      const { hp, qi, look } = this.player;
      this.scene.restart({ at: way.at, hp, qi, look, cut } satisfies Arrival);
    });
  }

  /** Nhân vật tự nói; đứng yên cho tới khi nghe hết. */
  private say(lines: string[], done: () => void): void {
    this.startTalk(null, lines, done);
  }

  private startTalk(prop: Prop | null, lines: string[], done: () => void): void {
    this.talk = { prop, lines, line: -1, done };
    this.nextLine();
  }

  private nextLine(): void {
    const { talk } = this;
    if (!talk) return;
    talk.line += 1;
    const text = talk.lines[talk.line];
    if (text === undefined) {
      this.endTalk();
      talk.done();
      return;
    }
    this.audio.play('dialogue');
    this.events.emit('talk');
    // Câu của nhân vật chính, hoặc lời kể khi xem vật dưới đất, hiện trên đầu nhân vật chính.
    const { prop } = talk;
    const { footX, footY } = this.player;
    if (prop && !prop.type.flat && !text.startsWith(`${PLAYER.name}:`)) this.bubble.show(prop.homeX, topOf(prop) - 2, Math.max(prop.footY, footY) + 4, text);
    else this.bubble.show(footX, footY - HERO_HEIGHT - 4, footY + 4, text);
  }

  private endTalk(): void {
    this.talk = null;
    this.bubble.hide();
  }

  /** Chữ trên nút Tương tác; null khi không có gì để làm. */
  private interactLabel(): string | null {
    if (this.talk) return 'Tiếp';
    const use = this.near && this.usable(this.near);
    if (!use) return null;
    if (use.label) return use.label;
    if (use.action === 'meditate') return 'Thiền';
    return this.near!.type.frames ? 'Nói chuyện' : 'Xem';
  }

  private hudSource(): HudSource {
    const { player, quests, room } = this;
    return {
      room,
      name: PLAYER.name,
      events: this.events,
      isWall: (x, y) => this.isWall(x, y),
      openSystem: () => this.openSystem(),
      read: () => ({
        hp: player.hp,
        maxHp: player.stats.maxHp,
        qi: player.qi,
        maxQi: player.stats.maxQi,
        realm: realmName(quests.tier),
        tileX: player.footX / TILE,
        tileY: player.footY / TILE,
        interact: this.interactLabel(),
        hasSkill: player.hasSkill,
        linhThach: quests.linhThach,
        linhKhi: quests.linhKhi,
        nextCost: quests.nextCost,
        tracker: quests.tracker,
        targets: this.questTargets().map(({ x, y }) => ({ x: x / TILE, y: y / TILE })),
      }),
      cooldown: (action) => player.cooldownRatio(action),
    };
  }
}

/** Đỉnh của vật, nơi đặt dấu và bong bóng thoại. */
function topOf({ type, image, footY }: Prop): number {
  if (type.flat) return footY - 20;
  return footY - (type.frames ? type.height ?? NPC_HEIGHT : Math.min(TALK_TOP, image.height));
}

function describeReward({ linhThach, linhKhi, uyTin, note }: Reward): string {
  return [uyTin && `+${uyTin} uy tín`, linhThach && `+${linhThach} linh thạch`, linhKhi && `+${linhKhi} linh khí`, note].filter(Boolean).join(' · ');
}
