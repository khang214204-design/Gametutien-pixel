import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InputState } from '../src/input/InputState.ts';
import { KeyboardInput } from '../src/input/KeyboardInput.ts';
import { PAD_BUTTONS, STICK, VirtualPad } from '../src/input/VirtualPad.ts';

const button = (action: string) => PAD_BUTTONS.find((b) => b.action === action)!;
function setup() {
  let time = 1000;
  const state = new InputState(() => time);
  return { state, pad: new VirtualPad(state), tick: (ms: number) => (time += ms) };
}

test('vừa đi vừa đánh: hai ngón không giành nhau', () => {
  const { state, pad } = setup();
  const atk = button('attack');
  pad.down(1, 90, 270);
  pad.move(1, 90 + STICK.radius, 270);
  pad.down(2, atk.x, atk.y);
  assert.ok(state.move.x > 0.99);
  assert.ok(state.isHeld('attack'));
  assert.ok(state.consume('attack'));
  assert.ok(!state.consume('attack'), 'một lần bấm chỉ dùng một lần');
  pad.up(2);
  assert.ok(!state.isHeld('attack'));
  assert.ok(state.move.x > 0.99, 'nhả nút đánh không làm dừng bước');
  pad.up(1);
  assert.deepEqual(state.move, { x: 0, y: 0 });
});

test('nhả cần trước khi nhả nút, rồi ngón mới điều khiển cần', () => {
  const { state, pad } = setup();
  const atk = button('attack');
  pad.down(1, 90, 270);
  pad.down(2, atk.x, atk.y);
  pad.up(1);
  assert.ok(state.isHeld('attack'));
  pad.down(3, 120, 250);
  pad.move(3, 120, 150);
  assert.ok(state.move.y < -0.99);
});

test('ngón đang giữ nút trượt sang trái không biến thành cần, và ngón thứ hai không cướp cần', () => {
  const { state, pad } = setup();
  const atk = button('attack');
  pad.down(1, atk.x, atk.y);
  pad.move(1, 100, 270);
  assert.deepEqual(state.move, { x: 0, y: 0 });
  pad.down(2, 90, 270);
  pad.down(3, 150, 270);
  pad.move(3, 10, 270);
  assert.deepEqual(state.move, { x: 0, y: 0 });
});

test('hai ngón cùng một nút: nhả một ngón vẫn còn giữ', () => {
  const { state, pad } = setup();
  const atk = button('attack');
  pad.down(1, atk.x - 5, atk.y);
  pad.down(2, atk.x + 5, atk.y);
  pad.up(1);
  assert.ok(state.isHeld('attack'));
  pad.up(2);
  assert.ok(!state.isHeld('attack'));
});

test('đặt ngón ở viền đen bên trái không tự chạy; vùng chết không gây trôi', () => {
  const { state, pad } = setup();
  pad.down(1, -60, 300);
  assert.deepEqual(state.move, { x: 0, y: 0 });
  assert.ok(pad.stick.x >= STICK.radius, 'cần vẫn vẽ trọn trong màn hình');
  pad.move(1, -56, 300);
  assert.equal(Math.hypot(state.move.x, state.move.y), 0);
});

test('reset nhả mọi thứ', () => {
  const { state, pad } = setup();
  pad.down(1, 90, 270);
  pad.move(1, 200, 270);
  pad.down(2, button('dodge').x, button('dodge').y);
  pad.reset();
  assert.deepEqual(state.move, { x: 0, y: 0 });
  assert.ok(!state.isHeld('dodge'));
  assert.ok(!pad.stick.active);
});

test('nút không chồng nhau và nằm trọn trong màn hình', () => {
  for (const a of PAD_BUTTONS) {
    assert.ok(a.x - a.radius >= 0 && a.x + a.radius <= 640, a.label);
    assert.ok(a.y - a.radius >= 0 && a.y + a.radius <= 360, a.label);
    for (const b of PAD_BUTTONS) {
      if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.radius + b.radius, `${a.label}/${b.label}`);
    }
  }
});

test('lệnh bấm sớm hết hạn sau thời gian đệm', () => {
  const { state, tick } = setup();
  state.press('dodge', 'x');
  tick(100);
  assert.ok(state.wants('dodge'));
  tick(200);
  assert.ok(!state.consume('dodge'));
});

test('bàn phím: đi chéo không nhanh hơn, phím ngược nhau triệt tiêu, giữ phím không bấm lặp', () => {
  const { state } = setup();
  const kb = new KeyboardInput(state);
  kb.keyDown('KeyW');
  kb.keyDown('ArrowRight');
  assert.ok(Math.abs(Math.hypot(state.move.x, state.move.y) - 1) < 1e-9);
  kb.keyDown('KeyA');
  assert.equal(state.move.x, 0);
  assert.ok(kb.keyDown('Space'));
  assert.ok(state.consume('attack'));
  kb.keyDown('Space');
  assert.ok(!state.consume('attack'));
  assert.ok(!kb.keyDown('KeyZ'));
  kb.reset();
  assert.deepEqual(state.move, { x: 0, y: 0 });
  assert.ok(!state.isHeld('attack'));
});
