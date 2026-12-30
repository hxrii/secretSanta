/** Photo-scanned surfaces from Poly Haven (CC0), plus a few small textures painted at start-up. */
import {
  CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture,
} from "three";
import { dice } from "./shapes";

export type Surfaces = Awaited<ReturnType<typeof loadSurfaces>>;

export async function loadSurfaces() {
  const loader = new TextureLoader();
  const load = async (name: string, colour = false) => {
    const map = await loader.loadAsync(`/textures/${name}.webp`);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 8; // keeps the grain sharp where the desk recedes
    if (colour) map.colorSpace = SRGBColorSpace;
    return map;
  };
  const [wood, woodRough, velvetNormal, snowNormal] = await Promise.all([
    load("wood", true), load("wood-rough"), load("velvet-normal"), load("snow-normal"),
  ]);
  return { wood, woodRough, velvetNormal, snowNormal };
}

type Painter = CanvasRenderingContext2D;

function canvas(w: number, h: number, draw: (ctx: Painter) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const ctx = el.getContext("2d", { willReadFrequently: false })!;
  draw(ctx);
  return ctx;
}

function painted(w: number, h: number, draw: (ctx: Painter) => void): Texture {
  const texture = new CanvasTexture(canvas(w, h, draw).canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * Two fir branches side by side: bare on the left, snow-laden on the right.
 * Each grows from v = 0 to v = 1. Every tree and the garland share this one texture.
 */
export function branches() {
  const size = 512;
  const roll = dice(31);
  const ctx = canvas(size * 2, size, (c) => {
    c.lineCap = "round";
    for (const snowy of [false, true]) {
      c.save();
      c.translate(size * (snowy ? 1.5 : 0.5), 0);
      const needle = (x: number, y: number, angle: number, len: number) => {
        c.strokeStyle = `hsl(${roll(138, 168)} ${roll(26, 46)}% ${roll(17, 46)}%)`;
        c.lineWidth = roll(1.4, 2.6);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(angle) * len, y + Math.cos(angle) * len);
        c.stroke();
      };
      const drifts: [number, number, number][] = [];
      const twig = (x: number, y: number, angle: number, len: number, depth: number) => {
        c.strokeStyle = "#33261a";
        c.lineWidth = 5 - depth * 1.5;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(angle) * len, y + Math.cos(angle) * len);
        c.stroke();
        for (let d = 0; d < len; d += 2.2) {
          const taper = 1 - 0.55 * (d / len);
          const px = x + Math.sin(angle) * d;
          const py = y + Math.cos(angle) * d;
          for (const side of [-1, 1]) needle(px, py, angle + side * roll(0.45, 1), roll(13, 23) * taper);
          if (roll() < 0.2 && d > len * 0.12) drifts.push([px, py, roll(5, 11) * taper]);
        }
        needle(x + Math.sin(angle) * len, y + Math.cos(angle) * len, angle, 16);
      };
      twig(0, 0, 0, size * 0.93, 0);
      for (let y = 14; y < size * 0.86; y += 23) {
        const reach = size * 0.42 * (1 - (y / size) ** 1.5) * roll(0.8, 1.05) + 14;
        for (const side of [-1, 1]) {
          const angle = side * roll(0.75, 1.02);
          twig(0, y + roll(-6, 6), angle, reach, 1);
          if (reach > 90) twig(Math.sin(angle) * reach * 0.45, y + Math.cos(angle) * reach * 0.45, angle - side * 0.62, reach * 0.42, 2);
        }
      }
      if (snowy) {
        for (const [x, y, r] of drifts) {
          const light = roll(80, 97);
          c.fillStyle = `hsl(216 45% ${light}% / ${roll(0.72, 0.98)})`;
          for (let k = 0; k < 4; k++) {
            c.beginPath();
            c.ellipse(x + roll(-r, r), y + roll(-r, r), r * roll(0.4, 0.95), r * roll(0.35, 0.8), roll(0, 3), 0, 6.3);
            c.fill();
          }
        }
      }
      c.restore();
    }
  });
  // Clear pixels get a needle colour, so shrunken copies don't pick up black fringes.
  const { data } = ctx.getImageData(0, 0, size * 2, size);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) data.set(((i / 4) % (size * 2)) < size ? [38, 72, 56, 0] : [92, 112, 122, 0], i);
  }
  const texture = new DataTexture(new Uint8Array(data.buffer), size * 2, size);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** The page's own title font, ready to be painted with. */
