import assert from "node:assert/strict";
import { test } from "node:test";
import { COLOURS, INTERESTS } from "../src/lib/options.ts";
import { buildTheme, contrast } from "../src/lib/theme.ts";

const hues = COLOURS.map((c) => c.hue);

/** Every way to pick up to three colours, plus all of them at once. */
function* mixes() {
  yield [];
  yield hues;
  for (let a = 0; a < hues.length; a++) {
    yield [hues[a]];
    for (let b = a + 1; b < hues.length; b++) {
      yield [hues[a], hues[b]];
      for (let c = b + 1; c < hues.length; c++) yield [hues[a], hues[b], hues[c]];
    }
  }
}

test("every mix of colours stays readable", () => {
  for (const mix of mixes()) {
    const t = buildTheme(mix);
    const check = (text: string, on: string, least: number) => {
      const ratio = contrast(t[`--theme-${text}`], t[`--theme-${on}`]);
      assert.ok(ratio >= least, `${text} on ${on} is ${ratio.toFixed(2)} for ${mix.join(" ")}`);
    };
    for (const surface of ["background", "surface", "surface-hover"]) {
      check("text", surface, 7);
      check("muted", surface, 4.5);
      check("secondary", surface, 4.5);
      check("accent", surface, 4.5);
    }
    check("on-primary", "primary", 4.5);
    check("on-primary", "primary-deep", 4.5);
  }
});

test("every value is a plain hex colour", () => {
  for (const mix of mixes()) for (const v of Object.values(buildTheme(mix))) assert.match(v, /^#[0-9a-f]{6}$/);
});

test("picks change the palette, and interests alone set a mood", () => {
  const key = (t: object) => JSON.stringify(t);
  const looks = new Set([[], ...hues.map((h) => [h])].map((m) => key(buildTheme(m))));
  assert.ok(looks.size >= hues.length - 1, `only ${looks.size} different looks`); // black and grey share one
  assert.notEqual(key(buildTheme([], [INTERESTS[0].hue])), key(buildTheme([])));
});
