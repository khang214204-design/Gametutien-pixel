/**
 * Hình tạm vẽ bằng code cho phòng thử. Khi có tileset và hiệu ứng thật,
 * nạp PNG với đúng tên texture ở đây rồi xóa phần vẽ tương ứng.
 */
import type * as Phaser from 'phaser';
import { TILE } from '../core/layout.ts';
import type { ColorName } from '../data/index.ts';
import { PAD_BUTTONS, STICK } from '../input/VirtualPad.ts';
import { makeTexture, seeded, type PixelPen } from './canvas.ts';

type Textures = Phaser.Textures.TextureManager;

/** Thứ tự ô trong texture 'tiles'. */
export const TILE_INDEX = { grass: [0, 1, 2, 3], dirt: [4, 5], wallTop: [6], wallFace: [7] };

export function createPlaceholders(textures: Textures): void {
  createTiles(textures);
  createObjects(textures);
  createEffects(textures);
  createButtons(textures);
}

function createTiles(textures: Textures): void {
  const total = Object.values(TILE_INDEX).flat().length;
  makeTexture(textures, 'tiles', TILE * total, TILE, (pen) => {
    for (const i of TILE_INDEX.grass) drawGrass(pen, i * TILE, i);
    for (const i of TILE_INDEX.dirt) drawDirt(pen, i * TILE, i);
    drawWallTop(pen, TILE_INDEX.wallTop[0]! * TILE);
    drawWallFace(pen, TILE_INDEX.wallFace[0]! * TILE);
  });
}

function drawGrass(pen: PixelPen, x: number, seed: number): void {
  const rnd = seeded(seed + 11);
  const at = (max: number) => Math.floor(rnd() * max);
  pen.rect(x, 0, TILE, TILE, 'grass_2');
  for (let i = 0; i < 9; i++) pen.rect(x + at(31), at(32), 1 + at(2), 1, 'grass_1');
  for (let i = 0; i < 1 + seed; i++) {
    const gx = x + 2 + at(26);
    const gy = 3 + at(26);
    pen.dot(gx, gy, 'grass_3').dot(gx + 2, gy, 'grass_3').dot(gx + 1, gy + 1, 'grass_4').dot(gx + 1, gy + 2, 'grass_1');
  }
}

function drawDirt(pen: PixelPen, x: number, seed: number): void {
  const rnd = seeded(seed + 40);
  const at = (max: number) => Math.floor(rnd() * max);
  pen.rect(x, 0, TILE, TILE, 'earth_2');
  for (let i = 0; i < 10; i++) pen.rect(x + at(30), at(32), 1 + at(3), 1, 'earth_1', 0.7);
  for (let i = 0; i < 3; i++) {
    const gx = x + 1 + at(28);
    const gy = 1 + at(29);
    pen.rect(gx, gy, 2, 1, 'earth_4').rect(gx, gy + 1, 2, 1, 'earth_3');
  }
}

function drawWallTop(pen: PixelPen, x: number): void {
  pen.rect(x, 0, TILE, TILE, 'stone_3');
  const rnd = seeded(7);
  for (let i = 0; i < 14; i++) {
    pen.rect(x + Math.floor(rnd() * 29), Math.floor(rnd() * 32), 2 + Math.floor(rnd() * 2), 1, i % 3 ? 'stone_2' : 'stone_4');
  }
}

function drawWallFace(pen: PixelPen, x: number): void {
  pen.rect(x, 0, TILE, TILE, 'stone_1');
  for (let row = 0; row < 3; row++) {
    const y = 5 + row * 9;
    for (let b = -1; b < 3; b++) {
      const left = Math.max(0, b * 16 + (row % 2 ? 8 : 0));
      const right = Math.min(TILE, b * 16 + (row % 2 ? 8 : 0) + 15);
      if (right > left) pen.rect(x + left, y, right - left, 8, 'stone_2').rect(x + left, y, right - left, 1, 'stone_3');
    }
  }
  pen.rect(x, 0, TILE, 3, 'stone_4').rect(x, 3, TILE, 2, 'stone_0');
  pen.rect(x, TILE - 1, TILE, 1, 'stone_0');
}

/** Chân của mọi vật nằm ở giữa cạnh dưới, cách mép 3 px (giống sprite nhân vật). */
export const OBJECT_FOOT = 3;

