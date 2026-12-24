import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/GameAudio.ts';
import { realmName } from '../core/cultivation.ts';
import { enterFullscreen, isTouchDevice } from '../core/fullscreen.ts';
import { view } from '../core/layout.ts';
import type { SavedGame, SaveSlot } from '../core/save.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { HERO, HERO_LOOKS, PROP_FRAMES } from '../assets.ts';
import { color, PLAYER, ROOMS, type ColorName } from '../data/index.ts';
import { heroTexture } from '../gfx/hero.ts';
import { makeGlow } from '../gfx/light.ts';
import { propTexture } from '../gfx/world.ts';
import { PixelText, type FontName } from '../ui/PixelText.ts';
import type { ChoiceSource } from './ChoiceScene.ts';
import type { Arrival } from './TestRoomScene.ts';

const SAMPLE = `${PLAYER.name} · HP 100/100 · Linh khí · Đột phá`;
/** Kiểu chữ, tên hiển thị, khoảng cách tới dòng sau. */
const FONT_CHECK: [FontName, string, number][] = [
  ['body', 'VT323 cỡ 25', 25],
  ['bodySmall', 'VT323 cỡ 16', 25],
  ['label', 'Tiny5 cỡ 16', 20],
  ['tiny', 'Tiny5 cỡ 8', 36],
];

export const TITLE_TEXTURE = 'title-valley';

/** Mọi tọa độ dưới đây là pixel trong tranh nền 672x378. */
type Point = readonly [x: number, y: number];
interface Framing {
  /** Phóng nguyên lần, để pixel của tranh và nhân vật bằng nhau. */
  scale: number;
  /** Cột của tranh nằm giữa màn hình. */
  centerX: number;
  male: Point;
  female: Point;
}
const FRAMING: Record<'landscape' | 'portrait', Framing> = {
  landscape: { scale: 1, centerX: 320, male: [112, 333], female: [146, 341] },
  portrait: { scale: 2, centerX: 415, male: [396, 356], female: [432, 359] },
};
/** Đèn và lửa linh khí: vị trí, bán kính quầng, màu. */
const LIGHTS: readonly (readonly [...Point, number, ColorName])[] = [
  [507, 314, 26, 'sun_1'], [577, 321, 26, 'sun_1'], [472, 346, 22, 'sun_1'], [562, 345, 22, 'sun_1'],
  [440, 319, 16, 'sun_1'], [404, 317, 14, 'sun_1'], [461, 301, 12, 'sun_1'], [609, 230, 40, 'aura_1'],
];

/** Màn hình tiêu đề. */
export class TitleScene extends Phaser.Scene {
  private started = false;
  /** Đang hỏi có xóa bản lưu không. */
  private asking = false;

  constructor() {
    super('Title');
  }

  create(): void {
    const center = Math.round(view.w / 2);
    const audio = this.registry.get('audio') as GameAudio;
    // Tải nhạc ngay từ đây để vừa chạm là có tiếng.
    void audio.playMusic('village');
    // Bảng thử font chỉ vừa khung ngang.
    const fontCheck = this.registry.get('debug') && !view.portrait;
    if (!fontCheck) this.buildScenery();
    new PixelText(this, center, view.portrait ? Math.round(view.h * 0.24) : 68, 'Tu Tiên Pixel', { font: 'title', color: 'sun_2', align: 'center' });
    if (fontCheck) this.buildFontCheck();

    const saved = (this.registry.get('save') as SaveSlot | null)?.read() ?? null;
    const startY = view.h - (view.portrait ? 14 : 44);
    const start = new PixelText(this, center, startY, `${isTouchDevice() ? 'Chạm' : 'Nhấn'} để ${saved ? 'chơi tiếp' : 'bắt đầu'}`, {
      font: 'body',
      color: 'sun_3',
      align: 'center',
    });
    this.tweens.add({ targets: start, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] });
    if (!isTouchDevice() && !view.portrait) new PixelText(this, center, view.h - 20, 'Bàn phím: WASD đi · J đánh · K né · L chiêu · E tương tác', {
      font: 'tiny',
      color: 'linen_0',
      align: 'center',
    });
    new PixelText(this, view.w - 8, view.h - 8, `v${__APP_VERSION__} · bản thử`, {
      font: 'tiny',
      color: 'ink_3',
      align: 'right',
    });

