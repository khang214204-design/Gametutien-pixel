/** Bóng tối phủ lên phòng, khoét sáng quanh nhân vật và các nguồn sáng. */
import type * as Phaser from 'phaser';
import { view } from '../core/layout.ts';
import { color, type ColorName, type Light } from '../data/index.ts';
import { makeTexture } from './canvas.ts';
import { LIGHT_SCALE } from './light.ts';

interface Dark {
  tone: ColorName;
  alpha: number;
  /** Bán kính vùng nhìn rõ quanh nhân vật, tính bằng pixel gốc. */
  sight: number;
}

export const DARK: Partial<Record<Light, Dark>> = {
  dusk: { tone: 'water_0', alpha: 0.52, sight: 104 },
  cave: { tone: 'ink_0', alpha: 0.8, sight: 128 },
};

export interface Lamp {
  x: number;
  y: number;
  radius: number;
}

const HOLE = 'light-hole';
const HOLE_RADIUS = 32;

/** Vẽ ở 1/4 độ phân giải nên nhẹ máy, và bậc sáng ra đúng kiểu mảng vuông như nắng chiều. */
export class Darkness {
  private readonly dark: Dark;
  private readonly layer: Phaser.GameObjects.RenderTexture;
  private readonly hole: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, dark: Dark, depth: number) {
    this.dark = dark;
    makeTexture(scene.textures, HOLE, HOLE_RADIUS * 2, HOLE_RADIUS * 2, (pen) => {
      const bands = [[1, 0.16], [0.86, 0.32], [0.72, 0.5], [0.58, 0.7], [0.44, 0.88], [0.3, 1]] as const;
      for (let y = 0; y < HOLE_RADIUS * 2; y++) {
        for (let x = 0; x < HOLE_RADIUS * 2; x++) {
          // Lệch bậc theo ô bàn cờ để ranh giới giữa hai bậc bớt gắt.
          const far = Math.hypot(x + 0.5 - HOLE_RADIUS, y + 0.5 - HOLE_RADIUS) / HOLE_RADIUS + ((x + y) % 2) * 0.05;
          const band = bands.findLast(([limit]) => far < limit);
          if (band) pen.dot(x, y, 'sun_3', band[1]);
        }
      }
    });
    const cells = (size: number) => Math.ceil(size / LIGHT_SCALE) + 2;
    this.layer = scene.add.renderTexture(0, 0, cells(view.w), cells(view.h)).setOrigin(0).setScale(LIGHT_SCALE).setDepth(depth);
    this.hole = scene.make.image({ key: HOLE }, false);
  }

  update(camera: Phaser.Cameras.Scene2D.Camera, sight: { x: number; y: number }, lamps: readonly Lamp[]): void {
    const left = Math.floor(camera.worldView.x / LIGHT_SCALE);
    const top = Math.floor(camera.worldView.y / LIGHT_SCALE);
    this.layer.setPosition(left * LIGHT_SCALE, top * LIGHT_SCALE).clear().fill(color(this.dark.tone), this.dark.alpha);
    for (const { x, y, radius } of [{ ...sight, radius: this.dark.sight }, ...lamps]) {
      this.hole.setScale(radius / LIGHT_SCALE / HOLE_RADIUS);
      this.layer.erase(this.hole, Math.round(x / LIGHT_SCALE) - left, Math.round(y / LIGHT_SCALE) - top);
    }
  }

  destroy(): void {
    this.layer.destroy();
    this.hole.destroy();
  }
}
