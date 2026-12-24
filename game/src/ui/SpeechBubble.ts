import type * as Phaser from 'phaser';
import { view as frame } from '../core/layout.ts';
import { color } from '../data/index.ts';
import { PixelText, wrapText } from './PixelText.ts';

const PAD_X = 10;
const PAD_Y = 6;
/** Cầm ngang, bong bóng cao tới đây thì phải nằm giữa thanh máu và bản đồ nhỏ. */
const HUD = { bottom: 104, left: 168, right: 504 };

/** Bong bóng thoại trên đầu vật hoặc người nói; tự nép vào trong khung hình. */
export class SpeechBubble {
  private readonly scene: Phaser.Scene;
  private readonly box: Phaser.GameObjects.Graphics;
  private readonly text: PixelText;
  private readonly tip = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.box = scene.add.graphics().setDepth(9000).setVisible(false);
    this.text = new PixelText(scene, 0, 0, '', { font: 'body', color: 'ink_1', outline: null });
    this.text.setDepth(9001).setVisible(false);
  }

  get visible(): boolean {
    return this.box.visible;
  }

  show(tipX: number, tipY: number, content: string): void {
    this.tip.x = Math.round(tipX);
    this.tip.y = Math.round(tipY);
    this.text.setText(wrapText(content, 'body', 280));
    this.box.setVisible(true);
    this.text.setVisible(true);
    this.place();
  }

  hide(): void {
    this.box.setVisible(false);
    this.text.setVisible(false);
  }

  place(): void {
    if (!this.visible) return;
    const view = this.scene.cameras.main.worldView;
    const w = this.text.textWidth + PAD_X * 2;
    const h = this.text.textHeight + PAD_Y * 2;
    const top = Math.max(this.tip.y - h - 7, view.top + 6);
    const squeezed = !frame.portrait && top - view.top < HUD.bottom;
    const min = view.left + (squeezed ? HUD.left : 6);
    const max = (squeezed ? view.left + HUD.right : view.right - 6) - w;
    const left = clamp(this.tip.x - Math.floor(w / 2), min, max);
    const tipX = clamp(this.tip.x, left + 8, left + w - 8);

    const g = this.box.clear();
    g.fillStyle(color('ink_1')).fillRect(left + 1, top, w - 2, h).fillRect(left, top + 1, w, h - 2);
    for (let i = 0; i < 6; i++) g.fillRect(tipX - 6 + i, top + h - 1 + i, 12 - i * 2, 1);
    g.fillStyle(color('linen_2')).fillRect(left + 2, top + 2, w - 4, h - 4);
    for (let i = 0; i < 4; i++) g.fillRect(tipX - 4 + i, top + h - 2 + i, 8 - i * 2, 1);
    g.fillStyle(color('linen_3')).fillRect(left + 2, top + 2, w - 4, 1);
    this.text.setPosition(left + PAD_X, top + PAD_Y + 18);
  }
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
