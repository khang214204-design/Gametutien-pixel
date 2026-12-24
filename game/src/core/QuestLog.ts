import {
  DEBT_MARKS,
  isCollect,
  isDebt,
  isStory,
  ITEMS,
  QUESTS,
  type CollectQuest,
  type Flag,
  type ItemId,
  type Quest,
  type QuestId,
  type QuestState,
  type Reward,
  type SkillId,
  type StoryQuest,
} from '../data/index.ts';
import { costAfter } from './cultivation.ts';

/** Dòng nhắc việc trên màn hình. */
export interface Tracker {
  title: string;
  goal: string;
  ready: boolean;
}

/** Chuyện vừa xảy ra với nhiệm vụ, để màn chơi báo cho người chơi. */
export interface Progress {
  done: QuestId[];
  started: QuestId[];
}

/** Sổ nhiệm vụ dạng JSON, để lưu lại giữa các lần chơi. */
export interface SavedQuests {
  linhThach: number;
  uyTin: number;
  linhKhi: number;
  tier: number;
  accepted: string[];
  flags: Flag[];
  learned: string[];
  bag: Record<string, number>;
  drained: Record<string, number>;
}

const QUEST_IDS = Object.keys(QUESTS) as QuestId[];

function amount(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0) throw new Error(`số lượng sai: ${String(value)}`);
  return value as number;
}

/** Nhiệm vụ, đồ, tiền và cảnh giới của người chơi. Không phụ thuộc Phaser. */
export class QuestLog {
  linhThach = 0;
  uyTin = 0;
  /** Linh khí tích được, chưa dùng để đột phá. */
  linhKhi = 0;
  /** 0 là phàm nhân, từ 1 là Luyện Khí tầng 1. */
  tier = 0;
  private readonly accepted = new Set<QuestId>();
  /** Nhiệm vụ đã xong ("C1-02"), bước đã xong ("C1-02/an_tang") và quái đã dọn hẳn. */
  private readonly flags = new Set<Flag>();
  private readonly learned = new Set<SkillId>();
  private readonly bag = new Map<ItemId, number>();
  /** Linh khí đã hút ở từng điểm thiền. */
  private readonly drained = new Map<string, number>();

  constructor() {
    this.startStory();
  }

  // --- Lưu và khôi phục ---

  save(): SavedQuests {
    const { linhThach, uyTin, linhKhi, tier } = this;
    return {
      linhThach,
      uyTin,
      linhKhi,
      tier,
      accepted: [...this.accepted],
      flags: [...this.flags],
      learned: [...this.learned],
      bag: Object.fromEntries(this.items.map(({ id, count }) => [id, count])),
      drained: Object.fromEntries(this.drained),
    };
  }

  /** Dựng lại từ bản lưu; báo lỗi nếu số liệu hỏng. Nhiệm vụ và đồ không còn trong game thì bỏ qua. */
  static restore(saved: SavedQuests): QuestLog {
    const log = new QuestLog();
    for (const key of ['linhThach', 'uyTin', 'linhKhi', 'tier'] as const) log[key] = amount(saved[key]);
    log.accepted.clear();
    for (const id of saved.accepted) if (Object.hasOwn(QUESTS, id)) log.accepted.add(id as QuestId);
    for (const flag of saved.flags) log.flags.add(flag);
    for (const skill of saved.learned) log.learned.add(skill as SkillId);
    for (const [item, count] of Object.entries(saved.bag)) if (Object.hasOwn(ITEMS, item)) log.bag.set(item as ItemId, amount(count));
    for (const [spot, used] of Object.entries(saved.drained)) log.drained.set(spot, amount(used));
    // Bản game mới có thể đã thêm nhiệm vụ nối tiếp, hoặc bỏ bớt việc còn lại của nhiệm vụ đang làm.
    for (const id of [...log.accepted]) if (isStory(QUESTS[id]) && log.state(id) === 'active' && log.pending(id).length === 0) log.finish(id);
    log.startStory();
    return log;
  }

  // --- Dấu mốc ---

  has(flag: Flag): boolean {
    return this.flags.has(flag);
  }

  setFlag(flag: Flag): void {
    this.flags.add(flag);
  }

  knows(skill: SkillId): boolean {
    return this.learned.has(skill);
  }

  /** Có kiếm trong tay chưa; trước đó phải đánh tay không. */
  get armed(): boolean {
    return this.count('kiem_sat') > 0;
  }

