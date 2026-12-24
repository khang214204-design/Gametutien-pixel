import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/GameAudio.ts';
import { enterFullscreen, isTouchDevice } from '../core/fullscreen.ts';
import { view } from '../core/layout.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { HERO, PROP_FRAMES, type PropName } from '../assets.ts';
import { color, PLAYER, type ColorName } from '../data/index.ts';
import { makeTexture } from '../gfx/canvas.ts';
import { heroTexture } from '../gfx/hero.ts';
import { propTexture } from '../gfx/world.ts';
import { PixelText, type FontName } from '../ui/PixelText.ts';

const SAMPLE = `${PLAYER.name} · HP 100/100 · Linh khí · Đột phá`;
/** Kiểu chữ, tên hiển thị, khoảng cách tới dòng sau. */
const FONT_CHECK: [FontName, string, number][] = [
  ['body', 'VT323 cỡ 25', 25],
  ['bodySmall', 'VT323 cỡ 16', 25],
  ['label', 'Tiny5 cỡ 16', 20],
  ['tiny', 'Tiny5 cỡ 8', 36],
];

/** Vật trang trí ở màn tiêu đề: tên, x, độ lệch chân so với đường chân trời; vẽ từ xa đến gần. */
const SCENERY: [PropName, number, number][] = [
  ['bamboo_large', 200, 2], ['bamboo_large', 440, 2], ['pine_large', 20, 4], ['pine_medium', 66, 2],
  ['pine_large', 620, 4], ['pine_medium', 574, 2], ['pine_small', 236, 6], ['pine_small', 404, 6],
  ['village_house_small', 320, 10], ['lantern_post_lit', 222, 22], ['lantern_post_lit', 412, 22],
  ['bush_dark', 40, 24], ['bush_berry', 604, 26],
];

/** Bản cho khung dọc; x tính từ giữa màn hình. */
const SCENERY_PORTRAIT: [PropName, number, number][] = [
  ['pine_large', -150, 0], ['pine_large', 152, 0], ['bamboo_large', -112, 2], ['bamboo_large', 112, 2],
  ['village_house_small', 0, 10], ['pine_small', -160, 70], ['bush_berry', 150, 66], ['bush_dark', 118, 84],
  ['bush_dark', -120, 92],
];

/** Màn hình tiêu đề. */
export class TitleScene extends Phaser.Scene {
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

    const start = new PixelText(this, center, view.h - (view.portrait ? 110 : 44), isTouchDevice() ? 'Chạm để bắt đầu' : 'Nhấn để bắt đầu', {
      font: 'body',
      color: 'sun_3',
      align: 'center',
    });
    this.tweens.add({ targets: start, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: 'Stepped', easeParams: [4] });
    new PixelText(this, center, view.h - 20, 'Bàn phím: WASD đi · J đánh · K né · L chiêu · E tương tác', {
      font: 'tiny',
      color: 'linen_0',
      align: 'center',
    });
    new PixelText(this, view.w - 8, view.h - 8, `v${__APP_VERSION__} · bản thử`, {
      font: 'tiny',
      color: 'ink_3',
      align: 'right',
    });

    let started = false;
    const begin = () => {
      if (started) return;
      started = true;
      // Yêu cầu toàn màn hình phải nằm ngay trong lần chạm này.
      if (isTouchDevice()) void enterFullscreen();
      audio.play('ui_button');
      this.scene.start(this.registry.get('intro') ? 'Intro' : 'TestRoom', {});
    };
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && ['Enter', 'Space', 'KeyJ'].includes(e.code)) begin();
    };
    window.addEventListener('keydown', onKey);
    this.input.once('pointerup', begin);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
    onViewChanged(this, () => {
      if (!started) this.scene.restart();
    });
  }

  /** Trước nhà ở làng lúc chiều, hai nhân vật đứng hai bên. */
  private buildScenery(): void {
    const ground = view.h - (view.portrait ? 230 : 94);
    const sky = { key: `title-sky-${view.w}x${view.h}`, w: Math.ceil(view.w / 2), h: Math.ceil(ground / 2) };
    makeTexture(this.textures, sky.key, sky.w, sky.h, (pen) => {
      const bands: ColorName[] = ['crimson_0', 'crimson_1', 'roof_1', 'roof_2', 'roof_3', 'sun_1', 'sun_2'];
      const step = sky.h / bands.length;
      for (let y = 0; y < sky.h; y++) {
        const band = Math.floor(y / step);
        pen.rect(0, y, sky.w, 1, bands[band]!);
        // Chấm xen kẽ ở nửa dưới mỗi dải để chuyển màu mềm hơn.
        const part = y / step - band;
        const gap = part > 0.75 ? 2 : part > 0.45 ? 4 : 0;
        const next = bands[band + 1];
        if (gap && next) for (let x = (y % 2) * (gap / 2); x < sky.w; x += gap) pen.dot(x, y, next);
      }
    });
    this.add.image(0, 0, sky.key).setOrigin(0).setScale(2);
    this.add.rectangle(0, ground, view.w, view.h - ground, color('grass_1')).setOrigin(0);
    this.add.rectangle(0, ground, view.w, 2, color('grass_3')).setOrigin(0);
    const scenery = view.portrait ? SCENERY_PORTRAIT : SCENERY;
    const left = view.portrait ? Math.round(view.w / 2) : 0;
    for (const [name, x, y] of scenery) {
      const { pivot } = PROP_FRAMES[name];
      this.add.image(left + x, ground + y, propTexture(name)).setDisplayOrigin(pivot.x, pivot.y);
    }
    const { pivot } = HERO;
    const side = view.portrait ? 74 : 150;
    for (const [look, x] of [['male', side], ['female', view.w - side]] as const) {
      this.add.ellipse(x, ground + 32, 72, 14, color('ink_0'), 0.35);
      this.add.image(x, ground + 32, heroTexture(look), 'down').setDisplayOrigin(pivot.x, pivot.y).setScale(2);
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
