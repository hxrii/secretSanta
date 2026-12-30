/** Glowing bulbs and falling snow. Both animate on the graphics chip, so they cost the page nothing. */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Points, ShaderMaterial } from "three";
import { dice } from "./shapes";

export type Bulb = {
  at: [number, number, number];
  size: number;
  colour: string;
  /** Takes on the member's own colours once they have picked some. */
  personal?: boolean;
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
    uniform float clock, zoom; varying vec3 vTint; varying float vPower, vCore;
    void main() {
      vCore = step(size, 1.6); // large ones are pure glow
      vec4 p = modelViewMatrix * vec4(position, 1.);
      vTint = tint; vPower = .78 + .22 * sin(clock * (.6 + fract(phase * 7.)) + phase * 6.28) * sin(clock * .37 + phase * 19.);
      gl_PointSize = size * zoom / -p.z; gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: `
    varying vec3 vTint; varying float vPower, vCore;
    void main() {
      float r = length(gl_PointCoord - .5) * 2.;
      float halo = pow(max(0., 1. - r), 3.) * .42, core = smoothstep(.13, .03, r) * .9 * vCore * max(vTint.r, max(vTint.g, vTint.b));
      gl_FragColor = vec4(mix(vTint, vec3(1., .96, .88), core * .6) * (halo + core) * vPower, 1.);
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
      const { r, g, b: blue } = new Color(b.personal && hues.length ? hues[i % hues.length] : b.colour);
      tints.setXYZ(i, r, g, blue);
    });
    tints.needsUpdate = true;
  };
  tint([]);
  return { points, tint };
}

export function snowfall(count: number) {
  const roll = dice(77);
  const geo = new BufferGeometry();
  const at = Array.from({ length: count }, () => [roll(-1, 1), roll(), roll(-34, -5.5)]).flat();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  geo.setAttribute("phase", new BufferAttribute(new Float32Array(Array.from({ length: count }, () => roll())), 1));
  const material = new ShaderMaterial({
    uniforms: { clock, zoom },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute float phase; uniform float clock, zoom; varying float vFade;
      void main() {
        float reach = 14. - position.z * .5;
        vec3 p = vec3(position.x * reach * 1.6, 0., position.z);
        p.y = reach - fract(position.y + clock * (.028 + phase * .022)) * reach * 2.;
        p.x += sin(clock * (.3 + phase * .5) + phase * 40.) * .7;
        vec4 v = modelViewMatrix * vec4(p, 1.);
        vFade = (.3 + phase * .55) * smoothstep(-52., -26., v.z);
        gl_PointSize = (.05 + pow(phase, 3.) * .17) * zoom / -v.z; gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `
      varying float vFade;
      void main() {
        float a = smoothstep(1., .1, length(gl_PointCoord - .5) * 2.) * vFade;
        gl_FragColor = vec4(.86, .92, 1., a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new Points(geo, material);
  points.frustumCulled = false;
  return points;
}
