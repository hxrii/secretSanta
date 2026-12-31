/** The cottages, the snowman and the decorated tree. */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Shape, SphereGeometry, type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { fir } from "./firs";
import { bulbs, clock, type Bulb } from "./lights";
import { copies, dice, grain, model, part, type Triple } from "./shapes";
import { litWindow, softShadow } from "./textures";

export const FESTIVE = ["#ffc062", "#ff4d4d", "#5fd68f", "#5f9fff", "#ffc062"];
const SNOW = "#dfe8f7";

const outline = (points: [number, number][]) => {
  const s = new Shape();
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
};
const slab = (points: [number, number][], depth: number, puff: number) =>
  new ExtrudeGeometry(outline(points), { depth, bevelEnabled: puff > 0, bevelSize: puff, bevelThickness: puff, bevelSegments: 3 }).translate(0, 0, -depth / 2);

/** Every cottage is a copy of the same model with its own timber colour, so five cost the same as one. */
export function buildCottages(wood: Texture, snow: MeshLambertMaterial, walls: string[]) {
  const roll = dice(3);
  const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
  const beam = (w: number, h: number, d: number, along: 0 | 1 | 2) => grain(box(w, h, d), along, roll());
  const boards = Array.from({ length: 8 }, (_, i) => {
    const w = i % 2 ? 4 : 3.9;
    const tone = new Color().setHSL(0.07, 0.1, roll(0.62, 0.92)).getStyle();
    return part(beam(w, 0.31, w - 0.6, 0), tone, { at: [0, -0.05 + i * 0.31, 0] });
  });
  const timber = mergeGeometries([
    ...boards,
    part(grain(slab([[-2, 2.25], [0, 4.3], [2, 2.25]], 3.3, 0), 0), "#b9aa9c"),
    part(slab([[-2.72, 1.62], [0, 4.42], [2.72, 1.62], [2.58, 1.5], [0, 4.2], [-2.58, 1.5]], 4.05, 0), "#6f5a4c"),
    ...[-1.95, 1.95].map((x) => part(beam(0.26, 2.5, 0.26, 1), "#87705f", { at: [x, 1.1, 1.66] })),
    part(box(0.62, 1.7, 0.62), "#a08878", { at: [1.1, 4.1, -0.5] }),
    part(beam(0.92, 1.62, 0.12, 1), "#8c4a3c", { at: [0, 0.68, 1.72] }),
    part(beam(1.14, 0.14, 0.16, 0), "#e0d2c0", { at: [0, 1.52, 1.74] }),
    ...[-0.52, 0.52].map((x) => part(beam(0.12, 1.65, 0.16, 1), "#e0d2c0", { at: [x, 0.68, 1.74] })),
    ...[-1.25, 1.25].map((x) => part(beam(1.02, 1.14, 0.08, 0), "#e0d2c0", { at: [x, 1.25, 1.69] })),
  ]);
  const drifts = mergeGeometries([
    part(slab([[-2.8, 1.75], [0, 4.62], [2.8, 1.75], [2.72, 1.68], [0, 4.44], [-2.72, 1.68]], 3.9, 0.13), SNOW),
    part(new SphereGeometry(0.46, 10, 7), SNOW, { at: [1.1, 4.95, -0.5], size: [1, 0.45, 1] }),
    ...[-1.25, 1.25].map((x) => part(new CylinderGeometry(0.09, 0.12, 1.1, 7).rotateZ(Math.PI / 2), SNOW, { at: [x, 0.7, 1.8] })),
    part(new SphereGeometry(1, 14, 7), SNOW, { at: [-1.6, -0.15, 1.9], size: [1.1, 0.4, 0.6] }),
    part(new SphereGeometry(1, 14, 7), SNOW, { at: [1.6, -0.15, 1.9], size: [1.2, 0.5, 0.6] }),
    ...Array.from({ length: 22 }, (_, i) => {
      const t = i / 10.5 - 1;
      const long = roll(0.12, 0.42);
      return part(new ConeGeometry(0.035, long, 5), "#b9d2f5", { at: [t * 2.7, 4.45 - Math.abs(t) * 2.85 - long / 2, 2.05], turn: [Math.PI, 0, 0] });
    }),
  ]);
  const panes = mergeGeometries([-1.25, 1.25].map((x) => new PlaneGeometry(0.82, 0.94).translate(x, 1.25, 1.745)));

  const count = walls.length;
  const meshes = [
    new InstancedMesh(timber, new MeshLambertMaterial({ map: wood, vertexColors: true }), count),
    new InstancedMesh(drifts, snow, count),
    new InstancedMesh(panes, new MeshBasicMaterial({ map: litWindow() }), count),
  ];
  walls.forEach((c, i) => meshes[0].setColorAt(i, new Color(c)));
  meshes.forEach((m) => (m.frustumCulled = false));
  meshes[0].castShadow = meshes[1].castShadow = meshes[0].receiveShadow = true;

  const eaves: Bulb[] = Array.from({ length: 15 }, (_, i) => {
    const t = i / 7 - 1;
    return { at: [t * 2.72, 4.36 - Math.abs(t) * 2.85, 2.2], size: 0.62, colour: FESTIVE[i % 5] };
  });
  const homes = walls.map(() => {
    const spot = new Group();
    spot.add(bulbs([
      ...eaves,
      { at: [-1.25, 1.2, 2], size: 3, colour: "#8a4712" },
      { at: [1.25, 1.2, 2], size: 3, colour: "#8a4712" },
      { at: [0, 0.1, 3], size: 6, colour: "#4a2408" },
    ]).points);
    return spot;
  });
  const m = new Matrix4();
  return {
    objects: [...meshes, ...homes] as Object3D[],
    /** Positions one cottage and its lights. */
    place(i: number, x: number, y: number, z: number, turn: number) {
      homes[i].position.set(x, y, z);
      homes[i].rotation.y = turn;
      homes[i].updateMatrix();
      m.copy(homes[i].matrix);
      meshes.forEach((mesh) => {
        mesh.setMatrixAt(i, m);
        mesh.instanceMatrix.needsUpdate = true;
      });
    },
  };
}

