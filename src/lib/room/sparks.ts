/** Specks of golden light: the dust behind Santa and shooting stars, and the motes that float in the room. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector4 } from "three";
import { clock, zoom } from "./lights";
import { dice, type Triple } from "./shapes";
import { FINISH } from "./sky";
import type { View } from "./view";

export const GOLD = "#ffc66a";

/** A round glow with a small bright heart, and thin rays while `vRay` is above zero. */
const SPECK = `
  varying vec3 vTint; varying float vRay;
  void main() {
    vec2 p = (gl_PointCoord - .5) * 2.; float r = length(p);
    float glow = pow(max(0., 1. - r), 3.) * .5 + smoothstep(.22, .04, r);
    vec2 a = abs(p);
    float rays = (exp(-a.x * 30.) * exp(-a.y * 4.) + exp(-a.y * 30.) * exp(-a.x * 4.)) * max(0., 1. - r) * vRay;
    gl_FragColor = vec4(vTint * (glow + rays), 1.); ${FINISH}
  }`;

/** A fixed set of specks that are used again and again. Each is written once, when it appears; the graphics chip does the rest. */
export function buildSparks(count: number) {
  const geo = new BufferGeometry();
  const make = (name: string, size: number) => {
    const values = new BufferAttribute(new Float32Array(count * size), size);
    geo.setAttribute(name, values);
    return values;
  };
  const at = make("position", 3);
  const drift = make("drift", 3);
  const tint = make("tint", 3);
  const life = make("life", 3); // when it appeared, how long it lasts, its size
  const all = [at, drift, tint, life];
  const points = new Points(geo, new ShaderMaterial({
    uniforms: { clock, zoom },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      attribute vec3 drift, tint, life; uniform float clock, zoom; varying vec3 vTint; varying float vRay;
      void main() {
        float age = clock - life.x, t = age / max(life.y, .001), id = fract(life.x * 7.31 + position.x * 3.7);
        float show = step(0., t) * step(t, 1.) * smoothstep(0., .08, t) * (1. - t);
        float wink = sin(clock * (7. + id * 9.) + id * 40.);
        vTint = tint * show * (.72 + .28 * wink); vRay = smoothstep(.75, 1., wink) * .7;
        vec4 v = modelViewMatrix * vec4(position + drift * age, 1.);
        gl_PointSize = life.z * zoom / -v.z;
        gl_Position = show > 0. ? projectionMatrix * v : vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: SPECK,
  }));
  points.frustumCulled = false;
  points.visible = false;
  const colour = new Color();
  let next = 0;
  let over = 0;
  return {
    points,
    emit(from: Triple, move: Triple, seconds: number, size: number, hue = GOLD) {
      const i = next;
      next = (next + 1) % count;
      colour.set(hue);
      at.setXYZ(i, ...from);
      drift.setXYZ(i, ...move);
      tint.setXYZ(i, colour.r, colour.g, colour.b);
      life.setXYZ(i, clock.value, seconds, size);
      for (const values of all) {
        values.addUpdateRange(i * 3, 3); // three.js forgets these again after sending them
        values.needsUpdate = true;
      }
      over = Math.max(over, clock.value + seconds);
    },
    /** Nothing is drawn at all while every speck has faded. */
    tick: () => void (points.visible = clock.value < over),
  };
}

const MOTES = 12;
const EXTRA = 12; // only during a golden flurry

/**
 * Motes drifting through the warm air. They keep well behind the tablet, and mostly to its sides, where they can be seen.
 * Each one fades out, then returns somewhere else.
 */
export function buildMotes() {
  const roll = dice(91);
  const count = MOTES + EXTRA;
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute("seed", new BufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => [roll(), roll(), i < MOTES ? 0 : 1]).flat()), 3));
  const room = { value: new Vector4() }; // tablet's edge, page's edge, tablet's top, desk
  const flurry = { value: 0 };
  const points = new Points(geo, new ShaderMaterial({
    uniforms: { clock, zoom, room, flurry },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      attribute vec3 seed; uniform float clock, zoom, flurry; uniform vec4 room; varying vec3 vTint; varying float vRay;
      float pick(float n) { return fract(sin(n * 91.7 + seed.x * 311.7) * 43758.5); }
      void main() {
        float beat = clock / (11. + seed.y * 9.) + seed.x, turn = floor(beat), t = fract(beat);
        float z = -2.4 - pick(turn + 1.) * 1.1, side = pick(turn + 2.) < .5 ? -1. : 1.;
        vec2 p = vec2(side * mix(room.x - .2, room.y, pick(turn + 3.)), mix(room.w + .4, 4.6, pick(turn + 4.)));
        if (pick(turn + 5.) < .3) p = vec2(mix(-room.y, room.y, pick(turn + 3.)), mix(room.z, 4.6, pick(turn + 4.)));
        p += vec2(sin(clock * .21 + seed.x * 50.) * .35 + sin(clock * .5 + seed.y * 30.) * .1, t * .9 - .45 + sin(clock * .33 + seed.y * 70.) * .15);
        float spark = pow(max(0., sin(clock * (.7 + seed.y * .6) + seed.x * 60.)), 24.);
        float show = smoothstep(0., .22, t) * smoothstep(1., .7, t) * mix(1., flurry, seed.z);
        vTint = vec3(1., .66, .27) * show * (.34 + .16 * sin(clock * .9 + seed.x * 20.) + spark * .8); vRay = spark;
        vec4 v = modelViewMatrix * vec4(p * (13.74 - z) / 13.74, z, 1.);
        gl_PointSize = (.09 + seed.y * .13) * (1. + spark * .6) * zoom / -v.z;
        gl_Position = show > .001 ? projectionMatrix * v : vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: SPECK,
  }));
  points.frustumCulled = false;
  let left = 0;
  return {
    points,
    layout: (view: View, desk: number) => void room.value.set(view.laptop.w / 2, view.halfWidth, view.lid(0), desk),
    /** For a while there are twice as many. */
    flurry: () => void (left = 14),
    tick(dt: number) {
      left = Math.max(0, left - dt);
      flurry.value += ((left > 0 ? 1 : 0) - flurry.value) * (1 - Math.exp(-dt * 0.8));
    },
  };
}
