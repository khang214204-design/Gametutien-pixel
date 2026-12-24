/** Hiệu ứng đánh lấy từ assets/fx (sinh bằng tools/art/pixelfx_bake.mjs). */
import type * as Phaser from 'phaser';
import { FX, FX_NAMES, fxUrl, type FxName } from '../assets.ts';

const key = (name: FxName): string => `fx-${name}`;

export function loadEffects(load: Phaser.Loader.LoaderPlugin): void {
  for (const name of FX_NAMES) {
    const { frameWidth, frameHeight } = FX[name];
    load.spritesheet(key(name), fxUrl(name), { frameWidth, frameHeight });
  }
}

export function createEffectAnims(anims: Phaser.Animations.AnimationManager): void {
  for (const name of FX_NAMES) {
    if (anims.exists(key(name))) continue;
    const { frames, fps, loop } = FX[name];
    anims.create({
      key: key(name),
      frames: anims.generateFrameNumbers(key(name), { start: 0, end: frames - 1 }),
      frameRate: fps,
      repeat: loop ? -1 : 0,
    });
  }
}

/** Phát một hiệu ứng tại (x, y). Hiệu ứng không lặp sẽ tự xóa khi chạy hết. */
export function playEffect(
  scene: Phaser.Scene,
  name: FxName,
  x: number,
  y: number,
  depth: number,
): Phaser.GameObjects.Sprite {
  const { pivot, loop } = FX[name];
  const sprite = scene.add.sprite(x, y, key(name)).setDisplayOrigin(pivot.x, pivot.y).setDepth(depth);
  sprite.play(key(name));
  if (!loop) sprite.once('animationcomplete', () => sprite.destroy());
  return sprite;
}
