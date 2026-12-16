/* Live clay organ on a test page: turns slowly, drag (or swipe) to spin it. */
import * as THREE from "../vendor/three.module.min.js";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";
import { buildOrgan, studio } from "./clay.js";

const host = document.querySelector("[data-organ]");
if (host) { try { init(host); } catch (e) { console.warn("organ view unavailable", e); } }

function init(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  studio(scene, renderer);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0.25, 5.4); cam.lookAt(0, 0, 0);
  const organ = buildOrgan(host.dataset.organ, 2.1); const spin = new THREE.Group(); spin.add(organ); scene.add(spin);
  organ.rotation.x = 0.1;
  host.appendChild(renderer.domElement);

  let w = 0, h = 0;
  const size = () => { w = host.clientWidth; h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(host); size();

  // drag to spin, with a little inertia; vertical swipes still scroll the page
  let vel = 0.35, drag = false, lx = 0, lt = 0;
  host.style.touchAction = "pan-y";
  host.addEventListener("pointerdown", (e) => { drag = true; lx = e.clientX; lt = performance.now(); host.setPointerCapture(e.pointerId); host.classList.add("grabbed"); });
  host.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - lx, now = performance.now(); spin.rotation.y += dx * 0.012; vel = (dx * 0.012) / Math.max(0.008, (now - lt) / 1000); lx = e.clientX; lt = now; });
  const up = () => { drag = false; };
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);

  let visible = true, running = false, last = performance.now(), t0 = last;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(host);
  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!drag) { vel += (0.35 - vel) * Math.min(1, dt * 2.5); spin.rotation.y += vel * dt; }
    spin.position.y = Math.sin((now - t0) / 900) * 0.06;
    renderer.render(scene, cam);
    if (!host.classList.contains("live")) host.classList.add("live");
    requestAnimationFrame(frame);
  }
  function kick() { if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  document.addEventListener("visibilitychange", kick); kick();
}
