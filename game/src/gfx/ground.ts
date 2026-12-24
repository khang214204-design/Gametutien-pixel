/**
 * Mặt đất vẽ liền thành một tấm: mép đường, bờ nước, chân vách uốn tự nhiên thay vì thẳng theo ô.
 * Ô nào cản đường vẫn do JSON của phòng quyết định, hình chỉ lệch mép ô vài pixel.
 */
import type * as Phaser from 'phaser';
import { TERRAIN } from '../assets.ts';
import { TILE } from '../core/layout.ts';
import { PALETTE, type ColorName, type Room } from '../data/index.ts';
import { seeded } from './canvas.ts';
import { smoothNoise } from './light.ts';

const SUB = TERRAIN.tileSize;

/** Vẽ từ dưới lên. `joins`: các ô được coi là liền một khối; `rough`: mép lồi lõm nhiều hay ít. */
const LAYERS = {
  meadow: { joins: ['meadow'], rough: 0.9 },
  needles: { joins: ['needles', 'stairs'], rough: 0.8 },
  forest: { joins: ['forest'], rough: 0.5 },
  dirt: { joins: ['dirt', 'bridge', 'stairs'], rough: 0.5 },
  cliff: { joins: ['cliff', 'stairs', 'fall'], rough: 0.34 },
  water: { joins: ['water', 'bridge', 'fall'], rough: 0.3 },
} as const;
type Layer = keyof typeof LAYERS;
const ORDER = Object.keys(LAYERS) as Layer[];

/** Màu dạng số của ImageData (ABGR trên máy little-endian). */
const pack = (r: number, g: number, b: number) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const INK = Object.fromEntries(
  Object.entries(PALETTE).map(([name, hex]) => {
    const value = Number.parseInt(hex.slice(1), 16);
    return [name, pack(value >> 16, (value >> 8) & 255, value & 255)];
  }),
) as Record<ColorName, number>;
const darken = (c: number, k: number) => pack((c & 255) * k, ((c >> 8) & 255) * k, ((c >> 16) & 255) * k);

const ROCK: readonly ColorName[] = ['stone_0', 'stone_1', 'stone_2', 'stone_3', 'stone_4'];

/** Tra ở điểm (x, y) của phòng có loại đất nào, với mép đã uốn lượn. */
export function groundField(room: Room) {
  const wobble = smoothNoise(41);
  const fine = smoothNoise(59);
  const kinds = room.rows.map((row) => [...row].map((ch) => room.legend[ch]!.tile));
  const clamp = (v: number, max: number) => (v < 0 ? 0 : v > max ? max : v);
  /** Ngoài bản đồ thì lấy ô gần nhất. */
  const kindAt = (x: number, y: number) => kinds[clamp(y, kinds.length - 1)]![clamp(x, kinds[0]!.length - 1)]!;

  /** Lớn hơn 0.5 là nằm trong khối: nội suy giữa tâm các ô rồi cộng nhiễu cho mép uốn lượn. */
  const inside = (layer: Layer, x: number, y: number): number => {
    const { joins, rough } = LAYERS[layer];
    const gx = x / TILE - 0.5;
    const gy = y / TILE - 0.5;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const u = gx - x0;
    const v = gy - y0;
    const has = (cx: number, cy: number) => ((joins as readonly string[]).includes(kindAt(cx, cy)) ? 1 : 0);
    const field =
      (has(x0, y0) * (1 - u) + has(x0 + 1, y0) * u) * (1 - v) + (has(x0, y0 + 1) * (1 - u) + has(x0 + 1, y0 + 1) * u) * v;
    if (field === 0 || field === 1) return field;
    return field + ((wobble(x / 15, y / 15) - 0.5) * 0.7 + (fine(x / 4, y / 4) - 0.5) * 0.3) * rough;
  };
  return { kindAt, inside, wobble, fine };
}