const titleFont = () => getComputedStyle(document.body).getPropertyValue("--font-display") || "Georgia, serif";
export const loadTitleFont = () => document.fonts.load(`600 100px ${titleFont()}`).catch(() => []);

/** Both faces of a small card, side by side: the lines of text on the left, a plain back with a star on the right. */
export function cardFaces(lines: string[]) {
  const w = 512;
  const h = 320;
  return painted(w * 2, h, (c) => {
    const face = (x: number, paper: string, edge: string) => {
      c.fillStyle = paper;
      c.fillRect(x, 0, w, h);
      c.strokeStyle = edge;
      c.lineWidth = 5;
      c.strokeRect(x + 16, 16, w - 32, h - 32);
    };
    c.textAlign = "center";
    c.textBaseline = "middle";
    face(0, "#f6ecd8", "#b58a3c");
    c.fillStyle = "#4a1420";
    c.font = `600 104px ${titleFont()}`;
    lines.forEach((line, i) => c.fillText(line, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 108, w - 70));
    face(w, "#5e1424", "#c39a4c");
    c.fillStyle = "#d9b56a";
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 14 : 58;
      c.lineTo(w * 1.5 + Math.sin((i * Math.PI) / 4) * r, h / 2 - Math.cos((i * Math.PI) / 4) * r);
    }
    c.fill();
  });
}

/** Three wrapping papers in one strip: burgundy with gold stars, ivory with sprigs, green with fine stripes. */
export function wrappingPaper() {
  const s = 512;
  const roll = dice(12);
  return painted(s * 3, s, (c) => {
    const sheet = (i: number, base: string, pattern: () => void) => {
      c.save();
      c.beginPath();
      c.rect(i * s, 0, s, s);
      c.clip();
      c.translate(i * s, 0);
      c.fillStyle = base;
      c.fillRect(0, 0, s, s);
      pattern();
      // Handling marks: soft creases, light on one side and dark on the other
      for (let k = 0; k < 16; k++) {
        const x = roll(0, s), y = roll(0, s), a = roll(0, 6.3), l = roll(40, 170);
        for (const [shift, tone] of [[0, "255,255,255"], [2, "0,0,0"]] as const) {
          c.strokeStyle = `rgba(${tone},${roll(0.05, 0.13)})`;
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(x + shift, y + shift);
          c.lineTo(x + shift + Math.cos(a) * l, y + shift + Math.sin(a) * l);
          c.stroke();
        }
      }
      c.restore();
    };
    const grid = (step: number, draw: (x: number, y: number) => void) => {
      for (let row = 0; row * step < s + step; row++) for (let x = (row % 2) * step * 0.5; x < s + step; x += step) draw(x, row * step);
    };
    sheet(0, "#7d1a2d", () => grid(74, (x, y) => {
      c.strokeStyle = "#d9b266";
      c.lineWidth = 2.6;
      for (let a = 0; a < 3; a++) {
        const dx = Math.cos((a * Math.PI) / 3) * 13, dy = Math.sin((a * Math.PI) / 3) * 13;
        c.beginPath();
        c.moveTo(x - dx, y - dy);
        c.lineTo(x + dx, y + dy);
        c.stroke();
      }
    }));
    sheet(1, "#e6dac0", () => grid(92, (x, y) => {
      c.strokeStyle = "#476a50";
      c.lineWidth = 3;
      for (let k = -2; k <= 2; k++) {
        c.beginPath();
        c.moveTo(x, y + 20);
        c.quadraticCurveTo(x + k * 5, y, x + k * 9, y - 14 + Math.abs(k) * 5);
        c.stroke();
      }
      c.fillStyle = "#a5293b";
      for (const k of [-5, 5]) {
        c.beginPath();
        c.arc(x + k, y + 20, 4.500, 0, 6.3);
        c.fill();
      }
    }));
    sheet(2, "#1d4a3c", () => {
      for (let x = 10; x < s; x += 42) {
        c.fillStyle = "#caa45c";
        c.fillRect(x, 0, 3, s);
        c.fillStyle = "rgba(9,30,23,.55)";
        c.fillRect(x + 14, 0, 14, s);
      }
    });
  });
}

