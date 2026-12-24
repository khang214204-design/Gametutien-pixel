/**
 * Dữ liệu game. Phần này KHÔNG được import Phaser: các file JSON sẽ mang thẳng sang Godot.
 */
import cultivationJson from './cultivation.json' with { type: 'json' };
import enemiesJson from './enemies.json' with { type: 'json' };
import itemsJson from './items.json' with { type: 'json' };
import objectsJson from './objects.json' with { type: 'json' };
import paletteJson from './palette.json' with { type: 'json' };
import playerJson from './player.json' with { type: 'json' };
import questsJson from './quests.json' with { type: 'json' };
import biaLangJson from './rooms/bia_lang.json' with { type: 'json' };
import hangTanTuJson from './rooms/hang_tan_tu.json' with { type: 'json' };
import phongThuJson from './rooms/phong_thu.json' with { type: 'json' };
import rungBienGioiJson from './rooms/rung_bien_gioi.json' with { type: 'json' };
import rungNgoaiJson from './rooms/rung_ngoai.json' with { type: 'json' };
import shopsJson from './shops.json' with { type: 'json' };
import soundsJson from './sounds.json' with { type: 'json' };

export type Facing = 'down' | 'up' | 'right' | 'left';
export const FACINGS: readonly Facing[] = ['down', 'up', 'right', 'left'];

export interface Size {
  width: number;
  height: number;
}

/** Dấu mốc đã đạt: mã nhiệm vụ đã xong ("C1-02") hoặc một việc trong đó ("C1-02/an_tang"). */
export type Flag = string;

export interface Spot {
  x: number;
  y: number;
  facing: Facing;
}

export type Interaction = {
  /** Chữ trên nút Tương tác khi đứng gần; bỏ trống thì tự chọn theo loại. */
  label?: string;
} & (
  | {
      action: 'talk' | 'change_look';
      lines: string[];
      /** Lời thoại thay thế khi nhiệm vụ đã trả xong. */
      after?: { quest: QuestId; lines: string[] };
    }
  /** Người giao nhiệm vụ; lời thoại lấy từ quests.json. */
  | { action: 'quest'; quest: QuestId }
  /** Một việc của nhiệm vụ cốt truyện, chỉ dùng được khi tới lượt. `cut`: màn hình tối đi kèm dòng chữ này. */
  | { action: 'step'; quest: QuestId; mark: string; lines: string[]; cut?: string }
  /** Sang phòng khác. Chưa có dấu `needs` thì chỉ hiện `blocked`. */
  | {
      action: 'travel';
      to: string;
      at: Spot;
      needs?: Flag;
      blocked?: string[];
      /** Việc coi như xong khi đi qua. */
      quest?: QuestId;
      mark?: string;
      /** Dòng chữ lúc chuyển cảnh, chỉ hiện lần đầu. */
      cut?: string;
    }
  /** Giữ nút để thiền: mỗi giây nhận `perSec` linh khí, cả điểm có `pool`. */
  | { action: 'meditate'; spot: string; perSec: number; pool: number }
  /** Hái một món cho nhiệm vụ thu thập đang làm; `id` là dấu ghi vào sổ, mỗi chỗ một dấu riêng, hái rồi thì vật biến mất. */
  | { action: 'gather'; quest: QuestId; id: string }
);

/** Chưa mở, chưa nhận, đang làm, đủ đồ để trả, đã trả. */
export type QuestState = 'locked' | 'available' | 'active' | 'ready' | 'done';
export const QUEST_STATES: readonly QuestState[] = ['locked', 'available', 'active', 'ready', 'done'];

export type SkillId = 'linh_chuong';

export interface Reward {
  linhThach?: number;
  /** Phần tích lũy để đột phá, khác với linh lực dùng cho chiêu. */
  linhKhi?: number;
  items?: Partial<Record<ItemId, number>>;
  /** Uy tín trong làng. */
  uyTin?: number;
  learn?: SkillId;
  /** Phần thưởng không phải tiền và linh khí, viết thành chữ. */
  note?: string;
}

interface QuestBase {
  name: string;
  /** Nhiệm vụ phải xong trước; nhiều nhiệm vụ thì phải xong hết. */
  requires?: QuestId | QuestId[];
  reward: Reward;
}

