/** Đốm sáng bay lơ lửng: đom đóm trong rừng, bụi linh khí trong hang. */
import * as Phaser from 'phaser';
import type { Light } from '../data/index.ts';
import { seeded } from './canvas.ts';

const KIND: Partial<Record<Light, { texture: string; perArea: number }>> = {
  dusk: { texture: 'fx-firefly', perArea: 1 / 26000 },
  cave: { texture: 'fx-mote', perArea: 1 / 22000 },
};

export function scatterMotes(scene: Phaser.Scene, light: Light, width: number, height: number, depth: number): void {
  const kind = KIND[light];
  if (!kind) return;
  const random = seeded(51);
  for (let i = 0; i < width * height * kind.perArea; i++) {
    const x = random() * width;
    const y = random() * height;
    const mote = scene.add.image(x, y, kind.texture).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth).setAlpha(0);
    scene.tweens.add({ targets: mote, x: x + (random() - 0.5) * 70, y: y - 12 - random() * 34, duration: 4200 + random() * 4000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: mote, alpha: 0.9, duration: 900 + random() * 900, delay: random() * 3000, hold: 300, yoyo: true, repeat: -1, repeatDelay: random() * 1600 });
  }
}
