/** Everything beyond the glass, put together: sky, hills, forest, village, snow and Santa. */
import {
  DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry,
  PointLight, Scene, SRGBColorSpace, type Texture, TextureLoader, Vector2, type WebGLRenderer,
} from "three";
import { needles, plantForest } from "./firs";
import { buildBlocker } from "./inside";
import { bulbs, snowfall } from "./lights";
import { clear, dice, type Triple } from "./shapes";
import { buildComets, buildMoon, buildSky, buildSteam, HAZE } from "./sky";
import type { Surfaces } from "./textures";
import type { View } from "./view";
import { buildChristmasTree, buildCottages, buildSnowman } from "./village";

/** Height of the snow at any spot: level near the window, rolling up into hills. */
function ground(x: number, z: number) {
  const far = Math.max(0, -z - 17);
  const roll = Math.sin(x * 0.11 + z * 0.05) * 1.5 + Math.sin(x * 0.23 - z * 0.13 + 2) * 0.8;
  return -5.4 + far * 0.16 + roll * Math.min(1, far / 14) + Math.sin(x * 0.5 + z * 0.4) * 0.12;
}

const FAR_HOMES = [
  { side: -1, across: 0.3, z: -27 },
  { side: 1, across: 0.15, z: -31 },
  { side: 1, across: 0.85, z: -34 },
  { side: -1, across: 0.8, z: -36 },
];

