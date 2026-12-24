/** Cỏ hoa, lá, bướm, chim, nước, khói vẽ bằng code, và hình cây đung đưa theo gió. */
import type * as Phaser from 'phaser';
import { PALETTE, type ColorName } from '../data/index.ts';
import { PixelPen, seeded } from './canvas.ts';

/** Số nấc ngả theo gió mỗi bên; khung giữa là đứng thẳng. */
const LEAN = 4;
export const SWAY_FRAMES = LEAN * 2 + 1;
const SWAY_PAD = 3;

/** Gió trong khoảng -1 đến 1, lan từ trái sang phải thành từng đợt. */
export const windAt = (seconds: number, x: number): number =>
  (Math.sin(seconds * 1.7 - x * 0.013) + Math.sin(seconds * 0.45 - x * 0.004) * 0.6) / 1.6;
export const swayFrame = (wind: number): number => Math.round(wind * LEAN) + LEAN;

const SWAYING = /^(prop-(pine|bamboo|bush)|obj-reeds)/;
export const canSway = (texture: string): boolean => SWAYING.test(texture);
export const swayTexture = (texture: string): string => `${texture}-sway`;

/** Xô ngang từng hàng pixel, càng lên cao càng nhiều; mép phải tán lá bắt nắng. */
export function makeSway(textures: Phaser.Textures.TextureManager, source: string, footY: number): void {
  const key = swayTexture(source);
  if (textures.exists(key)) return;
  const image = textures.get(source).getSourceImage() as HTMLCanvasElement;
  const { height } = image;
  const lit = litEdges(image, footY * 0.65);
  const width = image.width + SWAY_PAD * 2;
  const texture = textures.createCanvas(key, width * SWAY_FRAMES, height);
  if (!texture) throw new Error(`Không tạo được texture ${key}`);
  const ctx = texture.getContext();
  const reach = Math.min(SWAY_PAD, Math.max(1, footY / 28));
  for (let i = 0; i < SWAY_FRAMES; i++) {
    for (let y = 0; y < height; y++) {
      const up = Math.max(0, (footY - y) / footY);
      const shift = Math.round(((i - LEAN) / LEAN) * reach * up ** 1.3);
      ctx.drawImage(lit, 0, y, image.width, 1, i * width + SWAY_PAD + shift, y, image.width, 1);
    }
    texture.add(i, 0, i * width, 0, width, height);
  }
  texture.refresh();
}
export const swayPivot = (pivot: { x: number; y: number }) => ({ x: pivot.x + SWAY_PAD, y: pivot.y });

function litEdges(image: HTMLCanvasElement, below: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = PALETTE.sun_1;
  ctx.globalAlpha = 0.4;
  for (const [x, y] of rightEdges(ctx, 0, 0, image.width, Math.floor(below))) ctx.fillRect(x - 1, y, 2, 1);
  return canvas;
}

/** Các pixel đặc có khoảng trống ngay bên phải, tức mép hứng nắng. */
function* rightEdges(ctx: CanvasRenderingContext2D, left: number, top: number, width: number, height: number): Generator<[number, number]> {
  const { data } = ctx.getImageData(left, top, width, height);
  const solid = (x: number, y: number) => x < width && data[(y * width + x) * 4 + 3]! > 200;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (solid(x, y) && !solid(x + 1, y)) yield [x, y];
}

export const rimTexture = (texture: string): string => `${texture}-rim`;

/** Viền nắng bên phải nhân vật, tách riêng để chỉ bật ở cảnh có nắng. Tên khung giữ như hình gốc. */
export function makeRim(textures: Phaser.Textures.TextureManager, source: string): void {
  const key = rimTexture(source);
  if (textures.exists(key)) return;
  const texture = textures.get(source);
  const image = texture.getSourceImage() as HTMLCanvasElement;
  const rim = textures.createCanvas(key, image.width, image.height);
  if (!rim) throw new Error(`Không tạo được texture ${key}`);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const from = canvas.getContext('2d', { willReadFrequently: true })!;
  from.drawImage(image, 0, 0);
  const to = rim.getContext();
  to.fillStyle = PALETTE.sun_2;
  for (const name of texture.getFrameNames()) {
    const { cutX, cutY, cutWidth, cutHeight } = texture.get(name);
    for (const [x, y] of rightEdges(from, cutX, cutY, cutWidth, cutHeight)) to.fillRect(cutX + x, cutY + y, 1, 1);
    rim.add(name, 0, cutX, cutY, cutWidth, cutHeight);
  }
  rim.refresh();
}

export const NATURE = 'nature';
/** Mọi hình nhỏ nằm chung một texture để máy vẽ một lượt. Chân cây nằm ở giữa cạnh dưới. */
export const CELL = 20;
export const GRASS = ['grass_0', 'grass_1', 'grass_2', 'grass_3'] as const;
export const DRY = ['dry_0', 'dry_1'] as const;
export const FLOWERS = ['flower_0', 'flower_1', 'flower_2', 'flower_3'] as const;
export const LEAVES = ['leaf_0', 'leaf_1', 'leaf_2'] as const;
export const BUTTERFLIES = ['butterfly_0', 'butterfly_1', 'butterfly_2'] as const;
export const RIPPLE_FRAMES = 6;

