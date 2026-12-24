/** Mọi tài nguyên lấy từ thư mục ../assets dùng chung của nhóm. */
import tiny5License from '../../assets/fonts/tiny5/OFL.txt?url';
import tiny5Url from '../../assets/fonts/tiny5/font.ttf?url';
import vt323License from '../../assets/fonts/vt323/OFL.txt?url';
import vt323Url from '../../assets/fonts/vt323/font.ttf?url';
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
export type HeroLook = keyof typeof heroManifest.variants;
export const HERO_LOOKS = Object.keys(heroManifest.variants) as HeroLook[];

export function heroLayerUrl(file: string): string {
  const url = heroUrls[`../../assets/sprites/${file}`];
  if (!url) throw new Error(`Thiếu hình nhân vật: ${file}`);
  return url;
}
