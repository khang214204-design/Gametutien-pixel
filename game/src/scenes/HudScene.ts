import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/GameAudio.ts';
import { canFullscreen, toggleFullscreen } from '../core/fullscreen.ts';
import { view } from '../core/layout.ts';
import { onViewChanged } from '../core/viewEvents.ts';
import { color, type ColorName, type Room } from '../data/index.ts';
import { makeTexture, type PixelPen } from '../gfx/canvas.ts';
import { buttonTexture } from '../gfx/placeholders.ts';
import type { Action } from '../input/InputState.ts';
import type { PadButton } from '../input/VirtualPad.ts';
import type { Controls } from '../input/index.ts';
import { PixelText, wrapText } from '../ui/PixelText.ts';

export interface HudSource {
  room: Room;
  name: string;
  realm: string;
  maxHp: number;
  maxQi: number;
  /** Phát sự kiện 'toast' kèm chuỗi khi cần báo ngắn cho người chơi. */
  events: Phaser.Events.EventEmitter;
  isWall(x: number, y: number): boolean;
  read(): { hp: number; qi: number; tileX: number; tileY: number; canInteract: boolean };
  cooldown(action: Action): number;
}

interface Bar {
  fill: Phaser.GameObjects.Rectangle;
  text: PixelText;
  max: number;
}

const BAR_WIDTH = 150;
const BAR_HEIGHT = 16;
/** Mỗi ô bản đồ chiếm mấy pixel trên bản đồ nhỏ. */
const MAP_CELL = 3;
const MAP_COLORS: Record<string, ColorName> = {
  dirt: 'earth_2',
  water: 'water_2',
  forest: 'grass_0',
  needles: 'earth_1',
  bridge: 'wood_3',
  meadow: 'grass_3',
};
/** Khung trong sheet biểu tượng của từng nút; nút không có thì chỉ ghi chữ. */
const ICONS: Partial<Record<Action, number>> = { attack: 0, dodge: 1, skill: 2 };

/** Lớp giao diện nằm trên phòng chơi: máu, linh lực, bản đồ nhỏ, cần ảo, nút. */
export class HudScene extends Phaser.Scene {
  private controls!: Controls;
  private audio!: GameAudio;
  private source!: HudSource;
  private hp!: Bar;
  private qi!: Bar;
  private dot!: Phaser.GameObjects.Rectangle;
  private mapLeft = 0;
  private readonly mapTop = 10;
  private stickBase!: Phaser.GameObjects.Image;
  private stickKnob!: Phaser.GameObjects.Image;
  private buttons: { data: PadButton; image: Phaser.GameObjects.Image; shade: Phaser.GameObjects.Image }[] = [];
  private toast!: PixelText;
  private debugText: PixelText | null = null;

  constructor() {
    super('Hud');
  }

  create(data: { source: HudSource }): void {
    this.controls = this.registry.get('controls') as Controls;
    this.audio = this.registry.get('audio') as GameAudio;
    this.source = data.source;
    this.buildStatus();
    this.buildMinimap();
    this.buildPad();

    this.toast = new PixelText(this, view.w / 2, view.portrait ? 140 : 84, '', { font: 'body', color: 'danger_3', align: 'center' });
    this.toast.setAlpha(0);
    const showToast = (message: string) => {
      this.tweens.killTweensOf(this.toast);
      this.toast.setText(wrapText(message, 'body', view.w - 24)).setAlpha(1);
      this.tweens.add({ targets: this.toast, alpha: 0, delay: 900, duration: 300 });
    };
    this.source.events.on('toast', showToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.source.events.off('toast', showToast));

    this.debugText = this.registry.get('debug')
      ? new PixelText(this, 8, view.portrait ? 170 : 100, '', { font: 'tiny', color: 'linen_3' })
      : null;
    onViewChanged(this, () => this.scene.restart(data));
  }

