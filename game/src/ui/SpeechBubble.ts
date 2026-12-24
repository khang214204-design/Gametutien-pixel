import type * as Phaser from 'phaser';
import { view as frame } from '../core/layout.ts';
import { color } from '../data/index.ts';
import { PixelText, wrapText } from './PixelText.ts';

const PAD_X = 10;
const PAD_Y = 6;
/** Cầm ngang: chừa hàng tên và nút trên cùng, rồi né thanh máu, bản đồ nhỏ và bảng nhiệm vụ. */
const HUD = { top: 34, bottom: 104, left: 168, right: 504, trackerBottom: 156, trackerLeft: 404 };
/** Cầm dọc: thông tin trải hết bề ngang ở phía trên, không lách hai bên được. */
const HUD_PORTRAIT_BOTTOM = 160;

/** Bong bóng thoại trên đầu vật hoặc người nói; tự né thông tin trên màn hình, hết chỗ thì xuống dưới chân. */
export class SpeechBubble {
  private readonly scene: Phaser.Scene;
  private readonly box: Phaser.GameObjects.Graphics;
  private readonly text: PixelText;
  private readonly tip = { x: 0, y: 0, below: 0 };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.box = scene.add.graphics().setDepth(9000).setVisible(false);
    this.text = new PixelText(scene, 0, 0, '', { font: 'body', color: 'ink_1', outline: null });
    this.text.setDepth(9001).setVisible(false);
  }

  get visible(): boolean {
    return this.box.visible;
  }

  /** `tipY` là đỉnh đầu người nói, `belowY` là chỗ dưới chân. */
  show(tipX: number, tipY: number, belowY: number, content: string): void {
    this.tip.x = Math.round(tipX);
    this.tip.y = Math.round(tipY);
    this.tip.below = Math.round(belowY);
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
    const above = this.tip.y - h - 7;
    const under = frame.portrait && above < view.top + HUD_PORTRAIT_BOTTOM;
    const top = under ? this.tip.below + 7 : Math.max(above, view.top + (frame.portrait ? 6 : HUD.top));
    const y = top - view.top;
    const besideHud = !frame.portrait && y < HUD.bottom;
    const besideTracker = !frame.portrait && y < HUD.trackerBottom && y + h > HUD.bottom;
    const min = view.left + (besideHud ? HUD.left : 6);
    const max = (besideTracker ? view.left + HUD.trackerLeft : besideHud ? view.left + HUD.right : view.right - 6) - w;
    const left = clamp(this.tip.x - Math.floor(w / 2), min, max);
    const tipX = clamp(this.tip.x, left + 8, left + w - 8);

    const g = this.box.clear();
    g.fillStyle(color('ink_1')).fillRect(left + 1, top, w - 2, h).fillRect(left, top + 1, w, h - 2);
    for (let i = 0; i < 6; i++) g.fillRect(tipX - 6 + i, under ? top - i : top + h - 1 + i, 12 - i * 2, 1);
    g.fillStyle(color('linen_2')).fillRect(left + 2, top + 2, w - 4, h - 4);
    g.fillStyle(color('linen_3')).fillRect(left + 2, top + 2, w - 4, 1);
    g.fillStyle(color(under ? 'linen_3' : 'linen_2'));
    for (let i = 0; i < 4; i++) g.fillRect(tipX - 4 + i, under ? top + 1 - i : top + h - 2 + i, 8 - i * 2, 1);
    this.text.setPosition(left + PAD_X, top + PAD_Y + 18);
  }
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));