export function paintGround(textures: Phaser.Textures.TextureManager, key: string, room: Room): void {
  if (textures.exists(key)) return;
  const cols = room.rows[0]!.length;
  const rows = room.rows.length;
  const width = cols * TILE;
  const height = rows * TILE;
  const texture = textures.createCanvas(key, width, height);
  if (!texture) throw new Error(`Không tạo được mặt đất của ${room.id}`);
  const ctx = texture.getContext();
  const image = ctx.createImageData(width, height);
  const out = new Uint32Array(image.data.buffer);

  const { kindAt, inside, wobble, fine } = groundField(room);
  const tiles = tileReader(textures);
  const rock = rockReader();

  const paint: Record<Layer, (x: number, y: number) => number> = {
    meadow: (x, y) => tiles('meadow', x, y),
    needles: (x, y) => tiles('needles', x, y),
    forest: (x, y) => tiles('forest', x, y),
    dirt: (x, y) => {
      if (inside('dirt', x, y - 2) <= 0.5) return INK.earth_0;
      if (inside('dirt', x, y + 1) <= 0.5) return INK.earth_4;
      if (inside('dirt', x - 1, y) <= 0.5 || inside('dirt', x + 1, y) <= 0.5) return INK.earth_1;
      const worn = inside('dirt', x, y) * 0.55 + wobble(x / 26 + 7, y / 18 + 3) * 0.45;
      const grain = fine(x / 2.6, y / 1.7);
      // Giữa đường bị giẫm nhiều nên lốm đốm sáng hơn, rải ít đá vụn.
      if (grain > 0.95) return INK.stone_3;
      return worn > 0.66 && grain > 1.18 - worn * 0.9 ? INK.earth_3 : tiles('dirt', x, y);
    },
    water: (x, y) => {
      const bank = 5 + fine(x / 5, 2) * 3;
      const falling = kindAt(Math.floor(x / TILE), Math.floor(y / TILE)) === 'fall';
      if (falling) {
        const streak = fine(x / 2, y / 22);
        return streak > 0.66 ? INK.linen_2 : streak > 0.45 ? INK.water_3 : INK.water_2;
      }
      if (inside('water', x, y - 2) <= 0.5) return INK.earth_0;
      if (inside('water', x, y - bank) <= 0.5) return fine(x / 3, y / 2) > 0.6 ? INK.earth_2 : INK.earth_1;
      if (inside('water', x, y - bank - 2) <= 0.5) return INK.water_0;
      if (inside('water', x - 2, y) <= 0.5 || inside('water', x + 2, y) <= 0.5) return INK.earth_1;
      if (inside('water', x, y + 2) <= 0.5) return INK.water_3;
      const depth = inside('water', x, y) + (fine(x / 6, y / 3) - 0.5) * 0.2;
      if (depth < 0.66) return INK.water_2;
      return tiles('water', x, y);
    },
    cliff: (x, y) => {
      const lip = 4 + fine(x / 3, 5) * 6;
      const above = inside('cliff', x, y - lip);
      if (above <= 0.5) {
        // Cỏ rủ xuống mép vách.
        if (inside('cliff', x, y - lip - 1) > 0.5) return INK.grass_0;
        return fine(x / 2, y / 2) > 0.55 ? INK.grass_3 : INK.grass_2;
      }
      if (inside('cliff', x, y - lip - 3) <= 0.5) return INK.stone_0;
      if (inside('cliff', x, y + 1) <= 0.5) return INK.ink_1;
      const moss = wobble(x / 17 + 11, y / 13 + 5);
      const tone = rock(x, y);
      if (moss > 0.7 && tone > 1) return tone > 2 ? INK.grass_2 : INK.grass_1;
      const low = inside('cliff', x, y + 9) <= 0.5 ? 1 : 0;
      return INK[ROCK[Math.max(0, tone - low)]!]!;
    },
  };

  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      const near = new Set<string>();
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near.add(kindAt(cx + i, cy + j));
      const layers = ORDER.filter((layer) => LAYERS[layer].joins.some((kind) => near.has(kind))).reverse();
      const shaded = near.has('cliff');
      const stairs = kindAt(cx, cy) === 'stairs';
      for (let y = cy * TILE; y < (cy + 1) * TILE; y++) {
        for (let x = cx * TILE; x < (cx + 1) * TILE; x++) {
          let color = 0;
          if (stairs) color = stairColor(kindAt, cx, x, y, fine(x / 3, y / 2));
          else {
            const layer = layers.find((name) => inside(name, x, y) > 0.5);
            color = layer ? paint[layer](x, y) : tiles('grass', x, y);
            // Vách đổ bóng xuống chân.
            if (shaded && layer !== 'cliff' && inside('cliff', x + 3, y - 8) > 0.5) color = darken(color, 0.62);
          }
          out[y * width + x] = color;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  texture.refresh();
}

/** Bậc đá: mỗi bậc cao 8 px, mặt bậc sáng, thành bậc tối, hai bên có đá viền. */
function stairColor(kindAt: (x: number, y: number) => string, cx: number, x: number, y: number, grain: number): number {
  const fromLeft = kindAt(cx - 1, Math.floor(y / TILE)) === 'stairs' ? 99 : x - cx * TILE;
  const fromRight = kindAt(cx + 1, Math.floor(y / TILE)) === 'stairs' ? 99 : (cx + 1) * TILE - 1 - x;
  const side = Math.min(fromLeft, fromRight);
  const step = y % 8;
  if (side < 1) return INK.ink_1;
  if (side < 6) return step === 7 ? INK.stone_0 : side < 2 ? INK.stone_4 : grain > 0.5 ? INK.stone_3 : INK.stone_2;
  if (side < 7) return INK.stone_0;
  if (step === 0) return INK.linen_0;
  if (step < 5) return grain > 0.72 ? INK.stone_4 : grain < 0.2 ? INK.grass_1 : INK.stone_3;
  return step === 7 ? INK.stone_0 : INK.stone_1;
}

/** Đọc màu từ bộ gạch; ô có nhiều mẫu thì chọn ngẫu nhiên theo vị trí. */
function tileReader(textures: Phaser.Textures.TextureManager): (kind: 'grass' | 'meadow' | 'needles' | 'forest' | 'dirt' | 'water', x: number, y: number) => number {
  const sheet = textures.get('terrain').getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sheet, 0, 0);
  const data = new Uint32Array(ctx.getImageData(0, 0, sheet.width, sheet.height).data.buffer);
  const perRow = sheet.width / SUB;
  const random = seeded(31);
  const dice = Array.from({ length: 1024 }, random);
  const { tiles } = TERRAIN;
  const variants = {
    grass: tiles.grass,
    meadow: tiles.meadow,
    needles: tiles.needles,
    forest: [tiles.forest.center],
    dirt: [tiles.dirt.center],
    water: [tiles.water.center],
  };
  return (kind, x, y) => {
    const list = variants[kind];
    const tx = Math.floor(x / SUB);
    const ty = Math.floor(y / SUB);
    const tile = list[Math.floor(dice[(tx * 7 + ty * 131) & 1023]! * list.length)]!;
    const left = (tile % perRow) * SUB + (x % SUB);
    const top = Math.floor(tile / perRow) * SUB + (y % SUB);
    return data[top * sheet.width + left]!;
  };
}

/** Đá xếp từng phiến đứng: trả về bậc sáng 0 đến 4. Nắng từ bên phải nên mép phải phiến sáng hơn. */
function rockReader(): (x: number, y: number) => number {
  const W = 13;
  const H = 22;
  const random = seeded(97);
  const jitter = Array.from({ length: 4096 }, random);
  const pick = (gx: number, gy: number, n: number) => jitter[((gx * 37 + gy * 311 + n * 97) & 4095) >>> 0]!;
  return (x, y) => {
    const cx = Math.floor(x / W);
    const cy = Math.floor(y / H);
    let best = Infinity;
    let second = Infinity;
    let tone = 0;
    let across = 0;
    let down = 0;
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        const dx = x - (gx + pick(gx, gy, 0)) * W;
        const dy = (y - (gy + pick(gx, gy, 1)) * H) * 0.55;
        const distance = Math.abs(dx) + Math.abs(dy);
        if (distance < best) {
          second = best;
          best = distance;
          tone = pick(gx, gy, 2);
          across = dx / W;
          down = dy / H;
        } else if (distance < second) second = distance;
      }
    }
    if (second - best < 1.3) return 0;
    const light = 1.55 + tone * 1.1 + across * 1.7 - down * 2.4;
    return Math.max(1, Math.min(4, Math.round(light)));
  };
}