/** Việc có người giao: đem về đủ `count` món `item`. Mỗi quái `dropFrom` bị hạ rơi một món; không có thì đi hái (`gather`). */
export interface CollectQuest extends QuestBase {
  /** Tên người giao, dùng trong dòng nhắc việc. */
  giver: string;
  collect: { item: ItemId; count: number; dropFrom?: EnemyId };
  lines: Record<QuestState, string[]>;
}

/** Nhiệm vụ cốt truyện: tự nhận, làm lần lượt từng bước, xong bước cuối thì tự trả. */
export interface StoryQuest extends QuestBase {
  /** Các dấu trong cùng một bước làm theo thứ tự nào cũng được. */
  steps: { goal: string; marks: string[] }[];
  /** Phần nhận được ngay khi xong một dấu. */
  gains?: Partial<Record<string, Reward>>;
  /** Lời nhân vật chính tự nói lúc nhiệm vụ bắt đầu. */
  intro?: string[];
  /** Tầng phải đạt: có một dấu tên `tang_<tier>`, tới lượt mà đã đủ tầng thì tự xong. */
  tier?: number;
}

/** Món nợ: trả ngay hoặc khất đều xong nhiệm vụ; khất thì còn nợ, trả lúc nào cũng được. */
export interface DebtQuest extends QuestBase {
  giver: string;
  /** Số linh thạch đang nợ, không tính lãi. */
  debt: number;
  /** Thưởng thêm khi trả hết nợ, dù trả ngay hay trả sau. */
  paidReward: Reward;
  /** Cửa hàng của chủ nợ, mở sau khi đã nói xong chuyện nợ. */
  shop?: ShopId;
  lines: Record<'locked' | 'available' | 'pay' | 'defer' | 'owing' | 'settle' | 'done', string[]>;
}
/** Dấu ghi lại lựa chọn với món nợ, ví dụ "C1-05/khat". */
export const DEBT_MARKS = { pay: 'tra', defer: 'khat' } as const;

export type Quest = CollectQuest | StoryQuest | DebtQuest;
/** Dấu của việc đạt tới tầng yêu cầu. */
export const tierMark = (tier: number): string => `tang_${tier}`;
export const requirementsOf = ({ requires = [] }: Quest): QuestId[] => (Array.isArray(requires) ? requires : [requires]);
export const isStory = (quest: Quest): quest is StoryQuest => 'steps' in quest;
export const isCollect = (quest: Quest): quest is CollectQuest => 'collect' in quest;
export const isDebt = (quest: Quest): quest is DebtQuest => 'debt' in quest;

export interface ObjectType {
  texture: string;
  body: Size;
  hittable?: boolean;
  /** Nằm sát đất: không cản đường, không đổ bóng, luôn ở dưới chân nhân vật. */
  flat?: boolean;
  /** Quầng sáng: nắng ấm hoặc linh khí. */
  glow?: 'sun' | 'aura';
  /** Tâm quầng sáng cao hơn chân bao nhiêu pixel. */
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
  /** Có nhiều mục thì dùng mục đầu tiên đang hợp lúc. */
  interact?: Interaction | Interaction[];
  /** Chỉ xuất hiện sau khi có dấu này. */
  after?: Flag;
  /** Biến mất khi có dấu này. */
  until?: Flag;
}

export interface EnemySpawn {
  type: string;
  x: number;
  y: number;
  /** Hạ một lần là thôi, không xuất hiện lại. */
  once?: boolean;
}

/** Sáng sớm, chiều nắng, đêm trăng ngoài trời, trong hang. */
export type Light = 'morning' | 'sunset' | 'dusk' | 'cave';

export interface Room {
  id: string;
  name: string;
  tileSize: number;
  light?: Light;
  /** Nhạc nền, là tên bài trong sounds.json. */
  music?: MusicName;
  /** Ánh sáng và nhạc đổi khi có dấu này. */
  later?: { after: Flag; light: Light; music: MusicName };
  /** Bộ gạch tự nối mép trong assets/world; bỏ trống thì dùng gạch vẽ tạm. */
  terrain?: 'forest' | 'cave';
  legend: Record<string, { tile: string; solid: boolean }>;
  rows: string[];
  spawn: Spot;
  objects: RoomObject[];
  enemies?: EnemySpawn[];
}