export function createNature(textures: Phaser.Textures.TextureManager): void {
  if (textures.exists(NATURE)) return;
  const strips: [string, number, (pen: PixelPen, frame: number) => void][] = [
    ...GRASS.map((name, i): [string, number, (pen: PixelPen, f: number) => void] => [
      name, SWAY_FRAMES, (pen, f) => drawTuft(pen, f, i, ['grass_1', 'grass_2', 'grass_3', 'grass_4']),
    ]),
    ...DRY.map((name, i): [string, number, (pen: PixelPen, f: number) => void] => [
      name, SWAY_FRAMES, (pen, f) => drawTuft(pen, f, i + 7, ['earth_1', 'grass_1', 'brass_1', 'grass_3']),
    ]),
    ...(['crimson_3', 'sun_2', 'linen_3', 'aura_3'] as const).map((petal, i): [string, number, (pen: PixelPen, f: number) => void] => [
      FLOWERS[i]!, SWAY_FRAMES, (pen, f) => drawFlowers(pen, f, i, petal),
    ]),
    ...(['danger_2', 'sun_1', 'grass_3'] as const).map((name, i): [string, number, (pen: PixelPen, f: number) => void] => [
      LEAVES[i]!, 2, (pen, f) => (f ? pen.rect(9, 9, 2, 3, name) : pen.rect(8, 10, 4, 2, name).dot(8, 11, 'earth_1')),
    ]),
    ...(['sun_1', 'aura_2', 'crimson_3'] as const).map((name, i): [string, number, (pen: PixelPen, f: number) => void] => [
      BUTTERFLIES[i]!, 2, (pen, f) => {
        if (f) pen.rect(8, 9, 1, 3, name).rect(11, 9, 1, 3, name);
        else pen.rect(6, 8, 3, 2, name).rect(11, 8, 3, 2, name).rect(7, 10, 2, 2, name).rect(11, 10, 2, 2, name);
        pen.rect(9, 9, 2, 3, 'ink_1');
      },
    ]),
    ['bird', 2, (pen, f) => {
      if (f) pen.rect(4, 8, 4, 1, 'ink_1').rect(7, 9, 6, 2, 'ink_1').rect(12, 8, 4, 1, 'ink_1');
      else pen.rect(4, 11, 4, 1, 'ink_1').rect(6, 10, 8, 1, 'ink_1').rect(8, 9, 4, 1, 'ink_1').rect(12, 11, 4, 1, 'ink_1');
    }],
    ['glint', 1, (pen) => pen.rect(6, 10, 8, 1, 'linen_3').rect(9, 9, 3, 1, 'linen_3')],
    ['ripple', RIPPLE_FRAMES, (pen, f) => {
      const rx = 2 + f * 1.5;
      for (let a = 0; a < 32; a++) {
        const angle = (a / 32) * Math.PI * 2;
        pen.ctx.fillStyle = PALETTE.water_3;
        pen.ctx.fillRect(Math.round(10 + Math.cos(angle) * rx), Math.round(10 + Math.sin(angle) * rx * 0.45), 1, 1);
      }
    }],
    ['smoke', 3, (pen, f) => pen.radial(10, 10, 5, (d) => (d < 2.5 + f ? 'linen_1' : undefined))],
    ['mist', 1, (pen) => pen.radial(10, 10, 6, (d) => (d < 5 ? 'linen_3' : undefined))],
    ['mote', 1, (pen) => pen.rect(9, 9, 2, 2, 'sun_3')],
  ];
  const texture = textures.createCanvas(NATURE, CELL * SWAY_FRAMES, CELL * strips.length);
  if (!texture) throw new Error('Không tạo được texture cỏ hoa');
  const ctx = texture.getContext();
  const pen = new PixelPen(ctx);
  strips.forEach(([name, frames, draw], row) => {
    for (let i = 0; i < frames; i++) {
      ctx.setTransform(1, 0, 0, 1, i * CELL, row * CELL);
      draw(pen, i);
      texture.add(`${name}-${i}`, 0, i * CELL, row * CELL, CELL, CELL);
    }
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  texture.refresh();
}

/** Một lá cỏ mọc từ (x, đáy ô), cong theo gió. */
function blade(pen: PixelPen, x: number, tall: number, bend: number, name: ColorName, tip = name): number {
  let at = x;
  for (let k = 0; k < tall; k++) {
    at = x + Math.round(bend * ((k + 1) / tall) ** 1.5);
    pen.dot(at, CELL - 1 - k, k >= tall - 2 ? tip : name);
  }
  return at;
}

function drawTuft(pen: PixelPen, frame: number, seed: number, [dark, mid, light, tip]: [ColorName, ColorName, ColorName, ColorName]): void {
  const random = seeded(100 + seed);
  const wind = ((frame - LEAN) / LEAN) * 2.4;
  const count = 6 + (seed % 3) * 2;
  pen.rect(10 - count / 2, CELL - 1, count, 1, dark);
  for (let i = 0; i < count; i++) {
    const x = Math.round(10 + (i - (count - 1) / 2) * 1.5);
    const spread = (i - (count - 1) / 2) * 0.55;
    const tall = 5 + Math.floor(random() * 6);
    blade(pen, x, tall, spread + wind, i % 3 === 0 ? dark : i % 3 === 1 ? mid : light, i % 2 ? tip : light);
  }
}

function drawFlowers(pen: PixelPen, frame: number, seed: number, petal: ColorName): void {
  const random = seeded(200 + seed);
  const wind = ((frame - LEAN) / LEAN) * 2;
  for (let i = 0; i < 3; i++) {
    const x = 5 + i * 5;
    const tall = 5 + Math.floor(random() * 6);
    const top = blade(pen, x, tall, wind, 'grass_1', 'grass_2');
    const y = CELL - 1 - tall;
    pen.rect(top - 1, y, 3, 1, petal).rect(top, y - 1, 1, 3, petal).dot(top, y, petal === 'sun_2' ? 'brass_1' : 'sun_1');
  }
}