export function buildSnowman(snow: MeshLambertMaterial) {
  const roll = dice(17);
  const ball = (r: number, y: number) => {
    const geo = new SphereGeometry(r, 36, 26);
    const p = geo.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const lump = 1 + 0.025 * Math.sin(p.getX(i) * 9 + y) * Math.sin(p.getY(i) * 8) + 0.012 * Math.sin(p.getZ(i) * 21);
      p.setXYZ(i, p.getX(i) * lump, p.getY(i) * lump * 0.95, p.getZ(i) * lump);
    }
    geo.computeVertexNormals();
    return part(geo, SNOW, { at: [0, y, 0], turn: [0, roll(0, 6), 0] });
  };
  const coal = (x: number, y: number, z: number, r = 0.055) => part(new IcosahedronGeometry(r, 1), "#0e0e12", { at: [x, y, z] });
  const body = model([ball(0.8, 0.58), ball(0.56, 1.58), ball(0.4, 2.3)], snow);
  const dress = model([
    part(new ConeGeometry(0.065, 0.5, 7), "#d96a24", { at: [0, 2.3, 0.58], turn: [Math.PI / 2, 0, 0] }),
    coal(-0.14, 2.42, 0.36), coal(0.14, 2.42, 0.36), coal(0, 1.8, 0.53, 0.05), coal(0, 1.55, 0.56, 0.05),
    ...[-2, -1, 0, 1, 2].map((k) => coal(k * 0.07, 2.13 + k * k * 0.013, 0.375, 0.026)),
    part(new CylinderGeometry(0.41, 0.46, 0.2, 16), "#8a1f31", { at: [0, 2, 0] }),
    part(new BoxGeometry(0.18, 0.62, 0.07), "#8a1f31", { at: [0.24, 1.7, 0.53], turn: [-0.2, 0.3, 0.12] }),
    part(new BoxGeometry(0.17, 0.5, 0.07), "#74182a", { at: [0.38, 1.74, 0.46], turn: [-0.2, 0.5, 0.3] }),
    part(new CylinderGeometry(0.46, 0.46, 0.05, 18), "#14161c", { at: [0.02, 2.62, 0], turn: [0, 0, -0.08] }),
    part(new CylinderGeometry(0.29, 0.27, 0.5, 18), "#14161c", { at: [0.05, 2.88, 0], turn: [0, 0, -0.08] }),
    part(new CylinderGeometry(0.285, 0.285, 0.1, 18), "#8a1f31", { at: [0.03, 2.7, 0], turn: [0, 0, -0.08] }),
    part(new SphereGeometry(0.27, 12, 6), SNOW, { at: [0.07, 3.13, 0], size: [1, 0.3, 1] }),
    ...[-1, 1].flatMap((s) => [
      part(new CylinderGeometry(0.022, 0.045, 1, 6), "#3b2a1f", { at: [s * 0.88, 1.88, 0], turn: [0, 0, s * -0.95] }),
      part(new CylinderGeometry(0.012, 0.022, 0.3, 5), "#3b2a1f", { at: [s * 1.2, 2.18, 0.03], turn: [0.3, 0, s * -0.2] }),
    ]),
  ], new MeshLambertMaterial({ vertexColors: true }));
  const group = new Group();
  group.add(body, dress);
  group.traverse((o) => (o.castShadow = true));
  return group;
}

