/** The room, put together: window, curtains, garland, desk, laptop, and the light that falls on them. */
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, Color, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, PMREMGenerator, PointLight, Scene, ShaderMaterial, Shape, SphereGeometry,
  type Texture, Vector2, type WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createDirector } from "./events";
import { sprigs } from "./firs";
import { bulbs, clock, type Bulb } from "./lights";
import { buildCosyCorner, buildGifts, buildSecretCard, contactShadows } from "./props";
import { FINISH, NOISE } from "./sky";
import { buildMotes } from "./sparks";
import { clear, copies, dice, grain, model, part, type Place, type Triple } from "./shapes";
import { frostedPane, type Surfaces } from "./textures";
import { EYE, RIM, type View } from "./view";

const WALL = -4;
const WARM = ["#ffb650", "#ffd08a", "#ff9e40"];

/** What shiny things reflect: a dim cabin with a lamp, a night window and strings of bulbs. Rendered once, very small. */
export function buildReflections(renderer: WebGLRenderer) {
  const cabin = new Scene();
  cabin.add(new Mesh(new BoxGeometry(20, 12, 20).scale(-1, 1, 1), new MeshBasicMaterial({ color: "#2a170d" })));
  const glowing = (colour: string, strength: number, w: number, h: number, at: Triple, turn: Triple = [0, 0, 0]) => {
    const panel = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(strength), side: DoubleSide }));
    panel.position.set(...at);
    panel.rotation.set(...turn);
    cabin.add(panel);
  };
  glowing("#ffb870", 7, 4, 3, [-7, 4, 6], [0, 2.2, 0]);
  glowing("#ff8f3a", 5, 3, 2, [8, -1, 5], [0, -2, 0]);
  glowing("#4a74c8", 0.8, 14, 6, [0, 1, -9.5]);
  for (let i = 0; i < 9; i++) glowing("#ffc578", 22, 0.35, 0.35, [-8 + i * 2, 4.6 - Math.sin(i * 1.7) * 0.5, -8.5]);
  const maker = new PMREMGenerator(renderer);
  const map = maker.fromScene(cabin, 0.03).texture;
  maker.dispose();
  return map;
}

