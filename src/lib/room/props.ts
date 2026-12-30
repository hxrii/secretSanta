/** The things on the desk: wrapped gifts, a candle and a mug of cocoa. */
import {
  AdditiveBlending, BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, Vector2, Vector3,
  type Ray,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { bulbs, clock } from "./lights";
import { copies, dice, model, part, type Place, type Triple } from "./shapes";
import { buildSteam, FINISH, PASS_UV } from "./sky";
import { cardFaces, cocoa, softShadow, waxGlow, wrappingPaper } from "./textures";

/** Soft dark patches where things touch the desk. */
export function contactShadows(places: Place[]) {
  const mesh = copies(
    new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }),
    places,
  );
  return mesh;
}

/** Written on the hidden side of the little card on the desk. */
const LOCATION = ["Smondo 3,", "Neotown"];
const CARD = { w: 1.15, h: 0.72 }; // standing up
const RESTING = 0.46; // how small it is until somebody finds it

/** An Easter egg: a tiny card lying face down. `turn` stands it up to show where the party is, or lays it down again. */
export function buildSecretCard() {
  const face = (sheet: number, z: number, turn: number) => {
    const geo = new PlaneGeometry(CARD.w, CARD.h).translate(0, CARD.h / 2, 0).rotateY(turn).translate(0, 0, z);
    const uv = geo.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + sheet) / 2);
    return part(geo, "#ffffff");
  };
  const card = model([face(0, 0.004, 0), face(1, -0.004, Math.PI)], new MeshStandardMaterial({ map: cardFaces(LOCATION), roughness: 0.7 }));
  const group = new Group();
  group.add(card, contactShadows([{ at: [0, 0.01, CARD.h * 0.3], size: [CARD.w * 1.3, 1, CARD.h * 1.5] }]));

  let up = false;
  let t = 0; // 0 lying down, 1 standing
  let full = 1; // size when standing
  const pose = () => {
    const ease = t * t * (3 - 2 * t);
    card.rotation.x = Math.PI / 2 - ease * (Math.PI / 2 + 0.24);
    card.position.y = 0.02;
    group.rotation.y = -0.3 * (1 - ease);
    group.scale.setScalar(full * (RESTING + (1 - RESTING) * ease));
  };
  pose();
  return {
    group,
    /** Places it on the desk, no taller than `room` when standing. */
    place(at: Triple, room: number) {
      group.position.set(...at);
      full = Math.min(1, room / CARD.h);
      pose();
    },
    /** Whether a ray from the pointer meets the card, with some slack because it is so small. */
    hit: (ray: Ray) => ray.distanceToPoint(new Vector3(0, up ? CARD.h / 2 : 0, up ? 0 : CARD.h / 2).multiplyScalar(group.scale.x).add(group.position)) < (up ? 0.6 * full : 0.3),
    turn(atOnce: boolean) {
      up = !up;
      if (atOnce) t = up ? 1 : 0;
      pose();
    },
    tick(dt: number) {
      const goal = up ? 1 : 0;
      if (t === goal) return;
      t = up ? Math.min(1, t + dt * 1.7) : Math.max(0, t - dt * 1.7);
      pose();
    },
  };
}

