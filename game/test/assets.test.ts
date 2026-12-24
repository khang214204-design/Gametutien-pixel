import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ENEMIES, FACINGS, ITEMS, OBJECT_TYPES } from '../src/data/index.ts';

const assets = new URL('../../assets/', import.meta.url);
const json = (path: string) => JSON.parse(readFileSync(new URL(path, assets), 'utf8'));
/** Kích thước nằm ở byte 16 đến 23 của mọi file PNG. */
const pngSize = (path: string) => {
  const bytes = readFileSync(new URL(path, assets));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

test('sprite sheet hiệu ứng chứa đủ số khung đã khai báo', () => {
  const { effects } = json('fx/fx.json');
  for (const facing of FACINGS) assert.ok(effects[`slash_${facing}`], `thiếu vệt chém hướng ${facing}`);
  for (const [name, fx] of Object.entries<any>(effects)) {
    const { width, height } = pngSize(`fx/${name}.png`);
    assert.equal(width % fx.frameWidth, 0, name);
    assert.equal(height % fx.frameHeight, 0, name);
    assert.ok((width / fx.frameWidth) * (height / fx.frameHeight) >= fx.frames, name);
  }
});

test('Kiếm Khách có đủ khung đi bộ cho bốn hướng', () => {
  const walk = json('sprites/kiem_khach_walk.json');
  const { width, height } = pngSize('sprites/kiem_khach_walk.png');
  assert.equal(width, walk.frameWidth * walk.framesPerRow);
  assert.equal(height, walk.frameHeight * FACINGS.length);
  assert.deepEqual(FACINGS.map((f) => walk.rows[f]).sort(), [0, 1, 2, 3]);
  assert.ok(walk.standFrame < walk.framesPerRow);
});

test('đồ hoạ chuyển từ Du-an-1 đủ khung và nằm trong sheet', () => {
  assert.deepEqual(pngSize('sprites/kiem_khach_actions.png'), { width: 29 * 64, height: 4 * 64 });
  for (const type of Object.keys(ENEMIES)) assert.deepEqual(pngSize(`sprites/${type}.png`), { width: 23 * 64, height: 4 * 64 }, type);
  // Nhân vật phụ: đúng số khung đã khai báo.
  for (const [name, type] of Object.entries(OBJECT_TYPES)) {
    if (!type.texture.startsWith('npc-')) continue;
    assert.deepEqual(pngSize(`sprites/${type.texture.slice(4)}.png`), { width: type.frames! * 64, height: 64 }, name);
  }
  const terrain = json('world/terrain.json');
  const sheet = pngSize('world/terrain.png');
  assert.ok((sheet.width / terrain.tileSize) * (sheet.height / terrain.tileSize) >= terrain.count);
  const cave = json('world/cave.json');
  const caveSheet = pngSize('world/cave.png');
  const cells = (caveSheet.width / cave.tileSize) * (caveSheet.height / cave.tileSize);
  for (const id of Object.values<any>(cave.tiles).flatMap((t) => Object.values<number>(t))) assert.ok(id < cells);
  const known = new Set<string>();
  for (const file of ['props', 'quest_props', 'forest_props']) {
    const { frames } = json(`world/${file}.json`);
    const size = pngSize(`world/${file}.png`);
    for (const [name, f] of Object.entries<any>(frames)) {
      assert.ok(f.x + f.width <= size.width && f.y + f.height <= size.height, name);
      assert.ok(!known.has(name), `trùng tên ${name}`);
      known.add(name);
    }
  }
  for (const [name, type] of [...Object.entries(OBJECT_TYPES), ...Object.entries(ITEMS)]) {
    if (type.texture.startsWith('prop-')) assert.ok(known.has(type.texture.slice(5)), name);
  }
});

test('Nam và Nữ Tu Tiên có đủ khung đi bộ cho bốn hướng', () => {
  const walk = json('sprites/hero_walk.json');
  const expected = { width: walk.frameWidth * walk.framesPerRow, height: walk.frameHeight * FACINGS.length };
  assert.deepEqual(Object.keys(walk.sheets), Object.keys(json('sprites/hero_idle.json').variants));
  for (const file of Object.values<string>(walk.sheets)) assert.deepEqual(pngSize(`sprites/${file}`), expected);
  assert.deepEqual(FACINGS.map((f) => walk.rows[f]).sort(), [0, 1, 2, 3]);
});

test('tranh tiêu đề phủ kín khung ngang, và khung dọc rộng nhất khi phóng 2 lần', () => {
  const { width, height } = pngSize('title/thung_lung.png');
  assert.ok(width >= 640 && height >= 360);
  assert.ok(width * 2 >= 440);
});
