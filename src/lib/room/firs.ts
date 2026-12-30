/** Fir trees made of branch cards, and the forest behind them. */
import {
  BufferAttribute, Color, ConeGeometry, DirectionalLight, DoubleSide, Group, HalfFloatType, HemisphereLight, InstancedMesh,
  LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, type Texture,
  type WebGLRenderer, WebGLRenderTarget,
} from "three";
import { clear, copies, dice, type Place } from "./shapes";

const BARE = 0;
const SNOWY = 1;

/** One branch growing along +z, 1 long. It droops, folds like a roof, and is darker near the trunk. */
export function branchCard(kind: 0 | 1, droop: number, folds = 4) {
  const geo = new PlaneGeometry(1, 1, 2, folds).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  const colour = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, -Math.abs(x) * 0.42 - z * z * droop);
    uv.setXY(i, (x + 0.5 + kind) / 2, z);
    colour.fill(0.32 + 0.68 * Math.min(1, z * 1.5), i * 3, i * 3 + 3);
  }
  geo.setAttribute("color", new BufferAttribute(colour, 3));
  // Shaded as if part of a rounded tree rather than as flat cards
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(Array.from({ length: p.count }, (_, i) => [p.getX(i) * 0.9, 0.75, 0.6]).flat()), 3));
  return geo;
}

export function needles(map: Texture) {
  // Smooth cut-out edges come free with the antialiasing that is already on
  return new MeshLambertMaterial({ map, vertexColors: true, side: DoubleSide, alphaTest: 0.35, alphaToCoverage: true });
}

/** `count` branches spiral up the trunk, crowding where the tree is widest. */
export function fir(material: MeshLambertMaterial, height: number, radius: number, count: number, seed: number) {
  const roll = dice(seed);
  const tips: Place["at"][] = [];
  const places: Place[] = Array.from({ length: count }, (_, i) => {
    const up = 1 - (1 - (i + 0.5) / count) ** 0.56;
    const yaw = i * 2.39996 + roll(-0.35, 0.35);
    const reach = radius * (1 - up) ** 0.88 * roll(0.8, 1.14) + 0.16 * radius;
    const pitch = 0.32 - up * 1.05 + roll(-0.13, 0.13);
    const y = height * (0.1 + up * 0.86);
    const out = Math.cos(pitch) * reach * 0.9;
    tips.push([Math.sin(yaw) * out, y - Math.sin(pitch) * reach * 0.9 - reach * 0.2, Math.cos(yaw) * out]);
    return { at: [0, y, 0], turn: [pitch, yaw, roll(-0.25, 0.25)], size: [reach * roll(0.85, 1.1), reach, reach] };
  });
  const group = new Group();
  const leaves = copies(branchCard(SNOWY, 0.22), material, places);
  const tint = new Color();
  places.forEach((_, i) => leaves.setColorAt(i, tint.setHSL(roll(0.3, 0.5), roll(0, 0.12), roll(0.62, 0.95))));
  const heart = new Mesh(new ConeGeometry(radius * 0.5, height * 0.88, 9), new MeshLambertMaterial({ color: "#0a1712" }));
  heart.position.y = height * 0.48;
  group.add(leaves, heart);
  group.traverse((o) => (o.castShadow = true));
  return { group, tips };
}

export function sprigs(material: MeshLambertMaterial, places: Place[]) {
  return copies(branchCard(BARE, 0.3, 2), material, places);
}

const VARIANTS = [
  { height: 5.6, radius: 1.55, count: 170 },
  { height: 5.9, radius: 1.15, count: 150 },
  { height: 5.1, radius: 1.8, count: 190 },
];

/**
 * Photographs three detailed trees once, then draws the whole forest as flat cut-outs of those pictures:
 * hundreds of detailed trees for two triangles each.
 */
export function plantForest(renderer: WebGLRenderer, material: MeshLambertMaterial, spots: { at: [number, number, number]; tall: number }[]) {
  const w = 320;
  const h = 640;
  const photo = new WebGLRenderTarget(w * VARIANTS.length, h, { type: HalfFloatType, samples: 4, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const studio = new Scene();
  studio.add(new HemisphereLight("#8fb0ea", "#1c2a4a", 1.5));
  const moon = new DirectionalLight("#cfe0ff", 2.6);
  moon.position.set(14, 12, 9);
  studio.add(moon);
  const camera = new OrthographicCamera(-1.6, 1.6, 6.4, 0, 0.1, 20);
  camera.position.z = 10;

  const before = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  renderer.setRenderTarget(photo);
  renderer.clear();
  VARIANTS.forEach((v, i) => {
    const tree = fir(material, v.height, v.radius, v.count, 100 + i);
    studio.add(tree.group);
    photo.viewport.set(w * i, 0, w, h);
    renderer.setRenderTarget(photo);
    renderer.render(studio, camera);
    studio.remove(tree.group);
    clear(tree.group);
  });
  renderer.setRenderTarget(null);
  renderer.setClearAlpha(before);

  const print = new MeshBasicMaterial({ map: photo.texture, alphaTest: 0.4, alphaToCoverage: true });
  print.onBeforeCompile = (shader) => {
    // Edge pixels were blended with the empty background, so divide that back out
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb /= max(diffuseColor.a, .05);");
  };
  const roll = dice(55);
  const shade = new Color();
  return VARIANTS.map((_, i): InstancedMesh => {
    const card = new PlaneGeometry(3.2, 6.4).translate(0, 3.2, 0);
    const uv = card.getAttribute("uv");
    for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) + i) / VARIANTS.length);
    const mine = spots.filter((_, k) => k % VARIANTS.length === i);
    const mesh = copies(card, print, mine.map(({ at, tall }) => ({ at, size: [tall * roll(0.85, 1.15), tall, 1] })));
    mine.forEach((_, k) => mesh.setColorAt(k, shade.setHSL(0.6, 0.12, roll(0.55, 0.95))));
    return mesh;
  });
}
