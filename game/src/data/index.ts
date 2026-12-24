/**
 * Dữ liệu game. Phần này KHÔNG được import Phaser: các file JSON sẽ mang thẳng sang Godot.
 */
import objectsJson from './objects.json' with { type: 'json' };
import paletteJson from './palette.json' with { type: 'json' };
import playerJson from './player.json' with { type: 'json' };
import phongThuJson from './rooms/phong_thu.json' with { type: 'json' };

export type Facing = 'down' | 'up' | 'right' | 'left';
export const FACINGS: readonly Facing[] = ['down', 'up', 'right', 'left'];

export interface Size {
  width: number;
  height: number;
}

export interface Interaction {
  action: 'talk' | 'change_look';
  lines: string[];
}

export interface ObjectType {
  texture: string;
  body: Size;
  hittable?: boolean;
  /** Phát quầng sáng, tính từ chân lên bao nhiêu pixel. */
  glowHeight?: number;
}

export interface RoomObject {
  type: string;
  x: number;
  y: number;
  interact?: Interaction;
}

export interface Room {
  id: string;
  name: string;
  tileSize: number;
  light?: 'sunset';
  legend: Record<string, { tile: string; solid: boolean }>;
  rows: string[];
  spawn: { x: number; y: number; facing: Facing };
  objects: RoomObject[];
}

export const PLAYER = playerJson;
export type PlayerData = typeof playerJson;
export const OBJECT_TYPES: Record<string, ObjectType> = objectsJson;
export const PALETTE = paletteJson;
export type ColorName = keyof typeof paletteJson;

/** Màu dạng số 0xRRGGBB cho engine. */
export const color = (name: ColorName): number => Number.parseInt(PALETTE[name].slice(1), 16);

/** Trả về danh sách lỗi của một phòng; rỗng nghĩa là hợp lệ. */
export function checkRoom(room: Room): string[] {
  const errors: string[] = [];
  const width = room.rows[0]?.length ?? 0;
  if (width === 0) errors.push('bản đồ rỗng');
  const solidAt = (x: number, y: number): boolean | undefined =>
    room.legend[room.rows[y]?.[x] ?? '']?.solid;

  room.rows.forEach((row, y) => {
    if (row.length !== width) errors.push(`hàng ${y} dài ${row.length}, cần ${width}`);
    for (const ch of row) if (!room.legend[ch]) errors.push(`hàng ${y}: ký hiệu lạ "${ch}"`);
  });
  if (!FACINGS.includes(room.spawn.facing)) errors.push(`hướng xuất phát lạ "${room.spawn.facing}"`);
  if (solidAt(room.spawn.x, room.spawn.y) !== false) errors.push('điểm xuất phát nằm trong tường');

  const used = new Set([`${room.spawn.x},${room.spawn.y}`]);
  for (const o of room.objects) {
    const at = `${o.type} (${o.x},${o.y})`;
    if (!OBJECT_TYPES[o.type]) errors.push(`${at}: loại vật chưa khai báo`);
    if (solidAt(o.x, o.y) !== false) errors.push(`${at}: nằm trong tường hoặc ngoài bản đồ`);
    if (used.has(`${o.x},${o.y}`)) errors.push(`${at}: trùng ô`);
    if (o.interact && o.interact.lines.length === 0) errors.push(`${at}: thiếu lời thoại`);
    used.add(`${o.x},${o.y}`);
  }
  return errors;
}

function loadRoom(raw: unknown): Room {
  const room = raw as Room;
  const errors = checkRoom(room);
  if (errors.length > 0) throw new Error(`Phòng "${room.id}" lỗi: ${errors.join('; ')}`);
  return room;
}

export const ROOMS: Record<string, Room> = { phong_thu: loadRoom(phongThuJson) };
