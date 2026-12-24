import { ITEMS, QUESTS, type ItemId, type Quest, type QuestId, type QuestState } from '../data/index.ts';

/** Dòng nhắc việc trên màn hình. */
export interface Tracker {
  title: string;
  goal: string;
  ready: boolean;
}

/** Nhiệm vụ, đồ nhặt được và tiền của người chơi. Không phụ thuộc Phaser. */
export class QuestLog {
  linhThach = 0;
  linhKhi = 0;
  private readonly accepted = new Set<QuestId>();
  private readonly finished = new Set<QuestId>();
  private readonly bag = new Map<ItemId, number>();

  state(id: QuestId): QuestState {
    if (this.finished.has(id)) return 'done';
    if (!this.accepted.has(id)) return 'available';
    const { item, count } = QUESTS[id].collect;
    return this.count(item) >= count ? 'ready' : 'active';
  }

  count(item: ItemId): number {
    return this.bag.get(item) ?? 0;
  }

  addItem(item: ItemId): void {
    this.bag.set(item, this.count(item) + 1);
  }

  accept(id: QuestId): boolean {
    if (this.state(id) !== 'available') return false;
    this.accepted.add(id);
    return true;
  }

  /** Giao đồ và nhận thưởng; mỗi nhiệm vụ chỉ trả được một lần. */
  turnIn(id: QuestId): boolean {
    if (this.state(id) !== 'ready') return false;
    const { collect, reward } = QUESTS[id];
    this.bag.set(collect.item, this.count(collect.item) - collect.count);
    this.linhThach += reward.linhThach;
    this.linhKhi += reward.linhKhi;
    this.finished.add(id);
    return true;
  }

  /** Nhiệm vụ đang theo dõi: đã nhận mà chưa trả. */
  get current(): { id: QuestId; quest: Quest; state: QuestState } | null {
    for (const id of this.accepted) {
      if (!this.finished.has(id)) return { id, quest: QUESTS[id], state: this.state(id) };
    }
    return null;
  }

  /** Tên nhiệm vụ và việc cần làm tiếp, để hiện trên màn hình. */
  get tracker(): Tracker | null {
    const { current } = this;
    if (!current) return null;
    const { name, giver, collect } = current.quest;
    const ready = current.state === 'ready';
    const goal = ready ? `Về gặp ${giver}` : `${ITEMS[collect.item].name} ${this.count(collect.item)}/${collect.count}`;
    return { title: name, goal, ready };
  }
}
