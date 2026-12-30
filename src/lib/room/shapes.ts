/** Small helpers for building simple models out of primitive shapes. */
import { BufferAttribute, BufferGeometry, Color, Euler, Group, InstancedMesh, Material, Matrix4, Mesh, Object3D, Points, Quaternion, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type Triple = [number, number, number];
export type Place = { at?: Triple; turn?: Triple; size?: Triple };

/** Turns are applied roll first, then pitch, then yaw, which suits branches and props alike. */
export function matrix({ at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] }: Place) {
  return new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn, "YXZ")),
    new Vector3(...size),
  );
}

/** Moves a shape into place and gives it one flat colour. */
export function part(shape: BufferGeometry, colour: string, place: Place = {}) {
  const geo = shape.index ? shape.toNonIndexed() : shape;
  geo.applyMatrix4(matrix(place));
  const { r, g, b } = new Color(colour);
  const count = geo.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3);
  geo.setAttribute("color", new BufferAttribute(colours, 3));
  return geo;
}

/** Lays wood grain along a beam's length (0 = x, 1 = y, 2 = z), at the same scale on every piece. */
export function grain(geo: BufferGeometry, along: 0 | 1 | 2, seed = 0) {
  const p = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  const [a, b] = [0, 1, 2].filter((i) => i !== along);
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, p.getComponent(i, along) * 0.13 + seed * 0.37, (p.getComponent(i, a) + p.getComponent(i, b)) * 0.17 + seed * 0.61);
  }
  return geo;
}

/** Joins parts into one model, so the graphics chip draws it in a single step. */
export function model(parts: BufferGeometry[], material: Material) {
  const mesh = new Mesh(mergeGeometries(parts), material);
  parts.forEach((p) => p.dispose());
  return mesh;
}

/** Draws many copies of one shape in a single step. */
export function copies(shape: BufferGeometry, material: Material, places: Place[]) {
  const mesh = new InstancedMesh(shape, material, places.length);
  places.forEach((p, i) => mesh.setMatrixAt(i, matrix(p)));
  mesh.frustumCulled = false;
  return mesh;
}

/** Repeatable randomness, so the scene looks the same on every visit. */
export function dice(seed: number) {
  return (min = 0, max = 1) => {
    seed = (seed * 16807) % 2147483647;
    return min + (seed / 2147483647) * (max - min);
  };
}

/** Frees everything a group holds on the graphics chip. Shared materials are left alone. */
export function clear(group: Group) {
  group.traverse((o: Object3D) => {
    if (o instanceof Mesh || o instanceof Points) o.geometry.dispose();
    if (o instanceof InstancedMesh) o.dispose();
  });
  group.clear();
}