export function buildOutside(renderer: WebGLRenderer, surfaces: Surfaces, branchMap: Texture, reflections: Texture) {
  const scene = new Scene();
  scene.fog = new Fog(HAZE, 26, 88);
  scene.add(new HemisphereLight("#6f92d6", "#1a2a52", 1.25));
  const moonlight = new DirectionalLight("#bcd2ff", 2.3);
  moonlight.position.set(22, 20, -4);
  moonlight.target.position.set(0, -5, -22);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(1024, 1024);
  Object.assign(moonlight.shadow.camera, { left: -26, right: 26, top: 16, bottom: -16, near: 1, far: 75 });
  moonlight.shadow.normalBias = 0.12;
  moonlight.shadow.radius = 3;
  // Two real lights stand in for all the bulbs around them
  const treeGlow = new PointLight("#ffb066", 48, 12);
  const homeGlow = new PointLight("#ff9a3d", 34, 11);
  scene.add(moonlight, moonlight.target, treeGlow, homeGlow);

  const packed = surfaces.snowNormal.clone();
  packed.repeat.set(26, 13);
  const land = new PlaneGeometry(150, 70, 100, 56).rotateX(-Math.PI / 2).translate(0, 0, -41);
  const spots = land.getAttribute("position");
  for (let i = 0; i < spots.count; i++) spots.setY(i, ground(spots.getX(i), spots.getZ(i)));
  land.computeVertexNormals();
  const field = new Mesh(land, new MeshLambertMaterial({ color: "#d5e0f3", normalMap: packed, normalScale: new Vector2(0.7, 0.7) }));
  field.receiveShadow = true;

  const sky = buildSky();
  const moon = buildMoon();
  const comets = buildComets();
  scene.add(sky.mesh, moon, ...comets.meshes, field);

  const roll = dice(2024);
  const leaves = needles(branchMap);
  const forest = Array.from({ length: 300 }, () => {
    const z = -22 - roll() ** 0.8 * 46;
    const x = roll(-1, 1) * (20 - z * 0.75);
    return { at: [x, ground(x, z) - 0.35, z] as Triple, tall: roll(0.65, 1.45) };
  }).sort((a, b) => b.at[2] - a.at[2]); // nearest first, so hidden trees are skipped cheaply
  scene.add(...plantForest(renderer, leaves, forest));

  const gloss = new MeshStandardMaterial({ roughness: 0.22, metalness: 0.55, envMap: reflections, envMapIntensity: 1.3 });
  const snow = new MeshLambertMaterial({ vertexColors: true });
  const tree = buildChristmasTree(leaves, gloss);
  const cottages = buildCottages(surfaces.wood, snow, ["#a08a72", "#8c9680", "#76949c", "#9c8468", "#86907c"]);
  const snowman = buildSnowman(snow);
  const smoke = buildSteam(2.2, 5, 0.3);
  scene.add(tree.group, snowman, smoke, ...cottages.objects);

  const stars = bulbs(Array.from({ length: 40 }, (_, i) => ({
    at: [roll(-62, 62), roll(13, 36), -80] as Triple,
    size: i % 9 ? roll(0.5, 0.95) : 1.5,
    colour: "#cfdcff",
    personal: i % 3 === 0,
  })));
  scene.add(stars.points, snowfall(900));

  // Santa waits out of sight until called
  const sleigh = new Mesh(new PlaneGeometry(5.8, 2.11), new MeshBasicMaterial({ color: "#c4cbe0", transparent: true, depthWrite: false, fog: false }));
  sleigh.visible = false;
  scene.add(sleigh);
  new TextureLoader().load("/sleigh.svg", (map) => {
    map.colorSpace = SRGBColorSpace;
    sleigh.material.map = map;
    sleigh.material.needsUpdate = true;
  });

  const blocker = new Group();
  scene.add(blocker);
  let hues: string[] = [];
  let nextComet = 3;
  let nextSleigh = 6;
  let flight = -1;
  let view: View;
  const launch = (hue: string) => comets.launch(hue, view.at(-60, view.halfWidth));

  return {
    scene,
    /** Puts the main sights where the laptop does not hide them. */
    layout(next: View) {
      view = next;
      const settle = (o: Group, side: number, z: number, across: number) => {
        const x = side * view.at(z, view.beside(across));
        o.position.set(x, ground(x, z), z);
      };
      const home = { x: view.at(-17, view.beside(0.5)), y: 0, z: -17 };
      home.y = ground(home.x, home.z);
      settle(tree.group, -1, -13, 0.42);
      settle(snowman, 1, -11.5, 0.2);
      snowman.rotation.y = -0.25;
      FAR_HOMES.forEach((f, i) => {
        const x = f.side * view.at(f.z, view.beside(f.across));
        cottages.place(i + 1, x, ground(x, f.z), f.z, f.side * -0.5);
      });
      // On a narrow screen only the strip above the laptop shows, so lift the village into it.
      const lift = view.narrow ? 9.5 : 0;
      scene.position.y = lift;
      clear(blocker);
      blocker.add(buildBlocker(view));
      blocker.position.y = -lift;
      moon.position.set(view.at(-78, view.narrow ? 1.6 : view.beside(0.45)), view.at(-78, view.narrow ? 4.2 : 3.25) - lift, -78);
      if (view.narrow) {
        tree.group.position.set(view.at(-36, -0.95), ground(-3, -36) + 0.2, -36);
        Object.assign(home, { x: view.at(-15.5, 0.75), y: -5.4, z: -15.5 });
      }
      cottages.place(0, home.x, home.y, home.z, -0.45);
      smoke.position.set(home.x + 1.1, home.y + 4.9, home.z - 0.2);
      homeGlow.position.set(home.x - 0.8, home.y + 1.6, home.z + 3.4);
      treeGlow.position.copy(tree.group.position);
      treeGlow.position.y += 2.6;
      treeGlow.position.z += 4;
    },
    setHues(next: string[], celebrate: boolean) {
      const added = next.filter((h) => !hues.includes(h));
      hues = next;
      tree.tint(hues);
      stars.tint(hues);
      sky.tint(hues);
      if (celebrate) added.forEach(launch);
    },
    tick(dt: number) {
      if ((nextComet -= dt) <= 0) {
        launch(hues.length ? hues[Math.floor(Math.random() * hues.length)] : "#cfe0ff");
        nextComet = 7 + Math.random() * 8;
      }
      comets.tick(dt);
      if ((nextSleigh -= dt) <= 0) {
        flight = 0;
        nextSleigh = 50;
      }
      if (flight >= 0) {
        flight += dt / 14;
        const reach = view.at(-20, view.halfWidth) + 5;
        sleigh.visible = flight < 1 && Boolean(sleigh.material.map);
        sleigh.position.set(-reach + flight * reach * 2, view.at(-20, 3.95) + Math.sin(flight * 26) * 0.22 - scene.position.y, -20);
        sleigh.rotation.z = Math.cos(flight * 26) * 0.03;
        if (flight >= 1) flight = -1;
      }
    },
  };
}
