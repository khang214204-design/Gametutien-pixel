/**
 * Dữ liệu game. Phần này KHÔNG được import Phaser: các file JSON sẽ mang thẳng sang Godot.
 */
import enemiesJson from './enemies.json' with { type: 'json' };
import itemsJson from './items.json' with { type: 'json' };
import objectsJson from './objects.json' with { type: 'json' };
import paletteJson from './palette.json' with { type: 'json' };
import playerJson from './player.json' with { type: 'json' };
import questsJson from './quests.json' with { type: 'json' };
import biaLangJson from './rooms/bia_lang.json' with { type: 'json' };
import phongThuJson from './rooms/phong_thu.json' with { type: 'json' };
import soundsJson from './sounds.json' with { type: 'json' };

export type Facing = 'down' | 'up' | 'right' | 'left';
export const FACINGS: readonly Facing[] = ['down', 'up', 'right', 'left'];

export interface Size {
  width: number;
  height: number;
}

export type Interaction =
  /** `after`: lời thoại thay thế khi nhiệm vụ đã trả xong. */
  | { action: 'talk' | 'change_look'; lines: string[]; after?: { quest: QuestId; lines: string[] } }
  /** Người giao nhiệm vụ; lời thoại lấy từ quests.json. */
  | { action: 'quest'; quest: QuestId };

/** Chưa nhận, đang làm, đủ đồ để trả, đã trả. */
export type QuestState = 'available' | 'active' | 'ready' | 'done';
export const QUEST_STATES: readonly QuestState[] = ['available', 'active', 'ready', 'done'];

export interface Quest {
  name: string;
  /** Tên người giao, dùng trong dòng nhắc việc. */
  giver: string;
  /** Đem về đủ `count` món `item`; mỗi quái `dropFrom` bị hạ rơi một món. */
  collect: { item: ItemId; count: number; dropFrom: EnemyId };
  /** Linh khí là phần tích lũy để đột phá, khác với linh lực dùng cho chiêu. */
  reward: { linhThach: number; linhKhi: number };
  lines: Record<QuestState, string[]>;
}

export interface ObjectType {
  texture: string;
  body: Size;
  hittable?: boolean;
  /** Phát quầng sáng, tính từ chân lên bao nhiêu pixel. */
  glowHeight?: number;
  /** Quầng sáng lệch ngang so với chân. */
  glowX?: number;
  /** Tâm các cửa sổ sáng đèn: lệch ngang và cao bao nhiêu so với chân. */
  windows?: number[][];
  /** Chỗ khói bếp bay lên, tính như cửa sổ. */
  smoke?: number[];
  /** Số khung hình chạy lặp, cho nhân vật phụ. */
  frames?: number;
  /** Hàng pixel của bàn chân trong khung 64x64 và chiều cao phần hình, cho nhân vật phụ; mặc định 52 và 48. */
  foot?: number;
  height?: number;
}

export interface RoomObject {
  type: string;
  x: number;
  y: number;
  interact?: Interaction;
}

export interface EnemySpawn {
  type: string;
  x: number;
  y: number;
}

export interface Room {
  id: string;
  name: string;
  tileSize: number;
  light?: 'sunset';
  /** Nhạc nền, là tên bài trong sounds.json. */
  music?: MusicName;
  /** Dùng bộ gạch tự nối mép trong assets/world thay cho gạch vẽ tạm. */
  terrain?: boolean;
  legend: Record<string, { tile: string; solid: boolean }>;
  rows: string[];
  spawn: { x: number; y: number; facing: Facing };
  objects: RoomObject[];
  enemies?: EnemySpawn[];
}

export const PLAYER = playerJson;
export type PlayerData = typeof playerJson;
export const OBJECT_TYPES: Record<string, ObjectType> = objectsJson;
export const ENEMIES = enemiesJson;
export type EnemyId = keyof typeof enemiesJson;
export type EnemyData = (typeof enemiesJson)['soi_hoang'];
export type ItemId = keyof typeof itemsJson;
export const ITEMS: Record<ItemId, { name: string; texture: string }> = itemsJson;
export type QuestId = keyof typeof questsJson;
export const QUESTS = questsJson as Record<QuestId, Quest>;

