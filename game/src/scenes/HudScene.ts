import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/GameAudio.ts';
import type { Tracker } from '../core/QuestLog.ts';
import { canFullscreen, toggleFullscreen } from '../core/fullscreen.ts';
import { view } from '../core/layout.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { color, type ColorName, type Room } from '../data/index.ts';
import { makeTexture, type PixelPen } from '../gfx/canvas.ts';
import { buttonTexture } from '../gfx/placeholders.ts';
import type { Action } from '../input/InputState.ts';
import type { PadButton } from '../input/VirtualPad.ts';
import type { Controls } from '../input/index.ts';
import { PixelText, wrapText, type Align } from '../ui/PixelText.ts';

export interface HudSource {
  room: Room;
  name: string;
  /** Phát 'toast' kèm chuỗi để báo ngắn, 'banner' kèm tiêu đề và nội dung khi nhiệm vụ có chuyển biến, 'talk' khi hiện một câu thoại. */
  events: Phaser.Events.EventEmitter;
  isWall(x: number, y: number): boolean;
  openSystem(): void;
  read(): {
    hp: number;
    maxHp: number;
    qi: number;
    maxQi: number;
    realm: string;
    tileX: number;
    tileY: number;
    /** Chữ trên nút Tương tác; null khi không có gì ở gần. */
    interact: string | null;
    hasSkill: boolean;
    linhThach: number;
    linhKhi: number;
    /** Linh khí cần để lên tầng kế. */
    nextCost: number | null;
    /** Nhiệm vụ đang làm; null thì ẩn khung nhắc việc. */
    tracker: Tracker | null;
    /** Chỗ cần tới trên bản đồ nhỏ, tính bằng ô. */
    targets: { x: number; y: number }[];
  };
  cooldown(action: Action): number;
}

interface Bar {
  fill: Phaser.GameObjects.Rectangle;
  text: PixelText;
}

/** Khung gỗ hai dòng chữ. */
interface Panel {
  box: Phaser.GameObjects.Graphics;
  title: PixelText;
  detail: PixelText;
}

const BAR_WIDTH = 150;
const BAR_HEIGHT = 16;
/** Mỗi ô bản đồ chiếm mấy pixel trên bản đồ nhỏ. */
const MAP_CELL = 3;
const MAP_COLORS: Record<string, ColorName> = {
  dirt: 'earth_2',
  water: 'water_2',
  fall: 'water_3',
  cliff: 'stone_2',
  stairs: 'stone_4',
  forest: 'grass_0',
  needles: 'earth_1',
  bridge: 'wood_3',
  meadow: 'grass_3',
  cave_wall: 'ink_2',
  cave_floor: 'stone_2',
};
/** Khung trong sheet biểu tượng của từng nút; nút không có thì chỉ ghi chữ. */
const ICONS: Partial<Record<Action, number>> = { attack: 0, dodge: 1, skill: 2 };

/** Lớp giao diện nằm trên phòng chơi: máu, linh lực, bản đồ nhỏ, cần ảo, nút. */
export class HudScene extends Phaser.Scene {
  private controls!: Controls;
  private audio!: GameAudio;
  private source!: HudSource;
  private hp!: Bar;
  private qi!: Bar;
  private dot!: Phaser.GameObjects.Rectangle;
  private mapLeft = 0;
  private readonly mapTop = 10;
  private stickBase!: Phaser.GameObjects.Image;
  private stickKnob!: Phaser.GameObjects.Image;
  private buttons: { data: PadButton; image: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image }[] = [];
  private linhThach!: PixelText;
  private linhKhi!: PixelText;
  private tracker!: Panel & { shown: string };
  private banner!: Panel;
  /** Các báo tin chờ tới lượt; báo tin đầu là cái đang hiện. */
  private news: { heading: string; text: string }[] = [];
  private realm!: PixelText;
  private interactWords!: PixelText;
  private skillLock!: Phaser.GameObjects.Image;
  private targets: Phaser.GameObjects.Rectangle[] = [];
  private toast!: PixelText;
  private debugText: PixelText | null = null;

  constructor() {
    super('Hud');
  }

