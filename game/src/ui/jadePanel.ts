import type * as Phaser from 'phaser';
import { color } from '../data/index.ts';

/** Bảng ngọc của hệ thống: nền tối, viền linh quang, góc vát có chốt sáng. Khác khung gỗ của đồ vật trong làng. */
export function drawJadePanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number): void {
  g.fillStyle(color('aura_1'), 0.25).fillRect(x - 3, y + 3, w + 6, h - 6).fillRect(x + 3, y - 3, w - 6, h + 6);
  for (const [inset, name] of [[0, 'ink_0'], [1, 'aura_1'], [2, 'aura_0'], [3, 'ink_0']] as const) {
    const cut = 6 - inset;
    g.fillStyle(color(name));
    for (let i = 0; i < cut; i++) {
      const side = x + inset + cut - i;
      g.fillRect(side, y + inset + i, w - (inset + cut - i) * 2, 1).fillRect(side, y + h - inset - 1 - i, w - (inset + cut - i) * 2, 1);
    }
    g.fillRect(x + inset, y + inset + cut, w - inset * 2, h - (inset + cut) * 2);
  }
  g.fillStyle(color('aura_3'));
  for (const px of [x + 7, x + w - 13]) for (const py of [y + 1, y + h - 2]) g.fillRect(px, py, 6, 1);
}

/** Vạch ngăn mảnh, sáng ở giữa. */
export function drawJadeLine(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number): void {
  g.fillStyle(color('aura_0')).fillRect(x, y, w, 1);
  g.fillStyle(color('aura_2')).fillRect(x + Math.round(w * 0.3), y, Math.round(w * 0.4), 1);
}
