import type * as Phaser from 'phaser';
import { PALETTE, type ColorName } from '../data/index.ts';

/** Bút vẽ từng pixel, chỉ dùng màu trong bảng màu chung. */
export class PixelPen {
  readonly ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  rect(x: number, y: number, w: number, h: number, name: ColorName, alpha = 1): this {
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = PALETTE[name];
    this.ctx.fillRect(x, y, w, h);
    this.ctx.globalAlpha = 1;
    return this;
  }

  dot(x: number, y: number, name: ColorName, alpha = 1): this {
    return this.rect(x, y, 1, 1, name, alpha);
  }

  /** Vẽ mọi pixel trong hình vuông tâm (cx,cy) mà `pick` trả về màu. */
  radial(
    cx: number,
    cy: number,
    size: number,
    pick: (distance: number, angle: number) => ColorName | undefined,
    alpha = 1,
  ): this {
    for (let y = -size; y < size; y++) {
      for (let x = -size; x < size; x++) {
        const name = pick(Math.hypot(x + 0.5, y + 0.5), Math.atan2(y + 0.5, x + 0.5));
        if (name) this.dot(cx + x, cy + y, name, alpha);
      }
    }
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, name: ColorName, alpha = 1): this {
    for (let y = -Math.ceil(ry); y < ry; y++) {
      const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.5) / ry) ** 2)));
      if (half > 0) this.rect(cx - half, cy + y, half * 2, 1, name, alpha);
    }
    return this;
  }
}

/** Tạo texture bằng code; gọi lại lần hai thì bỏ qua. */
export function makeTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  width: number,
  height: number,
  draw: (pen: PixelPen) => void,
): Phaser.Textures.CanvasTexture | null {
  if (textures.exists(key)) return null;
  const texture = textures.createCanvas(key, width, height);
  if (!texture) throw new Error(`Không tạo được texture ${key}`);
  draw(new PixelPen(texture.getContext()));
  texture.refresh();
  return texture;
}

/** Số giả ngẫu nhiên cố định theo hạt giống, để hình lần nào cũng giống nhau. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
