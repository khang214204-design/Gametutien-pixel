/**
 * Chọn ô gạch 16 px cho mặt đất, tự nối mép. KHÔNG import Phaser để mang sang Godot được.
 */
export type Edge =
  | 'nw' | 'n' | 'ne' | 'w' | 'center' | 'e' | 'sw' | 's' | 'se'
  | 'in_nw' | 'in_ne' | 'in_sw' | 'in_se';

/** Loại đất ở ô (x, y); ngoài bản đồ trả về undefined. */
export type GroundAt = (x: number, y: number) => string | undefined;

/** Các loại đất được coi là liền nhau, không vẽ mép ở giữa. */
const JOINS: Record<string, readonly string[]> = {
  dirt: ['dirt', 'plaza', 'bridge'],
  plaza: ['plaza'],
  water: ['water', 'bridge'],
  forest: ['forest'],
};

export const isAutotile = (ground: string): boolean => ground in JOINS;

/** Mép cần vẽ cho góc phần tư (qx, qy) của ô: 0 là trái/trên, 1 là phải/dưới. */
export function edgeAt(at: GroundAt, x: number, y: number, qx: 0 | 1, qy: 0 | 1): Edge {
  const joins = JOINS[at(x, y) ?? ''] ?? [];
  const same = (dx: number, dy: number) => {
    const other = at(x + dx, y + dy);
    return other === undefined || joins.includes(other);
  };
  const dx = qx === 0 ? -1 : 1;
  const dy = qy === 0 ? -1 : 1;
  const row = same(0, dy) ? '' : qy === 0 ? 'n' : 's';
  const col = same(dx, 0) ? '' : qx === 0 ? 'w' : 'e';
  if (row || col) return `${row}${col}` as Edge;
  if (!same(dx, dy)) return `in_${qy === 0 ? 'n' : 's'}${qx === 0 ? 'w' : 'e'}` as Edge;
  return 'center';
}