/** The big tree: a full fir with glossy baubles and lights resting on its branch tips. */
export function buildChristmasTree(material: MeshLambertMaterial, gloss: MeshStandardMaterial) {
  const height = 9;
  const { group, tips } = fir(material, height, 2.75, 430, 7);
  const roll = dice(23);
  const lights: Bulb[] = [
    { at: [0, height + 0.35, 0.3], size: 3, colour: "#8f621f" },
    { at: [0, 0.4, 3], size: 9, colour: "#4a2a0c" },
  ];
  const spheres = { bulb: [] as { at: Triple }[], bauble: [] as { at: Triple; size: Triple }[] };
  tips.forEach((tip, i) => {
    const [x, y, z] = tip!;
    if (z < -0.4) return; // the far side is never seen
    if (i % 3 === 0) {
      spheres.bulb.push({ at: [x, y, z] });
      lights.push({ at: [x, y, z + 0.08], size: 0.8, colour: FESTIVE[i % 5], personal: true });
    } else if (i % 5 === 1) {
      const r = roll(0.8, 1.3);
      spheres.bauble.push({ at: [x * 0.96, y - 0.12, z * 0.96], size: [r, r, r] });
    }
  });
  const baubles = copies(new SphereGeometry(0.12, 12, 9), gloss, spheres.bauble);
  const paint = ["#a3182c", "#d0a04a", "#a3182c", "#c9d3e4"].map((c) => new Color(c));
  spheres.bauble.forEach((_, i) => baubles.setColorAt(i, paint[i % 4]));

  const points = Array.from({ length: 10 }, (_, i): [number, number] => {
    const r = i % 2 ? 0.21 : 0.52;
    const a = (i * Math.PI) / 5;
    return [Math.sin(a) * r, Math.cos(a) * r];
  });
  const star = new Mesh(slab(points, 0.05, 0.05) as BufferGeometry, new MeshStandardMaterial({ color: "#e9b850", emissive: "#e08a1c", emissiveIntensity: 1.1, roughness: 0.3, metalness: 0.4, envMap: gloss.envMap }));
  star.position.y = height + 0.35;

  const foot = new Mesh(new PlaneGeometry(8, 7).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: softShadow(), color: "#0a1430", transparent: true, opacity: 0.8, depthWrite: false }));
  foot.position.y = 0.12;
  const glow = bulbs(lights);
  group.add(baubles, star, foot, glow.points);
  let shine = 1;
  return {
    group,
    tint: glow.tint,
    /** The end of some branch that can be seen. */
    tip: () => spheres.bulb[Math.floor(Math.random() * spheres.bulb.length)].at,
    /** The star breathes slowly, and shines brighter while the tree sparkles. */
    tick(sparkling: boolean) {
      const t = clock.value;
      const calm = 1 + Math.sin(t * 0.7) * 0.07 + Math.sin(t * 0.23 + 1) * 0.09;
      shine += ((sparkling ? 1.4 : calm) - shine) * 0.05;
      star.material.emissiveIntensity = 1.1 * shine;
    },
  };
}
