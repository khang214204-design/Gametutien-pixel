/** iPhone không hỗ trợ toàn màn hình cho trang web; khi đó nút sẽ được ẩn. */
export const canFullscreen = (): boolean => Boolean(document.fullscreenEnabled);

export const isTouchDevice = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Phải gọi ngay trong lúc xử lý một lần chạm, nếu không trình duyệt sẽ từ chối. */
export async function enterFullscreen(): Promise<void> {
  if (!canFullscreen() || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (to: string) => Promise<void>;
    };
    await orientation.lock?.('landscape');
  } catch {
    // Người dùng hoặc trình duyệt từ chối: game vẫn chơi được trong cửa sổ thường.
  }
}

export async function toggleFullscreen(): Promise<void> {
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => undefined);
  else await enterFullscreen();
}
