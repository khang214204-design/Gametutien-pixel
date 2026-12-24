import type * as Phaser from 'phaser';
import {
  HERO,
  HERO_LOOKS,
  heroLayerUrl,
  LAYERED_LOOKS,
  WALKER,
  type HeroLook,
  type LayeredLook,
} from '../assets.ts';
import { FACINGS, type Facing } from '../data/index.ts';
import { makeShadow } from './light.ts';

const WALK_SHEET = 'kiem-khach-walk';

export const heroTexture = (look: HeroLook): string => `hero-${look}`;
export const heroShadow = (look: HeroLook): string => `hero-${look}-shadow`;
export const heroPivot = (look: HeroLook): { x: number; y: number } =>
  look === 'kiem_khach' ? WALKER.pivot : HERO.pivot;

/** Tên khung hình cho lúc đứng (walkMs = 0) hoặc đang đi. Dáng chưa có hình đi bộ thì luôn đứng. */
export function heroFrame(look: HeroLook, facing: Facing, walkMs: number): string {
  if (look !== 'kiem_khach' || walkMs <= 0) return facing;
  return `${facing}-${Math.floor(walkMs / WALKER.frameMs) % WALKER.framesPerRow}`;
}
export const hasWalk = (look: HeroLook): boolean => look === 'kiem_khach';

export function loadHeroLayers(load: Phaser.Loader.LoaderPlugin): void {
  for (const look of LAYERED_LOOKS) {
    for (const file of HERO.variants[look].layers) load.image(file, heroLayerUrl(file));
  }
  load.image(WALK_SHEET, WALKER.url);
}

/** Dựng texture cho mọi dáng kèm bóng đổ; khung hình đặt tên theo hướng nhìn. */
export function composeHeroes(textures: Phaser.Textures.TextureManager): void {
  for (const look of HERO_LOOKS) {
    if (textures.exists(heroTexture(look))) continue;
    if (look === 'kiem_khach') nameWalkFrames(textures);
    else composeLayers(textures, look);
    makeShadow(textures, heroTexture(look), heroShadow(look), heroPivot(look));
  }
}

/** Ghép các lớp thân, áo, tóc thành một texture. */
function composeLayers(textures: Phaser.Textures.TextureManager, look: LayeredLook): void {
  const { frameWidth: w, frameHeight: h, frames } = HERO;
  const texture = createCanvas(textures, look, w * FACINGS.length, h);
  for (const file of HERO.variants[look].layers) {
    texture.getContext().drawImage(sourceImage(textures, file), 0, 0);
  }
  for (const facing of FACINGS) texture.add(facing, 0, frames[facing] * w, 0, w, h);
  texture.refresh();
}

function nameWalkFrames(textures: Phaser.Textures.TextureManager): void {
  const { frameWidth: w, frameHeight: h, framesPerRow, rows, standFrame } = WALKER;
  const texture = createCanvas(textures, 'kiem_khach', w * framesPerRow, h * FACINGS.length);
  texture.getContext().drawImage(sourceImage(textures, WALK_SHEET), 0, 0);
  for (const facing of FACINGS) {
    const y = rows[facing] * h;
    texture.add(facing, 0, standFrame * w, y, w, h);
    for (let i = 0; i < framesPerRow; i++) texture.add(`${facing}-${i}`, 0, i * w, y, w, h);
  }
  texture.refresh();
}

function createCanvas(
  textures: Phaser.Textures.TextureManager,
  look: HeroLook,
  width: number,
  height: number,
): Phaser.Textures.CanvasTexture {
  const texture = textures.createCanvas(heroTexture(look), width, height);
  if (!texture) throw new Error(`Không tạo được texture ${heroTexture(look)}`);
  return texture;
}

function sourceImage(textures: Phaser.Textures.TextureManager, key: string): HTMLImageElement {
  if (!textures.exists(key)) throw new Error(`Chưa nạp được hình ${key}`);
  return textures.get(key).getSourceImage() as HTMLImageElement;
}
