import * as Phaser from 'phaser';
import { realmName, type Stats } from '../core/cultivation.ts';
import { view } from '../core/layout.ts';
import type { QuestLog } from '../core/QuestLog.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { color, isStory, ITEMS, PLAYER, QUESTS, type ColorName, type ItemId, type QuestId } from '../data/index.ts';
import { drawJadeLine, drawJadePanel } from '../ui/jadePanel.ts';
import { PixelText } from '../ui/PixelText.ts';

export interface SystemSource {
  quests: QuestLog;
  stats: Stats;
  read(): { hp: number; qi: number };
  /** Dùng một món; trả về false nếu không dùng được lúc này. */
  use(item: ItemId): boolean;
  /** Mở một món như nhẫn trữ vật; tự đóng bảng. */
  open(item: ItemId): void;
  close(): void;
}

const PAD = 14;
const LINE = 20;
/** Chiều cao một dòng túi đồ, khi có và khi bỏ phần mô tả. */
const FULL_ROW = 38;
const BRIEF_ROW = 25;

/** Bảng hệ thống: chỉ số, nhiệm vụ, túi đồ. Phòng chơi dừng lại khi bảng đang mở. */
export class SystemScene extends Phaser.Scene {
  private source!: SystemSource;
  private closing = false;
  /** Trang túi đồ đang xem. */
  private page = 0;

  constructor() {
    super('System');
  }

