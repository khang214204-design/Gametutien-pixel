import type * as Phaser from 'phaser';
import { HERO, HERO_LOOKS, heroLayerUrl, type HeroLook } from '../assets.ts';
import { FACINGS } from '../data/index.ts';

export const heroTexture = (look: HeroLook): string => `hero-${look}`;

export function loadHeroLayers(load: Phaser.Loader.LoaderPlugin): void {
  for (const look of HERO_LOOKS) {
    for (const file of HERO.variants[look].layers) load.image(file, heroLayerUrl(file));
  }
}

/** Ghép các lớp thân, áo, tóc thành một texture; khung hình đặt tên theo hướng nhìn. */
export function composeHeroes(textures: Phaser.Textures.TextureManager): void {
  const { frameWidth: w, frameHeight: h, frames } = HERO;
  for (const look of HERO_LOOKS) {
    const key = heroTexture(look);
    if (textures.exists(key)) continue;
    const texture = textures.createCanvas(key, w * FACINGS.length, h);
    if (!texture) throw new Error(`Không tạo được texture ${key}`);
    for (const file of HERO.variants[look].layers) {
      if (!textures.exists(file)) throw new Error(`Chưa nạp được hình ${file}`);
      texture.getContext().drawImage(textures.get(file).getSourceImage() as HTMLImageElement, 0, 0);
    }
    for (const facing of FACINGS) texture.add(facing, 0, frames[facing] * w, 0, w, h);
    texture.refresh();
  }
}
