import type * as Phaser from 'phaser';
import {
  HERO,
  HERO_LOOKS,
  HERO_WALK,
  heroLayerUrl,
  LAYERED_LOOKS,
  WALKER,
  type HeroLook,
  type LayeredLook,
} from '../assets.ts';
import { FACINGS, type Facing } from '../data/index.ts';
import { makeShadow } from './light.ts';

const WALK_SHEET = 'kiem-khach-walk';
const ACTION_SHEET = 'kiem-khach-actions';

/** Cột bắt đầu và số khung của từng động tác trong sheet; hàng xếp theo FACINGS. */
const ACTIONS = {
  attack_1: [0, 5],
  attack_2: [5, 5],
  attack_3: [10, 6],
  hurt: [20, 4],
  death: [24, 5],
} as const;
const ACTION_COLUMNS = 29;
export type HeroAction = keyof typeof ACTIONS;
export const COMBO: readonly HeroAction[] = ['attack_1', 'attack_2', 'attack_3'];

export const heroTexture = (look: HeroLook): string => `hero-${look}`;
export const heroShadow = (look: HeroLook): string => `hero-${look}-shadow`;
export const heroPivot = (look: HeroLook): { x: number; y: number } =>
  look === 'kiem_khach' ? WALKER.pivot : HERO.pivot;

/** Tên khung hình cho lúc đứng (walkMs = 0) hoặc đang đi. */
export function heroFrame(look: HeroLook, facing: Facing, walkMs: number): string {
  if (walkMs <= 0) return facing;
  const { frameMs, framesPerRow } = look === 'kiem_khach' ? WALKER : HERO_WALK;
  return `${facing}-${Math.floor(walkMs / frameMs) % framesPerRow}`;
}
/** Khung động tác theo tiến độ 0..1; null nếu dáng này chưa có hình cho động tác. */
export function heroActionFrame(look: HeroLook, facing: Facing, action: HeroAction, progress: number): string | null {
  if (look !== 'kiem_khach') return null;
  const frames = ACTIONS[action][1];
  return `${facing}-${action}-${Math.min(frames - 1, Math.floor(progress * frames))}`;
}
/** Dáng đã có hình ra đòn (kèm vệt kiếm), trúng đòn và gục ngã. */
export const hasSwordArt = (look: HeroLook): boolean => look === 'kiem_khach';

export function loadHeroLayers(load: Phaser.Loader.LoaderPlugin): void {
  for (const look of LAYERED_LOOKS) {
    for (const file of HERO.variants[look].layers) load.image(file, heroLayerUrl(file));
    load.image(HERO_WALK.sheets[look], heroLayerUrl(HERO_WALK.sheets[look]));
  }
  load.image(WALK_SHEET, WALKER.url);
  load.image(ACTION_SHEET, WALKER.actionsUrl);
}

/** Dựng texture cho mọi dáng kèm bóng đổ; khung hình đặt tên theo hướng nhìn. */
export function composeHeroes(textures: Phaser.Textures.TextureManager): void {
  for (const look of HERO_LOOKS) {
    if (textures.exists(heroTexture(look))) continue;
    if (look === 'kiem_khach') nameWalkFrames(textures);
    else composeLayers(textures, look);
    makeShadow(textures, heroTexture(look), heroShadow(look), heroPivot(look), standAndWalk);
  }
}

/** Khung ra đòn không đổ bóng, vì vệt kiếm vẽ liền trong hình. */
const standAndWalk = (frame: string): boolean => !Object.keys(ACTIONS).some((action) => frame.includes(action));

/** Hàng đầu là dáng đứng ghép từ các lớp thân, áo, tóc; bốn hàng dưới là hình đi bộ. */
function composeLayers(textures: Phaser.Textures.TextureManager, look: LayeredLook): void {
  const { frameWidth: w, frameHeight: h, frames } = HERO;
  const texture = createCanvas(textures, look, w * HERO_WALK.framesPerRow, h * (1 + FACINGS.length));
  for (const file of HERO.variants[look].layers) {
    texture.getContext().drawImage(sourceImage(textures, file), 0, 0);
  }
  texture.getContext().drawImage(sourceImage(textures, HERO_WALK.sheets[look]), 0, h);
  for (const facing of FACINGS) {
    texture.add(facing, 0, frames[facing] * w, 0, w, h);
    const y = (1 + HERO_WALK.rows[facing]) * h;
    for (let i = 0; i < HERO_WALK.framesPerRow; i++) texture.add(`${facing}-${i}`, 0, i * w, y, w, h);
  }
  texture.refresh();
}

function nameWalkFrames(textures: Phaser.Textures.TextureManager): void {
  const { frameWidth: w, frameHeight: h, framesPerRow, rows, standFrame } = WALKER;
  const actionsTop = h * FACINGS.length;
  const texture = createCanvas(textures, 'kiem_khach', w * ACTION_COLUMNS, actionsTop * 2);
  texture.getContext().drawImage(sourceImage(textures, WALK_SHEET), 0, 0);
  texture.getContext().drawImage(sourceImage(textures, ACTION_SHEET), 0, actionsTop);
  for (const facing of FACINGS) {
    const y = rows[facing] * h;
    texture.add(facing, 0, standFrame * w, y, w, h);
    for (let i = 0; i < framesPerRow; i++) texture.add(`${facing}-${i}`, 0, i * w, y, w, h);
    const actionY = actionsTop + FACINGS.indexOf(facing) * h;
    for (const [action, [start, frames]] of Object.entries(ACTIONS)) {
      for (let i = 0; i < frames; i++) texture.add(`${facing}-${action}-${i}`, 0, (start + i) * w, actionY, w, h);
    }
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