  create(data: { source: HudSource }): void {
    this.controls = this.registry.get('controls') as Controls;
    this.audio = this.registry.get('audio') as GameAudio;
    this.source = data.source;
    this.buildStatus();
    this.buildMinimap();
    this.buildPad();
    this.targets = [];
    this.tracker = { ...this.buildPanel('left'), shown: '' };
    this.banner = this.buildPanel('center');
    this.news = [];

    this.toast = new PixelText(this, view.w / 2, view.portrait ? 236 : 118, '', { font: 'body', color: 'danger_3', align: 'center' });
    this.toast.setAlpha(0);
    const showToast = (message: string) => {
      this.tweens.killTweensOf(this.toast);
      this.toast.setText(wrapText(message, 'body', view.w - 24)).setAlpha(1);
      this.tweens.add({ targets: this.toast, alpha: 0, delay: 900, duration: 300 });
    };
    this.source.events.on('toast', showToast);
    const showBanner = (heading: string, text: string) => {
      this.news.push({ heading, text });
      if (this.news.length === 1) this.showNews();
    };
    // Thoại hiện lên thì cất khung ngay để không che chữ.
    const hideBanner = () => {
      this.news = [];
      this.hideBanner(0);
    };
    this.source.events.on('banner', showBanner);
    this.source.events.on('talk', hideBanner);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.source.events.off('toast', showToast);
      this.source.events.off('banner', showBanner);
      this.source.events.off('talk', hideBanner);
    });

    this.debugText = this.registry.get('debug')
      ? new PixelText(this, 8, view.portrait ? 260 : 116, '', { font: 'tiny', color: 'linen_3' })
      : null;
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && e.code === 'KeyI' && this.scene.isVisible()) this.source.openSystem();
    };
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
    onViewChanged(this, () => this.scene.restart(data));
  }

  override update(time: number): void {
    const now = this.source.read();
    setBar(this.hp, now.hp, now.maxHp);
    setBar(this.qi, now.qi, now.maxQi);
    this.realm.setText(now.realm);
    this.dot.setPosition(
      this.mapLeft + Math.floor(now.tileX * MAP_CELL) - 1,
      this.mapTop + Math.floor(now.tileY * MAP_CELL) - 2,
    );
    this.dot.setVisible(Math.floor(time / 300) % 4 !== 3);

    this.linhThach.setText(String(now.linhThach));
    this.linhKhi.setText(now.nextCost === null ? String(now.linhKhi) : `${now.linhKhi}/${now.nextCost}`);
    this.updateTracker(now.tracker);
    this.updateTargets(time, now.targets);

    const { stick } = this.controls.pad;
    this.stickBase.setPosition(Math.round(stick.x), Math.round(stick.y)).setAlpha(stick.active ? 0.9 : 0.55);
    this.stickKnob
      .setPosition(Math.round(stick.x + stick.dx), Math.round(stick.y + stick.dy))
      .setAlpha(stick.active ? 1 : 0.65);

    for (const { data, image, shade } of this.buttons) {
      image.setTexture(buttonTexture(data.action, this.controls.state.isHeld(data.action)));
      const dim = (data.action === 'interact' && now.interact === null) || (data.action === 'skill' && !now.hasSkill);
      image.setAlpha(dim ? 0.4 : 0.85);
      const left = this.source.cooldown(data.action);
      const size = data.radius * 2;
      const height = Math.ceil(size * left);
      shade.setVisible(height > 0).setCrop(0, size - height, size, height);
    }
    this.interactWords.setText(twoLines(now.interact ?? 'Tương tác'));
    this.interactWords.y = this.interactWords.getData('middle') + (this.interactWords.textHeight > 20 ? -2 : 6);
    this.skillLock.setVisible(!now.hasSkill);
    this.debugText?.setText(this.describeInput());
  }

  private describeInput(): string {
    const { state, pad } = this.controls;
    const { x, y } = state.move;
    const held = pad.layout.buttons.filter((b) => state.isHeld(b.action)).map((b) => b.label);
    const mode = this.game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas';
    return `FPS ${Math.round(this.game.loop.actualFps)} · ${mode}\nĐi ${x.toFixed(2)} ${y.toFixed(2)}\nGiữ: ${held.join(', ') || 'không'}`;
  }

  private buildStatus(): void {
    const name = new PixelText(this, 10, 24, this.source.name, { font: 'body', color: 'sun_3' });
    // Cầm dọc không đủ chỗ cạnh bản đồ nhỏ nên cảnh giới xuống dòng dưới, chữ nhỏ hơn.
    this.realm = view.portrait
      ? new PixelText(this, 10, 42, '', { color: 'aura_3' })
      : new PixelText(this, 10 + name.textWidth + 10, 24, '', { font: 'body', color: 'aura_3' });
    const top = view.portrait ? 50 : 33;
    this.hp = this.buildBar(top, 'Máu', 'danger_0', 'danger_1');
    this.qi = this.buildBar(top + 20, 'Linh lực', 'aura_0', 'aura_1');
    this.linhThach = this.buildCounter(10, top + 41, 0);
    this.linhKhi = this.buildCounter(74, top + 41, 1);
  }

  /** Biểu tượng vật phẩm kèm số lượng. */
  private buildCounter(x: number, y: number, icon: number): PixelText {
    this.add.image(x, y, 'item-icons', icon).setOrigin(0);
    return new PixelText(this, x + 20, y + 13, '', { color: 'linen_3' });
  }

  private buildPanel(align: Align): Panel {
    const box = this.add.graphics();
    const title = new PixelText(this, 0, 0, '', { color: 'sun_2', outline: null, align });
    const detail = new PixelText(this, 0, 0, '', { color: 'linen_3', outline: null, align });
    return { box, title, detail };
  }

  /** Khung nhắc việc: cầm dọc nằm dưới thanh máu, cầm ngang nằm dưới bản đồ nhỏ. */
  private updateTracker(now: Tracker | null): void {
    const { box, title, detail, shown } = this.tracker;
    const text = now ? `${now.title}\n${now.goal}` : '';
    if (text === shown) return;
    this.tracker.shown = text;
    box.clear();
    title.setText(now?.title ?? '');
    detail.setText(now?.goal ?? '').setColor(now?.ready ? 'aura_3' : 'linen_3');
    if (!now) return;
    const width = Math.max(title.textWidth, detail.textWidth) + 16;
    const left = view.portrait ? 8 : view.w - width - 8;
    const top = view.portrait ? 114 : 108;
    drawPanel(box, left, top, width, 44);
    title.setPosition(left + 8, top + 18);
    detail.setPosition(left + 8, top + 36);
  }

  private updateTargets(time: number, spots: { x: number; y: number }[]): void {
    while (this.targets.length < spots.length) {
      this.targets.push(this.add.rectangle(0, 0, 4, 4, color('sun_2')).setOrigin(0).setStrokeStyle(1, color('ink_1')));
    }
    this.targets.forEach((mark, i) => {
      const spot = spots[i];
      mark.setVisible(spot !== undefined && Math.floor(time / 250) % 3 !== 2);
      if (spot) mark.setPosition(this.mapLeft + Math.floor(spot.x * MAP_CELL) - 1, this.mapTop + Math.floor(spot.y * MAP_CELL) - 2);
    });
  }

  /** Báo nhận, đủ đồ, hoàn thành nhiệm vụ: hiện vài giây rồi mờ đi. */
  private showNews(): void {
    const [now] = this.news;
    if (!now) return;
    const { box, title, detail } = this.banner;
    title.setText(now.heading);
    detail.setText(wrapText(now.text, 'label', view.w - 56));
    const width = Math.max(title.textWidth, detail.textWidth) + 32;
    const center = Math.round(view.w / 2);
    const top = view.portrait ? 166 : 42;
    drawPanel(box.clear(), center - Math.round(width / 2), top, width, 28 + detail.textHeight);
    title.setPosition(center, top + 20);
    detail.setPosition(center, top + 39);
    for (const part of [box, title, detail]) part.setAlpha(1);
    this.hideBanner(this.news.length > 1 ? 1900 : 2600, () => {
      this.news.shift();
      this.showNews();
    });
  }

  private hideBanner(delay: number, then?: () => void): void {
    const parts = Object.values(this.banner);
    this.tweens.killTweensOf(parts);
    this.tweens.add({ targets: parts, alpha: 0, delay, duration: delay > 0 ? 400 : 80, onComplete: () => then?.() });
  }

  private buildBar(y: number, label: string, back: ColorName, front: ColorName): Bar {
    const x = 10;
    this.add.rectangle(x - 2, y - 1, BAR_WIDTH + 4, BAR_HEIGHT + 2, color('ink_1')).setOrigin(0);
    this.add.rectangle(x, y + 1, BAR_WIDTH, BAR_HEIGHT - 2, color(back)).setOrigin(0);
    const fill = this.add.rectangle(x, y + 1, BAR_WIDTH, BAR_HEIGHT - 2, color(front)).setOrigin(0);
    new PixelText(this, x + 5, y + 13, label, { color: 'linen_3' });
    const text = new PixelText(this, x + BAR_WIDTH - 4, y + 13, '', { color: 'linen_3', align: 'right' });
    return { fill, text };
  }

  private buildMinimap(): void {
    const { room } = this.source;
    const cols = room.rows[0]!.length;
    const width = cols * MAP_CELL;
    const height = room.rows.length * MAP_CELL;
    this.mapLeft = view.w - width - 10;
    const key = `minimap-${room.id}`;
    makeTexture(this.textures, key, width + 4, height + 4, (pen) => {
      pen.rect(0, 0, width + 4, height + 4, 'ink_1').rect(1, 1, width + 2, height + 2, 'brass_1');
      room.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          const tile = room.legend[ch]!.tile;
          const name = this.source.isWall(x, y) && !(tile in MAP_COLORS) ? 'stone_1' : MAP_COLORS[tile] ?? 'grass_2';
          pen.rect(2 + x * MAP_CELL, 2 + y * MAP_CELL, MAP_CELL, MAP_CELL, name);
        });
      });
      for (const o of room.objects) {
        const name = o.interact ? 'sun_2' : 'stone_0';
        pen.rect(2 + o.x * MAP_CELL, 2 + o.y * MAP_CELL, MAP_CELL, MAP_CELL, name);
      }
    });
    this.add.image(this.mapLeft - 2, this.mapTop - 2, key).setOrigin(0).setAlpha(0.9);
    this.dot = this.add.rectangle(0, 0, 4, 4, color('danger_4')).setOrigin(0).setStrokeStyle(1, color('danger_1'));
    new PixelText(this, this.mapLeft + width, this.mapTop + height + 18, room.name, { color: 'sun_3', align: 'right' });
    let left = this.mapLeft - 34;
    if (canFullscreen()) {
      makeCornerTexture(this.textures, 'ui-fullscreen', drawFullscreen);
      this.buildCornerButton(left, this.mapTop - 2, 'ui-fullscreen', () => {
        this.audio.play('ui_button');
        void toggleFullscreen();
      });
      left -= 30;
    }
    this.buildSoundButton(left, this.mapTop - 2);
    left -= 30;
    makeCornerTexture(this.textures, 'ui-system', drawSystem);
    this.buildCornerButton(left, this.mapTop - 2, 'ui-system', () => this.source.openSystem());
  }

  private buildSoundButton(x: number, y: number): void {
    const key = () => (this.audio.muted ? 'ui-sound-off' : 'ui-sound-on');
    makeCornerTexture(this.textures, 'ui-sound-on', drawSoundOn);
    makeCornerTexture(this.textures, 'ui-sound-off', drawSoundOff);
    const button = this.buildCornerButton(x, y, key(), () => {
      this.audio.toggleMuted();
      this.audio.play('ui_button');
      button.setTexture(key());
    });
  }

  /** Nút vuông nhỏ cạnh bản đồ; vùng chạm rộng hơn hình để dễ bấm. */
  private buildCornerButton(x: number, y: number, key: string, onTap: () => void): Phaser.GameObjects.Image {
    return this.add
      .image(x, y, key)
      .setOrigin(0)
      .setInteractive(new Phaser.Geom.Rectangle(-3, -8, 30, 44), Phaser.Geom.Rectangle.Contains)
      .on('pointerup', onTap);
  }

  private buildPad(): void {
    const { home, buttons } = this.controls.pad.layout;
    this.stickBase = this.add.image(home.x, home.y, 'ui-stick-base');
    this.stickKnob = this.add.image(home.x, home.y, 'ui-stick-knob');
    this.buttons = buttons.map((data) => {
      const image = this.add.image(data.x, data.y, buttonTexture(data.action, false));
      const shade = this.add.image(data.x, data.y, `ui-cooldown-${data.action}`).setAlpha(0.6).setVisible(false);
      if (data.action === 'interact') {
        this.interactWords = new PixelText(this, data.x, data.y, '', { color: 'sun_3', align: 'center' }).setData('middle', data.y);
        return { data, image, shade };
      }
      const words = data.radius > 30 ? [data.label] : data.label.split(' ');
      const icon = ICONS[data.action];
      if (icon !== undefined) {
        const big = data.radius > 30;
        this.add.image(data.x, data.y - (big ? 8 : 7), 'action-icons', icon).setScale(big ? 2 : 1);
      }
      words.forEach((word, i) => {
        const y = data.y + (icon === undefined ? 6 : data.radius > 30 ? 26 : 18) + Math.round((i - (words.length - 1) / 2) * 15);
        new PixelText(this, data.x, y, word, { color: 'sun_3', align: 'center' });
      });
      if (data.action === 'skill') {
        makeTexture(this.textures, 'ui-lock', 12, 14, drawLock);
        this.skillLock = this.add.image(data.x + 15, data.y - 15, 'ui-lock');
      }
      return { data, image, shade };
    });
  }
}

