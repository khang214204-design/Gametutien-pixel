import * as Phaser from 'phaser';
import { computeLayout, VIEW_H, VIEW_W } from './core/layout.ts';
import { PALETTE } from './data/index.ts';
import { createControls } from './input/index.ts';
import { BootScene } from './scenes/BootScene.ts';
import { HudScene } from './scenes/HudScene.ts';
import { TestRoomScene } from './scenes/TestRoomScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';

const app = document.getElementById('app')!;
const holder = document.getElementById('game')!;

function fitScreen(): void {
  const area = app.getBoundingClientRect();
  const box = computeLayout(area.width, area.height, window.devicePixelRatio || 1);
  for (const side of ['left', 'top', 'width', 'height'] as const) holder.style[side] = `${box[side]}px`;
}
fitScreen();

/** Thêm ?debug vào địa chỉ để xem FPS, trạng thái nút, khung va chạm và mở biến `game` trong console. */
const query = new URLSearchParams(window.location.search);
const debug = query.has('debug');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: holder,
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: PALETTE.ink_0,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  banner: false,
  disableContextMenu: true,
  // Khung #game đã được tính đúng tỉ lệ 16:9 nên FIT lấp vừa khít.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug } },
  // Điều khiển nhân vật do src/input lo; input của Phaser chỉ dùng cho nút giao diện.
  input: { keyboard: false, activePointers: 4 },
  scene: [BootScene, TitleScene, TestRoomScene, HudScene],
});

const controls = createControls(app, () => game.canvas.getBoundingClientRect());
game.registry.set('controls', controls);
game.registry.set('debug', debug);
// Thêm ?room=phong_thu để vào thẳng phòng thử thay vì làng.
game.registry.set('room', query.get('room'));
if (debug) Object.assign(window, { game });

const refit = () => {
  fitScreen();
  game.scale.refresh();
};
window.addEventListener('resize', refit);
document.addEventListener('fullscreenchange', refit);
// Khi xoay máy, trình duyệt cập nhật kích thước trễ một nhịp.
window.addEventListener('orientationchange', () => window.setTimeout(refit, 250));