  override update(time: number): void {
    const now = this.source.read();
    setBar(this.hp, now.hp);
    setBar(this.qi, now.qi);
    this.dot.setPosition(
      this.mapLeft + Math.floor(now.tileX * MAP_CELL) - 1,
      this.mapTop + Math.floor(now.tileY * MAP_CELL) - 2,
    );
    this.dot.setVisible(Math.floor(time / 300) % 4 !== 3);

    const { stick } = this.controls.pad;
    this.stickBase.setPosition(Math.round(stick.x), Math.round(stick.y)).setAlpha(stick.active ? 0.9 : 0.55);
    this.stickKnob
      .setPosition(Math.round(stick.x + stick.dx), Math.round(stick.y + stick.dy))
      .setAlpha(stick.active ? 1 : 0.65);

    for (const { data, image, shade } of this.buttons) {
      image.setTexture(buttonTexture(data.action, this.controls.state.isHeld(data.action)));
      const dim = data.action === 'interact' && !now.canInteract;
      image.setAlpha(dim ? 0.4 : 0.85);
      const left = this.source.cooldown(data.action);
      const size = data.radius * 2;
      const height = Math.ceil(size * left);
      shade.setVisible(height > 0).setCrop(0, size - height, size, height);
    }
    this.debugText?.setText(this.describeInput());
  }

  private describeInput(): string {
    const { state, pad } = this.controls;
    const { x, y } = state.move;
    const held = pad.layout.buttons.filter((b) => state.isHeld(b.action)).map((b) => b.label);
    const mode = this.game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas';
    return `FPS ${Math.round(this.game.loop.actualFps)} · ${mode}\nĐi ${x.toFixed(2)} ${y.toFixed(2)}\nGiữ: ${held.join(', ') || 'không'}`;
  }

  private buildStatus(): void {
    const name = new PixelText(this, 10, 24, this.source.name, { font: 'body', color: 'sun_3' });
    // Cầm dọc không đủ chỗ cạnh bản đồ nhỏ nên cảnh giới xuống dòng dưới, chữ nhỏ hơn.
    if (view.portrait) new PixelText(this, 10, 42, this.source.realm, { color: 'aura_3' });
    else new PixelText(this, 10 + name.textWidth + 10, 24, this.source.realm, { font: 'body', color: 'aura_3' });
    const top = view.portrait ? 50 : 33;
    this.hp = this.buildBar(top, 'Máu', this.source.maxHp, 'danger_0', 'danger_1');
    this.qi = this.buildBar(top + 20, 'Linh lực', this.source.maxQi, 'aura_0', 'aura_1');
  }

  private buildBar(y: number, label: string, max: number, back: ColorName, front: ColorName): Bar {
    const x = 10;
    this.add.rectangle(x - 2, y - 1, BAR_WIDTH + 4, BAR_HEIGHT + 2, color('ink_1')).setOrigin(0);
    this.add.rectangle(x, y + 1, BAR_WIDTH, BAR_HEIGHT - 2, color(back)).setOrigin(0);
    const fill = this.add.rectangle(x, y + 1, BAR_WIDTH, BAR_HEIGHT - 2, color(front)).setOrigin(0);
    new PixelText(this, x + 5, y + 13, label, { color: 'linen_3' });
    const text = new PixelText(this, x + BAR_WIDTH - 4, y + 13, '', { color: 'linen_3', align: 'right' });
    return { fill, text, max };
  }

  private buildMinimap(): void {
    const { room } = this.source;
    const cols = room.rows[0]!.length;
    const width = cols * MAP_CELL;
    const height = room.rows.length * MAP_CELL;
    this.mapLeft = view.w - width - 10;
    const key = `minimap-${room.id}`;
    makeTexture(this.textures, key, width + 4, height + 4, (pen) => {
      pen.rect(0, 0, width + 4, height + 4, 'ink_1').rect(1, 1, width + 2, height + 2, 'brass_1');
      room.rows.forEach((row, y) => {
        [...row].forEach((ch, x) => {
          const tile = room.legend[ch]!.tile;
          const name = this.source.isWall(x, y) && !(tile in MAP_COLORS) ? 'stone_1' : MAP_COLORS[tile] ?? 'grass_2';
          pen.rect(2 + x * MAP_CELL, 2 + y * MAP_CELL, MAP_CELL, MAP_CELL, name);
        });
      });
      for (const o of room.objects) {
        const name = o.interact ? 'sun_2' : 'stone_0';
        pen.rect(2 + o.x * MAP_CELL, 2 + o.y * MAP_CELL, MAP_CELL, MAP_CELL, name);
      }
    });
    this.add.image(this.mapLeft - 2, this.mapTop - 2, key).setOrigin(0).setAlpha(0.9);
    this.dot = this.add.rectangle(0, 0, 4, 4, color('danger_4')).setOrigin(0).setStrokeStyle(1, color('danger_1'));
    new PixelText(this, this.mapLeft + width, this.mapTop + height + 18, room.name, { color: 'sun_3', align: 'right' });
    let left = this.mapLeft - 34;
    if (canFullscreen()) {
      makeCornerTexture(this.textures, 'ui-fullscreen', drawFullscreen);
      this.buildCornerButton(left, this.mapTop - 2, 'ui-fullscreen', () => {
        this.audio.play('ui_button');
        void toggleFullscreen();
      });
      left -= 30;
    }
    this.buildSoundButton(left, this.mapTop - 2);
  }