/** Khung gỗ viền sáng, đinh đồng ở bốn góc. */
function drawPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
  g.fillStyle(color('ink_1')).fillRect(x + 1, y, w - 2, h).fillRect(x, y + 1, w, h - 2);
  g.fillStyle(color('wood_1')).fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(color('wood_3')).fillRect(x + 1, y + 1, w - 2, 1);
  g.fillStyle(color('ink_1')).fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle(color('brass_2'));
  for (const px of [x + 1, x + w - 4]) for (const py of [y + 1, y + h - 4]) g.fillRect(px, py, 3, 3);
}

function makeCornerTexture(textures: Phaser.Textures.TextureManager, key: string, draw: (pen: PixelPen) => void): void {
  makeTexture(textures, key, 24, 24, (pen) => {
    pen.rect(0, 0, 24, 24, 'ink_1').rect(1, 1, 22, 22, 'wood_1');
    draw(pen);
  });
}

/** Viên ngọc của hệ thống. */
function drawSystem(pen: PixelPen): void {
  for (let i = 0; i < 7; i++) pen.rect(11 - i, 5 + i, 2 + i * 2, 1, 'aura_2').rect(5 + i, 12 + i, 14 - i * 2, 1, 'aura_1');
  pen.rect(9, 8, 2, 4, 'aura_3').dot(11, 7, 'aura_3');
}

