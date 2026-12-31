/** Runs the 3D room: a laptop on a desk in front of a big window. The app itself is ordinary HTML placed over the laptop's screen. */
import { ACESFilmicToneMapping, MathUtils, PCFShadowMap, PerspectiveCamera, Raycaster, Vector2, WebGLRenderer } from "three";
import { buildInside, buildReflections } from "./inside";
import { clock, zoom } from "./lights";
import { buildOutside } from "./outside";
import { createQuality } from "./quality";
import { branches, loadSurfaces, loadTitleFont } from "./textures";
import { EYE, measure, TALL } from "./view";

const IDLE_FPS = 30; // snow and candlelight don't need more
const IDLE_AFTER = 4000; // ms without the pointer or keyboard
const SWAY = { x: 1.3, y: 0.6 }; // how far the viewpoint moves with the pointer

/** Lets the page respond between the heavier steps of building the scene. */
const breathe = () => new Promise((done) => setTimeout(done));

export async function startRoom(host: HTMLElement, screen: HTMLElement, cancelled: () => boolean) {
  const renderer = new WebGLRenderer({
    antialias: true,
    // Throws when there is no graphics chip, where rendering would freeze the page.
    failIfMajorPerformanceCaveat: true,
  });
  // Some browsers offer a processor-only stand-in instead of refusing. That would freeze the page too.
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  if (info && /swiftshader|llvmpipe|softpipe|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error("Only software rendering is available.");
  }
  renderer.autoClear = false;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow moves, so shadows are drawn once per layout
  const canvas = renderer.domElement;
  const free = () => {
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };

  const [surfaces] = await Promise.all([loadSurfaces(), loadTitleFont()]);
  const reflections = buildReflections(renderer);
  const branchMap = branches();
  await breathe();
  const outside = buildOutside(renderer, surfaces, branchMap, reflections);
  await breathe();
  const inside = buildInside(surfaces, branchMap, reflections);
  const camera = new PerspectiveCamera(2 * MathUtils.radToDeg(Math.atan(TALL / 2 / EYE)), 1, 4, 180);
  await breathe();
  // Shaders are prepared in the background, so the first frame doesn't freeze the page
  await Promise.all([renderer.compileAsync(outside.scene, camera), renderer.compileAsync(inside.scene, camera)]);
  if (cancelled()) {
    free();
    return null;
  }

  const quality = createQuality();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const look = { x: 0, y: 0 }; // where the pointer is, -1 to 1
  const lean = { x: 0, y: 0 }; // eases towards it
  let frame = 0;
  let last = 0;
  let active = 0;
  let target = 1000 / 60;
  let asleep = still;
  let unit = 1; // world units per pixel at z = 0
  let staleShadows = true;

  /**
   * Parallax. Moving the viewpoint while skewing the lens the opposite way keeps everything at z = 0 perfectly still,
   * while the room and the world outside slide past by depth. The browser's `perspective-origin` works the same way,
   * so giving it the same viewpoint keeps the tilted app exactly on the tilted 3D screen.
   */
  function aim() {
    const x = lean.x * SWAY.x;
    const y = lean.y * SWAY.y;
    camera.position.set(x, y, EYE);
    const lens = camera.projectionMatrix.elements;
    lens[8] = (-lens[0] * x) / EYE;
    lens[9] = (-lens[5] * y) / EYE;
    screen.parentElement!.style.perspectiveOrigin = `calc(50% + ${(x / unit).toFixed(2)}px) calc(50% - ${(y / unit).toFixed(2)}px)`;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function draw() {
    aim();
    renderer.clear();
    renderer.shadowMap.needsUpdate = staleShadows;
    renderer.render(outside.scene, camera);
    renderer.clearDepth();
    renderer.shadowMap.needsUpdate = staleShadows;
    renderer.render(inside.scene, camera);
    staleShadows = false;
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    const ratio = quality.ratio(width, height);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    zoom.value = (height * ratio * EYE) / TALL;
    const view = measure(width, height, screen);
    unit = view.unit;
    outside.layout(view);
    inside.layout(view);
    staleShadows = true;
    draw();
  }

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const gap = now - last;
    if (gap < target - 2) return;
    last = now;
    const verdict = quality.judge(gap, target);
    if (verdict === "stop") {
      cancelAnimationFrame(frame);
      asleep = true;
      canvas.dataset.still = "true";
      return;
    }
    if (verdict === "lower") resize();
    const dt = Math.min(gap, 100) / 1000;
    clock.value += dt;
    const ease = 1 - Math.exp(-dt * 4);
    lean.x += (look.x - lean.x) * ease;
    lean.y += (look.y - lean.y) * ease;
    const quick = outside.tick(dt, camera.position);
    inside.tick(dt);
    target = 1000 / (quick || now - active < IDLE_AFTER ? quality.fps : IDLE_FPS);
    draw();
  }

  const onActive = () => (active = performance.now());
  function onPointer(e: PointerEvent) {
    // A finger is scrolling, not looking around, so the room can keep its calmer pace and save battery
    if (e.pointerType !== "mouse") return;
    onActive();
    look.x = (e.clientX / innerWidth) * 2 - 1;
    look.y = 1 - (e.clientY / innerHeight) * 2;
  }

  const pointer = new Raycaster();
  const onSecret = (e: MouseEvent) => {
    pointer.setFromCamera(new Vector2((e.clientX / host.clientWidth) * 2 - 1, 1 - (e.clientY / host.clientHeight) * 2), camera);
    return inside.secret.hit(pointer.ray);
  };
  const onHover = (e: PointerEvent) => void (host.style.cursor = onSecret(e) ? "pointer" : "");
  function onClick(e: MouseEvent) {
    if (!onSecret(e)) return;
    onActive();
    inside.secret.turn(asleep);
    if (asleep) draw();
  }

  const watcher = new ResizeObserver(resize);
  resize();
  host.append(canvas);
  watcher.observe(host);
  watcher.observe(screen);
  host.addEventListener("click", onClick);
  host.addEventListener("pointermove", onHover, { passive: true });
  if (!still) {
    addEventListener("pointermove", onPointer, { passive: true });
    addEventListener("keydown", onActive, { passive: true });
    onActive();
    frame = requestAnimationFrame(loop);
  }

  return {
    /** Tints the lights, stars and aurora. With `celebrate`, each new colour arrives as a comet. */
    setHues(hues: string[], celebrate: boolean) {
      inside.setHues(hues);
      outside.setHues(hues, celebrate && !asleep);
      if (asleep) draw();
    },
    stop() {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", onPointer);
      removeEventListener("keydown", onActive);
      host.removeEventListener("click", onClick);
      host.removeEventListener("pointermove", onHover);
      host.style.cursor = "";
      watcher.disconnect();
      free();
    },
  };
}
