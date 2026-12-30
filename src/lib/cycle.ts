import { randomInt } from "node:crypto";

export type Pair = { giver: number; receiver: number };

/**
 * Shuffles everyone into one random circle where each person gives to the next.
 * That guarantees nobody draws themselves, everybody gives once and receives once,
 * and (with three or more people) no two people simply swap gifts.
 */
export function drawCircle(ids: number[]): Pair[] {
  const order = [...ids];
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((giver, i) => ({ giver, receiver: order[(i + 1) % order.length] }));
}