  // --- Đồ ---

  count(item: ItemId): number {
    return this.bag.get(item) ?? 0;
  }

  addItem(item: ItemId, amount = 1): void {
    this.bag.set(item, this.count(item) + amount);
  }

  /** Dùng một món; trả về false nếu trong túi không còn. */
  takeItem(item: ItemId): boolean {
    if (this.count(item) === 0) return false;
    this.addItem(item, -1);
    return true;
  }

  /** Đồ đang có, theo thứ tự trong items.json. */
  get items(): { id: ItemId; count: number }[] {
    return (Object.keys(ITEMS) as ItemId[]).map((id) => ({ id, count: this.count(id) })).filter(({ count }) => count > 0);
  }

  // --- Nhiệm vụ ---

  state(id: QuestId): QuestState {
    if (this.flags.has(id)) return 'done';
    const quest = QUESTS[id];
    if (!this.accepted.has(id)) return quest.requires && !this.flags.has(quest.requires) ? 'locked' : 'available';
    return isCollect(quest) && this.count(quest.collect.item) >= quest.collect.count ? 'ready' : 'active';
  }

  accept(id: QuestId): boolean {
    // Món nợ không cần nhận: nói chuyện xong là chọn luôn.
    if (this.state(id) !== 'available' || isDebt(QUESTS[id])) return false;
    this.accepted.add(id);
    const quest = QUESTS[id];
    if (isCollect(quest) && quest.lend) this.addItem(quest.lend);
    return true;
  }

  /** Giao đồ và nhận thưởng; mỗi nhiệm vụ chỉ trả được một lần. */
  turnIn(id: QuestId): Progress | null {
    const quest = QUESTS[id];
    if (!isCollect(quest) || this.state(id) !== 'ready') return null;
    this.addItem(quest.collect.item, -quest.collect.count);
    return this.finish(id);
  }

  /** Còn nợ bao nhiêu linh thạch ở nhiệm vụ này; 0 khi chưa nói tới hoặc đã trả hết. */
  owed(id: QuestId): number {
    const quest = QUESTS[id];
    return isDebt(quest) && this.has(id) && !this.has(`${id}/${DEBT_MARKS.pay}`) ? quest.debt : 0;
  }

  /** Trả nợ, ngay từ đầu hoặc sau khi đã khất; trả về null nếu không có nợ hoặc không đủ tiền. */
  payDebt(id: QuestId): Progress | null {
    const quest = QUESTS[id];
    const first = this.state(id) === 'available';
    if (!isDebt(quest) || !(first || this.owed(id) > 0) || this.linhThach < quest.debt) return null;
    this.linhThach -= quest.debt;
    this.flags.add(`${id}/${DEBT_MARKS.pay}`);
    this.give(quest.paidReward);
    return first ? this.finish(id) : { done: [], started: [] };
  }

  /** Xin khất: xong nhiệm vụ, món nợ vẫn còn. */
  deferDebt(id: QuestId): Progress | null {
    if (!isDebt(QUESTS[id]) || this.state(id) !== 'available') return null;
    this.flags.add(`${id}/${DEBT_MARKS.defer}`);
    return this.finish(id);
  }

  /** Dấu của nhiệm vụ cốt truyện đang cần làm ngay lúc này. */
  pending(id: QuestId): string[] {
    const quest = QUESTS[id];
    if (!isStory(quest) || this.state(id) !== 'active') return [];
    const step = quest.steps.find(({ marks }) => marks.some((mark) => !this.has(`${id}/${mark}`)));
    return step?.marks.filter((mark) => !this.has(`${id}/${mark}`)) ?? [];
  }

  /** Làm xong một việc trong bước hiện tại; trả về null nếu chưa tới lượt việc đó. */
  mark(id: QuestId, mark: string): Progress | null {
    if (!this.pending(id).includes(mark)) return null;
    this.flags.add(`${id}/${mark}`);
    const found = (QUESTS[id] as StoryQuest).finds?.[mark];
    if (found) this.addItem(found);
    return this.pending(id).length > 0 ? { done: [], started: [] } : this.finish(id);
  }

  /** Nhiệm vụ đang theo dõi: đã nhận mà chưa xong. */
  get current(): { id: QuestId; quest: Quest; state: QuestState } | null {
    for (const id of this.accepted) {
      if (!this.flags.has(id)) return { id, quest: QUESTS[id], state: this.state(id) };
    }
    return null;
  }

