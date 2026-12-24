import * as Phaser from 'phaser';
import { computeLayout, view, type View } from './core/layout.ts';
import { QuestLog } from './core/QuestLog.ts';
import { SaveSlot } from './core/save.ts';
import { changeView } from './core/viewEvents.ts';
import { PALETTE, QUEST_ROOMS, QUESTS, START_ROOM, type QuestId } from './data/index.ts';
import { createControls } from './input/index.ts';
import { BootScene } from './scenes/BootScene.ts';
import { ChoiceScene } from './scenes/ChoiceScene.ts';
import { HudScene } from './scenes/HudScene.ts';
import { IntroScene } from './scenes/IntroScene.ts';
import { SystemScene } from './scenes/SystemScene.ts';
import { TestRoomScene } from './scenes/TestRoomScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';

const app = document.getElementById('app')!;
const holder = document.getElementById('game')!;

/** Đặt khung chứa vừa màn hình; trả về kích thước logic nên dùng. */
function fitScreen(): View {
  const area = app.getBoundingClientRect();
  const box = computeLayout(area.width, area.height, window.devicePixelRatio || 1);
  for (const side of ['left', 'top', 'width', 'height'] as const) holder.style[side] = `${box[side]}px`;
  return box.view;
}
Object.assign(view, fitScreen());

/** Thêm ?debug vào địa chỉ để xem FPS, trạng thái nút, khung va chạm và mở biến `game` trong console. */
const query = new URLSearchParams(window.location.search);
const debug = query.has('debug');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: holder,
  width: view.w,
  height: view.h,
  backgroundColor: PALETTE.ink_0,
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  banner: false,
  disableContextMenu: true,
  // Khung #game đã được tính đúng tỉ lệ khung logic nên FIT lấp vừa khít.
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug } },
  // Điều khiển nhân vật do src/input lo; input của Phaser chỉ dùng cho nút giao diện.
  input: { keyboard: false, activePointers: 4 },
  scene: [BootScene, TitleScene, IntroScene, TestRoomScene, HudScene, SystemScene, ChoiceScene],
});

const controls = createControls(app, () => game.canvas.getBoundingClientRect());
controls.setView(view);
game.registry.set('controls', controls);
// Chơi thử: ?quest=C1-04 vào thẳng nhiệm vụ đó, coi như đã xong các việc trước.
// ?room=phong_thu vào thẳng một phòng, với nhân vật đã học Linh Chưởng.
const quests = new QuestLog();
const asked = query.get('quest')?.toUpperCase() ?? '';
const from = asked in QUESTS ? (asked as QuestId) : query.has('room') ? 'C1-04' : null;
if (from) quests.skipTo(from);
game.registry.set('quests', quests);
// Chơi thử thì không đọc cũng không ghi đè bản lưu thật.
game.registry.set('save', from === null ? new SaveSlot(() => window.localStorage) : null);
game.registry.set('intro', from === null);
game.registry.set('room', query.get('room') ?? (from ? QUEST_ROOMS[from] : START_ROOM));
game.registry.set('debug', debug);
if (debug) Object.assign(window, { game });

const refit = () => {
  const next = fitScreen();
  if (next.w === view.w && next.h === view.h) {
    game.scale.refresh();
    return;
  }
  controls.setView(next);
  changeView(game, next);
};
window.addEventListener('resize', refit);
document.addEventListener('fullscreenchange', refit);
// Khi xoay máy, trình duyệt cập nhật kích thước trễ một nhịp.
window.addEventListener('orientationchange', () => window.setTimeout(refit, 250));