export function buildInside(surfaces: Surfaces, branchMap: Texture, reflections: Texture) {
  const scene = new Scene();
  scene.environment = reflections;
  scene.environmentIntensity = 0.55;
  scene.add(new HemisphereLight("#ffd2a0", "#1d1420", 0.35));

  const softly = (light: DirectionalLight, reach: number) => {
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, { left: -reach, right: reach, top: 9, bottom: -9, near: 1, far: 45 });
    light.shadow.normalBias = 0.03;
    light.shadow.radius = 5;
    scene.add(light, light.target);
  };
  const lamp = new DirectionalLight("#ffc489", 2.1);
  lamp.position.set(-7, 9, 12);
  lamp.target.position.set(0, -2, -2);
  softly(lamp, 13);
  // Moonlight comes in through the window and lays its shape across the desk
  const moonlight = new DirectionalLight("#a4bdf2", 1.05);
  moonlight.position.set(9, 13, -17);
  moonlight.target.position.set(0, -4, 1);
  softly(moonlight, 15);
  const candle = new PointLight("#ff8f38", 9, 9);
  scene.add(candle);

  const { wood, woodRough } = surfaces;
  const timber = new MeshStandardMaterial({ map: wood, roughnessMap: woodRough, bumpMap: woodRough, bumpScale: 0.8, vertexColors: true, roughness: 0.95 });
  const metal = new MeshStandardMaterial({ color: "#aab2c0", metalness: 0.9, roughness: 0.34 });
  const black = new MeshStandardMaterial({ color: "#050607", roughness: 0.25 });
  const velvet = new MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.92, side: DoubleSide, normalMap: surfaces.velvetNormal, normalScale: new Vector2(0.6, 0.6),
    sheen: 1, sheenColor: new Color("#7c2a36"), sheenRoughness: 0.42,
  });
  const snow = new MeshLambertMaterial({ color: "#cfdcf5" });
  const wall = new MeshStandardMaterial({ color: "#16302a", roughness: 0.9 });
  const glass = new MeshBasicMaterial({ map: frostedPane(), transparent: true, depthWrite: false });
  const foliage = new MeshLambertMaterial({ map: branchMap, vertexColors: true, side: DoubleSide, alphaTest: 0.35, alphaToCoverage: true, color: new Color("#dcebcf").multiplyScalar(1.9) });
  const bauble = new MeshStandardMaterial({ roughness: 0.18, metalness: 0.6, envMapIntensity: 1.6 });
  const materials = { timber, snow, wall, glass, foliage, bauble, velvet };

  const fitted = new Group(); // rebuilt when the window changes size
  const desk = new Mesh(planks(), timber);
  desk.receiveShadow = true;
  const gifts = buildGifts();
  const cosy = buildCosyCorner();
  const secret = buildSecretCard();
  for (const o of [gifts, cosy]) {
    o.traverse((child) => {
      if (child instanceof Mesh && child.material instanceof MeshStandardMaterial) child.castShadow = child.receiveShadow = true;
    });
  }
  const motes = buildMotes();
  const sheen = deskSheen();
  const flurry = createDirector([{ every: [60, 130], play: motes.flurry }]);
  scene.add(fitted, desk, gifts, cosy, secret.group, sheen, motes.points);
  let tint = (_: string[]) => {};
  let hues: string[] = [];

  return {
    scene,
    secret,
    layout(view: View) {
      clear(fitted);
      const { w, foot } = view.laptop;
      const deskY = foot - RIM - 0.03;
      const window = buildWindow(view, deskY, materials);
      tint = window.tint;
      tint(hues);
      const under = contactShadows([
        { at: [0, deskY + 0.012, 0.1], size: [w * 1.18, 1, 2.4] },
        { at: [0, deskY + 0.013, WALL + 0.6], size: [view.halfWidth * 4, 1, 2.6] },
      ]);
      fitted.add(window.group, buildLaptop(view, metal, black), under);
      desk.position.set(0, deskY - 0.15, WALL + 7.2);
      sheen.position.set(0, deskY + 0.01, WALL + 4);
      motes.layout(view, deskY);

      gifts.visible = cosy.visible = candle.visible = !view.narrow;
      const x = view.at(-1.4, view.beside(0.51));
      gifts.position.set(-x, deskY, -1.4);
      cosy.position.set(x, deskY, -1.4);
      candle.position.set(x, deskY + 2.1, -1.3);

      // The secret card lies in the front corner. On phones only the strip of desk below the screen is free.
      const near = Math.min(2.4, EYE * (1 + deskY / (view.narrow ? 4.92 : 4.75)));
      secret.place([view.at(near, view.halfWidth - (view.narrow ? 0.7 : 1.15)), deskY, near], view.narrow ? (-deskY * near) / EYE : 9);
    },
    setHues(next: string[]) {
      hues = next;
      tint(hues);
    },
    tick(dt: number) {
      secret.tick(dt);
      flurry(dt);
      motes.tick(dt);
      const t = clock.value;
      candle.intensity = 8.5 + Math.sin(t * 9.1) * 0.7 + Math.sin(t * 5.3 + 1) * 0.6 + Math.sin(t * 14.7) * 0.35;
      lamp.intensity = 2.1 + Math.sin(t * 0.5) * 0.06;
    },
  };
}

/** The desk: broad boards with slightly different tones and a hairline gap between them. */
function planks() {
  const roll = dice(14);
  const deep = 2;
  return mergeGeometries(Array.from({ length: 7 }, (_, i) => {
    const board = grain(new BoxGeometry(60, 0.3, deep - 0.045), 0, roll(0, 9));
    const tone = new Color(0.66, 0.84, 0.58).multiplyScalar(roll(0.72, 1.12));
    return part(board, tone.getStyle(), { at: [0, roll(-0.006, 0.006), (i - 3) * deep] });
  }));
}