export interface SfxData {
  /** Tên file trong assets/audio, không kèm đuôi. */
  file: string;
  volume: number;
  /** Tốc độ phát; lớn hơn 1 thì ngắn và cao giọng hơn. */
  rate?: number;
  /** Mỗi lần phát lệch cao độ ngẫu nhiên tối đa chừng này (0.05 = 5%). */
  jitter?: number;
  /** Khoảng cách tối thiểu giữa hai lần phát. */
  gapMs?: number;
}
export type SfxName = keyof typeof soundsJson.sfx;
export type MusicName = keyof typeof soundsJson.music;
export const SOUND_MASTER = soundsJson.master;
export const SFX: Record<SfxName, SfxData> = soundsJson.sfx;
export const MUSIC: Record<MusicName, { file: string; volume: number }> = soundsJson.music;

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
  if (room.music && !(room.music in MUSIC)) errors.push(`nhạc nền lạ "${room.music}"`);
  if (!FACINGS.includes(room.spawn.facing)) errors.push(`hướng xuất phát lạ "${room.spawn.facing}"`);
  if (solidAt(room.spawn.x, room.spawn.y) !== false) errors.push('điểm xuất phát nằm trong tường');

  const used = new Set([`${room.spawn.x},${room.spawn.y}`]);
  for (const o of room.objects) {
    const at = `${o.type} (${o.x},${o.y})`;
    if (!OBJECT_TYPES[o.type]) errors.push(`${at}: loại vật chưa khai báo`);
    if (solidAt(o.x, o.y) !== false) errors.push(`${at}: nằm trong tường hoặc ngoài bản đồ`);
    if (used.has(`${o.x},${o.y}`)) errors.push(`${at}: trùng ô`);
    if (o.interact) errors.push(...checkInteraction(o.interact).map((error) => `${at}: ${error}`));
    used.add(`${o.x},${o.y}`);
  }
  for (const e of room.enemies ?? []) {
    const at = `${e.type} (${e.x},${e.y})`;
    if (!(e.type in ENEMIES)) errors.push(`${at}: loại quái chưa khai báo`);
    if (solidAt(e.x, e.y) !== false) errors.push(`${at}: nằm trong tường hoặc ngoài bản đồ`);
    if (used.has(`${e.x},${e.y}`)) errors.push(`${at}: trùng ô`);
    used.add(`${e.x},${e.y}`);
  }
  return errors;
}

function checkInteraction(interact: Interaction): string[] {
  const quest = interact.action === 'quest' ? interact.quest : interact.after?.quest;
  if (quest !== undefined && !(quest in QUESTS)) return [`nhiệm vụ lạ "${quest}"`];
  if (interact.action === 'quest') return [];
  return interact.lines.length === 0 || interact.after?.lines.length === 0 ? ['thiếu lời thoại'] : [];
}

/** Trả về danh sách lỗi của một nhiệm vụ; rỗng nghĩa là hợp lệ. */
export function checkQuest(quest: Quest): string[] {
  const errors: string[] = [];
  const { item, count, dropFrom } = quest.collect;
  if (!(item in ITEMS)) errors.push(`vật phẩm lạ "${item}"`);
  if (!(dropFrom in ENEMIES)) errors.push(`quái lạ "${dropFrom}"`);
  if (!Number.isInteger(count) || count < 1) errors.push(`số lượng sai: ${count}`);
  for (const state of QUEST_STATES) if (!quest.lines[state]?.length) errors.push(`thiếu lời thoại "${state}"`);
  return errors;
}

for (const [id, quest] of Object.entries(QUESTS)) {
  const errors = checkQuest(quest);
  if (errors.length > 0) throw new Error(`Nhiệm vụ ${id} lỗi: ${errors.join('; ')}`);
}

function loadRoom(raw: unknown): Room {
  const room = raw as Room;
  const errors = checkRoom(room);
  if (errors.length > 0) throw new Error(`Phòng "${room.id}" lỗi: ${errors.join('; ')}`);
  return room;
}

export const ROOMS: Record<string, Room> = {
  bia_lang: loadRoom(biaLangJson),
  phong_thu: loadRoom(phongThuJson),
};
export const START_ROOM = 'bia_lang';
