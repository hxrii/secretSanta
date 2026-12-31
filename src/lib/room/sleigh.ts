/** Santa's sleigh, on its rare way across the sky. */
import { DoubleSide, MathUtils, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, type Texture, TextureLoader, Vector3, Vector4 } from "three";
import { clock } from "./lights";
import { FINISH } from "./sky";
import type { buildSparks } from "./sparks";
import { EYE, type View } from "./view";

const FAR = -20;
const WIDE = 5.8;
const HIGH = 2.11;
const HOOVES = 0.29; // from the middle of the picture down to the lowest thing in it, as a share of its height
const GAP = 0.12; // clear sky kept between Santa and the tablet
const between = (min: number, max: number) => min + Math.random() * (max - min);

export function buildSleigh(sparks: ReturnType<typeof buildSparks>) {
  const map = { value: null as Texture | null };
  const moon = { value: new Vector4(0, 0, 1, 0) }; // where the moon stands behind Santa, and its radius there
  const mesh = new Mesh(new PlaneGeometry(WIDE, HIGH), new ShaderMaterial({
    uniforms: { clock, map, moon },
    transparent: true, depthWrite: false, side: DoubleSide,
    vertexShader: `
      varying vec2 vUv; varying vec2 vAt;
      void main() { vUv = uv; vec4 p = modelMatrix * vec4(position, 1.); vAt = p.xy; gl_Position = projectionMatrix * viewMatrix * p; }`,
    // Works in the units of sleigh.svg. Each reindeer's legs swing by bending the picture below its belly.
    fragmentShader: `
      varying vec2 vUv; varying vec2 vAt; uniform float clock; uniform sampler2D map; uniform vec4 moon;
      void main() {
        vec2 p = vec2(vUv.x * 335. - 5., 110. - vUv.y * 122.);
        p.y += sin(p.x * .022 - clock * 2.6) * 1.6 * smoothstep(90., 200., p.x);
        for (int i = 0; i < 3; i++) {
          float n = float(i), x = p.x - 150. - n * 58., down = p.y - 58. + n * 8.;
          if (x < -7. || x > 50. || down < 0. || down > 22.) continue;
          float swing = sin(clock * 7.5 + n * 1.9 + (x > 21. ? 2.3 : 0.));
          p.x -= swing * down * .42; p.y += (.5 + .5 * swing) * down * .22;
        }
        vec2 uv = vec2((p.x + 5.) / 335., (110. - p.y) / 122.);
        vec4 c = textureGrad(map, uv, dFdx(vUv), dFdy(vUv));
        float behind = smoothstep(moon.z * 1.06, moon.z * .9, distance(vAt, moon.xy));
        vec3 seen = mix(c.rgb * vec3(.62, .66, .8), vec3(.012, .014, .03), behind * .94);
        float nose = exp(-distance(p, vec2(317., 24.5)) * .3);
        gl_FragColor = vec4(mix(seen, vec3(1., .12, .08), nose * .8), max(c.a, nose * .55)); ${FINISH}
      }`,
  }));
  mesh.visible = false;
  new TextureLoader().load("/sleigh.svg", (picture) => {
    picture.colorSpace = SRGBColorSpace;
    picture.anisotropy = 4;
    map.value = picture;
  });

  let flight: { dir: number; size: number; speed: number; x: number; end: number; high: number; crossing: boolean; wave: number; tilt: number } | null = null;
  let dust = 0;
  return {
    mesh,
    /** Some flights pass low enough to cross the moon. */
    fly(view: View) {
      if (!map.value || flight) return;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const crossing = Math.random() < 0.4;
      const size = view.narrow ? between(0.42, 0.52) : between(0.55, crossing ? 0.68 : 0.82);
      const end = view.halfWidth + (WIDE / 2) * size + 0.6; // out of sight however the viewpoint moves
      const high = crossing ? 0 : between(0.12, view.narrow ? 0.2 : 0.42);
      flight = { dir, size, speed: between(0.75, 1.15), x: -end, end, high, crossing, wave: between(0, 6), tilt: between(-0.02, 0.02) };
    },
    tick(dt: number, view: View, lift: number, eye: Vector3, moonAt: Vector3) {
      mesh.visible = Boolean(flight);
      if (!flight) return;
      const f = flight;
      f.x += f.speed * dt;
      if (f.x > f.end) {
        flight = null;
        return;
      }
      const near = (EYE - FAR) / EYE;
      // As low as it may fly from the present viewpoint, with room for the bobbing below
      const lowest = view.lid(eye.y) + GAP + (HOOVES * HIGH * f.size) / near + 0.05;
      const sway = f.crossing
        ? -GAP * MathUtils.smoothstep(f.dir * f.x, view.laptop.w / 2 + 0.2, (moonAt.x * EYE) / (EYE - moonAt.z))
        : (0.5 + 0.5 * Math.sin(f.x * 0.55 + f.wave)) * 0.12;
      const appears = lowest + f.high + sway + Math.sin(clock.value * 1.7) * 0.02;
      const y = eye.y + (appears - eye.y) * near - lift;
      mesh.position.set(f.dir * f.x * near, y, FAR);
      mesh.scale.set(f.size * f.dir, f.size, 1);
      mesh.rotation.z = f.dir * (f.tilt + Math.cos(f.x * 0.55 + f.wave) * 0.03);

      const along = (EYE - FAR) / (EYE - moonAt.z);
      moon.value.set(eye.x + (moonAt.x - eye.x) * along, eye.y + (moonAt.y + lift - eye.y) * along, 2.565 * along, 0);

      for (dust += dt * 15; dust > 1; dust--) {
        sparks.emit(
          [mesh.position.x - f.dir * f.size * WIDE * between(0.24, 0.34), y - f.size * HIGH * between(0.12, 0.24), FAR],
          [f.dir * between(0.1, 0.5), between(-0.32, 0.02), 0],
          between(1.4, 3), between(0.14, 0.34),
        );
      }
    },
  };
}
