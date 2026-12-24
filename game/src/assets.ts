/** Mọi tài nguyên lấy từ thư mục ../assets dùng chung của nhóm. */
import tiny5License from '../../assets/fonts/tiny5/OFL.txt?url';
import tiny5Url from '../../assets/fonts/tiny5/font.ttf?url';
import vt323License from '../../assets/fonts/vt323/OFL.txt?url';
import vt323Url from '../../assets/fonts/vt323/font.ttf?url';
import fxLicense from '../../assets/fx/LICENSE-pixelfx.txt?url';
import fxManifest from '../../assets/fx/fx.json' with { type: 'json' };
import walkManifest from '../../assets/sprites/kiem_khach_walk.json' with { type: 'json' };
import walkUrl from '../../assets/sprites/kiem_khach_walk.png?url';
import actionsUrl from '../../assets/sprites/kiem_khach_actions.png?url';
import wolfUrl from '../../assets/sprites/soi_hoang.png?url';
import herbalistUrl from '../../assets/sprites/tieu_van.png?url';
import hunterUrl from '../../assets/sprites/moc_sinh.png?url';
import iconsUrl from '../../assets/ui/action_icons.png?url';
import itemIconsUrl from '../../assets/ui/item_icons.png?url';
import propsManifest from '../../assets/world/props.json' with { type: 'json' };
import propsUrl from '../../assets/world/props.png?url';
import terrainManifest from '../../assets/world/terrain.json' with { type: 'json' };
import terrainUrl from '../../assets/world/terrain.png?url';
import heroWalkManifest from '../../assets/sprites/hero_walk.json' with { type: 'json' };
import heroManifest from '../../assets/sprites/hero_idle.json' with { type: 'json' };

/** Giấy phép OFL yêu cầu gửi kèm file giấy phép với font. */
export const FONT_FILES = [
  { family: 'VT323', url: vt323Url, license: vt323License },
  { family: 'Tiny5', url: tiny5Url, license: tiny5License },
];

const heroUrls = import.meta.glob<string>(['../../assets/sprites/hero_*male_*_idle.png', '../../assets/sprites/hero_*male_walk.png'], {
  eager: true,
  query: '?url',
  import: 'default',
});

export const HERO = heroManifest;
export const HERO_WALK = heroWalkManifest;
export type LayeredLook = keyof typeof heroManifest.variants;
export const LAYERED_LOOKS = Object.keys(heroManifest.variants) as LayeredLook[];

/** Nhân vật có sẵn hoạt hình đi bộ, vẽ liền một lớp. */
export const WALKER = { ...walkManifest, url: walkUrl, actionsUrl };

/** Cảnh vật, quái và biểu tượng chuyển từ kho Du-an-1. */
export const TERRAIN = terrainManifest;
export const TERRAIN_URL = terrainUrl;
export const PROPS_URL = propsUrl;
export type PropName = keyof typeof propsManifest.frames;
export const PROP_FRAMES = propsManifest.frames;
export const ENEMY_URLS: Record<string, string> = { soi_hoang: wolfUrl };
export const NPC_URLS: Record<string, string> = { tieu_van: herbalistUrl, moc_sinh: hunterUrl };
export const ACTION_ICONS_URL = iconsUrl;
/** Linh thạch, linh khí. */
export const ITEM_ICONS_URL = itemIconsUrl;

export { default as TITLE_URL } from '../../assets/title/thung_lung.png?url';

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

const soundUrls = import.meta.glob<string>('../../assets/audio/*.wav', { eager: true, query: '?url', import: 'default' });

export function soundUrl(file: string): string {
  const url = soundUrls[`../../assets/audio/${file}.wav`];
  if (!url) throw new Error(`Thiếu âm thanh: ${file}`);
  return url;
}

export function heroLayerUrl(file: string): string {
  const url = heroUrls[`../../assets/sprites/${file}`];
  if (!url) throw new Error(`Thiếu hình nhân vật: ${file}`);
  return url;
}
