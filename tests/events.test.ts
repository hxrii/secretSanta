import assert from "node:assert/strict";
import test from "node:test";
import { createDirector } from "../src/lib/room/events.ts";

/** Plays an evening of `hours` and notes when each act began. */
function evening(hours: number) {
  const log: { name: string; at: number }[] = [];
  let now = 0;
  const act = (name: string, every: [number, number], lasts?: number) => ({ every, lasts, play: () => void log.push({ name, at: now }) });
  const tick = createDirector([act("santa", [120, 240], 22), act("shower", [240, 420], 6), act("star", [15, 45], 2), act("gust", [45, 100])]);
  for (; now < hours * 3600; now += 1 / 30) tick(1 / 30);
  return log;
}

test("two big moments never share the sky", () => {
  const lasts: Record<string, number> = { santa: 22, shower: 6, star: 2 };
  const big = evening(10).filter((e) => lasts[e.name]);
  for (let i = 1; i < big.length; i++) assert.ok(big[i].at - big[i - 1].at >= lasts[big[i - 1].name], `${big[i - 1].name} then ${big[i].name}`);
});

test("Santa and shooting stars keep to their usual waits", () => {
  const log = evening(10);
  const waits = (name: string) => log.filter((e) => e.name === name).map((e, i, all) => e.at - (all[i - 1]?.at ?? 0));
  for (const wait of waits("santa")) assert.ok(wait > 119 && wait < 270, `Santa after ${wait}`);
  for (const wait of waits("star")) assert.ok(wait > 14 && wait < 90, `star after ${wait}`);
});