  create(data: { source: SystemSource; page?: number }): void {
    this.source = data.source;
    this.page = data.page ?? 0;
    this.closing = false;
    // Chạm ra ngoài bảng cũng đóng; lớp này chặn luôn các nút bên dưới.
    this.add.rectangle(0, 0, view.w, view.h, color('ink_0'), 0.62).setOrigin(0).setInteractive().on('pointerup', () => this.close());

    const width = view.portrait ? view.w - 20 : 600;
    const height = view.portrait ? Math.min(560, view.h - 24) : 316;
    const left = Math.round((view.w - width) / 2);
    const top = view.portrait ? Math.max(12, Math.round((view.h - height) * 0.32)) : 22;
    const box = this.add.graphics();
    drawJadePanel(box, left, top, width, height);
    this.add.zone(left, top, width, height).setOrigin(0).setInteractive();

    new PixelText(this, left + PAD, top + 28, 'Hệ thống', { font: 'body', color: 'aura_3' });
    this.button(left + width - PAD - 58, top + 9, 58, 'Đóng', () => this.close());
    drawJadeLine(box, left + PAD, top + 40, width - PAD * 2);

    const column = view.portrait ? width - PAD * 2 : Math.floor((width - PAD * 3) / 2);
    const right = view.portrait ? left + PAD : left + PAD * 2 + column;
    const below = this.drawStats(box, left + PAD, top + 62, column);
    const next = this.drawQuest(box, right, view.portrait ? below + 16 : top + 62, column);
    const bagTop = next + (view.portrait ? 16 : 12);
    this.drawBag(box, right, bagTop, column, top + height - 8 - bagTop);

    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && ['Escape', 'KeyE', 'KeyI', 'Enter'].includes(e.code)) this.close();
    };
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
    onViewChanged(this, () => this.scene.restart({ source: this.source }));
  }

  private close(): void {
    if (this.closing) return;
    this.closing = true;
    this.scene.stop();
    this.source.close();
  }

  private drawStats(g: Phaser.GameObjects.Graphics, x: number, top: number, width: number): number {
    const { quests, stats } = this.source;
    const { hp, qi } = this.source.read();
    this.text(x, top, 'Thân xác', 'aura_2');
    this.text(x + width, top, PLAYER.name, 'sun_2', 'right');
    const rows: [string, string, ColorName][] = [
      ['Cảnh giới', realmName(quests.tier), 'aura_3'],
      ['Máu', `${Math.ceil(hp)}/${stats.maxHp}`, 'linen_3'],
      ['Linh lực', `${Math.floor(qi)}/${stats.maxQi}`, 'linen_3'],
      ['Sức đánh', String(stats.damage), 'linen_3'],
      ['Chiêu', quests.knows('linh_chuong') ? `${PLAYER.skill.name} (${stats.skillDamage})` : 'Chưa có', 'linen_3'],
    ];
    const debts = (Object.keys(QUESTS) as QuestId[]).reduce((sum, id) => sum + quests.owed(id), 0);
    if (debts > 0) rows.push(['Còn nợ', `${debts} linh thạch`, 'danger_3']);
    if (quests.uyTin > 0) rows.push(['Uy tín', String(quests.uyTin), 'sun_2']);
    let y = top + LINE + 2;
    for (const [label, value, tone] of rows) {
      this.text(x, y, label, 'linen_0');
      this.text(x + width, y, value, tone, 'right');
      y += LINE;
    }
    const cost = quests.nextCost;
    this.text(x, y, 'Linh khí', 'linen_0');
    this.text(x + width, y, cost === null ? String(quests.linhKhi) : `${quests.linhKhi}/${cost}`, 'linen_3', 'right');
    if (cost !== null) {
      g.fillStyle(color('aura_0')).fillRect(x, y + 6, width, 5);
      g.fillStyle(color('aura_2')).fillRect(x, y + 6, Math.round(width * Math.min(1, quests.linhKhi / cost)), 5);
    }
    return y + 24;
  }

  private drawQuest(g: Phaser.GameObjects.Graphics, x: number, top: number, width: number): number {
    const { quests } = this.source;
    if (view.portrait) drawJadeLine(g, x, top - 22, width);
    const { current, tracker } = quests;
    this.text(x, top, 'Nhiệm vụ', 'aura_2');
    if (!current || !tracker) {
      const more = (Object.keys(QUESTS) as QuestId[]).some((id) => quests.state(id) === 'available');
      this.text(x, top + LINE + 2, more ? 'Hỏi người trong làng xem có việc gì.' : 'Tạm thời chưa có việc mới.', 'linen_0');
      return top + LINE * 2 + 12;
    }
    this.text(x + width, top, tracker.title, 'sun_2', 'right');
    let y = top + LINE + 2;
    const all = isStory(current.quest)
      ? current.quest.steps.map(({ goal, marks }) => {
          const done = marks.every((mark) => quests.has(`${current.id}/${mark}`));
          const now = marks.includes(quests.pending(current.id)[0] ?? '');
          return { goal: now ? tracker.goal : goal, done, now };
        })
      : [{ goal: tracker.goal, done: false, now: true }];
    // Cầm ngang thì chỗ thấp, chỉ hiện việc đang làm để dành chỗ cho túi đồ.
    const goals = view.portrait || all.length < 4 ? all : all.filter(({ now }) => now);
    for (const id of quests.open) {
      const other = id === current.id ? null : quests.trackerOf(id);
      if (other) goals.push({ goal: `${other.title}: ${other.goal}`, done: false, now: false });
    }
    for (const { goal, done, now } of goals) {
      g.fillStyle(color(done ? 'aura_1' : now ? 'sun_2' : 'ink_3')).fillRect(x + 1, y - 9, 7, 7);
      if (!done) g.fillStyle(color('ink_0')).fillRect(x + 3, y - 7, 3, 3);
      this.text(x + 15, y, goal, done ? 'ink_3' : now ? 'linen_3' : 'linen_0');
      y += LINE;
    }
    return y + 14;
  }

  private drawBag(g: Phaser.GameObjects.Graphics, x: number, top: number, width: number, height: number): void {
    const { quests } = this.source;
    drawJadeLine(g, x, top - 20, width);
    this.text(x, top, 'Túi đồ', 'aura_2');
    this.text(x + width, top, `${quests.linhThach} linh thạch`, 'sun_2', 'right');
    const { items } = quests;
    if (items.length === 0) this.text(x, top + LINE + 2, 'Chưa có gì.', 'linen_0');
    // Nhiều món quá thì thu dòng lại và bỏ phần mô tả; vẫn không đủ chỗ thì chia trang.
    const room = height - 14;
    const brief = items.length * FULL_ROW > room;
    const size = brief ? 22 : 32;
    const row = brief ? Math.min(28, Math.max(BRIEF_ROW, Math.floor(room / items.length))) : FULL_ROW;
    const fits = Math.max(1, Math.floor(room / row));
    const pages = Math.ceil(items.length / fits);
    const page = Math.min(this.page, Math.max(0, pages - 1));
    if (pages > 1) this.button(x + 58, top - 17, 82, `Trang ${page + 1}/${pages}`, () => this.scene.restart({ source: this.source, page: (page + 1) % pages }), 4);
    items.slice(page * fits, (page + 1) * fits).forEach(({ id, count }, i) => {
      const y = top + 14 + i * row;
      const { name, texture, restoreQi, restoreHp, open, later } = ITEMS[id];
      const about = later && quests.has(later.after) ? later.about : ITEMS[id].about;
      g.fillStyle(color('aura_0')).fillRect(x, y, size, size).fillStyle(color('ink_1')).fillRect(x + 1, y + 1, size - 2, size - 2);
      this.add.image(x + size / 2, y + size / 2, texture);
      this.text(x + size + 8, y + (brief ? 17 : 13), count > 1 ? `${name} x${count}` : name, 'linen_3');
      if (!brief) this.text(x + size + 8, y + 31, about, 'linen_0');
      if (restoreQi || restoreHp) this.button(x + width - 50, y + (brief ? 0 : 4), 50, 'Dùng', () => this.useItem(id), brief ? 1 : 8);
      if (open && quests.pending(open.quest).includes(open.mark)) this.button(x + width - 50, y + (brief ? 0 : 4), 50, 'Mở', () => this.openItem(id), brief ? 1 : 8);
    });
  }

  private openItem(id: ItemId): void {
    if (this.closing) return;
    this.closing = true;
    this.scene.stop();
    this.source.open(id);
  }

  private useItem(id: ItemId): void {
    if (this.source.use(id)) {
      this.scene.restart({ source: this.source, page: this.page });
      return;
    }
    const note = this.text(Math.round(view.w / 2), view.h - 12, ITEMS[id].restoreHp ? 'Máu đang đầy' : 'Linh lực đang đầy', 'danger_3', 'center');
    this.tweens.add({ targets: note, alpha: 0, delay: 900, duration: 300, onComplete: () => note.destroy() });
  }

  private text(x: number, y: number, text: string, tone: ColorName, align: 'left' | 'center' | 'right' = 'left'): PixelText {
    return new PixelText(this, x, y, text, { color: tone, align, outline: null });
  }

  /** Nút chữ; vùng chạm rộng hơn hình để dễ bấm. */
  private button(x: number, y: number, width: number, label: string, onTap: () => void, reach = 8): void {
    const height = 24;
    this.add.graphics().fillStyle(color('aura_1')).fillRect(x, y, width, height).fillStyle(color('aura_0')).fillRect(x + 1, y + 1, width - 2, height - 2);
    this.text(x + Math.round(width / 2), y + 17, label, 'sun_3', 'center');
    this.add.zone(x - 8, y - reach, width + 16, height + reach * 2).setOrigin(0).setInteractive().on('pointerup', onTap);
  }
}
