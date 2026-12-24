import { LANDSCAPE, type View } from '../core/layout.ts';
import type { Action, InputState, Vec } from './InputState.ts';

interface ButtonLook {
  action: Action;
  label: string;
  radius: number;
}

export interface PadButton extends ButtonLook {
  x: number;
  y: number;
}

export const PAD_BUTTONS: readonly ButtonLook[] = [
  { action: 'attack', label: 'Đánh', radius: 38 },
  { action: 'dodge', label: 'Né', radius: 26 },
  { action: 'skill', label: 'Chiêu', radius: 26 },
  { action: 'interact', label: 'Tương tác', radius: 26 },
];

export interface PadLayout {
  view: View;
  buttons: readonly PadButton[];
  /** Chỗ cần ảo nằm khi không ai chạm. */
  home: Vec;
  /** Đặt ngón vào đâu trong vùng này (kể cả viền đen bên trái) thì cần ảo hiện ở đó. */
  zone: { right: number; top: number };
}

export const STICK = { radius: 46, deadZone: 0.18 };

/** Nút Đánh lớn ở góc phải dưới; ba nút kia nằm trên cung tròn quanh nó. */
export function padLayout(view: View): PadLayout {
  // Cầm dọc thì ngón cái với tới cao hơn, và mép dưới còn thanh điều hướng của máy.
  const lift = view.portrait ? 34 : 0;
  const attack = { x: view.w - 62, y: view.h - 62 - lift };
  const arc = 78;
  const onArc = (degrees: number) => ({
    x: Math.round(attack.x + arc * Math.cos((degrees * Math.PI) / 180)),
    y: Math.round(attack.y - arc * Math.sin((degrees * Math.PI) / 180)),
  });
  const spots: Record<Action, Vec> = { attack, dodge: onArc(188), skill: onArc(139), interact: onArc(90) };
  return {
    view,
    buttons: PAD_BUTTONS.map((b) => ({ ...b, ...spots[b.action] })),
    home: { x: view.portrait ? 78 : 88, y: view.h - 88 - lift },
    zone: { right: view.w * 0.45, top: view.portrait ? view.h * 0.45 : 110 },
  };
}

/** Chạm lệch ra ngoài mép nút một chút vẫn tính. */
const BUTTON_SLOP = 7;

/**
 * Cần ảo và nút bấm cho cảm ứng đa điểm. Mỗi ngón (pointerId) chỉ giữ một thứ
 * từ lúc chạm đến lúc nhấc, nên vừa đi vừa đánh không bị giành nhau.
 * Tọa độ theo khung logic đang dùng (core/layout.ts). Không phụ thuộc Phaser.
 */
export class VirtualPad {
  private readonly buttons = new Map<number, Action>();
  private stickId: number | null = null;
  private originX = 0;
  private originY = 0;
  private current = padLayout(LANDSCAPE);
  private readonly state: InputState;

  /** Để vẽ: tâm cần và độ lệch của núm. */
  readonly stick = { active: false, ...this.current.home, dx: 0, dy: 0 };

  constructor(state: InputState) {
    this.state = state;
  }

  get layout(): PadLayout {
    return this.current;
  }

  set layout(next: PadLayout) {
    this.reset();
    this.current = next;
    Object.assign(this.stick, next.home);
  }

  down(id: number, x: number, y: number): void {
    this.up(id);
    const { buttons, zone } = this.current;
    const button = findButton(buttons, x, y);
    if (button) {
      this.buttons.set(id, button.action);
      this.state.press(button.action, `touch:${id}`);
    } else if (this.stickId === null && x < zone.right && y > zone.top) {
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
      Object.assign(this.stick, { active: false, ...this.current.home, dx: 0, dy: 0 });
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

    const { view, zone } = this.current;
    const margin = radius + 6;
    this.stick.active = true;
    this.stick.x = clamp(this.originX, margin, zone.right);
    this.stick.y = clamp(this.originY, margin, view.h - margin);
    this.stick.dx = dx;
    this.stick.dy = dy;
  }
}

function findButton(buttons: readonly PadButton[], x: number, y: number): PadButton | undefined {
  let best: PadButton | undefined;
  let bestGap = BUTTON_SLOP;
  for (const b of buttons) {
    const gap = Math.hypot(x - b.x, y - b.y) - b.radius;
    if (gap <= bestGap) {
      best = b;
      bestGap = gap;
    }
  }
  return best;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
