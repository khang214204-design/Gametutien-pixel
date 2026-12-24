/** Ánh sáng cảnh: nắng sớm, nắng chiều theo mảng, bóng đổ dài, quầng đèn. Nắng chiếu từ góc phải trên. */
import type * as Phaser from 'phaser';
import { TILE } from '../core/layout.ts';
import { PALETTE, type ColorName, type Light } from '../data/index.ts';
import { makeTexture, seeded } from './canvas.ts';

/** Mỗi pixel chiều cao đẩy bóng sang trái và xuống dưới chừng này pixel. */
const SHADOW_X = -0.9;
const SHADOW_Y = 0.32;
export const SHADOW_ALPHA = 0.34;
/** Một điểm sáng trên mặt đất rộng mấy pixel gốc. */
const LIGHT_CELL = 4;

/**
 * Tạo texture bóng đổ cho từng khung của `source`: ép bẹt hình rồi xô nghiêng quanh điểm chân.
 * Tên khung giữ nguyên, điểm chân nằm ở shadowPivot().
 */
export function makeShadow(
  textures: Phaser.Textures.TextureManager,
  source: string,
  target: string,
  pivot: { x: number; y: number },
  keep: (frame: string) => boolean = () => true,
): void {
  if (textures.exists(target)) return;
  const texture = textures.get(source);
  const image = texture.getSourceImage() as HTMLCanvasElement;
  const names = texture.getFrameNames().filter(keep);
  const frames = names.length > 0 ? names.map((name) => texture.get(name)) : [texture.get()];
  const first = frames[0]!;
  const reach = shadowReach(pivot.y);
  const width = first.cutWidth + reach.x;
  const height = reach.y + 1;
  // Xếp nhiều hàng vì máy cũ không nhận texture rộng quá 4096 px.
  const columns = Math.min(frames.length, Math.floor(2048 / width));
  const shadow = textures.createCanvas(target, width * columns, height * Math.ceil(frames.length / columns));
  if (!shadow) throw new Error(`Không tạo được texture ${target}`);
  const from = image.getContext('2d', { willReadFrequently: true })!;
  const to = shadow.getContext();
  to.fillStyle = PALETTE.ink_0;
  frames.forEach((frame, i) => {
    const left = (i % columns) * width;
    const top = Math.floor(i / columns) * height;
    const { data } = from.getImageData(frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight);
    for (let y = 0; y < pivot.y; y++) {
      const tall = pivot.y - y;
      for (let x = 0; x < frame.cutWidth; x++) {
        // Bỏ qua bóng chân mờ có sẵn trong hình gốc.
        if (data[(y * frame.cutWidth + x) * 4 + 3]! < 200) continue;
        to.fillRect(left + reach.x + x + Math.round(tall * SHADOW_X), top + Math.floor(tall * SHADOW_Y), 1, 1);
      }
    }
    if (names.length > 0) shadow.add(names[i]!, 0, left, top, width, height);
  });
  shadow.refresh();
}

const shadowReach = (tall: number) => ({ x: Math.ceil(tall * -SHADOW_X), y: Math.ceil(tall * SHADOW_Y) });

export const shadowPivot = (pivot: { x: number; y: number }) => ({ x: pivot.x + shadowReach(pivot.y).x, y: 0 });

type Outdoor = 'morning' | 'sunset' | 'dusk';
/** Ngoài trời thì có mảng nắng và bóng đổ. */
export const isOutdoor = (light: Light): light is Outdoor => light !== 'cave';

/** Ngưỡng nhiễu, màu, độ đậm; từ chỗ râm nhất đến chỗ nắng nhất. */
type Steps = readonly (readonly [number, ColorName, number])[];
const SUNSET: Steps = [
  [0.3, 'crimson_0', 0.42], [0.4, 'crimson_0', 0.32], [0.48, 'crimson_1', 0.22],
  [0.56, 'sun_0', 0.2], [0.66, 'sun_1', 0.26], [2, 'sun_1', 0.4],
];
const MORNING: Steps = [
  [0.3, 'water_0', 0.36], [0.4, 'water_0', 0.26], [0.48, 'water_1', 0.16],
  [0.56, 'sun_2', 0.07], [0.66, 'sun_2', 0.17], [2, 'sun_2', 0.29],
];

/** Nắng xiên phủ lên mặt đất: mảng vàng ở chỗ có nắng, sẫm lạnh ở chỗ râm, chuyển theo bậc. `strength`: độ đậm riêng từng chỗ. */
export function makeSunlight(
  textures: Phaser.Textures.TextureManager,
  key: string,
  light: Outdoor,
  cols: number,
  rows: number,
  strength: (x: number, y: number) => number = () => 1,
): void {
  const width = (cols * TILE) / LIGHT_CELL;
  const height = (rows * TILE) / LIGHT_CELL;
  const noise = smoothNoise(23);
  const steps = light === 'morning' ? MORNING : SUNSET;
  makeTexture(textures, key, width, height, (pen) => {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Kéo dài mảng sáng theo hướng nắng.
        const along = (x - y * 2.2) / 46;
        const across = (x * 0.45 + y) / 20;
        const value = noise(along, across) * 0.75 + noise(along * 2.3 + 9, across * 2.3 + 4) * 0.25;
        const [, name, alpha] = steps.find(([limit]) => value < limit)!;
        pen.dot(x, y, name, alpha * strength((x + 0.5) * LIGHT_CELL, (y + 0.5) * LIGHT_CELL));
      }
    }
  });
}
export const LIGHT_SCALE = LIGHT_CELL;

/** Quầng đèn chia bậc, vẽ bằng chế độ cộng màu. */
export function makeGlow(textures: Phaser.Textures.TextureManager, key: string, radius: number, name: ColorName = 'sun_1'): void {
  makeTexture(textures, key, radius * 2, radius * 2, (pen) => {
    for (const [part, alpha] of [[1, 0.06], [0.72, 0.07], [0.46, 0.1], [0.24, 0.18]] as const) {
      pen.radial(radius, radius, radius, (d) => (d < radius * part ? name : undefined), alpha);
    }
  });
}

/** Nhiễu mượt trong khoảng 0 đến 1, cố định theo hạt giống. */
export function smoothNoise(seed: number): (x: number, y: number) => number {
  const size = 64;
  const random = seeded(seed);
  const grid = Array.from({ length: size * size }, random);
  const at = (x: number, y: number) => grid[(y & (size - 1)) * size + (x & (size - 1))]!;
  const ease = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const u = ease(x - x0);
    const v = ease(y - y0);
    const top = at(x0, y0) * (1 - u) + at(x0 + 1, y0) * u;
    const bottom = at(x0, y0 + 1) * (1 - u) + at(x0 + 1, y0 + 1) * u;
    return top * (1 - v) + bottom * v;
  };
}
