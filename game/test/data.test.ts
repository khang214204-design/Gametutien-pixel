import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeLayout } from '../src/core/layout.ts';
import { checkRoom, ROOMS, type Room } from '../src/data/index.ts';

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