  private buildSoundButton(x: number, y: number): void {
    const key = () => (this.audio.muted ? 'ui-sound-off' : 'ui-sound-on');
    makeCornerTexture(this.textures, 'ui-sound-on', drawSoundOn);
    makeCornerTexture(this.textures, 'ui-sound-off', drawSoundOff);
    const button = this.buildCornerButton(x, y, key(), () => {
      this.audio.toggleMuted();
      this.audio.play('ui_button');
      button.setTexture(key());
    });
  }

  /** Nút vuông nhỏ cạnh bản đồ; vùng chạm rộng hơn hình để dễ bấm. */
  private buildCornerButton(x: number, y: number, key: string, onTap: () => void): Phaser.GameObjects.Image {
    return this.add
      .image(x, y, key)
      .setOrigin(0)
      .setInteractive(new Phaser.Geom.Rectangle(-3, -8, 30, 44), Phaser.Geom.Rectangle.Contains)
      .on('pointerup', onTap);
  }

  private buildPad(): void {
    const { home, buttons } = this.controls.pad.layout;
    this.stickBase = this.add.image(home.x, home.y, 'ui-stick-base');
    this.stickKnob = this.add.image(home.x, home.y, 'ui-stick-knob');
    this.buttons = buttons.map((data) => {
      const image = this.add.image(data.x, data.y, buttonTexture(data.action, false));
      const shade = this.add.image(data.x, data.y, `ui-cooldown-${data.action}`).setAlpha(0.6).setVisible(false);
      const words = data.radius > 30 ? [data.label] : data.label.split(' ');
      const icon = ICONS[data.action];
      if (icon !== undefined) {
        const big = data.radius > 30;
        this.add.image(data.x, data.y - (big ? 8 : 7), 'action-icons', icon).setScale(big ? 2 : 1);
      }
      words.forEach((word, i) => {
        const y = data.y + (icon === undefined ? 6 : data.radius > 30 ? 26 : 18) + Math.round((i - (words.length - 1) / 2) * 15);
        new PixelText(this, data.x, y, word, { color: 'sun_3', align: 'center' });
      });
      return { data, image, shade };
    });
  }
}

function makeCornerTexture(textures: Phaser.Textures.TextureManager, key: string, draw: (pen: PixelPen) => void): void {
  makeTexture(textures, key, 24, 24, (pen) => {
    pen.rect(0, 0, 24, 24, 'ink_1').rect(1, 1, 22, 22, 'wood_1');
    draw(pen);
  });
}

function drawFullscreen(pen: PixelPen): void {
  for (const [cx, cy, sx, sy] of [[5, 5, 1, 1], [18, 5, -1, 1], [5, 18, 1, -1], [18, 18, -1, -1]] as const) {
    for (let i = 0; i < 5; i++) pen.dot(cx + i * sx, cy, 'sun_2').dot(cx, cy + i * sy, 'sun_2');
  }
}

function drawSpeaker(pen: PixelPen, tone: ColorName): void {
  pen.rect(4, 9, 3, 6, tone);
  for (let i = 0; i < 4; i++) pen.rect(7 + i, 8 - i, 1, 8 + i * 2, tone);
}

function drawSoundOn(pen: PixelPen): void {
  drawSpeaker(pen, 'sun_2');
  pen.rect(13, 10, 1, 4, 'sun_2').dot(13, 9, 'sun_2').dot(13, 14, 'sun_2');
  pen.rect(17, 8, 1, 8, 'sun_2').dot(16, 7, 'sun_2').dot(16, 16, 'sun_2').dot(15, 6, 'sun_2').dot(15, 17, 'sun_2');
}

function drawSoundOff(pen: PixelPen): void {
  drawSpeaker(pen, 'linen_0');
  for (let i = 0; i < 6; i++) pen.rect(13 + i, 9 + i, 1, 2, 'danger_3').rect(18 - i, 9 + i, 1, 2, 'danger_3');
}

function setBar(bar: Bar, value: number): void {
  const shown = Math.floor(value);
  bar.text.setText(`${shown}/${bar.max}`);
  bar.fill.setSize(Math.round((BAR_WIDTH * value) / bar.max), BAR_HEIGHT - 2);
}
