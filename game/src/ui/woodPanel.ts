import type * as Phaser from 'phaser';
import { color } from '../data/index.ts';

/** Khung gỗ viền sáng, đinh đồng ở bốn góc. */
export function drawPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
  g.fillStyle(color('ink_1')).fillRect(x + 1, y, w - 2, h).fillRect(x, y + 1, w, h - 2);
  g.fillStyle(color('wood_1')).fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle(color('wood_3')).fillRect(x + 1, y + 1, w - 2, 1);
  g.fillStyle(color('ink_1')).fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle(color('brass_2'));
  for (const px of [x + 1, x + w - 4]) for (const py of [y + 1, y + h - 4]) g.fillRect(px, py, 3, 3);
}
