import type * as Phaser from 'phaser';
import { view, type View } from './layout.ts';

const VIEW_CHANGED = 'view-changed';

/** Đổi khung logic rồi báo cho các màn đang chạy sắp xếp lại. */
export function changeView(game: Phaser.Game, next: View): void {
  Object.assign(view, next);
  // Phaser phải đo lại khung chứa trước, nếu không sẽ tính theo tỉ lệ cũ.
  game.scale.getParentBounds();
  game.scale.setGameSize(view.w, view.h);
  game.events.emit(VIEW_CHANGED);
}

/** Gọi `relayout` mỗi khi khung đổi (xoay máy, vào toàn màn hình), tới khi màn này đóng. */
export function onViewChanged(scene: Phaser.Scene, relayout: () => void): void {
  scene.game.events.on(VIEW_CHANGED, relayout);
  scene.events.once('shutdown', () => scene.game.events.off(VIEW_CHANGED, relayout));
}
