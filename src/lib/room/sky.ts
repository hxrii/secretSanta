/** The sky beyond the hills: aurora, far mountains, the moon and passing comets. */
import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { clock } from "./lights";

const AURORA = ["#1c5f58", "#2f4f86", "#54407f"];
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
  const mesh = new Mesh(
    new PlaneGeometry(320, 130),
    new ShaderMaterial({
      uniforms: { clock, aurora: { value: aurora }, haze: { value: new Color(HAZE) } },
      vertexShader: PASS_UV,
      fragmentShader: `
        varying vec2 vUv; uniform float clock; uniform vec3 aurora[3]; uniform vec3 haze; ${NOISE}
        void main() {
          float up = clamp((vUv.y - .5) * 2.1, 0., 1.), x = vUv.x * 9.;
          vec3 c = mix(haze, vec3(.0035, .008, .026), pow(up, .5));
          for (int i = 0; i < 3; i++) {
            float n = float(i);
            float base = .12 + n * .08 + .34 * noise(vec2(x * .9 + n * 5., clock * .03 + n));
            float ray = .5 + .5 * noise(vec2(x * 11. + n * 7., clock * .1));
            float h = up - base;
            c += aurora[i] * smoothstep(-.02, .05, h) * exp(-max(h, 0.) * 8.) * ray * .5;
          }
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
          gl_FragColor = vec4(face * disc * .72 + vec3(.5, .64, 1.) * halo * (1. - disc), disc); ${FINISH}
        }`,
    }),
  );
}

export function buildComets() {
  const comets = [0, 1, 2].map(() => {
    const mesh = new Mesh(new PlaneGeometry(11, 0.36), new ShaderMaterial({
      uniforms: { tint: { value: new Color() }, power: { value: 0 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: PASS_UV,
      fragmentShader: `
        varying vec2 vUv; uniform vec3 tint; uniform float power;
        void main() {
          float thin = pow(max(0., 1. - abs(vUv.y - .5) * 2. / (.15 + vUv.x * .85)), 3.);
          float head = pow(max(0., 1. - length((vUv - vec2(.97, .5)) * vec2(28., 1.8))), 2.);
          gl_FragColor = vec4((tint * thin * pow(vUv.x, 2.5) + vec3(head)) * power, 1.); ${FINISH}
        }`,
    }));
    mesh.visible = false;
    return { mesh, age: 9, from: new Vector3(), drop: 0, dir: 1 };
  });
  return {
    meshes: comets.map((c) => c.mesh),
    launch(hue: string, reach: number) {
      const comet = comets.find((c) => c.age > 1.8);
      if (!comet) return;
      comet.age = 0;
      comet.dir = Math.random() < 0.5 ? 1 : -1;
      comet.from.set(-comet.dir * reach * (0.3 + Math.random() * 0.7), 18 + Math.random() * 7, -60);
      comet.drop = 5 + Math.random() * 6;
      comet.mesh.material.uniforms.tint.value.set(hue);
    },
    tick(dt: number) {
      for (const c of comets) {
        c.age += dt;
        const t = c.age / 1.8;
        c.mesh.visible = t < 1;
        if (t >= 1) continue;
        c.mesh.position.set(c.from.x + c.dir * t * 42, c.from.y - c.drop * t, -60);
        c.mesh.rotation.z = c.dir > 0 ? -Math.atan2(c.drop, 42) : Math.PI + Math.atan2(c.drop, 42);
        c.mesh.material.uniforms.power.value = Math.sin(t * Math.PI);
      }
    },
  };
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
