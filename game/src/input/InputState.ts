/**
 * Trạng thái điều khiển chung cho bàn phím và cảm ứng. Không phụ thuộc Phaser.
 */
export type Action = 'attack' | 'dodge' | 'skill' | 'interact';
export const ACTIONS: readonly Action[] = ['attack', 'dodge', 'skill', 'interact'];

export interface Vec {
  x: number;
  y: number;
}

/** Bấm sớm hơn chừng này trước khi hết hồi thì lệnh vẫn được nhận. */
const BUFFER_MS = 160;

export class InputState {
  private readonly moves = new Map<string, Vec>();
  private readonly holders = new Map<Action, Set<string>>(ACTIONS.map((a) => [a, new Set()]));
  private readonly pressedAt = new Map<Action, number>();
  private readonly now: () => number;

  constructor(now: () => number = () => performance.now()) {
    this.now = now;
  }

  /** Hướng đi, độ dài tối đa 1 nên đi chéo không nhanh hơn. */
  get move(): Vec {
    let x = 0;
    let y = 0;
    for (const m of this.moves.values()) {
      x += m.x;
      y += m.y;
    }
    const len = Math.hypot(x, y);
    return len > 1 ? { x: x / len, y: y / len } : { x, y };
  }

  setMove(source: string, x: number, y: number): void {
    this.moves.set(source, { x, y });
  }

  /** `source` phân biệt từng phím, từng ngón tay để nhả ngón này không nhả luôn ngón kia. */
  press(action: Action, source: string): void {
    const holders = this.holders.get(action)!;
    if (holders.has(source)) return;
    holders.add(source);
    this.pressedAt.set(action, this.now());
  }

  release(action: Action, source: string): void {
    this.holders.get(action)!.delete(source);
  }

  isHeld(action: Action): boolean {
    return this.holders.get(action)!.size > 0;
  }

  /** Có lệnh vừa bấm và còn hiệu lực không (chưa lấy ra). */
  wants(action: Action): boolean {
    const at = this.pressedAt.get(action);
    return at !== undefined && this.now() - at <= BUFFER_MS;
  }

  /** Lấy lệnh vừa bấm ra; mỗi lần bấm chỉ được dùng một lần. */
  consume(action: Action): boolean {
    const ok = this.wants(action);
    this.pressedAt.delete(action);
    return ok;
  }

  clear(): void {
    this.moves.clear();
    this.pressedAt.clear();
    for (const holders of this.holders.values()) holders.clear();
  }
}