function createObjects(textures: Textures): void {
  makeTexture(textures, 'obj-rock', 34, 32, (pen) => {
    pen.ellipse(17, 27, 16, 4, 'ink_1', 0.35);
    pen.ellipse(17, 17, 15, 13, 'ink_1').ellipse(17, 17, 14, 12, 'stone_2');
    pen.ellipse(14, 13, 10, 7, 'stone_3').ellipse(12, 10, 5, 3, 'stone_4');
    pen.rect(20, 19, 6, 1, 'stone_1').rect(18, 20, 3, 1, 'stone_1').rect(8, 24, 8, 1, 'stone_1');
    pen.rect(6, 22, 4, 2, 'grass_1').rect(23, 24, 4, 2, 'grass_1');
  });
  makeTexture(textures, 'obj-dummy', 34, 42, (pen) => {
    pen.ellipse(17, 38, 10, 3, 'ink_1', 0.35);
    pen.rect(13, 3, 8, 36, 'ink_1').rect(14, 4, 6, 34, 'wood_2').rect(14, 4, 2, 34, 'wood_3').rect(18, 4, 2, 34, 'wood_1');
    pen.rect(4, 14, 26, 6, 'ink_1').rect(5, 15, 24, 4, 'wood_2').rect(5, 15, 24, 1, 'wood_3');
    for (const y of [8, 23, 29]) pen.rect(13, y, 8, 3, 'cloth_2').rect(13, y + 2, 8, 1, 'cloth_0');
  });
  makeTexture(textures, 'obj-stele', 30, 42, (pen) => {
    pen.ellipse(15, 38, 14, 3, 'ink_1', 0.35);
    pen.rect(3, 33, 24, 6, 'ink_1').rect(4, 34, 22, 4, 'stone_2').rect(4, 34, 22, 1, 'stone_3');
    pen.rect(6, 3, 18, 31, 'ink_1').rect(8, 2, 14, 1, 'ink_1');
    pen.rect(7, 4, 16, 29, 'stone_3').rect(7, 4, 2, 29, 'stone_4').rect(21, 4, 2, 29, 'stone_2');
    for (let y = 8; y < 29; y += 4) pen.rect(12, y, 2, 2, 'aura_1').rect(16, y, 2 + (y % 3 ? 0 : 1), 2, 'aura_1');
  });
  makeTexture(textures, 'obj-lantern', 28, 48, (pen) => {
    pen.ellipse(14, 44, 11, 3, 'ink_1', 0.35);
    pen.rect(5, 40, 18, 5, 'ink_1').rect(6, 41, 16, 3, 'stone_2').rect(6, 41, 16, 1, 'stone_4');
    pen.rect(10, 25, 8, 15, 'ink_1').rect(11, 25, 6, 15, 'stone_2').rect(11, 25, 2, 15, 'stone_4').rect(15, 25, 2, 15, 'stone_1');
    pen.rect(5, 22, 18, 4, 'ink_1').rect(6, 23, 16, 2, 'stone_3').rect(6, 23, 16, 1, 'stone_4');
    pen.rect(7, 10, 14, 12, 'ink_1').rect(8, 11, 12, 11, 'stone_1').rect(9, 12, 10, 9, 'sun_1').rect(10, 13, 8, 7, 'sun_2').rect(12, 14, 4, 5, 'sun_3');
    pen.rect(11, 12, 1, 9, 'stone_1').rect(16, 12, 1, 9, 'stone_1');
    pen.rect(2, 8, 24, 3, 'ink_1').rect(3, 8, 22, 2, 'stone_2').rect(5, 5, 18, 4, 'ink_1').rect(6, 6, 16, 2, 'stone_3');
    pen.rect(9, 3, 10, 3, 'ink_1').rect(10, 4, 8, 2, 'stone_4').rect(12, 0, 4, 4, 'ink_1').rect(13, 1, 2, 2, 'stone_3');
  });
  makeTexture(textures, 'obj-mirror', 28, 42, (pen) => {
    pen.ellipse(14, 38, 11, 3, 'ink_1', 0.35);
    pen.rect(12, 24, 4, 12, 'ink_1').rect(13, 24, 2, 12, 'wood_2').rect(6, 35, 16, 4, 'ink_1').rect(7, 36, 14, 2, 'wood_2');
    pen.ellipse(14, 14, 12, 12, 'ink_1').ellipse(14, 14, 11, 11, 'brass_2').ellipse(14, 14, 9, 9, 'brass_0').ellipse(14, 14, 8, 8, 'water_3');
    for (let i = 0; i < 6; i++) pen.rect(10 + i, 15 - i, 2, 1, 'linen_3');
  });
  makeTexture(textures, 'obj-fence', 34, 30, (pen) => {
    pen.ellipse(17, 26, 16, 2, 'ink_1', 0.3);
    for (const [y, top] of [[9, 'wood_3'], [17, 'wood_2']] as const) {
      pen.rect(0, y, 34, 5, 'ink_1').rect(0, y + 1, 34, 3, 'wood_1').rect(0, y + 1, 34, 1, top);
      for (let x = 3; x < 34; x += 9) pen.rect(x, y + 2, 4, 1, 'wood_2');
    }
    for (const x of [2, 18]) {
      pen.rect(x, 3, 6, 24, 'ink_1').rect(x + 1, 4, 4, 22, 'wood_2').rect(x + 4, 4, 1, 22, 'wood_3').rect(x + 1, 4, 1, 22, 'wood_1');
      pen.rect(x + 1, 4, 4, 2, 'wood_3');
    }
  });
  makeTexture(textures, 'obj-logs', 44, 32, (pen) => {
    pen.ellipse(22, 28, 20, 3, 'ink_1', 0.35);
    const log = (cx: number, cy: number) => {
      pen.radial(cx, cy, 6, (d) => (d < 1.2 ? 'wood_1' : d < 2.6 ? 'wood_3' : d < 3.4 ? 'wood_2' : d < 4.6 ? 'earth_4' : d < 5.8 ? 'ink_1' : undefined));
    };
    for (const cx of [8, 18, 28, 36]) log(cx, 23);
    for (const cx of [13, 23, 32]) log(cx, 15);
    for (const cx of [18, 28]) log(cx, 7);
  });
  makeTexture(textures, 'obj-reeds', 26, 34, (pen) => {
    pen.ellipse(13, 30, 9, 2, 'ink_1', 0.25);
    [[4, 15], [7, 22], [10, 18], [13, 27], [16, 20], [19, 24], [22, 14]].forEach(([x, tall], i) => {
      pen.rect(x!, 31 - tall!, 1, tall!, i % 2 ? 'grass_2' : 'grass_1');
      pen.rect(x! + (i % 2 ? 1 : -1), 31 - Math.floor(tall! * 0.6), 1, Math.floor(tall! * 0.5), 'grass_3');
      if (i % 2) pen.rect(x! - 1, 31 - tall!, 3, 6, 'leather_1').rect(x! + 1, 31 - tall!, 1, 6, 'leather_3').rect(x!, 29 - tall!, 1, 2, 'grass_3');
    });
  });
  makeTexture(textures, 'obj-gate', 112, 84, (pen) => drawGate(pen, false));
  makeTexture(textures, 'obj-gate-open', 112, 84, (pen) => drawGate(pen, true));
}