export const PLAYER = playerJson;
export type PlayerData = typeof playerJson;
export const OBJECT_TYPES = objectsJson as Record<string, ObjectType>;
export const ENEMIES = enemiesJson;
export type EnemyId = keyof typeof enemiesJson;
export type EnemyData = (typeof enemiesJson)['soi_hoang'];
export type ItemId = keyof typeof itemsJson;
export interface ItemData {
  name: string;
  texture: string;
  about: string;
  /** Dùng thì hồi chừng này linh lực. */
  restoreQi?: number;
  /** Dùng thì hồi chừng này máu. */
  restoreHp?: number;
  /** Mở ra từ túi đồ khi nhiệm vụ cốt truyện tới lượt việc này. */
  open?: { quest: QuestId; mark: string; lines: string[] };
  /** Mô tả đổi khi có dấu này. */
  later?: { after: Flag; about: string };
}
export const ITEMS = itemsJson as Record<ItemId, ItemData>;
export type QuestId = keyof typeof questsJson;
export const QUESTS = questsJson as Record<QuestId, Quest>;
export type ShopId = keyof typeof shopsJson;
export interface Shop {
  name: string;
  /** Giá tính bằng linh thạch (docs/DAC_TA_CHUONG_1.md, mục 6). */
  sells: { item: ItemId; price: number }[];
}
export const SHOPS = shopsJson as Record<ShopId, Shop>;
/** Linh khí cần cho tầng 1 đến 10 và chỉ số tăng mỗi tầng (docs/DAC_TA_CHUONG_1.md, mục 4 và 5). */
export const CULTIVATION = cultivationJson;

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

export function interactionsOf(object: RoomObject): Interaction[] {
  return object.interact === undefined ? [] : Array.isArray(object.interact) ? object.interact : [object.interact];
}

/** Dấu có tồn tại trong quests.json không. */
export function isFlag(flag: Flag): boolean {
  const [id = '', mark] = flag.split('/');
  if (!(id in QUESTS)) return false;
  const quest = QUESTS[id as QuestId];
  if (mark !== undefined && isDebt(quest)) return Object.values<string>(DEBT_MARKS).includes(mark);
  return mark === undefined || (isStory(quest) && quest.steps.some(({ marks }) => marks.includes(mark)));
}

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

  if (room.later && !isFlag(room.later.after)) errors.push(`dấu lạ "${room.later.after}"`);

  const used = new Set([`${room.spawn.x},${room.spawn.y}`]);
  for (const o of room.objects) {
    const at = `${o.type} (${o.x},${o.y})`;
    if (!OBJECT_TYPES[o.type]) errors.push(`${at}: loại vật chưa khai báo`);
    if (solidAt(o.x, o.y) !== false) errors.push(`${at}: nằm trong tường hoặc ngoài bản đồ`);
    // Vật thay chỗ nhau theo cốt truyện thì được chung ô.
    const swaps = room.objects.some((p) => p !== o && p.x === o.x && p.y === o.y && p.until !== undefined && p.until === o.after);
    if (used.has(`${o.x},${o.y}`) && !swaps) errors.push(`${at}: trùng ô`);
    for (const flag of [o.after, o.until]) if (flag !== undefined && !isFlag(flag)) errors.push(`${at}: dấu lạ "${flag}"`);
    for (const interact of interactionsOf(o)) errors.push(...checkInteraction(interact).map((error) => `${at}: ${error}`));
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
  const errors: string[] = [];
  const known = (quest: string | undefined) => {
    if (quest !== undefined && !(quest in QUESTS)) errors.push(`nhiệm vụ lạ "${quest}"`);
  };
  switch (interact.action) {
    case 'quest':
      known(interact.quest);
      break;
    case 'step':
      if (!isFlag(`${interact.quest}/${interact.mark}`)) errors.push(`việc lạ "${interact.quest}/${interact.mark}"`);
      break;
    case 'travel':
      if (interact.quest && !isFlag(`${interact.quest}/${interact.mark}`)) errors.push(`việc lạ "${interact.quest}/${interact.mark}"`);
      if (interact.needs !== undefined && !isFlag(interact.needs)) errors.push(`dấu lạ "${interact.needs}"`);
      if (interact.needs !== undefined && !interact.blocked?.length) errors.push('thiếu lời báo chưa đi được');
      break;
    case 'meditate':
      if (interact.perSec <= 0 || interact.pool < 0) errors.push('lượng linh khí sai');
      break;
    case 'gather': {
      known(interact.quest);
      const quest = QUESTS[interact.quest];
      if (quest && (!isCollect(quest) || quest.collect.dropFrom !== undefined)) errors.push(`"${interact.quest}" không phải việc đi hái`);
      break;
    }
    default:
      known(interact.after?.quest);
      if (interact.lines.length === 0 || interact.after?.lines.length === 0) errors.push('thiếu lời thoại');
  }
  return errors;
}

