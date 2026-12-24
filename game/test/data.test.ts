import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeLayout } from '../src/core/layout.ts';
import { checkRoom, interactionsOf, OBJECT_TYPES, ROOMS, START_ROOM, type Room } from '../src/data/index.ts';
import { edgeAt } from '../src/data/terrain.ts';

test('mọi phòng hợp lệ', () => {
  for (const room of Object.values(ROOMS)) assert.deepEqual(checkRoom(room), []);
});

test('checkRoom bắt được dữ liệu sai', () => {
  const room: Room = structuredClone(ROOMS.phong_thu!);
  room.rows[3] = room.rows[3]!.slice(1).replace('.', '?');
  room.spawn.x = 0;
  room.objects.push({ type: 'la', x: 99, y: 99 });
  assert.equal(checkRoom(room).length, 5);
});

test('khung hiển thị: phóng số nguyên khi vừa, luôn nằm gọn trong màn hình', () => {
  // Màn 2400x1080, tỉ lệ 2.75 toàn màn hình -> đúng 3 lần.
  assert.equal(computeLayout(2400 / 2.75, 1080 / 2.75, 2.75).deviceScale, 3);
  // CSS bị làm tròn xuống 411 px vẫn nhận ra 3 lần.
  assert.equal(computeLayout(914, 411, 2.625).deviceScale, 3);
  // Còn thanh địa chỉ: phóng vừa khít, không thu nhỏ quá nhiều.
  const bar = computeLayout(873, 330, 2.75);
  assert.ok(bar.deviceScale > 2.4 && bar.height <= 330 + 1e-6);
  for (const [w, h, dpr] of [[640, 360, 1], [1366, 657, 1], [568, 320, 2], [932, 430, 3], [320, 180, 1]] as const) {
    const l = computeLayout(w, h, dpr);
    assert.ok(l.width <= w + 1.5 && l.height <= h + 1.5, `${w}x${h}`);
    assert.ok(Math.abs(l.width / l.height - 16 / 9) < 1e-9);
  }
});

test('cầm dọc: lấp kín màn hình, pixel phóng đều', () => {
  // Các máy phổ biến: rộng x cao (CSS px), tỉ lệ điểm ảnh, độ phóng mong đợi.
  for (const [w, h, dpr, scale] of [
    [360, 800, 3, 3], [393, 760, 2.75, 3], [411, 914, 2.625, 3], [390, 844, 3, 3], [360, 640, 2, 2], [768, 1024, 2, 4],
  ] as const) {
    const l = computeLayout(w, h, dpr);
    assert.ok(l.view.portrait, `${w}x${h}`);
    assert.equal(l.deviceScale, scale, `${w}x${h}`);
    assert.ok(l.view.w >= 360 && l.view.w <= 440, `${w}x${h}: rộng ${l.view.w}`);
    assert.ok(w - l.width < 4 && h - l.height < 4, `${w}x${h}: còn viền`);
  }
  // Màn gần vuông vẫn dùng khung ngang.
  assert.ok(!computeLayout(600, 640, 2).view.portrait);
});

test('đường và nước tự nối mép đúng hướng', () => {
  const map = ['...', '.,,', '.,,'];
  const names: Record<string, string> = { '.': 'grass', ',': 'dirt' };
  const at = (x: number, y: number) => names[map[y]?.[x] ?? ''];
  assert.equal(edgeAt(at, 1, 1, 0, 0), 'nw');
  assert.equal(edgeAt(at, 1, 1, 1, 0), 'n');
  assert.equal(edgeAt(at, 1, 1, 0, 1), 'w');
  assert.equal(edgeAt(at, 2, 2, 0, 0), 'center');
  // Ra ngoài bản đồ coi như liền, không vẽ mép.
  assert.equal(edgeAt(at, 2, 2, 1, 1), 'center');
  const corner = (x: number, y: number) => (x === 0 && y === 0 ? 'grass' : 'dirt');
  assert.equal(edgeAt(corner, 1, 1, 0, 0), 'in_nw');
});

test('phòng mở đầu có thật', () => {
  assert.ok(ROOMS[START_ROOM]);
});

/** Các ô nhỏ 16 px mà chân nhân vật (rộng 18, cao 12) đứng được, đi tới từ `from`. */
function reachable(room: Room, from: { x: number; y: number }): { x: number; y: number }[] {
  const step = 16;
  const wall = (x: number, y: number) => room.legend[room.rows[Math.floor(y / 32)]?.[Math.floor(x / 32)] ?? '']?.solid ?? true;
  const blocks = room.objects.filter((o) => !OBJECT_TYPES[o.type]!.flat).map((o) => {
    const { width, height } = OBJECT_TYPES[o.type]!.body;
    return { left: o.x * 32 + 16 - width / 2, right: o.x * 32 + 16 + width / 2, top: o.y * 32 + 30 - height, bottom: o.y * 32 + 30 };
  });
  const free = (x: number, y: number) =>
    [[-9, -6], [9, -6], [-9, 6], [9, 6]].every(([dx, dy]) => !wall(x + dx!, y + dy!)) &&
    blocks.every((b) => x + 9 <= b.left || x - 9 >= b.right || y + 6 <= b.top || y - 6 >= b.bottom);
  const queue = [{ x: from.x * 32 + 8, y: from.y * 32 + 24 }, { x: from.x * 32 + 24, y: from.y * 32 + 24 }].filter((p) => free(p.x, p.y));
  const seen = new Set(queue.map((p) => `${p.x},${p.y}`));
  for (const { x, y } of queue) {
    for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]] as const) {
      const next = { x: x + dx, y: y + dy };
      const key = `${next.x},${next.y}`;
      if (seen.has(key) || !free(next.x, next.y)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return queue;
}

test('từ mọi cửa vào đều đi bộ tới được mọi vật tương tác và mọi con quái', () => {
  const doors = Object.values(ROOMS).flatMap((room) => room.objects).flatMap(interactionsOf).flatMap((i) => (i.action === 'travel' ? [i] : []));
  for (const room of Object.values(ROOMS)) {
    const entries = [room.spawn, ...doors.filter((d) => d.to === room.id).map((d) => d.at)];
    const targets = [...room.objects.filter((o) => interactionsOf(o).length > 0), ...(room.enemies ?? [])];
    for (const entry of entries) {
      const spots = reachable(room, entry);
      assert.ok(spots.length > 0, `${room.id}: kẹt ở cửa vào ${entry.x},${entry.y}`);
      for (const t of targets) {
        const near = spots.some((p) => Math.hypot(p.x - (t.x * 32 + 16), p.y - (t.y * 32 + 25)) < 44);
        assert.ok(near, `${room.id}: từ ${entry.x},${entry.y} không tới được ${t.type} (${t.x},${t.y})`);
      }
    }
  }
});
