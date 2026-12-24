import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeLayout } from '../src/core/layout.ts';
import { checkRoom, OBJECT_TYPES, ROOMS, START_ROOM, type Room } from '../src/data/index.ts';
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

test('ở phòng mở đầu, mọi người, vật tương tác và quái đều đi tới được', () => {
  const room = ROOMS[START_ROOM]!;
  const taken = new Set(room.objects.filter((o) => OBJECT_TYPES[o.type]!.body.width >= 24).map((o) => `${o.x},${o.y}`));
  const reached = new Set<string>();
  const queue = [room.spawn as { x: number; y: number }];
  for (let next = queue.pop(); next; next = queue.pop()) {
    const { x, y } = next;
    const key = `${x},${y}`;
    if (reached.has(key) || taken.has(key) || room.legend[room.rows[y]?.[x] ?? '']?.solid !== false) continue;
    reached.add(key);
    queue.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
  }
  const near = ({ x, y }: { x: number; y: number }) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reached.has(`${x + dx!},${y + dy!}`));
  for (const spot of [...room.objects.filter((o) => o.interact), ...(room.enemies ?? [])]) assert.ok(near(spot), `${spot.type} (${spot.x},${spot.y})`);
});

test('phòng mở đầu có thật', () => {
  assert.ok(ROOMS[START_ROOM]);
});