function drawLock(pen: PixelPen): void {
  pen.rect(2, 0, 8, 8, 'ink_1').rect(0, 5, 12, 9, 'ink_1').rect(3, 1, 6, 5, 'stone_4').rect(5, 3, 2, 3, 'ink_1');
  pen.rect(1, 6, 10, 7, 'brass_2').rect(1, 6, 10, 1, 'brass_3').rect(5, 8, 2, 3, 'ink_1');
}

/** Chia nhãn nút thành hai dòng cho vừa nút tròn. */
function twoLines(label: string): string {
  const words = label.split(' ');
  return words.length < 2 ? label : [words.slice(0, -1).join(' '), words.at(-1)].join('\n');
}

function drawFullscreen(pen: PixelPen): void {
  for (const [cx, cy, sx, sy] of [[5, 5, 1, 1], [18, 5, -1, 1], [5, 18, 1, -1], [18, 18, -1, -1]] as const) {
    for (let i = 0; i < 5; i++) pen.dot(cx + i * sx, cy, 'sun_2').dot(cx, cy + i * sy, 'sun_2');
  }
}

function drawSpeaker(pen: PixelPen, tone: ColorName): void {
  pen.rect(4, 9, 3, 6, tone);
  for (let i = 0; i < 4; i++) pen.rect(7 + i, 8 - i, 1, 8 + i * 2, tone);
}

function drawSoundOn(pen: PixelPen): void {
  drawSpeaker(pen, 'sun_2');
  pen.rect(13, 10, 1, 4, 'sun_2').dot(13, 9, 'sun_2').dot(13, 14, 'sun_2');
  pen.rect(17, 8, 1, 8, 'sun_2').dot(16, 7, 'sun_2').dot(16, 16, 'sun_2').dot(15, 6, 'sun_2').dot(15, 17, 'sun_2');
}

function drawSoundOff(pen: PixelPen): void {
  drawSpeaker(pen, 'linen_0');
  for (let i = 0; i < 6; i++) pen.rect(13 + i, 9 + i, 1, 2, 'danger_3').rect(18 - i, 9 + i, 1, 2, 'danger_3');
}

function setBar(bar: Bar, value: number, max: number): void {
  const shown = Math.floor(value);
  bar.text.setText(`${shown}/${max}`);
  bar.fill.setSize(Math.round((BAR_WIDTH * value) / max), BAR_HEIGHT - 2);
}