/** One window pane: frost creeping in from the edges, and a faint sheen across the middle. */
export function frostedPane() {
  const s = 256;
  const roll = dice(41);
  return painted(s, s, (c) => {
    const sheen = c.createLinearGradient(0, 0, s, s);
    [[0.3, 0], [0.4, 0.05], [0.46, 0.015], [0.5, 0.045], [0.6, 0]].forEach(([at, a]) => sheen.addColorStop(at, `rgba(255,236,208,${a})`));
    c.fillStyle = sheen;
    c.fillRect(0, 0, s, s);
    for (const [x, y, r] of [[0, s, 130], [s, s, 120], [s / 2, s + 60, 130], [0, 0, 62], [s, 0, 70]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(214,230,255,.5)");
      g.addColorStop(0.5, "rgba(206,224,255,.16)");
      g.addColorStop(1, "rgba(206,224,255,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
      for (let k = 0; k < 90; k++) {
        const a = roll(0, 6.3), d = roll(0, r * 0.8), l = roll(4, 20);
        const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, b = a + roll(-0.7, 0.7);
        c.strokeStyle = `rgba(232,242,255,${roll(0.05, 0.3) * (1 - d / r)})`;
        c.lineWidth = roll(0.5, 1.4);
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l);
        c.stroke();
      }
    }
  });
}

/** A lit cottage window: lamplight, drawn-back curtains and glazing bars. */
export function litWindow() {
  return painted(128, 144, (c) => {
    const g = c.createRadialGradient(64, 78, 4, 64, 78, 96);
    g.addColorStop(0, "#fff0bd");
    g.addColorStop(0.45, "#ffc163");
    g.addColorStop(1, "#b85a1c");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 144);
    c.fillStyle = "rgba(134,48,26,.6)";
    for (const [edge, pull] of [[0, 34], [128, 94]]) {
      c.beginPath();
      c.moveTo(edge, 0);
      c.quadraticCurveTo(pull, 40, edge ? 116 : 12, 144);
      c.lineTo(edge, 144);
      c.fill();
    }
    c.fillStyle = "#3a2417";
    for (const [x, y, w, h] of [[0, 0, 128, 7], [0, 137, 128, 7], [0, 0, 7, 144], [121, 0, 7, 144], [61, 0, 6, 144], [0, 66, 128, 6]]) c.fillRect(x, y, w, h);
  });
}

export function softShadow() {
  return painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,.85)");
    g.addColorStop(0.45, "rgba(0,0,0,.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

/** Cocoa seen from above, with a paler ring of foam. */
export function cocoa() {
  const roll = dice(8);
  return painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 10, 64, 64, 64);
    g.addColorStop(0, "#4d2a19");
    g.addColorStop(0.75, "#5d3520");
    g.addColorStop(0.92, "#a47752");
    g.addColorStop(1, "#7b5032");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 160; i++) {
      const a = roll(0, 6.3), d = roll(46, 63);
      c.fillStyle = `rgba(226,190,150,${roll(0.1, 0.5)})`;
      c.beginPath();
      c.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, roll(0.6, 2.4), 0, 6.3);
      c.fill();
    }
  });
}

/** How brightly the wax glows: strongest under the flame. */
export function waxGlow() {
  return painted(4, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "#ffb054");
    g.addColorStop(0.3, "#a8521a");
    g.addColorStop(1, "#1c0a03");
    c.fillStyle = g;
    c.fillRect(0, 0, 4, 64);
  });
}
