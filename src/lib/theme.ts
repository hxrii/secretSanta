/**
 * Turns a member's favourite colours into a full palette for the app.
 * Colours are worked out in OKLCH, where equal steps look equal, so any mix of picks stays dark, calm and readable.
 */
type Lch = { l: number; c: number; h: number };
export type Theme = Record<`--theme-${string}`, string>;

const CHAMPAGNE: Lch = { l: 0.86, c: 0.075, h: 85 };
const NAVY: Lch = { l: 0.4, c: 0.038, h: 268 };
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const hueGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

function toLch(hex: string): Lch {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const L = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const M = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const S = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S;
  const y = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S;
  return {
    l: 0.2104542553 * L + 0.793617785 * M - 0.0040720468 * S,
    c: Math.hypot(x, y),
    h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360,
  };
}

function toLinear({ l, c, h }: Lch) {
  const x = c * Math.cos((h * Math.PI) / 180);
  const y = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * x + 0.2158037573 * y) ** 3;
  const M = (l - 0.1055613458 * x - 0.0638541728 * y) ** 3;
  const S = (l - 0.0894841775 * x - 1.291485548 * y) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

/** The nearest colour a screen can show, giving up strength rather than changing hue. */
function toHex(colour: Lch) {
  let { c } = colour;
  let rgb = toLinear(colour);
  while (c > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) {
    c = Math.max(0, c - 0.004);
    rgb = toLinear({ ...colour, c });
  }
  return `#${rgb
    .map((v) => {
      const s = clamp(v, 0, 1);
      return Math.round((s <= 0.0031308 ? s * 12.92 : 1.055 * s ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0");
    })
    .join("")}`;
}

/** WCAG contrast ratio between two hex colours. */
export function contrast(a: string, b: string) {
  const light = (hex: string) => {
    const [r, g, bl] = toLinear(toLch(hex)).map((v) => clamp(v, 0, 1));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Deep navy that leans towards the favourite colour. `strength` 0 leaves the navy alone. */
function tinted(by: Lch, strength: number): Lch {
  const at = ({ c, h }: Lch) => [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const [nx, ny] = at(NAVY);
  const [px, py] = at({ ...by, c: Math.min(by.c, 0.05) });
  const x = nx + (px - nx) * strength;
  const y = ny + (py - ny) * strength;
  return { l: NAVY.l, c: Math.hypot(x, y), h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 };
}

type Scheme = { base: Lch; primary: Lch; secondary: Lch; accent: Lch; extra?: Lch };

function compose({ base, primary, secondary, accent, extra = primary }: Scheme): Theme {
  const tone = (l: number, c: number) => toHex({ l, c: Math.min(base.c, c), h: base.h });

  // Buttons carry white text on deep colours and dark text on light ones, always at 4.5:1 or better.
  const onDark = toHex({ l: 0.985, c: 0.008, h: base.h });
  const onLight = toHex({ l: 0.19, c: Math.min(0.04, primary.c), h: primary.h });
  const main = { l: clamp(primary.l, 0.46, 0.84), c: Math.min(primary.c, 0.18), h: primary.h };
  const lightButton = main.l >= 0.68;
  while (!lightButton && contrast(toHex(main), onDark) < 4.6) main.l -= 0.01;
  const deep = { ...main, l: main.l + (lightButton ? 0.05 : -0.08) };

  const bright = (from: Lch, l: number) => toHex({ l: Math.max(from.l, l), c: Math.min(from.c, 0.115), h: from.h });
  const aura = (from: Lch) => toHex({ l: clamp(from.l * 0.72, 0.3, 0.46), c: Math.min(from.c, 0.13), h: from.h });

  return {
    "--theme-primary": toHex(main),
    "--theme-primary-deep": toHex(deep),
    "--theme-on-primary": lightButton ? onLight : onDark,
    "--theme-secondary": bright(secondary, 0.84),
    "--theme-accent": bright(accent, 0.8),
    "--theme-background": tone(0.15, 0.026),
    "--theme-surface": tone(0.215, 0.03),
    "--theme-surface-hover": tone(0.27, 0.034),
    "--theme-border": tone(0.36, 0.036),
    "--theme-text": toHex({ l: 0.962, c: 0.012, h: 85 }), // warm white in every theme,
    "--theme-muted": tone(0.765, 0.02),
    "--theme-glow": aura(primary),
    "--theme-glow-2": aura(secondary),
    "--theme-glow-3": aura(accent),
    "--theme-glow-4": aura(extra),
  };
}

/** Navy, burgundy and champagne: the look before anyone has picked a colour. */
const DEFAULT = compose({
  base: NAVY,
  primary: { l: 0.46, c: 0.14, h: 14 },
  secondary: CHAMPAGNE,
  accent: { l: 0.8, c: 0.06, h: 165 },
  extra: { l: 0.5, c: 0.07, h: 170 },
});

/**
 * @param colours hex values of the favourite colours
 * @param interests hex values linked to the interests; they add a hint of light, or set the mood when no colour is picked
 */
export function buildTheme(colours: string[], interests: string[] = []): Theme {
  if (colours.length + interests.length === 0) return DEFAULT;
  const picks = colours.map(toLch);
  const moods = interests.map(toLch);
  const vivid = picks.filter((p) => p.c > 0.045);
  const extra = moods.at(-1);

  if (vivid.length === 0 && picks.length > 0) {
    // Only black, grey or white: a quiet monochrome with silver and champagne
    const silver = { l: 0.86, c: 0.012, h: 255 };
    return compose({ base: { l: 0.3, c: 0.006, h: 260 }, primary: silver, secondary: CHAMPAGNE, accent: silver, extra });
  }

  // The deepest pick sets the scene, the one that differs most from it becomes the highlight.
  const pool = [...(vivid.length ? vivid : moods)].sort((a, b) => a.l - b.l);
  const take = (from: Lch[]) => {
    const apart = (p: Lch) => Math.min(...from.map((f) => hueGap(p.h, f.h) / 90 + Math.abs(p.l - f.l) * 2));
    const best = pool.reduce<Lch | undefined>((top, p) => (!top || apart(p) > apart(top) ? p : top), undefined);
    if (best) pool.splice(pool.indexOf(best), 1);
    return best;
  };
  const primary = pool.shift()!;
  const secondary = take([primary]) ?? { l: 0.86, c: Math.min(primary.c, 0.09), h: primary.h + (hueGap(primary.h, 60) < 70 ? 22 : -22) };
  const accent = take([primary, secondary]) ?? (hueGap(secondary.h, CHAMPAGNE.h) < 35 ? { ...primary, l: 0.8 } : CHAMPAGNE);

  // Black or grey among the picks turns the background from navy to charcoal
  const quiet = picks.some((p) => p.c <= 0.045 && p.l < 0.75);
  const tint = tinted(primary, 0.36);
  const base = quiet ? { ...tint, c: tint.c * 0.3 } : tint;
  return compose({ base, primary, secondary, accent, extra: pool[0] ?? extra });
}