/** Cổng gỗ chắn lối lên rừng sâu: cài then, hoặc hai cánh đã mở vào trong. */
function drawGate(pen: PixelPen, open: boolean): void {
  pen.ellipse(56, 80, 54, 4, 'ink_1', 0.35);
  if (open) {
    // Hai cánh mở xếp sát cột, giữa là lối mòn chìm trong bóng cây.
    pen.rect(16, 30, 80, 50, 'grass_0', 0.55).rect(34, 34, 44, 46, 'ink_1', 0.5).rect(38, 56, 36, 24, 'earth_1', 0.8).rect(42, 66, 28, 14, 'earth_2', 0.8);
    for (const x of [15, 85]) {
      pen.rect(x, 32, 12, 49, 'ink_1').rect(x + 1, 33, 10, 47, 'wood_1').rect(x + 6, 33, 1, 47, 'wood_0').rect(x + 1, 33, 10, 1, 'wood_3');
      for (const y of [43, 66]) pen.rect(x, y, 12, 6, 'ink_1').rect(x + 1, y + 1, 10, 4, 'wood_2').rect(x + 1, y + 1, 10, 1, 'wood_3');
    }
  } else {
    for (let i = 0; i < 9; i++) {
      const x = 14 + i * 9 + (i > 4 ? 2 : 0);
      pen.rect(x, 34 + (i % 2) * 2, 9, 46 - (i % 2) * 2, 'ink_1').rect(x + 1, 35 + (i % 2) * 2, 7, 44 - (i % 2) * 2, 'wood_1');
      pen.rect(x + 6, 35 + (i % 2) * 2, 2, 44 - (i % 2) * 2, 'wood_2').rect(x + 1, 35 + (i % 2) * 2, 7, 1, 'wood_3').rect(x + 3, 48 + ((i * 7) % 16), 1, 9, 'wood_0');
    }
    for (const y of [43, 66]) pen.rect(13, y, 86, 7, 'ink_1').rect(13, y + 1, 86, 5, 'wood_2').rect(13, y + 1, 86, 1, 'wood_3');
    pen.rect(38, 53, 36, 8, 'ink_1').rect(39, 54, 34, 6, 'wood_3').rect(39, 58, 34, 2, 'wood_2').rect(50, 53, 12, 8, 'ink_1').rect(51, 54, 10, 6, 'stone_3');
  }
  for (const x of [4, 96]) {
    pen.rect(x, 14, 12, 67, 'ink_1').rect(x + 1, 15, 10, 65, 'wood_1').rect(x + 7, 15, 4, 65, 'wood_3').rect(x + 1, 15, 2, 65, 'wood_0');
    pen.rect(x, 74, 12, 7, 'ink_1').rect(x + 1, 75, 10, 5, 'stone_2').rect(x + 6, 75, 5, 3, 'stone_4');
  }
  pen.rect(2, 20, 108, 9, 'ink_1').rect(3, 21, 106, 7, 'wood_2').rect(3, 21, 106, 2, 'wood_3').rect(3, 26, 106, 2, 'wood_0');
  for (let row = 0; row < 12; row++) {
    const half = 34 + row * 1.8;
    pen.rect(Math.round(56 - half), 5 + row, Math.round(half * 2), 1, row > 10 ? 'ink_1' : 'brass_1');
    for (let x = Math.round(56 - half); x < 56 + half; x += 3) pen.dot(x, 5 + row, row % 4 === 3 ? 'brass_0' : 'brass_2');
  }
  pen.rect(22, 3, 68, 3, 'ink_1').rect(23, 4, 66, 1, 'brass_3');
}

