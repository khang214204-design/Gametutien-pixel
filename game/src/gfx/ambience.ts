/** Làm cảnh sống động theo ánh sáng của phòng: cỏ cây lay, lá rơi, bướm, chim, nước lấp lánh, khói bếp, viền nắng, tia nắng. */
import * as Phaser from 'phaser';
import { TILE } from '../core/layout.ts';
import type { Light, Room } from '../data/index.ts';
import { seeded } from './canvas.ts';
import { Lens } from './lens.ts';
import {
  BUTTERFLIES, canSway, CELL, DRY, FLOWERS, GRASS, LEAVES, makeRim, makeSway, NATURE, rimTexture, RIPPLE_FRAMES, swayFrame,
  swayPivot, swayTexture, windAt,
} from './nature.ts';

type Image = Phaser.GameObjects.Image;
interface Area { x: number; y: number; width: number; height: number }

const SWAY_TURNS = 3;
const AIR_DEPTH = 7900;
/** Trên mặt nước, dưới cầu và nhân vật. */
const WATER_DEPTH = -8.8;

interface Mood {
  leaves: number;
  motes: number;
  butterflies: number;
  birds: number;
  /** Viền nắng trên nhân vật. */
  rim: boolean;
  /** Tia nắng hoặc trăng: đỏ, lục, lam đã nhân độ mạnh. */
  ray: readonly [number, number, number];
}
const MOODS: Record<Light, Mood> = {
  morning: { leaves: 8, motes: 16, butterflies: 6, birds: 3, rim: true, ray: [0.24, 0.215, 0.15] },
  sunset: { leaves: 12, motes: 16, butterflies: 5, birds: 3, rim: true, ray: [0.26, 0.19, 0.1] },
  // Đom đóm trong rừng đêm và bụi linh khí trong hang do motes.ts lo.
  dusk: { leaves: 8, motes: 0, butterflies: 0, birds: 0, rim: false, ray: [0.06, 0.09, 0.12] },
  cave: { leaves: 0, motes: 0, butterflies: 0, birds: 0, rim: false, ray: [0, 0, 0] },
};
/** Đàn chim bay ngang mỗi chừng này giây. */
const BIRDS_EVERY = 26;
/** Máy chạy dưới mức này liền mấy giây thì bỏ lớp hậu kỳ cho mượt. */
const SLOW_FPS = 42;
const SLOW_SECONDS = 4;
const LENS_OFF = 'lens-off';

export class Ambience {
  private readonly scene: Phaser.Scene;
  private readonly random = seeded(5);
  private readonly swaying: { image: Image; prefix: string }[] = [];
  private readonly water: { x: number; y: number; image: Image | null; phase: number }[] = [];
  private readonly drifting: { image: Image; kind: 'leaf' | 'mote'; name: string; speed: number; phase: number }[] = [];
  private readonly butterflies: { image: Image; name: string; x: number; y: number; phase: number }[] = [];
  private readonly birds: Image[] = [];
  private readonly smoke: { image: Image; x: number; y: number; phase: number }[] = [];
  private readonly falls: Phaser.GameObjects.TileSprite[] = [];
  private readonly ripples: { image: Image; age: number }[] = [];
  private readonly rims: { image: Image; of: Image }[] = [];
  private readonly mood: Mood;
  private lens: Lens | null;
  private seconds = 0;
  private slow = 0;
  private turn = 0;

  constructor(scene: Phaser.Scene, light: Light) {
    this.scene = scene;
    this.mood = MOODS[light];
    this.lens = scene.registry.get(LENS_OFF) ? null : Lens.attach(scene.cameras.main);
    if (this.lens) this.lens.ray = this.mood.ray;
    const sprite = (name: string, depth: number) => scene.add.image(0, 0, NATURE, `${name}-0`).setDepth(depth);
    const { random } = this;
    for (let i = 0; i < this.mood.leaves; i++) {
      const name = LEAVES[i % LEAVES.length]!;
      const image = sprite(name, AIR_DEPTH).setPosition(random() * 900, random() * 900);
      this.drifting.push({ image, kind: 'leaf', name, speed: 14 + random() * 16, phase: random() * 6 });
    }
    for (let i = 0; i < this.mood.motes; i++) {
      const image = sprite('mote', AIR_DEPTH).setPosition(random() * 900, random() * 900).setBlendMode(Phaser.BlendModes.ADD);
      this.drifting.push({ image, kind: 'mote', name: 'mote', speed: -3 - random() * 5, phase: random() * 6 });
    }
    for (let i = 0; i < this.mood.birds; i++) this.birds.push(sprite('bird', AIR_DEPTH + 1).setVisible(false));
  }

