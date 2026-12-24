import { VIEW_H, VIEW_W } from '../core/layout.ts';
import type { Action, InputState } from './InputState.ts';

export interface PadButton {
  action: Action;
  label: string;
  x: number;
  y: number;
  radius: number;
}

/** Nút Đánh lớn ở góc phải dưới; ba nút kia nằm trên cung tròn quanh nó. */
const ATTACK = { x: 578, y: 298, radius: 38 };
const ARC_RADIUS = 78;
const onArc = (degrees: number) => ({
  x: Math.round(ATTACK.x + ARC_RADIUS * Math.cos((degrees * Math.PI) / 180)),
  y: Math.round(ATTACK.y - ARC_RADIUS * Math.sin((degrees * Math.PI) / 180)),
});

export const PAD_BUTTONS: readonly PadButton[] = [
  { action: 'attack', label: 'Đánh', ...ATTACK },
  { action: 'dodge', label: 'Né', ...onArc(188), radius: 26 },
  { action: 'skill', label: 'Chiêu', ...onArc(139), radius: 26 },
  { action: 'interact', label: 'Tương tác', ...onArc(90), radius: 26 },
];

export const STICK = { homeX: 88, homeY: 272, radius: 46, deadZone: 0.18 };
/** Đặt ngón vào đâu trong vùng này (kể cả viền đen bên trái) thì cần ảo hiện ở đó. */
const STICK_ZONE = { right: VIEW_W * 0.45, top: 110 };
/** Chạm lệch ra ngoài mép nút một chút vẫn tính. */
const BUTTON_SLOP = 7;

/**
 * Cần ảo và nút bấm cho cảm ứng đa điểm. Mỗi ngón (pointerId) chỉ giữ một thứ
 * từ lúc chạm đến lúc nhấc, nên vừa đi vừa đánh không bị giành nhau.
 * Tọa độ theo màn hình logic 640x360. Không phụ thuộc Phaser.
 */
export class VirtualPad {
  private readonly buttons = new Map<number, Action>();
  private stickId: number | null = null;
  private originX = STICK.homeX;
  private originY = STICK.homeY;
  private readonly state: InputState;

  /** Để vẽ: tâm cần và độ lệch của núm. */
  readonly stick = { active: false, x: STICK.homeX, y: STICK.homeY, dx: 0, dy: 0 };

  constructor(state: InputState) {
    this.state = state;
  }

  down(id: number, x: number, y: number): void {
    this.up(id);
    const button = findButton(x, y);
    if (button) {
      this.buttons.set(id, button.action);
      this.state.press(button.action, `touch:${id}`);
    } else if (this.stickId === null && x < STICK_ZONE.right && y > STICK_ZONE.top) {
      this.stickId = id;
      this.originX = x;
      this.originY = y;
      this.updateStick(x, y);
    }
  }

  move(id: number, x: number, y: number): void {
    if (id === this.stickId) this.updateStick(x, y);
  }

  up(id: number): void {
    const action = this.buttons.get(id);
    if (action) {
      this.buttons.delete(id);
      this.state.release(action, `touch:${id}`);
    }
    if (id === this.stickId) {
      this.stickId = null;
      Object.assign(this.stick, { active: false, x: STICK.homeX, y: STICK.homeY, dx: 0, dy: 0 });
      this.state.setMove('touch', 0, 0);
    }
  }

  reset(): void {
    for (const id of [...this.buttons.keys()]) this.up(id);
    if (this.stickId !== null) this.up(this.stickId);
  }

  private updateStick(x: number, y: number): void {
    const { radius, deadZone } = STICK;
    let dx = x - this.originX;
    let dy = y - this.originY;
    const len = Math.hypot(dx, dy);
    if (len > radius) {
      // Tâm cần đi theo ngón tay để đổi hướng được ngay.
      dx *= radius / len;
      dy *= radius / len;
      this.originX = x - dx;
      this.originY = y - dy;
    }
    const tilt = Math.min(len / radius, 1);
    const power = tilt <= deadZone ? 0 : (tilt - deadZone) / (1 - deadZone);
    const angle = Math.atan2(dy, dx);
    this.state.setMove('touch', Math.cos(angle) * power, Math.sin(angle) * power);

    const margin = radius + 6;
    this.stick.active = true;
    this.stick.x = clamp(this.originX, margin, STICK_ZONE.right);
    this.stick.y = clamp(this.originY, margin, VIEW_H - margin);
    this.stick.dx = dx;
    this.stick.dy = dy;
  }
}

function findButton(x: number, y: number): PadButton | undefined {
  let best: PadButton | undefined;
  let bestGap = BUTTON_SLOP;
  for (const b of PAD_BUTTONS) {
    const gap = Math.hypot(x - b.x, y - b.y) - b.radius;
    if (gap <= bestGap) {
      best = b;
      bestGap = gap;
    }
  }
  return best;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