/** A flat satin band following a path, `wide` across. */
function band(path: [number, number][], wide: number) {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  path.forEach(([x, y], i) => {
    const t = i / (path.length - 1);
    const w = (wide / 2) * (0.55 + 0.45 * Math.sin(t * Math.PI)); // pinched at the knot
    position.push(x, y, -w, x, y, w);
    uv.push(t, 0, t, 1);
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  });
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(position, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function bow(size: number, colour: string, y: number) {
  const loop = Array.from({ length: 17 }, (_, i): [number, number] => {
    const a = (i / 16) * Math.PI * 2;
    return [size * 0.5 * (1 - Math.cos(a)), size * 0.3 * Math.sin(a) * (1 - 0.25 * Math.cos(a)) + size * 0.12 * (1 - Math.cos(a))];
  });
  const tail = Array.from({ length: 9 }, (_, i): [number, number] => {
    const t = i / 8;
    return [size * 0.95 * t, size * (0.1 * Math.sin(t * Math.PI) - 0.02) + 0.02];
  });
  const at: Triple = [0, y, 0];
  return [
    ...[0.35, 1.9, 3.5, 5.05].map((yaw) => part(band(loop, size * 0.36), colour, { at, turn: [0, yaw, 0] })),
    ...[0.95, 4.2].map((yaw) => part(band(tail, size * 0.3), colour, { at, turn: [0, yaw, 0] })),
    part(new SphereGeometry(size * 0.13, 10, 8), colour, { at: [0, y + size * 0.08, 0], size: [1.1, 0.8, 1.1] }),
  ];
}

export function buildGifts() {
  const papers: BufferGeometry[] = [];
  const ribbons: BufferGeometry[] = [];
  const gift = (s: number, tall: number, sheet: number, ribbon: string, [x, y, z]: Triple, turn: number) => {
    const wrap = (w: number, h: number, d: number, at: number) => {
      const geo = new RoundedBoxGeometry(w, h, d, 2, 0.03);
      const uv = geo.getAttribute("uv");
      for (let i = 0; i < uv.count; i++) uv.setX(i, (Math.min(0.99, Math.max(0.01, uv.getX(i))) + sheet) / 3);
      return part(geo, "#ffffff", { at: [0, at, 0] });
    };
    const mine = [wrap(s, tall, s, tall / 2), wrap(s * 1.05, tall * 0.24, s * 1.05, tall * 0.9)];
    const t = s * 0.13;
    const trim = [
      part(new RoundedBoxGeometry(t, tall * 1.025, s * 1.07, 1, 0.01), ribbon, { at: [0, tall * 0.515, 0] }),
      part(new RoundedBoxGeometry(s * 1.07, tall * 1.025, t, 1, 0.01), ribbon, { at: [0, tall * 0.515, 0] }),
      ...bow(s * 0.52, ribbon, tall * 1.03),
    ];
    for (const g of [...mine, ...trim]) g.rotateY(turn).translate(x, y, z);
    papers.push(...mine);
    ribbons.push(...trim);
  };
  gift(1.5, 1.15, 0, "#c99a48", [-0.25, 0, -0.5], 0.35);
  gift(1, 0.8, 1, "#93203a", [-0.2, 1.17, -0.5], -0.2);
  gift(0.85, 0.7, 2, "#d0a657", [0.55, 0, 0.95], -0.4);
  const group = new Group();
  group.add(
    model(papers, new MeshStandardMaterial({ map: wrappingPaper(), roughness: 0.46, envMapIntensity: 0.8 })),
    model(ribbons, new MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 0.25, side: DoubleSide })),
    contactShadows([{ at: [-0.25, 0.012, -0.45], size: [2.7, 1, 2.6] }, { at: [0.55, 0.014, 0.98], size: [1.5, 1, 1.5] }]),
  );
  return group;
}

const lathe = (points: [number, number][], around: number) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), around);

