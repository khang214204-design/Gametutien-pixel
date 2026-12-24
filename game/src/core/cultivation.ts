import { CULTIVATION, PLAYER } from '../data/index.ts';

/** Chỉ số thay đổi theo tầng tu luyện. */
export interface Stats {
  maxHp: number;
  maxQi: number;
  damage: number;
  skillDamage: number;
}

export const realmName = (tier: number): string =>
  tier === 0 ? CULTIVATION.mortal : `${CULTIVATION.realm} tầng ${tier}`;

/** Linh khí cần để lên tầng kế; null khi đã hết các tầng thường. */
export const costAfter = (tier: number): number | null => CULTIVATION.costs[tier] ?? null;

/** Số trong player.json là của Luyện Khí tầng 1; phàm nhân thấp hơn đúng một bậc. */
export function statsAt(tier: number): Stats {
  const up = tier - 1;
  const { maxHp, maxQi, damage, skillDamage } = CULTIVATION.perTier;
  return {
    maxHp: PLAYER.maxHp + maxHp * up,
    maxQi: PLAYER.maxQi + maxQi * up,
    damage: PLAYER.attack.damage + damage * up,
    skillDamage: PLAYER.skill.damage + skillDamage * up,
  };
}