  /** Trồng cỏ hoa trên các ô đất trống, thả bướm, rải ánh nước. `blocked`: chỗ có đồ vật thì chừa ra. */
  dress(room: Room, rows: readonly string[], blocked: readonly Area[]): void {
    const { random } = this;
    const at = (x: number, y: number) => room.legend[rows[y]?.[x] ?? '']?.tile;
    const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!;
    const meadows: { x: number; y: number }[] = [];
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ground = at(x, y);
        if (ground === 'fall' && at(x, y - 1) !== 'fall' && at(x - 1, y) !== 'fall') this.addFalls(at, x, y);
        if (ground === 'water') {
          const image = random() < 0.6 ? this.scene.add.image(0, 0, NATURE, 'glint-0').setDepth(WATER_DEPTH) : null;
          image?.setPosition(Math.round((x + 0.2 + random() * 0.6) * TILE), Math.round((y + random()) * TILE));
          this.water.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, image, phase: random() * 6 });
        }
        if (ground !== 'grass' && ground !== 'meadow' && ground !== 'needles') continue;
        if (ground === 'meadow') meadows.push({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE });
        // Mép đường, chân vách, bờ nước mọc dày hơn chỗ đất trống hay bị giẫm.
        const edge = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((near) => near !== ground && near !== undefined);
        const tries = ground === 'meadow' ? 4 : edge ? 2 : 1;
        const chance = ground === 'needles' ? 0.42 : ground === 'meadow' ? 0.75 : edge ? 0.7 : 0.4;
        for (let i = 0; i < tries; i++) {
          if (random() > chance) continue;
          const px = Math.round((x + random()) * TILE);
          const py = Math.round((y + 0.1 + random() * 0.9) * TILE);
          if (blocked.some((b) => px > b.x - 6 && px < b.x + b.width + 6 && py > b.y - 4 && py < b.y + b.height + 8)) continue;
          const flower = random() < (ground === 'meadow' ? 0.4 : ground === 'grass' ? 0.1 : 0);
          this.plant(flower ? pick(FLOWERS) : pick(ground === 'needles' ? DRY : GRASS), px, py);
        }
      }
    });
    for (let i = 0; i < Math.min(this.mood.butterflies, meadows.length); i++) {
      const name = BUTTERFLIES[i % BUTTERFLIES.length]!;
      const image = this.scene.add.image(0, 0, NATURE, `${name}-0`).setDepth(AIR_DEPTH);
      this.butterflies.push({ image, name, ...pick(meadows), phase: random() * 6 });
    }
  }

  /** Cây, bụi, lau: đổi sang hình có các nấc ngả theo gió. Vật khác thì để yên. */
  sway(image: Image, pivot: { x: number; y: number }): void {
    const source = image.texture.key;
    if (!canSway(source)) return;
    makeSway(this.scene.textures, source, pivot.y);
    const origin = swayPivot(pivot);
    image.setTexture(swayTexture(source), 0).setDisplayOrigin(origin.x, origin.y);
    this.swaying.push({ image, prefix: '' });
  }

  addSmoke(x: number, y: number): void {
    for (let i = 0; i < 6; i++) {
      const image = this.scene.add.image(x, y, NATURE, 'smoke-0').setDepth(AIR_DEPTH - 1);
      this.smoke.push({ image, x, y, phase: i / 6 });
    }
  }

  /** Viền nắng đi theo một nhân vật. */
  addRim(of: Image): void {
    if (!this.mood.rim) return;
    makeRim(this.scene.textures, of.texture.key);
    const image = this.scene.add.image(of.x, of.y, rimTexture(of.texture.key), of.frame.name);
    this.rims.push({ image, of });
  }

  update(dt: number, reading: boolean): void {
    const step = dt / 1000;
    this.seconds += step;
    const t = this.seconds;
    const view = this.scene.cameras.main.worldView;
    const seen = (x: number, y: number, margin: number) =>
      x > view.left - margin && x < view.right + margin && y > view.top - margin && y < view.bottom + margin;

    // Gió đổi chậm nên mỗi khung hình chỉ cần chỉnh một phần ba số cây cỏ.
    this.turn = (this.turn + 1) % SWAY_TURNS;
    for (let i = this.turn; i < this.swaying.length; i += SWAY_TURNS) {
      const { image, prefix } = this.swaying[i]!;
      if (!image.active) {
        // Vật đã biến mất theo cốt truyện.
        this.swaying.splice(i, 1);
        continue;
      }
      const visible = seen(image.x, image.y, 90);
      image.setVisible(visible);
      if (!visible) continue;
      const frame = swayFrame(windAt(t, image.x));
      image.setFrame(prefix ? `${prefix}-${frame}` : frame, false, false);
    }
    this.updateAir(step, t, view);
    this.updateWater(step, t, seen);
    for (const puff of this.smoke) {
      const age = (t * 0.22 + puff.phase) % 1;
      const x = puff.x + Math.sin(age * 5 + puff.phase * 9) * 3 + age * 20 * (0.6 + windAt(t, puff.x) * 0.5);
      puff.image.setPosition(Math.round(x), Math.round(puff.y - age * 46)).setFrame(`smoke-${Math.min(2, Math.floor(age * 3))}`);
      puff.image.setAlpha(Math.min(1, age * 6) * (1 - age) * 0.85);
    }
    if (!this.lens) return;
    this.lens.seconds = t;
    this.lens.blur = Phaser.Math.Linear(this.lens.blur, reading ? 0 : 1, 0.12);
    this.dropLensIfSlow(step);
  }

  /** Gọi sau khi nhân vật đã vào đúng chỗ, để viền không trễ một khung. */
  syncRims(): void {
    for (let i = this.rims.length - 1; i >= 0; i--) {
      const { image, of } = this.rims[i]!;
      if (!of.active) {
        image.destroy();
        this.rims.splice(i, 1);
        continue;
      }
      // Đang chớp trắng hay đổi màu vì trúng đòn thì bỏ viền.
      const shown = of.visible && !of.isTinted && !of.tintFill;
      image.setVisible(shown);
      if (!shown) continue;
      const key = rimTexture(of.texture.key);
      if (image.texture.key !== key) {
        makeRim(this.scene.textures, of.texture.key);
        image.setTexture(key);
      }
      image.setFrame(of.frame.name, false, false).setDisplayOrigin(of.displayOriginX, of.displayOriginY);
      image.setPosition(of.x, of.y).setDepth(of.depth + 0.1).setAlpha(of.alpha * 0.85);
    }
  }

  private plant(name: string, x: number, y: number): void {
    const image = this.scene.add.image(x, y, NATURE, `${name}-0`).setDisplayOrigin(CELL / 2, CELL - 1).setDepth(y);
    this.swaying.push({ image, prefix: name });
  }

  private addFalls(at: (x: number, y: number) => string | undefined, x: number, y: number): void {
    let wide = 1;
    let tall = 1;
    while (at(x + wide, y) === 'fall') wide++;
    while (at(x, y + tall) === 'fall') tall++;
    const { textures, add } = this.scene;
    const key = 'fx-falls';
    if (!textures.exists(key)) {
      const texture = textures.createCanvas(key, 32, 64)!;
      const ctx = texture.getContext();
      const random = seeded(13);
      for (let i = 0; i < 34; i++) {
        ctx.fillStyle = random() < 0.5 ? '#FBF3E2' : '#86BFB8';
        ctx.globalAlpha = 0.35 + random() * 0.4;
        const px = Math.floor(random() * 32);
        const top = Math.floor(random() * 64);
        const long = 8 + Math.floor(random() * 18);
        for (let k = 0; k < long; k++) ctx.fillRect(px, (top + k) % 64, 1, 1);
      }
      texture.refresh();
    }
    const width = wide * TILE - 10;
    const left = x * TILE + 5;
    this.falls.push(add.tileSprite(left, y * TILE - 4, width, tall * TILE + 6, key).setOrigin(0).setDepth(WATER_DEPTH));
    // Bụi nước tung lên dưới chân thác.
    for (let i = 0; i < 9; i++) {
      const image = add.image(left + ((i + 0.5) / 9) * width, (y + tall) * TILE, NATURE, 'mist-0').setDepth(WATER_DEPTH + 0.1);
      this.scene.tweens.add({ targets: image, y: image.y + 5, alpha: { from: 0.75, to: 0.25 }, duration: 500 + ((i * 173) % 400), yoyo: true, repeat: -1 });
    }
  }

  private updateAir(step: number, t: number, view: Phaser.Geom.Rectangle): void {
    for (const { image, kind, name, speed, phase } of this.drifting) {
      const wind = windAt(t, image.x);
      image.x += (kind === 'leaf' ? -16 + Math.sin(t * 1.5 + phase) * 14 - wind * 10 : wind * 4) * step;
      image.y += speed * step;
      // Ra khỏi khung thì vào lại từ mép đối diện, nên chỉ cần ít lá mà chỗ nào cũng có.
      image.x = view.left - 10 + Phaser.Math.Wrap(image.x - view.left + 10, 0, view.width + 20);
      image.y = view.top - 10 + Phaser.Math.Wrap(image.y - view.top + 10, 0, view.height + 20);
      if (kind === 'leaf') image.setFrame(`${name}-${Math.sin(t * 4 + phase) > 0 ? 0 : 1}`);
      else image.setAlpha(0.3 + 0.3 * Math.sin(t * 2 + phase));
    }
    for (const { image, name, x, y, phase } of this.butterflies) {
      image.setPosition(Math.round(x + 46 * Math.sin(t * 0.45 + phase)), Math.round(y - 12 + 16 * Math.sin(t * 0.8 + phase * 1.7)));
      image.setFrame(`${name}-${Math.sin(t * 16 + phase) > 0 ? 0 : 1}`);
    }
    const flight = (t % BIRDS_EVERY) - 6;
    this.birds.forEach((bird, i) => {
      const x = view.right + 30 + i * 22 - flight * 70;
      bird.setVisible(flight > 0 && x > view.left - 40);
      bird.setPosition(Math.round(x), Math.round(view.top + view.height * 0.3 + i * 13 + Math.sin(t * 0.8 + i) * 4));
      bird.setFrame(`bird-${Math.sin(t * 8 + i) > 0 ? 0 : 1}`);
    });
  }

  private updateWater(step: number, t: number, seen: (x: number, y: number, margin: number) => boolean): void {
    for (const spot of this.water) spot.image?.setAlpha(Math.max(0, 0.6 * Math.sin(t * 1.6 + spot.phase)));
    for (const falls of this.falls) falls.tilePositionY = Math.floor(-t * 90);
    if (this.ripples.length < 6 && Math.random() < step * 1.2) {
      const spot = this.water[Math.floor(Math.random() * this.water.length)];
      if (spot && seen(spot.x, spot.y, 0)) this.ripples.push({ image: this.scene.add.image(spot.x, spot.y, NATURE, 'ripple-0').setDepth(WATER_DEPTH), age: 0 });
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const ripple = this.ripples[i]!;
      ripple.age += step;
      if (ripple.age >= 1) {
        ripple.image.destroy();
        this.ripples.splice(i, 1);
      } else ripple.image.setFrame(`ripple-${Math.floor(ripple.age * RIPPLE_FRAMES)}`).setAlpha(1 - ripple.age);
    }
  }

  private dropLensIfSlow(step: number): void {
    this.slow = this.scene.game.loop.actualFps < SLOW_FPS ? this.slow + step : 0;
    if (this.slow < SLOW_SECONDS) return;
    this.scene.cameras.main.resetPostPipeline();
    this.scene.registry.set(LENS_OFF, true);
    this.lens = null;
  }
}
