/** The sky beyond the hills: aurora, drifting clouds, far mountains, the moon and shooting stars. */
import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from "three";
import { clock } from "./lights";
import type { buildSparks } from "./sparks";
import type { View } from "./view";

const AURORA = ["#1b4a5e", "#2b4180", "#4b3678"];
export const HAZE = "#1c3054";

export const NOISE = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }
  float fbm(vec2 p) { return noise(p) * .53 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .13 + noise(p * 8.7) * .07; }`;
export const PASS_UV = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const FINISH = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

export function buildSky() {
  const aurora = AURORA.map((c) => new Color(c));
  const mix = new Color();
  const moon = { value: new Vector2(0.5, 0.7) };
  const mesh = new Mesh(
    new PlaneGeometry(320, 130),
    new ShaderMaterial({
      uniforms: { clock, moon, aurora: { value: aurora }, haze: { value: new Color(HAZE) } },
      vertexShader: PASS_UV,
      fragmentShader: `
        varying vec2 vUv; uniform float clock; uniform vec2 moon; uniform vec3 aurora[3]; uniform vec3 haze; ${NOISE}
        void main() {
          float up = clamp((vUv.y - .5) * 2.1, 0., 1.), x = vUv.x * 9.;
          vec3 c = mix(haze, vec3(.004, .007, .028), pow(up, .5));
          c += vec3(.006, .0005, .011) * smoothstep(.12, .5, up); // violet towards the top
          float lit = exp(-length((vUv - moon) * vec2(320., 130.)) * .085); // moonlight in the air
          for (int i = 0; i < 3; i++) {
            float n = float(i);
            float base = .12 + n * .08 + .34 * noise(vec2(x * .9 + n * 5., clock * .03 + n));
            float ray = .5 + .5 * noise(vec2(x * 11. + n * 7., clock * .1));
            float h = up - base;
            c += aurora[i] * smoothstep(-.02, .05, h) * exp(-max(h, 0.) * 8.) * ray * .5;
          }
          // Thin clouds that take many minutes to cross, brightest around the moon
          vec2 q = vec2(x * 1.1 - clock * .008, up * 9. + x * .2);
          float cloud = smoothstep(.46, .86, noise(q) * .62 + noise(q * vec2(2.6, 3.1) + 5.) * .38) * smoothstep(.16, .34, up);
          c = mix(c, vec3(.012, .015, .036) + vec3(.07, .085, .14) * lit, cloud * .5);
          c += vec3(.012, .02, .045) * lit;
          // Two ranges of far peaks, the nearer one darker, both sinking into the haze
          if (up < .4) for (int i = 0; i < 2; i++) {
            float n = float(i);
            float ridge = .23 - n * .065 + .24 * (fbm(vec2(x * (1.6 + n) + n * 9., 4.)) - .5) + .012 * noise(vec2(x * 24., n));
            // Snow lies on the slopes that face the moon and thins out further down
            float face = smoothstep(.4, .6, noise(vec2(x * 21. + up * 34., n * 5. + up * 15.)) * .7 + noise(vec2(x * 52. - up * 60., up * 40.)) * .3);
            vec3 rock = mix(vec3(.02, .036, .075), vec3(.085, .125, .21), face * smoothstep(-.13, -.005, up - ridge));
            c = mix(c, mix(haze, rock, .45 + n * .15), smoothstep(.004, -.004, up - ridge));
          }
          c = mix(c, haze, smoothstep(.13, .03, up) * .8);
          gl_FragColor = vec4(c + (hash(vUv * 900.) - .5) * .004, 1.); ${FINISH}
        }`,
    }),
  );
  mesh.position.z = -84;
  mesh.renderOrder = 5; // last, so only the sky that shows is worked out
  return {
    mesh,
    /** Tells the sky where the moon stands, as seen from the middle of the room. */
    light(x: number, y: number) {
      moon.value.set(x / 320 + 0.5, y / 130 + 0.5);
    },
    tint(hues: string[]) {
      aurora.forEach((c, i) => {
        c.set(AURORA[i]);
        if (hues.length) c.lerp(mix.set(hues[i % hues.length]).multiplyScalar(0.5), 0.65);
      });
    },
  };
}

export function buildMoon() {
  return new Mesh(
    new PlaneGeometry(27, 27),
    new ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true, vertexShader: PASS_UV,
      fragmentShader: `
        varying vec2 vUv; ${NOISE}
        void main() {
          vec2 p = (vUv - .5) * 2.; float r = length(p) / .19;
          float disc = smoothstep(1.02, .97, r);
          float seas = smoothstep(.36, .62, fbm(p * 9. + 8.));
          float pits = fbm(p * 46. + 2.);
          float limb = sqrt(max(0., 1. - r * r));
          vec3 face = mix(vec3(.42, .43, .46), vec3(1., .95, .84), seas * .75 + pits * .3) * (.55 + .5 * limb);
          float halo = pow(max(0., 1. - length(p)), 5.) * .2 + exp(-max(r - 1., 0.) * 4.) * .07;
          halo += exp(-pow((r - 3.1) * 2.2, 2.)) * .016 * smoothstep(1., .7, length(p)); // the faint ring of a frosty night
          gl_FragColor = vec4(face * disc * .72 + vec3(.5, .64, 1.) * halo * (1. - disc), disc); ${FINISH}
        }`,
    }),
  );
}

const COMET_Z = -60;
const between = (min: number, max: number) => min + Math.random() * (max - min);

/** Shooting stars. Six are kept and used again; `sparks` leaves a little dust behind them. */
export function buildComets(sparks: ReturnType<typeof buildSparks>) {
  const comets = Array.from({ length: 6 }, () => {
    const mesh = new Mesh(new PlaneGeometry(1, 1).translate(-0.5, 0, 0), new ShaderMaterial({
      uniforms: { clock, tint: { value: new Color() }, power: { value: 0 }, size: { value: new Vector2(1, 1) } },
      transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: PASS_UV,
      fragmentShader: `
        varying vec2 vUv; uniform float clock, power; uniform vec2 size; uniform vec3 tint; ${NOISE}
        void main() {
          // Measured from the head, which sits just inside the front edge
          vec2 p = vec2((1. - vUv.x) * size.x - size.y * .5, (vUv.y - .5) * size.y);
          float back = clamp(p.x / (size.x - size.y * .5), 0., 1.), tail = step(0., p.x) * pow(1. - back, 2.2);
          float core = exp(-abs(p.y) * mix(26., 60., back)) * tail, veil = exp(-abs(p.y) * 7.) * tail * .16;
          float r = length(p), edge = smoothstep(.5, .25, r / size.y);
          float head = exp(-r * 13.) * 2.2 + exp(-r * 3.6) * .4 * edge;
          vec2 cell = vec2(p.x * 5. + clock * 30., p.y * 9.);
          float grit = step(.93, hash(floor(cell))) * smoothstep(.5, .1, length(fract(cell) - .5)) * exp(-abs(p.y) * 6.) * tail * smoothstep(.02, .2, back) * .5;
          float ends = smoothstep(.5, .3, abs(vUv.y - .5));
          vec3 c = mix(vec3(1., .95, .84), tint, smoothstep(0., .3, back)) * core + tint * (veil + grit) + mix(tint, vec3(1., .97, .9), exp(-r * 5.)) * head;
          gl_FragColor = vec4(c * ends * power, 1.); ${FINISH}
        }`,
    }));
    mesh.visible = false;
    return { mesh, wait: 0, age: 0, life: 0, bright: 1, hue: "", from: new Vector3(), move: new Vector3(), dust: 0 };
  });
  return {
    meshes: comets.map((c) => c.mesh),
    /** Sends one off along a path of its own. `lift` is how far the world outside is raised on narrow pages. */
    launch(view: View, lift: number, { hue = "#ffd48a", wait = 0, bright = Math.random() < 0.15 } = {}) {
      const comet = comets.find((c) => c.life === 0);
      if (!comet) return;
      const dir = Math.random() < 0.5 ? 1 : -1;
      // Some skim along above the tablet, others fall steeply past its sides
      const steep = !view.narrow && Math.random() < 0.45;
      const x = steep ? dir * view.beside(between(-0.25, 0.25)) : -dir * view.halfWidth * between(0.1, 0.95);
      const angle = steep ? between(0.5, 0.95) : between(0.05, 0.2);
      const speed = between(24, 44);
      comet.life = steep ? between(0.7, 1) : between(1.1, 1.9);
      comet.age = 0;
      comet.wait = wait;
      comet.hue = hue;
      comet.bright = bright ? 1.7 : between(0.7, 1.05);
      comet.from.set(view.at(COMET_Z, x), view.at(COMET_Z, between(4.1, 4.65)) - lift, COMET_Z);
      comet.move.set(dir * Math.cos(angle) * speed, -Math.sin(angle) * speed, 0);
      comet.mesh.rotation.z = Math.atan2(comet.move.y, comet.move.x);
      const size = comet.mesh.material.uniforms.size.value as Vector2;
      size.set(between(10, 17) * (bright ? 1.5 : 1), bright ? 3.4 : 2.4);
      comet.mesh.material.uniforms.tint.value.set(hue);
    },
    /** Returns whether any is in flight, which deserves the full frame rate. */
    tick(dt: number) {
      let flying = false;
      for (const c of comets) {
        if (!c.life || (c.wait -= dt) > 0) continue;
        c.age += dt;
        const t = c.age / c.life;
        c.mesh.visible = t < 1;
        if (t >= 1) {
          c.life = 0;
          continue;
        }
        flying = true;
        const { size, power } = c.mesh.material.uniforms;
        const grown = Math.min(1, t * 3); // the trail stretches out as it goes
        c.mesh.position.copy(c.from).addScaledVector(c.move, c.age);
        c.mesh.scale.set(size.value.y + (size.value.x - size.value.y) * grown, size.value.y, 1);
        power.value = Math.min(1, t * 7) * Math.min(1, (1 - t) * 2.6) * c.bright;
        for (c.dust += dt * 16 * c.bright; c.dust > 1; c.dust--) {
          const { x, y } = c.mesh.position;
          sparks.emit([x + between(-0.3, 0.3), y + between(-0.2, 0.2), COMET_Z], [c.move.x * between(0.02, 0.1), between(-1, 0.1), 0], between(0.5, 1.3), between(0.4, 0.9), c.hue);
        }
      }
      return flying;
    },
  };
}

/** A low mist between the trees and the village, so that distance shows. */
export function buildMist() {
  const mesh = new Mesh(new PlaneGeometry(120, 9), new ShaderMaterial({
    uniforms: { clock },
    transparent: true, depthWrite: false, vertexShader: PASS_UV,
    fragmentShader: `
      varying vec2 vUv; uniform float clock; ${NOISE}
      void main() {
        float drift = noise(vec2(vUv.x * 14. - clock * .02, vUv.y * 2.5 + clock * .01));
        float a = smoothstep(0., .3, vUv.y) * smoothstep(1., .25, vUv.y) * (.25 + .75 * drift);
        gl_FragColor = vec4(.045, .07, .14, a * .42); ${FINISH}
      }`,
  }));
  mesh.position.set(0, -2.4, -21.4);
  return mesh;
}

/** Rising wisps, for the mug and the chimney. */
export function buildSteam(width: number, height: number, strength: number) {
  const mesh = new Mesh(
    new PlaneGeometry(width, height).translate(0, height / 2, 0),
    new ShaderMaterial({
      uniforms: { clock, strength: { value: strength } },
      transparent: true, depthWrite: false, vertexShader: PASS_UV,
      fragmentShader: `
        varying vec2 vUv; uniform float clock, strength; ${NOISE}
        void main() {
          vec2 p = vUv; p.x += (noise(vec2(p.y * 2.5 - clock * .35, 3.)) - .5) * .55 * p.y;
          float wisp = smoothstep(.42, .85, fbm(vec2(p.x * 4.5, p.y * 2.6 - clock * .28)));
          float shape = smoothstep(.5, .1, abs(p.x - .5) / (.35 + p.y * .65)) * smoothstep(0., .15, p.y) * smoothstep(1., .35, p.y);
          gl_FragColor = vec4(.82, .87, .95, wisp * shape * strength);
        }`,
    }),
  );
  return mesh;
}
