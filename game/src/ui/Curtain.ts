import type * as Phaser from 'phaser';
import { view } from '../core/layout.ts';
import { color } from '../data/index.ts';
import { PixelText, wrapText } from './PixelText.ts';

const DEPTH = 9500;
/** Đủ phủ mọi cỡ khung, kể cả khi xoay máy giữa chừng. */
const COVER = 1200;
const FADE_MS = 380;

/** Màn đen khi chuyển cảnh, có thể kèm một dòng kể. */
export class Curtain {
  private readonly scene: Phaser.Scene;
  private readonly cover: Phaser.GameObjects.Rectangle;
  private readonly label: PixelText;

  /** Màn đóng sẵn từ đầu; phòng dựng xong thì gọi open() hoặc wake(). */
  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.cover = this.bar(0, COVER);
    this.label = new PixelText(scene, 0, 0, '', { font: 'body', color: 'linen_2', align: 'center' });
    this.label.setScrollFactor(0).setDepth(DEPTH + 1);
  }

  /** Đóng màn rồi gọi `then`. */
  close(then: () => void): void {
    this.fade(this.cover, 1, FADE_MS, then);
  }

  /** Mở màn; có `text` thì hiện dòng kể trên nền đen trước. */
  open(then: () => void, text?: string): void {
    if (!text) {
      this.fade(this.cover, 0, FADE_MS, then);
      return;
    }
    const lines = wrapText(text, 'body', Math.min(420, view.w - 48));
    this.label.setText(lines).setPosition(Math.round(view.w / 2), Math.round(view.h * 0.44)).setAlpha(0);
    this.fade(this.label, 1, 300, () => {
      this.scene.time.delayedCall(1500, () => {
        this.fade(this.label, 0, 300, () => this.fade(this.cover, 0, FADE_MS, then));
      });
    });
  }

  /** Tỉnh dậy: hai mí mắt hé ra, chớp một cái rồi mở hẳn. */
  wake(then: () => void): void {
    this.cover.setAlpha(0);
    const half = Math.ceil(view.h / 2);
    const lids = [this.bar(0, half), this.bar(half, COVER)] as const;
    this.scene.tweens.chain({
      tweens: [
        [half * 0.24, 700, 500], [0, 260, 260], [half * 0.4, 520, 420], [half * 0.12, 180, 60], [half + 8, 800, 0],
      ].map(([gap, duration, hold]) => ({
        targets: lids,
        y: (target: unknown) => (target === lids[0] ? -gap! : half + gap!),
        duration,
        hold,
        ease: 'Sine.easeInOut',
      })),
      onComplete: () => {
        for (const lid of lids) lid.destroy();
        then();
      },
    });
  }

  private bar(y: number, height: number): Phaser.GameObjects.Rectangle {
    return this.scene.add.rectangle(0, y, COVER, height, color('ink_0')).setOrigin(0).setScrollFactor(0).setDepth(DEPTH);
  }

  private fade(targets: Phaser.GameObjects.Rectangle | PixelText, alpha: number, duration: number, then: () => void): void {
    this.scene.tweens.add({ targets, alpha, duration, onComplete: then });
  }
}