/** Trả về danh sách lỗi của một nhiệm vụ; rỗng nghĩa là hợp lệ. */
export function checkQuest(quest: Quest): string[] {
  const errors: string[] = [];
  for (const id of requirementsOf(quest)) if (!(id in QUESTS)) errors.push(`nhiệm vụ lạ "${id}"`);
  const items = [...Object.keys(quest.reward.items ?? {})];
  if (isStory(quest)) {
    const marks = quest.steps.flatMap((step) => step.marks);
    if (marks.length === 0 || quest.steps.some((step) => step.marks.length === 0)) errors.push('có bước trống');
    if (new Set(marks).size !== marks.length) errors.push('trùng dấu');
    for (const [mark, gain] of Object.entries(quest.gains ?? {})) {
      if (!marks.includes(mark)) errors.push(`dấu lạ "${mark}"`);
      items.push(...Object.keys(gain?.items ?? {}));
    }
    if (quest.tier !== undefined && !marks.includes(tierMark(quest.tier))) errors.push(`thiếu dấu "${tierMark(quest.tier)}"`);
  } else if (isDebt(quest)) {
    items.push(...Object.keys(quest.paidReward.items ?? {}));
    if (quest.shop !== undefined && !(quest.shop in SHOPS)) errors.push(`cửa hàng lạ "${quest.shop}"`);
    if (!Number.isInteger(quest.debt) || quest.debt < 1) errors.push(`số nợ sai: ${quest.debt}`);
    for (const [name, lines] of Object.entries(quest.lines)) if (lines.length === 0) errors.push(`thiếu lời thoại "${name}"`);
  } else {
    const { item, count, dropFrom } = quest.collect;
    items.push(item);
    if (dropFrom !== undefined && !(dropFrom in ENEMIES)) errors.push(`quái lạ "${dropFrom}"`);
    if (!Number.isInteger(count) || count < 1) errors.push(`số lượng sai: ${count}`);
    for (const state of QUEST_STATES) if (!quest.lines[state]?.length) errors.push(`thiếu lời thoại "${state}"`);
  }
  for (const item of items) if (!(item in ITEMS)) errors.push(`vật phẩm lạ "${item}"`);
  return errors;
}

for (const [id, quest] of Object.entries(QUESTS)) {
  const errors = checkQuest(quest);
  if (errors.length > 0) throw new Error(`Nhiệm vụ ${id} lỗi: ${errors.join('; ')}`);
}

for (const [id, { open, later }] of Object.entries(ITEMS)) {
  for (const flag of [open && `${open.quest}/${open.mark}`, later?.after]) if (flag !== undefined && !isFlag(flag)) throw new Error(`Vật phẩm ${id} lỗi: dấu lạ "${flag}"`);
}
for (const [id, { sells }] of Object.entries(SHOPS)) {
  for (const { item, price } of sells) if (!(item in ITEMS) || !Number.isInteger(price) || price < 1) throw new Error(`Cửa hàng ${id} lỗi: ${item} giá ${price}`);
}

function loadRoom(raw: unknown): Room {
  const room = raw as Room;
  const errors = checkRoom(room);
  if (errors.length > 0) throw new Error(`Phòng "${room.id}" lỗi: ${errors.join('; ')}`);
  return room;
}

export const ROOMS: Record<string, Room> = {
  rung_ngoai: loadRoom(rungNgoaiJson),
  hang_tan_tu: loadRoom(hangTanTuJson),
  bia_lang: loadRoom(biaLangJson),
  rung_bien_gioi: loadRoom(rungBienGioiJson),
  phong_thu: loadRoom(phongThuJson),
};
/** Phòng tỉnh lại sau cảnh mở đầu. */
export const START_ROOM = 'rung_ngoai';
/** Phòng bắt đầu từng đoạn khi chơi thử bằng ?quest=<mã>. */
export const QUEST_ROOMS: Record<QuestId, string> = {
  'C1-01': 'rung_ngoai',
  'C1-02': 'hang_tan_tu',
  'C1-03': 'hang_tan_tu',
  'C1-04': 'hang_tan_tu',
  'C1-05': 'bia_lang',
  'C1-06': 'bia_lang',
  'C1-07': 'bia_lang',
  'C1-09': 'bia_lang',
  'C1-10': 'bia_lang',
};