  /** Món đang phải săn, nếu nhiệm vụ hiện tại là đi săn và còn thiếu. */
  get hunt(): CollectQuest['collect'] | null {
    const { current } = this;
    return current?.state === 'active' && isCollect(current.quest) ? current.quest.collect : null;
  }

  /** Tên nhiệm vụ và việc cần làm tiếp, để hiện trên màn hình. */
  get tracker(): Tracker | null {
    const { current } = this;
    if (!current) return null;
    const { id, quest } = current;
    if (isStory(quest)) {
      const left = this.pending(id);
      const step = quest.steps.find(({ marks }) => marks.some((mark) => left.includes(mark)))!;
      const total = step.marks.length;
      const goal = total > 1 ? `${step.goal} ${total - left.length}/${total}` : step.goal;
      return { title: quest.name, goal, ready: false };
    }
    // Món nợ không có lúc "đang làm" nên không bao giờ tới đây.
    if (!isCollect(quest)) return null;
    const { giver, collect } = quest;
    const ready = current.state === 'ready';
    const goal = ready ? `Về gặp ${giver}` : `${ITEMS[collect.item].name} ${this.count(collect.item)}/${collect.count}`;
    return { title: quest.name, goal, ready };
  }

  private finish(id: QuestId): Progress {
    this.flags.add(id);
    this.give(QUESTS[id].reward);
    return { done: [id], started: this.startStory() };
  }

  private give({ linhThach = 0, linhKhi = 0, uyTin = 0, items = {}, learn }: Reward): void {
    this.linhThach += linhThach;
    this.linhKhi += linhKhi;
    this.uyTin += uyTin;
    for (const [item, amount] of Object.entries(items)) this.addItem(item as ItemId, amount);
    if (learn) this.learned.add(learn);
  }

  /** Nhiệm vụ cốt truyện tự bắt đầu khi nhiệm vụ trước đã xong. */
  private startStory(): QuestId[] {
    return QUEST_IDS.filter((id) => isStory(QUESTS[id]) && this.accept(id));
  }

  // --- Tu luyện ---

  /** Linh khí cần để lên tầng kế; null khi chưa có đường lên tiếp. */
  get nextCost(): number | null {
    return costAfter(this.tier);
  }

  get canBreakThrough(): boolean {
    return this.nextCost !== null && this.linhKhi >= this.nextCost;
  }

  /** Điểm thiền còn linh khí để hút không. */
  hasQiAt(spot: string, pool: number): boolean {
    return (this.drained.get(spot) ?? 0) < pool;
  }

  /** Hút linh khí ở điểm thiền, không quá phần còn lại của điểm đó; trả về lượng nhận được. */
  absorb(spot: string, amount: number, pool: number): number {
    const used = this.drained.get(spot) ?? 0;
    const gained = Math.min(amount, pool - used);
    if (gained <= 0) return 0;
    this.drained.set(spot, used + gained);
    this.linhKhi += gained;
    return gained;
  }

  /** Lên một tầng, tiêu linh khí của tầng đó. */
  breakThrough(): Progress | null {
    if (!this.canBreakThrough) return null;
    this.linhKhi -= this.nextCost!;
    this.tier += 1;
    const { current } = this;
    const reached = current && isStory(current.quest) && current.quest.tier !== undefined && this.tier >= current.quest.tier;
    return (reached && this.mark(current.id, this.pending(current.id)[0]!)) || { done: [], started: [] };
  }

  // --- Chơi thử ---

  /** Coi như đã xong mọi nhiệm vụ đứng trước `id`, để vào thẳng đoạn cần thử. */
  skipTo(id: QuestId): void {
    for (const before of QUEST_IDS.slice(0, QUEST_IDS.indexOf(id))) {
      const quest = QUESTS[before];
      if (isStory(quest)) {
        this.tier = Math.max(this.tier, quest.tier ?? 0);
        for (const mark of quest.steps.flatMap(({ marks }) => marks)) this.mark(before, mark);
      } else if (isDebt(quest)) {
        this.deferDebt(before);
      } else {
        this.accept(before);
        this.addItem(quest.collect.item, quest.collect.count);
        this.turnIn(before);
      }
    }
  }
}
