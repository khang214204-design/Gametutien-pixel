/** Mặt đất, cây, nhà và đạo cụ lấy từ assets/world (sinh bằng tools/art/nhap_du_an_1.py). */
import type * as Phaser from 'phaser';
import {
  ACTION_ICONS_URL, ENEMY_URLS, ITEM_ICONS_URL, NPC_URLS, PROP_FRAMES, PROPS_URL, TERRAIN, TERRAIN_URL, type PropName,
} from '../assets.ts';
import { TILE } from '../core/layout.ts';
import type { Room } from '../data/index.ts';
import { edgeAt, isAutotile, type Edge } from '../data/terrain.ts';
import { seeded } from './canvas.ts';
import { ENEMY_SHEET } from './enemy.ts';

export const propTexture = (name: PropName): string => `prop-${name}`;
const PROP_NAMES = Object.keys(PROP_FRAMES) as PropName[];

export function loadWorld(load: Phaser.Loader.LoaderPlugin): void {
  load.image('terrain', TERRAIN_URL);
  load.image('props-sheet', PROPS_URL);
  for (const [name, url] of Object.entries(ENEMY_URLS)) load.spritesheet(`enemy-${name}`, url, ENEMY_SHEET);
  for (const [name, url] of Object.entries(NPC_URLS)) load.spritesheet(`npc-${name}`, url, { frameWidth: 64, frameHeight: 64 });
  load.spritesheet('action-icons', ACTION_ICONS_URL, { frameWidth: 20, frameHeight: 20 });
  load.spritesheet('item-icons', ITEM_ICONS_URL, { frameWidth: 16, frameHeight: 16 });
}

/** Cắt sheet đạo cụ thành từng texture riêng, để dùng chung cách dựng bóng đổ với vật vẽ bằng code. */
export function createProps(textures: Phaser.Textures.TextureManager): void {
  const sheet = textures.get('props-sheet').getSourceImage() as HTMLImageElement;
  for (const name of PROP_NAMES) {
    if (textures.exists(propTexture(name))) continue;
    const { x, y, width, height } = PROP_FRAMES[name];
    const texture = textures.createCanvas(propTexture(name), width, height);
    if (!texture) throw new Error(`Không tạo được texture ${propTexture(name)}`);
    texture.getContext().drawImage(sheet, x, y, width, height, 0, 0, width, height);
    texture.refresh();
  }
}

/** Điểm chân của đạo cụ; undefined nếu texture không thuộc sheet này. */
export function propPivot(texture: string): { x: number; y: number } | undefined {
  const name = PROP_NAMES.find((n) => propTexture(n) === texture);
  return name && PROP_FRAMES[name].pivot;
}

const MIXED = { grass: true, meadow: true, needles: true };

/** Ô gạch 16 px cho lớp nền và lớp cỏ, lá rải bên trên (-1 là trống). */
export function terrainLayers(room: Room): { ground: number[][]; decals: number[][] } {
  const { tiles } = TERRAIN;
  const at = (x: number, y: number) => room.legend[room.rows[y]?.[x] ?? '']?.tile;
  const random = seeded(31);
  const pick = (list: readonly number[]) => list[Math.floor(random() * list.length)]!;
  const cols = room.rows[0]!.length * 2;
  const ground: number[][] = [];
  const decals: number[][] = [];
  for (let sy = 0; sy < room.rows.length * 2; sy++) {
    ground.push([]);
    decals.push([]);
    for (let sx = 0; sx < cols; sx++) {
      const x = sx >> 1;
      const y = sy >> 1;
      const qx = (sx & 1) as 0 | 1;
      const qy = (sy & 1) as 0 | 1;
      const kind = at(x, y)!;
      let tile: number;
      if (kind === 'bridge') {
        const part = at(x - 1, y) !== 'bridge' ? 'left' : at(x + 1, y) !== 'bridge' ? 'right' : x % 2 ? 'mid_a' : 'mid_b';
        tile = tiles.bridge[part][qy * 2 + qx]!;
      } else if (isAutotile(kind)) {
        const set = tiles[kind as 'dirt'] as Record<Edge, number>;
        tile = set[edgeAt(at, x, y, qx, qy)];
      } else {
        // Rìa hai loại cỏ xen kẽ ngẫu nhiên để không thành đường thẳng.
        const beside = random() < 0.5 ? at(x + (qx ? 1 : -1), y) : at(x, y + (qy ? 1 : -1));
        const blend = beside !== undefined && beside in MIXED && random() < 0.6;
        tile = pick(tiles[(blend ? beside : kind) as 'grass']);
      }
      ground[sy]!.push(tile);

      const roll = random();
      const scatter = kind === 'needles' ? tiles.decal_forest : kind === 'grass' || kind === 'meadow' ? tiles.decal_grass : null;
      decals[sy]!.push(scatter && roll < 0.07 ? pick(scatter) : -1);
    }
  }
  return { ground, decals };
}

/** Dựng các lớp gạch của phòng; ô cản đường đã bật va chạm. */
export function buildTerrain(scene: Phaser.Scene, room: Room): Phaser.Tilemaps.TilemapLayer {
  const { ground, decals } = terrainLayers(room);
  const add = (data: number[][], depth: number) => {
    const size = TERRAIN.tileSize;
    const map = scene.make.tilemap({ data, tileWidth: size, tileHeight: size });
    const tiles = map.addTilesetImage('terrain', 'terrain', size, size, 0, 0);
    const layer = tiles && map.createLayer(0, tiles, 0, 0);
    if (!layer) throw new Error(`Không dựng được mặt đất của ${room.id}`);
    return layer.setDepth(depth);
  };
  add(decals, -9.5);
  const layer = add(ground, -10);
  const half = TILE / TERRAIN.tileSize;
  layer.forEachTile((tile) => {
    const cell = room.legend[room.rows[Math.floor(tile.y / half)]![Math.floor(tile.x / half)]!]!;
    if (cell.solid) tile.setCollision(true, true, true, true, false);
  });
  layer.calculateFacesWithin();
  return layer;
}

/** Trồng cây lên các ô rừng rậm. Ô sát lối đi phía trên chỉ trồng bụi thấp để không che nhân vật. */
export function plantForest(scene: Phaser.Scene, room: Room): void {
  const isForest = (x: number, y: number) => {
    const row = room.rows[y];
    return !row?.[x] || room.legend[row[x]!]!.tile === 'forest';
  };
  const random = seeded(77);
  room.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!isForest(x, y) || (x + y) % 2 !== 0) continue;
      const roomAbove = isForest(x, y - 1) && isForest(x, y - 2);
      const roll = random();
      const name: PropName = roomAbove
        ? roll < 0.45 ? 'pine_medium' : roll < 0.8 ? 'pine_large' : 'bamboo_medium'
        : roll < 0.7 ? 'bush_dark' : 'bush_berry';
      const footX = x * TILE + 10 + Math.floor(random() * 12);
      const footY = y * TILE + 18 + Math.floor(random() * 10);
      const { pivot } = PROP_FRAMES[name];
      scene.add.image(footX, footY, propTexture(name)).setDisplayOrigin(pivot.x, pivot.y).setDepth(footY);
    }
  });
}
