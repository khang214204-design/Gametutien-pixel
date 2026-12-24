import { VIEW_H, VIEW_W } from '../core/layout.ts';
import type { VirtualPad } from './VirtualPad.ts';

/**
 * Nối Pointer Events của trình duyệt vào cần ảo. Nghe trên cả vùng `area`
 * (gồm viền đen quanh game) vì ngón cái hay đặt ở mép màn hình.
 */
export class PointerInput {
  private readonly pad: VirtualPad;
  private readonly area: HTMLElement;
  private readonly screen: () => DOMRect;
  /** Tắt khi đang ở màn hình tiêu đề hoặc bảng menu. */
  enabled = false;

  constructor(pad: VirtualPad, area: HTMLElement, screen: () => DOMRect) {
    this.pad = pad;
    this.area = area;
    this.screen = screen;
  }

  attach(target: Window): void {
    target.addEventListener('pointerdown', (e) => {
      if (!this.enabled || !(e.target instanceof Node) || !this.area.contains(e.target)) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const p = this.toLogical(e);
      this.pad.down(e.pointerId, p.x, p.y);
    });
    target.addEventListener('pointermove', (e) => {
      // Chuột nhả nút ở ngoài cửa sổ thì không có pointerup.
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        this.pad.up(e.pointerId);
        return;
      }
      const p = this.toLogical(e);
      this.pad.move(e.pointerId, p.x, p.y);
    });
    target.addEventListener('pointerup', (e) => this.pad.up(e.pointerId));
    target.addEventListener('pointercancel', (e) => this.pad.up(e.pointerId));
    // Nhấn giữ lâu trên Android mở menu ngữ cảnh và ngắt cảm ứng.
    this.area.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private toLogical(e: PointerEvent): { x: number; y: number } {
    const r = this.screen();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW_W,
      y: ((e.clientY - r.top) / r.height) * VIEW_H,
    };
  }
}
