/** Khung hình quái, lấy từ sheet 23 cột x 4 hàng hướng (tools/art/nhap_du_an_1.py). */
import { FACINGS, type Facing } from '../data/index.ts';

export const ENEMY_SHEET = { frameWidth: 64, frameHeight: 64, columns: 23, pivot: { x: 32, y: 54 } };

const POSES = {
  idle: { start: 0, frames: 4, fps: 6, loop: true },
  run: { start: 4, frames: 8, fps: 12, loop: true },
  telegraph: { start: 12, frames: 4, fps: 8, loop: false },
  attack: { start: 16, frames: 4, fps: 14, loop: false },
  death: { start: 20, frames: 3, fps: 6, loop: false },
};
export type EnemyPose = keyof typeof POSES;

export function enemyFrame(pose: EnemyPose, facing: Facing, ms: number): number {
  const { start, frames, fps, loop } = POSES[pose];
  const i = Math.floor((ms * fps) / 1000);
  return FACINGS.indexOf(facing) * ENEMY_SHEET.columns + start + (loop ? i % frames : Math.min(i, frames - 1));
}
