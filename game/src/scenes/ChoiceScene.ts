import * as Phaser from 'phaser';
import { view } from '../core/layout.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { color } from '../data/index.ts';
import { PixelText } from '../ui/PixelText.ts';
import { drawPanel } from '../ui/woodPanel.ts';

export interface Choice {
  label: string;
  /** Lý do chưa chọn được; có thì nút mờ đi. */
  blocked?: string;
  pick(): void;
}

export interface ChoiceSource {
  title: string;
  choices: Choice[];
  /** Dòng nhỏ dưới tiêu đề. */
  note?: string;
  /** Gọi trước khi làm theo lựa chọn, hoặc khi đóng lại mà không chọn. */
  close(): void;
}

const PAD = 12;
const ROW = 38;
const GAP = 8;
const WIDTH = 292;

/** Bảng chọn câu trả lời khi nói chuyện. Phòng chơi dừng lại khi bảng đang mở. */
export class ChoiceScene extends Phaser.Scene {
  private source!: ChoiceSource;
  private closing = false;
  /** Đã có ngón chạm xuống sau khi bảng mở; ngón đang nhấc khỏi nút Tương tác thì không tính là chọn. */
  private touched = false;

  constructor() {
    super('Choice');
  }

  create(data: { source: ChoiceSource }): void {
    this.source = data.source;
    this.closing = false;
    this.touched = false;
    this.input.on('pointerdown', () => (this.touched = true));
    const { title, choices, note } = data.source;
    const head = note === undefined ? 34 : 54;
    // Chạm ra ngoài là thôi không chọn; lớp này chặn luôn các nút bên dưới.
    this.add.rectangle(0, 0, view.w, view.h, color('ink_0'), 0.35).setOrigin(0).setInteractive().on('pointerup', () => this.touched && this.close());

    const height = head + choices.length * (ROW + GAP) + PAD - GAP;
    const left = Math.round((view.w - WIDTH) / 2);
    const top = Math.round((view.h - height) * (view.portrait ? 0.58 : 0.5));
    const box = this.add.graphics();
    drawPanel(box, left, top, WIDTH, height);
    this.add.zone(left, top, WIDTH, height).setOrigin(0).setInteractive();
    this.text(left + WIDTH / 2, top + 23, title, 'sun_2');
    if (note !== undefined) this.text(left + WIDTH / 2, top + 42, note, 'linen_0');

    choices.forEach((choice, i) => {
      const y = top + head + i * (ROW + GAP);
      const open = choice.blocked === undefined;
      box.fillStyle(color(open ? 'brass_1' : 'ink_3')).fillRect(left + PAD, y, WIDTH - PAD * 2, ROW);
      box.fillStyle(color(open ? 'wood_0' : 'ink_2')).fillRect(left + PAD + 1, y + 1, WIDTH - PAD * 2 - 2, ROW - 2);
      this.text(left + WIDTH / 2, y + 25, open ? choice.label : `${choice.label} (${choice.blocked})`, open ? 'linen_3' : 'linen_0');
      this.add.zone(left + PAD, y - GAP / 2, WIDTH - PAD * 2, ROW + GAP).setOrigin(0).setInteractive().on('pointerup', () => this.touched && this.pick(choice));
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') this.close();
      const choice = choices[Number(e.key) - 1];
      if (choice) this.pick(choice);
    };
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
    onViewChanged(this, () => this.scene.restart(data));
  }

  private pick(choice: Choice): void {
    if (choice.blocked === undefined && this.close()) choice.pick();
  }

  private close(): boolean {
    if (this.closing) return false;
    this.closing = true;
    this.scene.stop();
    this.source.close();
    return true;
  }

  private text(x: number, y: number, text: string, tone: 'sun_2' | 'linen_3' | 'linen_0'): void {
    new PixelText(this, x, y, text, { color: tone, align: 'center', outline: null });
  }
}
