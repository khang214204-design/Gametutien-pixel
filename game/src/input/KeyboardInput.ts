import type { Action, InputState, Vec } from './InputState.ts';

/** Dùng `event.code` (vị trí phím) nên bộ gõ tiếng Việt đang bật vẫn chạy đúng. */
const MOVE_KEYS: Record<string, Vec> = {
  KeyW: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

const ACTION_KEYS: Record<string, Action> = {
  KeyJ: 'attack',
  Space: 'attack',
  KeyK: 'dodge',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
  KeyL: 'skill',
  KeyE: 'interact',
};

export class KeyboardInput {
  private readonly down = new Set<string>();
  private readonly state: InputState;

  constructor(state: InputState) {
    this.state = state;
  }

  attach(target: Window): void {
    target.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (this.keyDown(e.code)) e.preventDefault();
    });
    target.addEventListener('keyup', (e) => this.keyUp(e.code));
  }

  /** Trả về true nếu là phím của game. */
  keyDown(code: string): boolean {
    const action = ACTION_KEYS[code];
    if (!action && !MOVE_KEYS[code]) return false;
    this.down.add(code);
    if (action) this.state.press(action, `key:${code}`);
    else this.updateMove();
    return true;
  }

  keyUp(code: string): void {
    if (!this.down.delete(code)) return;
    const action = ACTION_KEYS[code];
    if (action) this.state.release(action, `key:${code}`);
    else this.updateMove();
  }

  reset(): void {
    for (const code of [...this.down]) this.keyUp(code);
  }

  private updateMove(): void {
    let x = 0;
    let y = 0;
    for (const code of this.down) {
      x += MOVE_KEYS[code]?.x ?? 0;
      y += MOVE_KEYS[code]?.y ?? 0;
    }
    this.state.setMove('keyboard', Math.sign(x), Math.sign(y));
  }
}