    this.started = false;
    const begin = () => this.begin(saved);
    // Lớp chạm nằm dưới nút "Chơi lại từ đầu" để bấm nút không bị tính là chơi tiếp.
    this.add.zone(0, 0, view.w, view.h).setOrigin(0).setInteractive().on('pointerup', begin);
    if (saved) {
      const { hero, quests } = saved;
      const summary = `${realmName(quests.tier)} · ${ROOMS[hero.room]!.name}`;
      new PixelText(this, center, startY - 24, summary, { color: 'aura_3', align: 'center' });
      this.buildRestart();
    }
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && ['Enter', 'Space', 'KeyJ'].includes(e.code)) begin();
    };
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
    onViewChanged(this, () => {
      if (!this.started) this.scene.restart();
    });
  }

  /** Vào game: chơi tiếp từ `saved`, hoặc từ đầu nếu là null. */
  private begin(saved: SavedGame | null): void {
    if (this.started || this.asking) return;
    this.started = true;
    // Yêu cầu toàn màn hình phải nằm ngay trong lần chạm này.
    if (isTouchDevice()) void enterFullscreen();
    (this.registry.get('audio') as GameAudio).play('ui_button');
    if (!saved) {
      this.scene.start(this.registry.get('intro') ? 'Intro' : 'TestRoom', {});
      return;
    }
    const { hero, quests } = saved;
    this.registry.set('quests', quests);
    this.registry.set('room', hero.room);
    const { x, y, facing, hp, qi } = hero;
    this.scene.start('TestRoom', { resume: { x, y, facing }, hp, qi, look: HERO_LOOKS.find((look) => look === hero.look) } satisfies Arrival);
  }

  /** Nút xóa bản lưu, hỏi lại trước khi xóa. */
  private buildRestart(): void {
    const label = new PixelText(this, view.w - 14, 26, 'Chơi lại từ đầu', { color: 'linen_2', align: 'right' });
    const source: ChoiceSource = {
      title: 'Xóa tiến trình cũ?',
      choices: [
        { label: 'Không, giữ lại', pick: () => {} },
        {
          label: 'Xóa và chơi lại từ đầu',
          pick: () => {
            (this.registry.get('save') as SaveSlot).clear();
            this.begin(null);
          },
        },
      ],
      close: () => (this.asking = false),
    };
    this.add
      .zone(view.w, 0, label.textWidth + 34, 48)
      .setOrigin(1, 0)
      .setInteractive()
      .on('pointerup', () => {
        if (this.started || this.asking) return;
        this.asking = true;
        this.scene.launch('Choice', { source });
      });
  }

  /** Hai nhân vật quay lưng, nhìn xuống thung lũng lúc chiều. */
  private buildScenery(): void {
    const { scale, centerX, male, female } = FRAMING[view.portrait ? 'portrait' : 'landscape'];
    const picture = this.add.image(0, 0, TITLE_TEXTURE).setOrigin(0).setScale(scale);
    const left = Phaser.Math.Clamp(Math.round(view.w / 2 - centerX * scale), view.w - picture.displayWidth, 0);
    const top = view.h - picture.displayHeight;
    picture.setPosition(left, top);
    // Máy dọc rất cao: phần trời còn thiếu là hình soi gương của mép trên tranh.
    if (top > 0) this.add.image(left, top, TITLE_TEXTURE).setOrigin(0, 1).setFlipY(true).setScale(scale);

    const place = ([x, y]: Point): Point => [left + x * scale, top + y * scale];
    for (const [x, y, radius, name] of LIGHTS) {
      const key = `title-glow-${name}-${radius}`;
      makeGlow(this.textures, key, radius, name);
      const glow = this.add.image(...place([x, y]), key).setScale(scale).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: 0.35, duration: 900 + ((x * 7) % 500), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (!view.portrait) {
      // Bụi cây che mép phải tranh, chỗ khung cắt ngang.
      const bush = PROP_FRAMES.bush_dark;
      this.add.image(view.w - 5, view.h - 21, propTexture('bush_dark')).setDisplayOrigin(bush.pivot.x, bush.pivot.y).setTint(0x6b5a58);
    }
    const { pivot } = HERO;
    for (const [look, at] of [['male', male], ['female', female]] as const) {
      const [x, y] = place(at);
      this.add.ellipse(x, y, 30 * scale, 6 * scale, color('ink_0'), 0.4);
      this.add.image(x, y, heroTexture(look), 'up').setDisplayOrigin(pivot.x, pivot.y).setScale(scale);
    }
  }

  /** Bảng thử độ nét của font trên máy thật, chỉ hiện khi thêm ?debug. */
  private buildFontCheck(): void {
    const center = view.w / 2;
    this.add.rectangle(24, 100, view.w - 48, 172, color('ink_1')).setOrigin(0).setStrokeStyle(1, color('ink_2'));
    new PixelText(this, center, 122, 'Kiểm tra độ nét của chữ', { color: 'aura_2', align: 'center' });
    let y = 150;
    const sample = (font: FontName, name: string, text: string) => {
      new PixelText(this, 36, y - 1, name, { font: 'tiny', color: 'linen_0', outline: null });
      new PixelText(this, 104, y, text, { font, color: 'linen_3', outline: null });
    };
    for (const [font, name, gap] of FONT_CHECK) {
      sample(font, name, SAMPLE);
      y += gap;
    }
    sample('body', 'Dấu chồng', 'Ẫ Ộ Ữ Ỵ Ể ẵ ỡ ợ ỹ ngưỡng nghịch chuyển');
  }
}
