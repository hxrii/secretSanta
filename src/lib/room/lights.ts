/** Glowing bulbs and falling snow. Both animate on the graphics chip, so they cost the page nothing. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial, Vector2 } from "three";
import { dice } from "./shapes";
import { TALL, type View } from "./view";

export type Bulb = {
  at: [number, number, number];
  size: number;
  colour: string;
  /** Takes on the member's own colours once they have picked some. */
  personal?: boolean;
  /** How bright, where 1 is normal. */
  level?: number;
};

/** Shared by every shader: seconds elapsed, and pixels per world unit at distance 1. */
export const clock = { value: 0 };
export const zoom = { value: 1 };

const bulbGlass = new ShaderMaterial({
  uniforms: { clock, zoom },
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: `
    attribute vec3 tint; attribute float size; attribute float phase;
    uniform float clock, zoom; varying vec3 vTint; varying float vPower, vCore, vGlint;
    void main() {
      vCore = step(size, 1.6); // large ones are pure glow
      vec4 p = modelViewMatrix * vec4(position, 1.);
      vTint = tint; vPower = .78 + .22 * sin(clock * (.6 + fract(phase * 7.)) + phase * 6.28) * sin(clock * .37 + phase * 19.);
      // Every bulb keeps its own rhythm: now and then one dims, and more rarely one flares up with a glint
      float beat = clock * (.22 + .4 * fract(phase * 13.)) + phase * 31., luck = fract(sin(floor(beat) * 12.9 + phase * 78.2) * 43758.5);
      float swell = pow(sin(3.1416 * fract(beat)), 5.) * vCore;
      vGlint = swell * step(.9, luck);
      vPower *= 1. + vGlint * .8 - swell * step(luck, .25) * .6;
      gl_PointSize = size * zoom / -p.z; gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    varying vec3 vTint; varying float vPower, vCore, vGlint;
    void main() {
      vec2 p = abs(gl_PointCoord - .5) * 2.; float r = length(p);
      float halo = pow(max(0., 1. - r), 3.) * .42, core = smoothstep(.13, .03, r) * .9 * vCore * max(vTint.r, max(vTint.g, vTint.b));
      float rays = (exp(-p.x * 34.) * exp(-p.y * 5.) + exp(-p.y * 34.) * exp(-p.x * 5.)) * max(0., 1. - r) * vGlint * .8;
      gl_FragColor = vec4(mix(vTint, vec3(1., .96, .88), core * .6) * (halo + core + rays) * vPower, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

/** One cloud of bulbs. `tint` recolours the personal ones; an empty list restores the originals. */
export function bulbs(list: Bulb[]) {
  const geo = new BufferGeometry();
  const roll = dice(list.length + 11);
  const tints = new BufferAttribute(new Float32Array(list.length * 3), 3);
  geo.setAttribute("position", new BufferAttribute(new Float32Array(list.flatMap((b) => b.at)), 3));
  geo.setAttribute("size", new BufferAttribute(new Float32Array(list.map((b) => b.size)), 1));
  geo.setAttribute("phase", new BufferAttribute(new Float32Array(list.map(() => roll())), 1));
  geo.setAttribute("tint", tints);
  const points = new Points(geo, bulbGlass);
  points.frustumCulled = false;
  const tint = (hues: string[]) => {
    list.forEach((b, i) => {
      const { r, g, b: blue } = new Color(b.personal && hues.length ? hues[i % hues.length] : b.colour).multiplyScalar(b.level ?? 1);
      tints.setXYZ(i, r, g, blue);
    });
    tints.needsUpdate = true;
  };
  tint([]);
  return { points, tint };
}

/** Three depths of snow: many small flakes far off, some in between, and a few large soft ones just outside the glass. */
const FLAKES = [
  { count: 90, near: -20, far: -34, size: [0.09, 0.17], fall: [0.5, 0.9], alpha: [0.35, 0.8], soft: 0 },
  { count: 44, near: -9, far: -18, size: [0.08, 0.15], fall: [0.6, 1.05], alpha: [0.45, 0.9], soft: 0 },
  { count: 12, near: -5.6, far: -8, size: [0.13, 0.22], fall: [0.7, 1.1], alpha: [0.22, 0.4], soft: 1 },
] as const;

export function snowfall() {
  const roll = dice(77);
  const geo = new BufferGeometry();
  const at: number[] = [];
  const kind: number[] = [];
  for (const f of FLAKES) {
    for (let i = 0; i < f.count; i++) {
      at.push(roll(), roll(), roll(f.far, f.near));
      kind.push(roll(...f.size), roll(...f.fall), roll(...f.alpha), f.soft);
    }
  }
  geo.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geo.setAttribute("kind", new BufferAttribute(new Float32Array(kind), 4));
  const wind = { value: 0 }; // how far the air has moved so far
  const reach = { value: new Vector2() };
  const material = new ShaderMaterial({
    uniforms: { clock, zoom, wind, reach },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 kind; uniform float clock, zoom, wind; uniform vec2 reach; varying float vFade, vSoft; varying vec2 vTurn;
      void main() {
        float id = fract(position.x * 71.3 + position.y * 13.7), deep = (13.74 - position.z) / 13.74;
        vec2 room = reach * deep;
        vec3 p = position;
        p.y = (.5 - fract(position.y + clock * kind.y / (room.y * 2.))) * room.y * 2.;
        // Never a straight line: the wind carries it, and it sways to its own rhythm
        float x = position.x * room.x * 2. + wind * (.6 + id * .8) + sin(clock * (.35 + id * .6) + id * 40.) * .55 + sin(clock * (1.1 + id) + id * 90.) * .1;
        p.x = mod(x, room.x * 2.) - room.x;
        vec4 v = modelViewMatrix * vec4(p, 1.);
        float a = clock * (id - .5) * 1.6 + id * 6.28;
        vTurn = vec2(cos(a), sin(a)); vSoft = kind.w; vFade = kind.z;
        gl_PointSize = kind.x * zoom / -v.z; gl_Position = projectionMatrix * v;
      }`,
    // An uneven crystal, so its slow turning shows. The large ones are out of focus.
    fragmentShader: `
      varying float vFade, vSoft; varying vec2 vTurn;
      void main() {
        vec2 q = (gl_PointCoord - .5) * 2.; float r = length(q);
        q = vec2(q.x * vTurn.x - q.y * vTurn.y, q.x * vTurn.y + q.y * vTurn.x);
        float arms = .5 + .5 * cos(atan(q.y, q.x * 1.25) * 6.);
        float crisp = smoothstep(.62 + arms * .38, .12, r), blur = smoothstep(1., 0., r);
        gl_FragColor = vec4(.86, .92, 1., mix(crisp, blur, vSoft) * vFade);
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(geo, material);
  points.frustumCulled = false;
  let gust = 0; // seconds left of it
  let blow = 0;
  return {
    points,
    /** Fills what can be seen of the world outside, and a little more for when the viewpoint moves. */
    layout: (view: View) => void reach.value.set(view.halfWidth + 1.4, TALL / 2 + 0.8),
    gust: () => void (gust = 5),
    tick(dt: number) {
      gust = Math.max(0, gust - dt);
      blow += ((gust > 0 ? 1.9 : 0) - blow) * (1 - Math.exp(-dt * 0.9));
      wind.value += (0.22 + Math.sin(clock.value * 0.13) * 0.16 + blow) * dt;
    },
  };
}
