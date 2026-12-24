/** Kích thước màn hình logic và ô bản đồ, tính bằng pixel gốc. */
export const VIEW_W = 640;
export const VIEW_H = 360;
export const TILE = 32;

export interface Layout {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Một pixel gốc chiếm bao nhiêu pixel thật của màn hình. */
  deviceScale: number;
}

/** Chấp nhận mất tối đa 12% kích thước để đổi lấy pixel vuông đều. */
const SNAP_MIN = 0.88;
/** Trình duyệt làm tròn kích thước CSS nên màn 1080 px có thể báo 1078,9. */
const ROUNDING = 0.01;

/**
 * Tính khung chứa game (đơn vị CSS px) nằm gọn trong vùng w x h.
 * Nếu phóng theo số nguyên mà chỉ nhỏ đi chút ít thì dùng số nguyên cho nét đều,
 * còn không thì phóng vừa khít.
 */
export function computeLayout(w: number, h: number, dpr: number): Layout {
  const fit = Math.min((w * dpr) / VIEW_W, (h * dpr) / VIEW_H);
  const whole = Math.floor(fit + ROUNDING);
  const deviceScale = whole >= 1 && whole / fit >= SNAP_MIN ? whole : fit;
  const width = (VIEW_W * deviceScale) / dpr;
  const height = (VIEW_H * deviceScale) / dpr;
  const snap = (v: number) => Math.round(v * dpr) / dpr;
  return { left: snap((w - width) / 2), top: snap((h - height) / 2), width, height, deviceScale };
}
