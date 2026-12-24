/** Kích thước màn hình logic và ô bản đồ, tính bằng pixel gốc. */
export const TILE = 32;

export interface View {
  w: number;
  h: number;
  /** Cầm dọc: khung hẹp và cao, cần ảo và nút nằm ở phần dưới. */
  portrait: boolean;
}

/** Cầm ngang luôn là 640x360; cầm dọc thì khung giãn theo máy để lấp kín màn hình. */
export const LANDSCAPE: Readonly<View> = { w: 640, h: 360, portrait: false };
const PORTRAIT = { w: 360, maxW: 440, maxH: 880 };
/** Màn gần vuông thì vẫn dùng khung ngang vì không đủ chiều cao cho cụm nút. */
const PORTRAIT_RATIO = 1.2;

/** Khung đang dùng. Chỉ main.ts được đổi, rồi báo cho các màn qua onViewChanged(). */
export const view: View = { ...LANDSCAPE };

export interface Layout {
  view: View;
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

/** Tính khung chứa game (đơn vị CSS px) nằm gọn trong vùng w x h. */
export function computeLayout(w: number, h: number, dpr: number): Layout {
  const { view: size, deviceScale } =
    h >= w * PORTRAIT_RATIO ? fitPortrait(w * dpr, h * dpr) : fitLandscape(w * dpr, h * dpr);
  const width = (size.w * deviceScale) / dpr;
  const height = (size.h * deviceScale) / dpr;
  const snap = (v: number) => Math.round(v * dpr) / dpr;
  return { view: size, left: snap((w - width) / 2), top: snap((h - height) / 2), width, height, deviceScale };
}

type Fit = Pick<Layout, 'view' | 'deviceScale'>;

/**
 * Nếu phóng theo số nguyên mà chỉ nhỏ đi chút ít thì dùng số nguyên cho nét đều,
 * còn không thì phóng vừa khít.
 */
function fitLandscape(w: number, h: number): Fit {
  const fit = Math.min(w / LANDSCAPE.w, h / LANDSCAPE.h);
  const whole = Math.floor(fit + ROUNDING);
  return { view: { ...LANDSCAPE }, deviceScale: whole >= 1 && whole / fit >= SNAP_MIN ? whole : fit };
}

/** Giữ độ phóng là số nguyên rồi nới khung cho vừa màn hình; máy quá lạ thì phóng lẻ. */
function fitPortrait(w: number, h: number): Fit {
  const fit = w / PORTRAIT.w;
  const whole = Math.floor(fit + ROUNDING);
  const crisp = whole >= 1 && Math.round(w / whole) <= PORTRAIT.maxW;
  const deviceScale = crisp ? whole : fit;
  return {
    view: {
      w: crisp ? Math.round(w / whole) : PORTRAIT.w,
      h: Math.min(Math.round(h / deviceScale), PORTRAIT.maxH),
      portrait: true,
    },
    deviceScale,
  };
}
