import * as Phaser from 'phaser';
import { soundUrl } from '../assets.ts';
import { MUSIC, SFX, SOUND_MASTER, type MusicName, type SfxName } from '../data/index.ts';

const MUTE_KEY = 'tu-tien-pixel.mute';
/** Cùng một tiếng gọi dồn trong khoảng này chỉ phát một lần, tránh chồng to gấp đôi. */
const DEFAULT_GAP_MS = 40;

/**
 * Tiếng và nhạc của cả game, lấy từ registry với khóa 'audio'.
 * File tải ngầm: tải chậm hoặc lỗi thì game vẫn chạy, chỉ thiếu tiếng.
 * Trình duyệt chỉ cho phát sau lần chạm đầu; Phaser tự mở khóa ở lần chạm đó
 * và ngừng khi chuyển sang ứng dụng khác.
 */
export class GameAudio {
  /** null khi trình duyệt không có Web Audio. */
  private readonly manager: Phaser.Sound.WebAudioSoundManager | null;
  private readonly cache: Phaser.Cache.BaseCache;
  private readonly loading = new Map<string, Promise<boolean>>();
  private readonly playedAt = new Map<SfxName, number>();
  private wanted: MusicName | null = null;
  private track: Phaser.Sound.BaseSound | null = null;
  private isMuted = readMuted();

  constructor(game: Phaser.Game) {
    this.cache = game.cache.audio;
    this.manager = game.sound instanceof Phaser.Sound.WebAudioSoundManager ? game.sound : null;
    this.manager?.setVolume(SOUND_MASTER).setMute(this.isMuted);
    // Phaser chỉ ngừng tiếng khi cửa sổ mất focus; tắt màn hình điện thoại có thể chỉ báo "ẩn trang".
    game.events.on(Phaser.Core.Events.HIDDEN, () => this.setPaused(true));
    game.events.on(Phaser.Core.Events.VISIBLE, () => this.setPaused(false));
  }

  get muted(): boolean {
    return this.isMuted;
  }

  toggleMuted(): void {
    this.isMuted = !this.isMuted;
    this.manager?.setMute(this.isMuted);
    try {
      localStorage.setItem(MUTE_KEY, this.isMuted ? '1' : '0');
    } catch {
      // Trình duyệt chặn lưu trữ: lựa chọn chỉ có hiệu lực trong lần chơi này.
    }
  }

  loadSfx(): void {
    for (const { file } of Object.values(SFX)) void this.load(file);
  }

  play(name: SfxName): void {
    const { file, volume, rate = 1, jitter = 0, gapMs = DEFAULT_GAP_MS } = SFX[name];
    // Đang ở ứng dụng khác thì bỏ qua, nếu không các tiếng sẽ dồn lại lúc quay về.
    if (!this.manager || this.manager.gameLostFocus || !this.cache.exists(file)) return;
    const now = performance.now();
    if (now - (this.playedAt.get(name) ?? -Infinity) < gapMs) return;
    this.playedAt.set(name, now);
    // Lệch cao độ một chút để đánh liên tục không nghe như máy.
    this.manager.play(file, { volume, rate: rate * (1 + (Math.random() * 2 - 1) * jitter) });
  }

  /** Đổi nhạc nền; gọi lại đúng bài đang phát thì nhạc chạy tiếp, không quay về đầu. */
  async playMusic(name: MusicName | null): Promise<void> {
    if (name === this.wanted) return;
    this.wanted = name;
    this.track?.destroy();
    this.track = null;
    if (!name) return;
    const { file, volume } = MUSIC[name];
    const ready = await this.load(file);
    // Trong lúc chờ tải có thể đã chuyển sang bài khác.
    if (this.wanted !== name || this.track) return;
    if (!ready || !this.manager) {
      this.wanted = null;
      return;
    }
    this.track = this.manager.add(file, { loop: true, volume });
    this.track.play();
  }

  private setPaused(paused: boolean): void {
    if (!this.manager) return;
    // Khi cờ này tắt, Phaser tự cho tiếng chạy tiếp ở khung hình kế tiếp.
    this.manager.gameLostFocus = paused;
    if (paused && !this.manager.locked) void this.manager.context.suspend();
  }

  private load(file: string): Promise<boolean> {
    let job = this.loading.get(file);
    if (!job) {
      job = this.fetchAndDecode(file).catch((error: unknown) => {
        console.warn(`Không nạp được âm thanh ${file}:`, error);
        this.loading.delete(file);
        return false;
      });
      this.loading.set(file, job);
    }
    return job;
  }

  private async fetchAndDecode(file: string): Promise<boolean> {
    if (!this.manager) return false;
    const response = await fetch(soundUrl(file));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    this.cache.add(file, await this.manager.context.decodeAudioData(await response.arrayBuffer()));
    return true;
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}
