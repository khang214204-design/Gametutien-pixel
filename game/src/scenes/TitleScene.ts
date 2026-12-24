import * as Phaser from 'phaser';
import { enterFullscreen, isTouchDevice } from '../core/fullscreen.ts';
import { VIEW_H, VIEW_W } from '../core/layout.ts';
import { color, PLAYER } from '../data/index.ts';
import { heroTexture } from '../gfx/hero.ts';
import { PixelText, type FontName } from '../ui/PixelText.ts';

const SAMPLE = `${PLAYER.name} · HP 100/100 · Linh khí · Đột phá`;
/** Kiểu chữ, tên hiển thị, khoảng cách tới dòng sau. */
const FONT_CHECK: [FontName, string, number][] = [
  ['body', 'VT323 cỡ 25', 25],
  ['bodySmall', 'VT323 cỡ 16', 25],
  ['label', 'Tiny5 cỡ 16', 20],
  ['tiny', 'Tiny5 cỡ 8', 36],
];

/** Tiêu đề kiêm bảng thử độ nét của font trên máy thật. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const center = VIEW_W / 2;
    new PixelText(this, center, 68, 'Tu Tiên Pixel', { font: 'title', color: 'sun_2', align: 'center' });
    this.add.image(center - 190, 94, heroTexture('male'), 'down').setDisplayOrigin(24, 45).setScale(2);
    this.add.image(center + 190, 94, heroTexture('female'), 'down').setDisplayOrigin(24, 45).setScale(2);

    this.add.rectangle(24, 100, VIEW_W - 48, 172, color('ink_1')).setOrigin(0).setStrokeStyle(1, color('ink_2'));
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

    const start = new PixelText(this, center, 308, isTouchDevice() ? 'Chạm để bắt đầu' : 'Nhấn để bắt đầu', {
      font: 'body',
      color: 'sun_3',
      align: 'center',
    });
    this.tweens.add({ targets: start, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] });
    new PixelText(this, center, 336, 'Bàn phím: WASD đi · J đánh · K né · L chiêu · E tương tác', {
      font: 'tiny',
      color: 'linen_0',
      align: 'center',
    });
    new PixelText(this, VIEW_W - 8, VIEW_H - 8, `v${__APP_VERSION__} · bản thử`, {
      font: 'tiny',
      color: 'ink_3',
      align: 'right',
    });

    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      window.removeEventListener('keydown', onKey);
      // Yêu cầu toàn màn hình phải nằm ngay trong lần chạm này.
      if (isTouchDevice()) void enterFullscreen();
      this.scene.start('TestRoom');
    };
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && ['Enter', 'Space', 'KeyJ'].includes(e.code)) begin();
    };
    window.addEventListener('keydown', onKey);
    this.input.once('pointerup', begin);
  }
}
