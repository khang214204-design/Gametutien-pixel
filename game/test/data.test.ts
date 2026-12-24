import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeLayout } from '../src/core/layout.ts';
import { checkRoom, ROOMS, START_ROOM, type Room } from '../src/data/index.ts';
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

test('mọi lối chuyển phòng đều dẫn tới phòng có thật', () => {
  assert.ok(ROOMS[START_ROOM]);
  for (const room of Object.values(ROOMS)) {
    for (const { interact } of room.objects) if (interact?.action === 'travel') assert.ok(ROOMS[interact.to ?? ''], room.id);
  }
});
