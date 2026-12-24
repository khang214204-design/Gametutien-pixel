import { interactionsOf, ROOMS, type Flag } from '../data/index.ts';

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