/** Vệt sáng từ cửa hang hắt lên nền, loe dần vào trong. */
function drawDoorLight(pen: PixelPen, tones: readonly [ColorName, ColorName], alpha: number): void {
  for (let y = 0; y < 84; y++) {
    const near = y / 84;
    const half = Math.round(52 - near * 14);
    const step = Math.ceil(near * 4) / 4;
    pen.rect(56 - half, y, half * 2, 1, tones[0], alpha * step * 0.7);
    pen.rect(56 - Math.round(half * 0.6), y, Math.round(half * 1.2), 1, tones[1], alpha * step * 0.6);
  }
}

/** Tảng thịt còn xương. */
const MEAT = [
  '....######........',
  '..##rrrrrr##......',
  '.#rrpppprrrr#.....',
  '#rrpwwpprrrrr#....',
  '#rppppprrrrrrr#...',
  '#rrpprrrrrrrrdd#..',
  '#rrrrrrrrrrrddd###',
  '.#rrrrrrrrrddd#bb#',
  '.#drrrrrrdddd#bbb#',
  '..##ddddddd##b##..',
  '....#######.#bb#..',
  '............#bb#..',
  '.............##...',
];
const MEAT_COLORS: Record<string, ColorName> = {
  '#': 'ink_1', r: 'crimson_2', p: 'crimson_3', w: 'skin_3', d: 'crimson_1', b: 'linen_2',
};