/** The garland's bulbs, mirrored softly in the varnish: warm streaks running towards the viewer, each wavering by itself. */
function deskSheen() {
  return new Mesh(new PlaneGeometry(40, 8).rotateX(-Math.PI / 2), new ShaderMaterial({
    uniforms: { clock },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      varying vec2 vAt; uniform float clock; ${NOISE}
      void main() {
        float x = vAt.x * .8 + noise(vec2(vAt.x, vAt.y * .7)) * .1, spot = floor(x), id = hash(vec2(spot, 3.));
        float streak = pow(max(0., 1. - abs(fract(x) - .5) * 2.), 1.6) * (.35 + .65 * id);
        streak *= .75 + .25 * sin(clock * (.5 + id) + id * 40.);
        float grain = .45 + .55 * noise(vec2(vAt.x * 2.5, vAt.y * 26.));
        float reach = smoothstep(4., 1., abs(vAt.y));
        gl_FragColor = vec4(vec3(1., .56, .2) * (streak * .042 + .01) * grain * reach, 1.); ${FINISH}
      }`,
  }));
}

type Materials = Record<"timber" | "glass", MeshStandardMaterial | MeshBasicMaterial> & {
  snow: MeshLambertMaterial; wall: MeshStandardMaterial; foliage: MeshLambertMaterial; bauble: MeshStandardMaterial; velvet: MeshPhysicalMaterial;
};

function buildWindow(view: View, sill: number, m: Materials) {
  const group = new Group();
  const edge = view.at(WALL, view.halfWidth);
  const half = edge - Math.min(1.1, edge * 0.12); // half the width of the opening
  const top = view.at(WALL, 4.72);
  const tall = top - sill;
  const mid = sill + tall / 2;
  const transom = sill + tall * 0.7;
  const uprights = view.narrow ? [0] : [-half / 2, 0, half / 2];

  let seed = 0;
  const beam = (w: number, h: number, x: number, y: number, d = 0.3, z = WALL) =>
    part(grain(new BoxGeometry(w, h, d), w > h ? 0 : 1, ++seed), seed % 2 ? "#7c8a80" : "#6f7d74", { at: [x, y, z] });
  const frame = model([
    beam(0.34, tall, -half, mid, 0.5), beam(0.34, tall, half, mid, 0.5), beam(half * 2 + 0.34, 0.34, 0, top, 0.5),
    ...uprights.map((x) => beam(0.15, tall, x, mid)),
    // Thin beads step the frame in towards the glass and catch the light
    ...uprights.map((x) => beam(0.07, tall, x, mid, 0.42)),
    beam(half * 2, 0.15, 0, transom), beam(half * 2, 0.07, 0, transom, 0.42),
    beam(half * 2 + 1, 0.3, 0, sill + 0.15, 0.9), beam(half * 2 + 1.1, 0.08, 0, sill + 0.32, 1.02),
  ], m.timber as MeshStandardMaterial);
  const plaster = (w: number, h: number, x: number, y: number) => part(new BoxGeometry(w, h, 0.06), "#ffffff", { at: [x, y, WALL - 0.03] });
  const walls = model([plaster(8, 30, -half - 4, 0), plaster(8, 30, half + 4, 0), plaster(60, 8, 0, top + 4), plaster(60, 8, 0, sill - 4)], m.wall);

  // Snow lies unevenly along the outside ledges
  const roll = dice(19);
  const ledge = (y: number, puff: number) => {
    const geo = new CylinderGeometry(puff, puff * 1.3, half * 2, 8, 60).rotateZ(Math.PI / 2);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (0.75 + 0.35 * Math.sin(p.getX(i) * 1.9) * Math.sin(p.getX(i) * 0.7 + 1) + 0.12 * Math.sin(p.getX(i) * 6)));
    geo.computeVertexNormals();
    return part(geo, "#ffffff", { at: [0, y, WALL - 0.2] });
  };
  const drifts = model([ledge(transom + 0.1, 0.13), ledge(sill + 0.38, 0.2)], m.snow);

  // Every pane shares one frosted texture, mirrored so neighbours differ
  const xs = [-half, ...uprights, half];
  const panes = mergeGeometries(xs.slice(1).flatMap((x, i) => ([[sill, transom], [transom, top]] as const).map(([low, high]) => {
    const w = x - xs[i];
    const pane = new PlaneGeometry(w, high - low).translate(xs[i] + w / 2, (low + high) / 2, WALL - 0.06);
    if (i % 2) {
      const uv = pane.getAttribute("uv");
      for (let k = 0; k < uv.count; k++) uv.setX(k, 1 - uv.getX(k));
    }
    return pane;
  })));
  group.add(frame, walls, drifts, new Mesh(panes, m.glass));
  frame.castShadow = walls.castShadow = frame.receiveShadow = true;

  if (!view.narrow) {
    const curtains = [-1, 1].map((side) => curtain(edge - half + 0.75, side * (edge + 0.35 - (edge - half + 0.75) / 2), side));
    const cloth = new Mesh(mergeGeometries(curtains), m.velvet);
    cloth.receiveShadow = true;
    group.add(cloth);
  }

  // Garland: fir sprigs along hanging curves, thicker in the dips, with bulbs, baubles and berries tucked in
  const swags = view.narrow ? 2 : 4;
  const hang = view.narrow ? 0.3 : 0.55;
  const path = (t: number): [number, number, number] => {
    const s = (t * swags) % 1;
    const slope = Math.atan2(-4 * hang * (1 - 2 * s) * swags, half * 2);
    return [-half + t * half * 2, top - 0.02 - 4 * s * (1 - s) * hang, slope];
  };
  const greens: Place[] = [];
  const balls: Place[] = [];
  const berries: Place[] = [];
  const lights: Bulb[] = [];
  const count = Math.round(half * 34);
  for (let i = 0; i < count; i++) {
    const [x, y, slope] = path((i + roll(0, 0.9)) / count);
    const size = roll(0.42, 0.78);
    // Sprigs mostly follow the string, fanning out up, down and towards the room
    const flow = roll() < 0.8 ? Math.PI / 2 : -Math.PI / 2;
    greens.push({ at: [x, y + roll(-0.07, 0.07), WALL + 0.42 + roll(-0.05, 0.14)], turn: [roll(-0.75, 0.95) - slope, flow + roll(-0.75, 0.75), roll(-1.6, 1.6)], size: [size, size, size] });
    if (i % 5 === 2) lights.push({ at: [x, y + roll(-0.2, 0.1), WALL + 0.72], size: 0.5, colour: WARM[i % 3], personal: true });
    if (i % 5 === 2) lights.push({ at: [x + 0.2, y - 0.35, WALL - 1.1], size: 0.75, colour: "#3a2108" }); // its reflection in the glass
    if (i % 14 === 6) {
      const r = roll(0.8, 1.35);
      balls.push({ at: [x, y - 0.16 - r * 0.08, WALL + 0.66], size: [r, r, r] });
    }
    if (i % 11 === 3) for (let k = 0; k < 3; k++) berries.push({ at: [x + roll(-0.09, 0.09), y + roll(-0.1, 0.06), WALL + 0.7 + roll(0, 0.05)], size: [0.36, 0.36, 0.36] });
  }
  const greenery = sprigs(m.foliage, greens);
  const leaf = new Color();
  greens.forEach((_, i) => greenery.setColorAt(i, leaf.setHSL(roll(0.22, 0.42), roll(0.05, 0.25), roll(0.5, 0.95))));
  const round = copies(new SphereGeometry(0.13, 18, 14), m.bauble, [...balls, ...berries]);
  const coats = ["#a01428", "#c8983e", "#a01428", "#8f0f22"].map((c) => new Color(c));
  [...balls, ...berries].forEach((_, i) => round.setColorAt(i, i < balls.length ? coats[i % 4] : coats[0]));
  greenery.castShadow = round.castShadow = true;
  const glow = bulbs(lights);
  group.add(greenery, round, glow.points);
  return { group, tint: glow.tint };
}

/** Heavy cloth: uneven folds that deepen towards the floor, darker in the hollows. */
function curtain(width: number, x: number, side: number) {
  const cloth = new PlaneGeometry(width, 16, 90, 10);
  const p = cloth.getAttribute("position");
  const uv = cloth.getAttribute("uv");
  const base = new Color("#4c0e1b");
  const colour = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + side * 0.6;
    const down = 0.5 - p.getY(i) / 16;
    const sway = u + Math.sin(down * 4 + u * 2) * 0.05;
    const fold = Math.sin(sway * 11 + Math.sin(sway * 3.1) * 1.3) * 0.7 + Math.sin(sway * 23 + 1) * 0.18;
    p.setZ(i, fold * (0.13 + down * 0.12));
    uv.setXY(i, p.getX(i) * 0.7, p.getY(i) * 0.7);
    const depth = 0.3 + 0.7 * Math.min(1, Math.max(0, (fold + 0.75) / 1.4)) ** 1.3;
    colour.set([base.r * depth, base.g * depth, base.b * depth], i * 3);
  }
  cloth.setAttribute("color", new BufferAttribute(colour, 3));
  cloth.computeVertexNormals();
  return cloth.translate(x, 2, WALL + 0.75);
}

/**
 * An invisible stand-in for the laptop. Drawn first, it stops the graphics chip from colouring the large part of the
 * world outside that the laptop hides anyway.
 */
export function buildBlocker({ laptop: { w, h, foot, tilt } }: View) {
  const mesh = new Mesh(new PlaneGeometry(w, h).translate(0, h / 2, -0.05), new MeshBasicMaterial({ colorWrite: false }));
  mesh.position.y = foot;
  mesh.rotation.x = -tilt;
  mesh.renderOrder = -10;
  return mesh;
}

/** Only the screen: a slim metal lid leaning back on the desk, with a black border around the app. */
function buildLaptop({ laptop: { w, h, foot, tilt } }: View, metal: MeshStandardMaterial, black: MeshStandardMaterial) {
  const group = new Group();
  const lid = new ExtrudeGeometry(rounded(w + RIM * 2, h + RIM * 2, 0.2), {
    depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 10,
  }).translate(0, h / 2, -0.16);
  const border = new ExtrudeGeometry(rounded(w + RIM * 2 - 0.05, h + RIM * 2 - 0.05, 0.18), { depth: 0.01, bevelEnabled: false, curveSegments: 10 });
  const shell = new Mesh(lid, metal);
  shell.castShadow = true;
  shell.renderOrder = -10; // first, so nothing behind it needs colouring
  group.position.y = foot;
  group.rotation.x = -tilt;
  group.add(shell, new Mesh(border.translate(0, h / 2, -0.03), black));
  return group;
}

function rounded(w: number, h: number, r: number) {
  const s = new Shape();
  const x = w / 2;
  const y = h / 2;
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r).lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r).lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
