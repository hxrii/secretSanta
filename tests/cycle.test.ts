import assert from "node:assert/strict";
import test from "node:test";
import { drawCircle } from "../src/lib/cycle.ts";

test("everyone gives once, receives once, never to themselves, never a swap", () => {
  for (let size = 3; size <= 30; size++) {
    const ids = Array.from({ length: size }, (_, i) => i + 100);
    for (let run = 0; run < 50; run++) {
      const pairs = drawCircle(ids);
      const target = new Map(pairs.map((p) => [p.giver, p.receiver]));
      assert.deepEqual([...target.keys()].sort(), ids);
      assert.deepEqual([...target.values()].sort(), ids);
      for (const { giver, receiver } of pairs) {
        assert.notEqual(giver, receiver);
        assert.notEqual(target.get(receiver), giver);
      }
    }
  }
});

test("every possible giftee turns up", () => {
  const seen = new Set<number>();
  for (let i = 0; i < 500; i++) {
    seen.add(drawCircle([1, 2, 3, 4, 5]).find((p) => p.giver === 1)!.receiver);
  }
  assert.deepEqual([...seen].sort(), [2, 3, 4, 5]);
});