function createEffects(textures: Textures): void {
  makeTexture(textures, 'obj-moonlight', 112, 86, (pen) => drawDoorLight(pen, ['water_2', 'water_3'], 0.4));
  makeTexture(textures, 'obj-daylight', 112, 86, (pen) => drawDoorLight(pen, ['sun_1', 'sun_3'], 0.75));
  makeTexture(textures, 'fx-mote', 4, 4, (pen) => {
    pen.rect(1, 0, 2, 4, 'aura_2', 0.6).rect(0, 1, 4, 2, 'aura_2', 0.6).rect(1, 1, 2, 2, 'aura_3');
  });
  makeTexture(textures, 'fx-firefly', 4, 4, (pen) => {
    pen.rect(1, 0, 2, 4, 'sun_1', 0.6).rect(0, 1, 4, 2, 'sun_1', 0.6).rect(1, 1, 2, 2, 'sun_3');
  });
  makeTexture(textures, 'fx-dust', 10, 10, (pen) => {
    pen.ellipse(5, 5, 4, 4, 'earth_3').ellipse(4, 4, 2, 2, 'earth_4');
  });
  makeTexture(textures, 'ui-prompt', 13, 15, (pen) => {
    pen.rect(1, 0, 11, 11, 'ink_1').rect(0, 1, 13, 9, 'ink_1').rect(5, 11, 3, 2, 'ink_1').rect(6, 13, 1, 1, 'ink_1');
    pen.rect(1, 1, 11, 9, 'sun_2').rect(6, 10, 1, 2, 'sun_2');
    for (const x of [3, 6, 9]) pen.rect(x, 5, 2, 2, 'ink_1');
  });
  // Dấu trên đầu người giao việc: "!" là có việc mới, "?" là đủ đồ để trả.
  makeTexture(textures, 'ui-quest-available', 8, 18, (pen) => {
    pen.rect(1, 0, 6, 12, 'ink_1').rect(1, 12, 6, 6, 'ink_1').rect(2, 1, 4, 7, 'sun_2').rect(3, 8, 2, 3, 'sun_1').rect(2, 13, 4, 4, 'sun_2');
  });
  makeTexture(textures, 'ui-quest-ready', 14, 18, (pen) => {
    pen.rect(1, 0, 12, 9, 'ink_1').rect(0, 1, 14, 7, 'ink_1').rect(4, 6, 7, 12, 'ink_1');
    pen.rect(2, 1, 10, 3, 'aura_3').rect(1, 2, 4, 4, 'aura_3').rect(9, 3, 4, 4, 'aura_3').rect(6, 6, 5, 2, 'aura_2').rect(5, 8, 4, 3, 'aura_2');
    pen.rect(5, 4, 4, 2, 'ink_1').rect(5, 13, 4, 4, 'aura_3');
  });
  makeTexture(textures, 'item-thit_soi', MEAT[0]!.length, MEAT.length, (pen) => {
    MEAT.forEach((row, y) => [...row].forEach((ch, x) => MEAT_COLORS[ch] && pen.dot(x, y, MEAT_COLORS[ch])));
  });
}

const BUTTON_COLORS: Record<string, [ColorName, ColorName, ColorName]> = {
  attack: ['crimson_1', 'crimson_2', 'sun_2'],
  dodge: ['dye_1', 'dye_2', 'sun_1'],
  skill: ['aura_0', 'aura_1', 'aura_3'],
  interact: ['wood_1', 'wood_2', 'sun_2'],
};

function createButtons(textures: Textures): void {
  for (const b of PAD_BUTTONS) {
    const [dark, light, rim] = BUTTON_COLORS[b.action]!;
    const r = b.radius;
    for (const pressed of [false, true]) {
      makeTexture(textures, buttonTexture(b.action, pressed), r * 2, r * 2, (pen) => {
        pen.radial(r, r, r, (d, angle) => {
          if (d > r) return undefined;
          if (d > r - 1.5) return 'ink_1';
          if (d > r - 3.5) return rim;
          if (pressed) return light;
          return d > r - 7 && angle > 0.2 && angle < 2.6 ? 'ink_2' : dark;
        });
      });
    }
    makeTexture(textures, `ui-cooldown-${b.action}`, r * 2, r * 2, (pen) => {
      pen.radial(r, r, r, (d) => (d <= r - 3.5 ? 'ink_0' : undefined));
    });
  }
  const R = STICK.radius;
  makeTexture(textures, 'ui-stick-base', R * 2, R * 2, (pen) => {
    pen.radial(R, R, R, (d) => (d < R - 3 ? 'ink_1' : undefined), 0.45);
    pen.radial(R, R, R, (d) => (d <= R && d >= R - 3 ? 'linen_1' : undefined), 0.8);
  });
  makeTexture(textures, 'ui-stick-knob', 44, 44, (pen) => {
    pen.radial(22, 22, 22, (d, a) =>
      d > 22 ? undefined : d > 20.5 ? 'ink_1' : d > 17 && a < -0.3 && a > -2.8 ? 'linen_3' : d > 17 ? 'linen_0' : 'linen_1',
    );
  });
}

export const buttonTexture = (action: string, pressed: boolean): string =>
  `ui-button-${action}${pressed ? '-pressed' : ''}`;