/** A candle on a brass dish and a glazed mug. `tick` makes the flame waver. */
export function buildCosyCorner() {
  const group = new Group();
  const roll = dice(6);

  // The rim melts unevenly and a few drips have run down
  const wax = lathe([[0, 1.46], [0.15, 1.45], [0.23, 1.49], [0.275, 1.55], [0.3, 1.53], [0.31, 1.4], [0.305, 0.7], [0.32, 0.12], [0, 0.12]], 28);
  const p = wax.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    if (p.getY(i) > 1.35) p.setY(i, p.getY(i) + Math.sin(a * 2 + 1) * 0.045 + Math.sin(a * 5) * 0.015);
  }
  const drips = Array.from({ length: 5 }, (_, i) => {
    const a = 0.3 + i * 1.1 + roll(-0.2, 0.2);
    const long = roll(0.25, 0.75);
    return part(new SphereGeometry(0.045, 8, 10), "#f0dfbf", { at: [Math.sin(a) * 0.305, 1.5 - long / 2, Math.cos(a) * 0.305], size: [1, long * 9, 0.8] });
  });
  const uv = wax.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / 1.6);
  wax.computeVertexNormals();
  const glow = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, emissive: "#ffffff", emissiveMap: waxGlow(), emissiveIntensity: 0.75 });
  const candle = model([part(wax, "#f0dfbf"), ...drips], glow);

  const brass = model([
    part(lathe([[0, 0.03], [0.44, 0.03], [0.56, 0.1], [0.62, 0.12], [0.64, 0.1], [0.58, 0.03], [0.46, 0], [0, 0]], 36), "#c89a4c"),
    part(new TorusGeometry(0.14, 0.03, 8, 20), "#c89a4c", { at: [0.72, 0.1, 0] }),
  ], new MeshStandardMaterial({ vertexColors: true, metalness: 0.95, roughness: 0.3 }));
  const wick = new Mesh(new CylinderGeometry(0.014, 0.018, 0.17, 6).translate(0, 1.53, 0), new MeshBasicMaterial({ color: "#1a0f0a" }));

  const flame = new Mesh(new PlaneGeometry(0.5, 0.8).translate(0, 0.32, 0), new ShaderMaterial({
    uniforms: { clock },
    transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: PASS_UV,
    fragmentShader: `
      varying vec2 vUv; uniform float clock;
      void main() {
        vec2 p = vec2((vUv.x - .5) * 2., vUv.y);
        p.x += (sin(clock * 7.3 + p.y * 5.) * .045 + sin(clock * 12.7 + p.y * 9.) * .02) * p.y * 2.;
        float tall = .84 + .05 * sin(clock * 9.1) + .03 * sin(clock * 5.3);
        float t = clamp((p.y - .1) / (tall - .1), 0., 1.);
        float wide = .3 * sqrt(sin(3.1416 * pow(t, .62))) * (1. - t * .35);
        float body = smoothstep(wide, wide * .45, abs(p.x)) * step(.1, p.y) * smoothstep(1., .85, t);
        vec3 c = mix(vec3(1., .42, .08), vec3(1.7, 1.25, .62), smoothstep(wide, 0., abs(p.x)));
        c = mix(vec3(.12, .2, .75), c, smoothstep(0., .3, t));
        gl_FragColor = vec4(c * body, 1.); ${FINISH}
      }`,
  }));
  flame.position.set(0, 1.52, 0);
  const light = new Group();
  light.add(brass, candle, wick, flame, bulbs([{ at: [0, 1.85, 0.05], size: 4.4, colour: "#7a3a0e" }]).points);
  light.position.set(0, 0, -0.4);

  const mug = new Group();
  const glaze = model([
    part(lathe([[0, 0.02], [0.3, 0.02], [0.33, 0], [0.36, 0.03], [0.385, 0.14], [0.4, 0.4], [0.405, 0.8], [0.395, 0.835], [0.375, 0.835], [0.365, 0.8], [0.36, 0.5]], 40), "#96202f"),
    part(new TorusGeometry(0.22, 0.05, 10, 24), "#96202f", { at: [0.42, 0.43, 0], size: [0.95, 1.1, 1.3] }),
    part(new TorusGeometry(0.401, 0.012, 6, 40).rotateX(Math.PI / 2), "#ead9b4", { at: [0, 0.66, 0] }),
  ], new MeshStandardMaterial({ vertexColors: true, roughness: 0.13, side: DoubleSide }));
  const drink = new Mesh(new CircleGeometry(0.366, 32).rotateX(-Math.PI / 2).translate(0, 0.72, 0), new MeshStandardMaterial({ map: cocoa(), roughness: 0.22 }));
  const sweets = model(
    ([[-0.12, 0.08], [0.1, 0.16], [0.02, -0.12], [0.18, -0.06]] as const).map(([x, z], i) =>
      part(new RoundedBoxGeometry(0.17, 0.13, 0.17, 3, 0.05), i % 2 ? "#f3c9cb" : "#fbf3e6", { at: [x, 0.745, z], turn: [0.1 * i, i * 1.3, 0.12] })),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  );
  const steam = buildSteam(0.8, 1.5, 0.2);
  steam.position.y = 0.75;
  mug.add(glaze, drink, sweets, steam);
  mug.position.set(-0.35, 0, 1.05);
  mug.rotation.y = -0.35;

  group.add(light, mug, contactShadows([{ at: [0, 0.012, -0.4], size: [1.8, 1, 1.7] }, { at: [-0.33, 0.014, 1.07], size: [1.35, 1, 1.3] }]));
  return group;
}
