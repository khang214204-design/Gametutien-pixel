import { interactionsOf, ROOMS, type Flag, type Room } from '../data/index.ts';

const exitsOf = (roomId: string): string[] =>
  ROOMS[roomId]!.objects.flatMap(interactionsOf).flatMap((interact) => (interact.action === 'travel' ? [interact.to] : []));

/** Phòng kế tiếp phải sang để tới `to` nhanh nhất; null khi đang ở đó hoặc không có đường. */
export function nextRoom(from: string, to: string): string | null {
  const queue = [from];
  const cameFrom = new Map<string, string>([[from, from]]);
  for (let room = queue.shift(); room !== undefined; room = queue.shift()) {
    if (room === to) {
      if (to === from) return null;
      while (cameFrom.get(room) !== from) room = cameFrom.get(room)!;
      return room;
    }
    for (const next of exitsOf(room)) {
      if (cameFrom.has(next)) continue;
      cameFrom.set(next, room);
      queue.push(next);
    }
  }
  return null;
}

/** Phòng có chỗ làm việc `quest/mark`, hoặc có người giao `quest`. */
export function roomFor(flag: Flag): string | null {
  const [quest, mark] = flag.split('/');
  for (const room of Object.values(ROOMS)) {
    for (const interact of room.objects.flatMap(interactionsOf)) {
      if ('quest' in interact && interact.quest === quest && ('mark' in interact ? interact.mark : undefined) === mark) return room.id;
    }
  }
  return null;
}

/** Các ô đi bộ tới được từ điểm xuất phát của phòng, dạng "x,y"; chưa tính vật đặt trong phòng. */
export function reachable({ rows, legend, spawn }: Room): Set<string> {
  const seen = new Set([`${spawn.x},${spawn.y}`]);
  const queue = [{ x: spawn.x, y: spawn.y }];
  for (const { x, y } of queue) {
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      if (seen.has(`${nx},${ny}`) || legend[rows[ny]?.[nx] ?? '']?.solid !== false) continue;
      seen.add(`${nx},${ny}`);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}
