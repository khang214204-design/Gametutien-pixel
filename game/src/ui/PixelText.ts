import * as Phaser from 'phaser';
import { PALETTE, type ColorName } from '../data/index.ts';

interface FontStyle {
  family: string;
  size: number;
  /** Khoảng chừa phía trên và dưới đường chân chữ, đủ cho dấu chồng như Ẫ, Ộ. */
  ascent: number;
  descent: number;
  lineHeight: number;
  /** Pixel có độ đậm từ mức này trở lên thì tô đặc, dưới thì bỏ. */
  threshold: number;
}

/**
 * Chỉ dùng các cỡ khớp lưới điểm của font: VT323 cỡ 25 (và bội số), Tiny5 cỡ 8 (và bội số).
 * VT323 cỡ 16 làm dính nét ở chữ m, M; giữ lại chỉ để so sánh ở màn hình tiêu đề.
 */
export const FONTS = {
  title: { family: 'VT323', size: 50, ascent: 52, descent: 13, lineHeight: 52, threshold: 160 },
  body: { family: 'VT323', size: 25, ascent: 27, descent: 7, lineHeight: 26, threshold: 160 },
  bodySmall: { family: 'VT323', size: 16, ascent: 17, descent: 4, lineHeight: 17, threshold: 128 },
  label: { family: 'Tiny5', size: 16, ascent: 24, descent: 6, lineHeight: 20, threshold: 128 },
  tiny: { family: 'Tiny5', size: 8, ascent: 12, descent: 3, lineHeight: 11, threshold: 128 },
} satisfies Record<string, FontStyle>;

export type FontName = keyof typeof FONTS;
export type Align = 'left' | 'center' | 'right';

export interface PixelTextOptions {
  font?: FontName;
  color?: ColorName;
  outline?: ColorName | null;
  align?: Align;
}

let serial = 0;
let scratch: CanvasRenderingContext2D | undefined;

function getScratch(): CanvasRenderingContext2D {
  if (!scratch) {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas 2D');
    scratch = ctx;
  }
  return scratch;
}

const fontCss = (font: FontStyle) => `${font.size}px ${font.family}, monospace`;

/** Độ rộng từng chữ làm tròn lên để mọi chữ bắt đầu ở pixel nguyên. */
function advance(ctx: CanvasRenderingContext2D, char: string): number {
  return Math.ceil(ctx.measureText(char).width - 0.05);
}

export function measureLine(line: string, fontName: FontName): number {
  const ctx = getScratch();
  ctx.font = fontCss(FONTS[fontName]);
  let width = 0;
  for (const char of line.normalize('NFC')) width += advance(ctx, char);
  return width;
}

/** Ngắt dòng theo từ sao cho mỗi dòng không rộng quá `maxWidth`. */
export function wrapText(text: string, fontName: FontName, maxWidth: number): string {
  return text
    .split('\n')
    .map((paragraph) => {
      const lines: string[] = [];
      let line = '';
      for (const word of paragraph.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (line && measureLine(next, fontName) > maxWidth) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      return [...lines, line].join('\n');
    })
    .join('\n');
}

/**
 * Chữ pixel không răng cưa. Trình duyệt luôn làm mờ mép chữ, nên lớp này vẽ từng
 * ký tự ở vị trí nguyên rồi lọc thành pixel đặc hoặc trống.
 * Tọa độ y là đường chân chữ của dòng đầu.
 */
export class PixelText extends Phaser.GameObjects.Image {
  private readonly options: Required<PixelTextOptions>;
  private readonly canvasTexture: Phaser.Textures.CanvasTexture;
  private content: string | undefined;
  /** Kích thước phần chữ, không tính viền. */
  textWidth = 0;
  textHeight = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, text: string, options: PixelTextOptions = {}) {
    const key = `text-${serial++}`;
    const texture = scene.textures.createCanvas(key, 1, 1);
    if (!texture) throw new Error(`Không tạo được texture ${key}`);
    super(scene, Math.round(x), Math.round(y), key);
    this.canvasTexture = texture;
    this.options = { font: 'label', color: 'sun_3', outline: 'ink_1', align: 'left', ...options };
    this.once(Phaser.GameObjects.Events.DESTROY, () => texture.destroy());
    this.setText(text);
    scene.add.existing(this);
  }

  setText(text: string): this {
    if (text === this.content) return this;
    this.content = text;
    this.redraw();
    return this;
  }

  setColor(name: ColorName): this {
    if (name === this.options.color) return this;
    this.options.color = name;
    this.redraw();
    return this;
  }

  private redraw(): void {
    const { font: fontName, color, outline, align } = this.options;
    const font = FONTS[fontName];
    const lines = (this.content ?? '').normalize('NFC').split('\n');
    const widths = lines.map((line) => measureLine(line, fontName));
    this.textWidth = Math.max(1, ...widths);
    this.textHeight = font.lineHeight * lines.length;

    const pad = 2;
    const width = this.textWidth + pad * 2;
    const height = font.ascent + font.descent + font.lineHeight * (lines.length - 1) + pad * 2;
    const ctx = getScratch();
    ctx.canvas.width = width;
    ctx.canvas.height = height;
    ctx.font = fontCss(font);
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    lines.forEach((line, row) => {
      let x = pad + alignOffset(align, this.textWidth - widths[row]!);
      for (const char of line) {
        ctx.fillText(char, x, pad + font.ascent + row * font.lineHeight);
        x += advance(ctx, char);
      }
    });

    const image = ctx.getImageData(0, 0, width, height);
    harden(image, font.threshold, PALETTE[color], outline ? PALETTE[outline] : null);
    this.canvasTexture.setSize(width, height);
    this.canvasTexture.getContext().putImageData(image, 0, 0);
    this.canvasTexture.refresh();
    this.setFrame(this.canvasTexture.get());
    this.setDisplayOrigin(pad + alignOffset(align, this.textWidth), pad + font.ascent);
  }
}

function alignOffset(align: Align, space: number): number {
  return align === 'left' ? 0 : align === 'right' ? space : Math.floor(space / 2);
}

function harden(image: ImageData, threshold: number, fill: string, outline: string | null): void {
  const { width, height, data } = image;
  const solid = new Uint8Array(width * height);
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3]! >= threshold ? 1 : 0;
  const put = (i: number, hex: string | null) => {
    const rgb = hex ? Number.parseInt(hex.slice(1), 16) : 0;
    data[i * 4] = rgb >> 16;
    data[i * 4 + 1] = (rgb >> 8) & 255;
    data[i * 4 + 2] = rgb & 255;
    data[i * 4 + 3] = hex ? 255 : 0;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (solid[i]) put(i, fill);
      else put(i, outline && touches(solid, width, height, x, y) ? outline : null);
    }
  }
}

function touches(solid: Uint8Array, width: number, height: number, x: number, y: number): boolean {
  for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
    for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
      if (solid[ny * width + nx]) return true;
    }
  }
  return false;
}
