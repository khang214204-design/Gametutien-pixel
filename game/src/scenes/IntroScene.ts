import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/GameAudio.ts';
import { view } from '../core/layout.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { color } from '../data/index.ts';
import { PixelText, wrapText } from '../ui/PixelText.ts';

const WIDTH = 640;
const HEIGHT = 220;
/** Chân người đi bộ và bánh xe trong tranh. */
const WALK_Y = 157;
const TRUCK_Y = 196;
/** Xe chạm tới giữa tranh đúng lúc tiếng va chạm trong truck.wav. */
const CRASH_MS = 1660;

type Beat = 'walk' | 'crash' | 'dark';
const CAPTIONS: { text: string; beat: Beat; ms: number }[] = [
  { text: 'Mười một giờ đêm. Mưa vừa tạnh.', beat: 'walk', ms: 3000 },
  { text: 'Tan ca muộn, đi bộ về phòng trọ như mọi ngày.', beat: 'walk', ms: 3400 },
  { text: '', beat: 'crash', ms: 3300 },
  { text: 'Không thấy đau.', beat: 'dark', ms: 2200 },
  { text: 'Chỉ nghe tiếng gió, và mùi lá thông.', beat: 'dark', ms: 3000 },
];

/** Cảnh mở đầu: tai nạn ở thế giới hiện đại, ngay trước khi tỉnh lại trong rừng. */
export class IntroScene extends Phaser.Scene {
  private step = 0;
  private timer: Phaser.Time.TimerEvent | null = null;
  private stage!: Phaser.GameObjects.Container;
  private walker!: Phaser.GameObjects.Sprite;
  private truck!: Phaser.GameObjects.Image;
  private beams!: Phaser.GameObjects.Graphics;
  private caption!: PixelText;
  private leaving = false;

  constructor() {
    super('Intro');
  }

  create(data: { step?: number }): void {
    this.step = data.step ?? 0;
    this.leaving = false;
    const audio = this.registry.get('audio') as GameAudio;
    void audio.playMusic(null);

    const left = Math.round((view.w - WIDTH) / 2);
    const top = Math.round(view.portrait ? view.h * 0.3 : 36);
    this.walker = this.add.sprite(WIDTH / 2 - 128, WALK_Y, 'intro-walker', 0).setOrigin(0.5, 1);
    this.truck = this.add.image(WIDTH + 260, TRUCK_Y, 'intro-truck').setOrigin(0, 1);
    this.beams = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.stage = this.add.container(left, top, [this.add.image(0, 0, 'intro-street').setOrigin(0), this.walker, this.beams, this.truck]);
    const window = this.make.graphics().fillRect(0, top, view.w, HEIGHT);
    this.stage.setMask(window.createGeometryMask());

    this.caption = new PixelText(this, Math.round(view.w / 2), top + HEIGHT + 38, '', { font: 'body', color: 'linen_2', align: 'center' });
    const hint = new PixelText(this, view.w - 14, view.h - 16, 'Bỏ qua', { color: 'linen_0', align: 'right' });
    this.add
      .zone(0, 0, view.w, view.h)
      .setOrigin(0)
      .setInteractive()
      .on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (pointer.x > view.w - hint.textWidth - 40 && pointer.y > view.h - 52) this.finish();
        else this.advance();
      });
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') this.finish();
      else if (['Enter', 'Space', 'KeyJ', 'KeyE'].includes(e.code)) this.advance();
    };
    globalThis.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      globalThis.removeEventListener('keydown', onKey);
      window.destroy();
    });
    onViewChanged(this, () => {
      if (!this.leaving) this.scene.restart({ step: this.step });
    });

    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.play();
  }

  override update(time: number, delta: number): void {
    const { beat } = CAPTIONS[this.step] ?? { beat: 'dark' };
    if (beat !== 'walk') return;
    this.walker.setFrame(Math.floor(time / 170) % 4);
    this.walker.x = Math.min(WIDTH / 2 + 4, this.walker.x + delta * 0.019);
  }

  /** Chạm để qua câu kế; lúc xe lao tới thì không cắt ngang được. */
  private advance(): void {
    if (CAPTIONS[this.step]?.beat === 'crash') return;
    this.next();
  }

  private next(): void {
    this.step += 1;
    if (this.step >= CAPTIONS.length) this.finish();
    else this.play();
  }

  private play(): void {
    this.timer?.remove();
    const { text, beat, ms } = CAPTIONS[this.step]!;
    this.caption.setText(wrapText(text, 'body', Math.min(460, view.w - 40))).setAlpha(0);
    this.tweens.add({ targets: this.caption, alpha: 1, duration: 350 });
    this.stage.setVisible(beat !== 'dark');
    if (beat === 'crash') this.crash();
    this.timer = this.time.delayedCall(ms, () => this.next());
  }

  private crash(): void {
    (this.registry.get('audio') as GameAudio).play('truck');
    const { walker, truck } = this;
    walker.setFrame(1);
    this.tweens.add({ targets: truck, x: walker.x + 6, duration: CRASH_MS, ease: 'Quad.easeIn', onUpdate: () => this.drawBeams() });
    this.cameras.main.shake(CRASH_MS, 0.002);
    this.time.delayedCall(CRASH_MS, () => {
      this.stage.setVisible(false);
      this.cameras.main.flash(1100, 255, 246, 220);
    });
  }

  /** Đèn pha quét tới trước đầu xe. */
  private drawBeams(): void {
    const { beams, truck } = this;
    beams.clear();
    const x = truck.x + 5;
    const y = TRUCK_Y - 34;
    for (const [reach, spread, alpha] of [[300, 34, 0.1], [210, 24, 0.14], [120, 15, 0.22]] as const) {
      beams.fillStyle(color('sun_2'), alpha).fillTriangle(x, y, x - reach, y - spread * 0.5, x - reach, y + spread);
    }
    beams.fillStyle(color('danger_4'), 0.7).fillCircle(x, y, 7);
  }

  private finish(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.timer?.remove();
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('TestRoom', {}));
  }
}
