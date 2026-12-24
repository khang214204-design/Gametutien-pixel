/** Mọi tài nguyên lấy từ thư mục ../assets dùng chung của nhóm. */
import tiny5License from '../../assets/fonts/tiny5/OFL.txt?url';
import tiny5Url from '../../assets/fonts/tiny5/font.ttf?url';
import vt323License from '../../assets/fonts/vt323/OFL.txt?url';
import vt323Url from '../../assets/fonts/vt323/font.ttf?url';
import fxLicense from '../../assets/fx/LICENSE-pixelfx.txt?url';
import fxManifest from '../../assets/fx/fx.json' with { type: 'json' };
import walkManifest from '../../assets/sprites/kiem_khach_walk.json' with { type: 'json' };
import walkUrl from '../../assets/sprites/kiem_khach_walk.png?url';
import heroManifest from '../../assets/sprites/hero_idle.json' with { type: 'json' };

/** Giấy phép OFL yêu cầu gửi kèm file giấy phép với font. */
export const FONT_FILES = [
  { family: 'VT323', url: vt323Url, license: vt323License },
  { family: 'Tiny5', url: tiny5Url, license: tiny5License },
];

const heroUrls = import.meta.glob<string>('../../assets/sprites/hero_*male_*_idle.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const HERO = heroManifest;
export type LayeredLook = keyof typeof heroManifest.variants;
export const LAYERED_LOOKS = Object.keys(heroManifest.variants) as LayeredLook[];

/** Nhân vật có sẵn hoạt hình đi bộ, vẽ liền một lớp. */
export const WALKER = { ...walkManifest, url: walkUrl };

export type HeroLook = LayeredLook | 'kiem_khach';
export const HERO_LOOKS: readonly HeroLook[] = [...LAYERED_LOOKS, 'kiem_khach'];

export type FxName = keyof typeof fxManifest.effects;
export interface FxSheet {
  frameWidth: number;
  frameHeight: number;
  frames: number;
  fps: number;
  loop: boolean;
  pivot: { x: number; y: number };
}
export const FX: Record<FxName, FxSheet> = fxManifest.effects;
export const FX_NAMES = Object.keys(FX) as FxName[];
/** Giấy phép MIT yêu cầu gửi kèm file này với hiệu ứng. */
export const FX_LICENSE = fxLicense;

const fxUrls = import.meta.glob<string>('../../assets/fx/*.png', { eager: true, query: '?url', import: 'default' });

export function fxUrl(name: FxName): string {
  const url = fxUrls[`../../assets/fx/${name}.png`];
  if (!url) throw new Error(`Thiếu hình hiệu ứng: ${name}`);
  return url;
}

export function heroLayerUrl(file: string): string {
  const url = heroUrls[`../../assets/sprites/${file}`];
  if (!url) throw new Error(`Thiếu hình nhân vật: ${file}`);
  return url;
}
