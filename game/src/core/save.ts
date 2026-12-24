import { FACINGS, ROOMS, START_ROOM, type Facing } from '../data/index.ts';
import { QuestLog, type SavedQuests } from './QuestLog.ts';

/** Tăng số này khi đổi cách ghi mà bản cũ không đọc được nữa. */
const VERSION = 1;
const KEY = 'tu-tien-pixel.save';
/** Bản lưu không đọc được thì cất ở đây, không xóa. */
const BROKEN_KEY = 'tu-tien-pixel.save.hong';

/** Chỗ đứng và tình trạng của nhân vật. Chân tính bằng pixel trong phòng. */
export interface SavedHero {
  room: string;
  x: number;
  y: number;
  facing: Facing;
  hp: number;
  qi: number;
  look: string;
}

export interface SavedGame {
  hero: SavedHero;
  quests: QuestLog;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Một ô lưu duy nhất trong trình duyệt. Mọi thứ ghi theo mã, không theo tên hiển thị. */
export class SaveSlot {
  /** Gọi lại mỗi lần dùng: trình duyệt chặn lưu trữ thì chính việc lấy `localStorage` đã báo lỗi. */
  private readonly open: () => Store;
  private last = '';

  constructor(open: () => Store) {
    this.open = open;
  }

  /** Ghi lại nếu có thay đổi; trả về false khi trình duyệt không cho lưu. */
  write(hero: SavedHero, quests: SavedQuests): boolean {
    const text = JSON.stringify({ version: VERSION, hero, quests });
    if (text === this.last) return true;
    try {
      this.open().setItem(KEY, text);
    } catch {
      return false;
    }
    this.last = text;
    return true;
  }

  /** null khi chưa có bản lưu, hoặc bản lưu hỏng. */
  read(): SavedGame | null {
    let text: string | null = null;
    try {
      text = this.open().getItem(KEY);
      if (text === null) return null;
      return parse(text);
    } catch (error) {
      console.warn('Không đọc được bản lưu:', error);
      if (text !== null) this.setAside(text);
      return null;
    }
  }

  clear(): void {
    this.last = '';
    try {
      this.open().removeItem(KEY);
    } catch {
      // Trình duyệt chặn lưu trữ thì cũng không có gì để xóa.
    }
  }

  private setAside(text: string): void {
    try {
      this.open().setItem(BROKEN_KEY, text);
    } catch {
      // Hết chỗ: đành thôi.
    }
  }
}

function parse(text: string): SavedGame {
  const { version, hero, quests } = JSON.parse(text) as { version: number; hero: SavedHero; quests: SavedQuests };
  if (version !== VERSION) throw new Error(`bản lưu số ${version}, game đọc được số ${VERSION}`);
  if (![hero.x, hero.y, hero.hp, hero.qi].every(Number.isFinite) || !FACINGS.includes(hero.facing)) throw new Error('nhân vật sai');
  // Phòng đã bỏ khỏi game thì về phòng đầu; chỗ đứng sẽ được kiểm tra lại khi dựng phòng.
  const room = Object.hasOwn(ROOMS, hero.room) ? hero.room : START_ROOM;
  return { hero: { ...hero, room }, quests: QuestLog.restore(quests) };
}
