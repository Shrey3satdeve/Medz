/* Medz "how it works" journey (three.js r170, vendored).
   One scroll-driven scene that tells the whole service:
   1. a customer books a CBC on the Medz app
   2. the request is accepted, a phlebotomist is assigned
   3. the phlebotomist rides to the customer's home (Medz T-shirt, Medz kit box)
   4. sample collected at the door with a sealed kit
   5. the report lands on the phone
   Progress comes from window.medzScene.p (set by motion.js from the sticky section). */
import * as THREE from "../vendor/three.module.min.js";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";

const host = document.querySelector("[data-journey]");
if (host) { try { init(host); } catch (e) { console.warn("Medz journey unavailable:", e); } }

function init(host) {
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = matchMedia("(max-width: 760px)").matches;
  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  const ctl = (window.medzScene = window.medzScene || { p: 0 });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  let dpr = Math.min(devicePixelRatio, small || lowEnd ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !lowEnd;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0xf6f3ff, 26, 60);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9cffd, 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.0);
  sun.position.set(-6, 14, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 });
  scene.add(sun); scene.add(sun.target);

  /* ---------------- materials + helpers ---------------- */
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, clearcoat: 0.2, ...o });
  const C = { lilac: 0x7b5cf5, lilacSoft: 0xc9bcfd, lilacPale: 0xece6ff, white: 0xfbfaff, ink: 0x1b1530, road: 0xdcd5ee, ground: 0xf3efff, green: 0x9ed9bf, skin: 0xb9805a, dark: 0x2a2540 };
  const rbox = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m);
  const shadow = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"); draw(x, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.userData = { c, x }; return t;
  }
  const F = (wt, px) => `${wt} ${px}px Figtree, "Helvetica Neue", Arial, sans-serif`;
  function rr(x, X, Y, W, H, R, fill, stroke) { x.beginPath(); x.roundRect(X, Y, W, H, R); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = 3; x.stroke(); } }
  function txt(x, s, X, Y, wt, px, col, align = "left") { x.font = F(wt, px); x.fillStyle = col; x.textAlign = align; x.fillText(s, X, Y); }
  function logo(x, X, Y, s) { // capsule mark + wordmark
    rr(x, X, Y, s, s, s * 0.3, "#7b5cf5");
    x.save(); x.translate(X + s / 2, Y + s / 2); x.rotate(-0.6);
    rr(x, -s * 0.31, -s * 0.14, s * 0.62, s * 0.28, s * 0.14, "#ffffff");
    x.fillStyle = "#d6c9fe"; x.beginPath(); x.roundRect(0, -s * 0.14, s * 0.31, s * 0.28, [0, s * 0.14, s * 0.14, 0]); x.fill();
    x.restore();
  }
  function check(x, cx, cy, r, col) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fillStyle = col; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = r * 0.22; x.lineCap = "round"; x.beginPath(); x.moveTo(cx - r * 0.42, cy); x.lineTo(cx - r * 0.1, cy + r * 0.32); x.lineTo(cx + r * 0.45, cy - r * 0.3); x.stroke(); }

  /* ---------------- phone screens ---------------- */
  const SW = 600, SH = 1240;
  function statusBar(x) { txt(x, "7:02", 44, 58, 700, 30, "#1b1530"); rr(x, SW - 110, 38, 56, 26, 8, null, "#1b1530"); rr(x, SW - 106, 42, 40, 18, 5, "#1b1530"); rr(x, SW / 2 - 70, 26, 140, 40, 20, "#1b1530"); }
  function appHeader(x) { logo(x, 44, 96, 54); txt(x, "medz", 110, 136, 800, 40, "#1b1530"); rr(x, SW - 200, 100, 156, 46, 23, "#f2edff"); txt(x, "Nagpur", SW - 122, 132, 700, 24, "#6343e6", "center"); }
  const screens = {
    book(x) {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, SW, SH); statusBar(x); appHeader(x);
      txt(x, "Book a lab test", 44, 236, 800, 50, "#1b1530");
      rr(x, 44, 264, SW - 88, 76, 38, "#f6f3ff"); txt(x, "Search tests", 100, 312, 500, 28, "#8a84a3");
      rr(x, 44, 370, SW - 88, 250, 28, "#ffffff", "#e6e0f7");
      rr(x, 70, 396, 150, 36, 10, "#e5f6ee"); txt(x, "No fasting", 145, 422, 700, 20, "#0f7f58", "center");
      txt(x, "Complete Blood Count", 70, 478, 800, 34, "#1b1530");
      txt(x, "24 parameters  |  Report same day", 70, 518, 500, 24, "#4b4466");
      txt(x, "₹299", 70, 584, 800, 40, "#1b1530"); txt(x, "₹450", 170, 584, 500, 24, "#8a84a3");
      rr(x, SW - 220, 548, 152, 52, 16, "#7b5cf5"); txt(x, "Added", SW - 144, 582, 800, 24, "#fff", "center");
      txt(x, "Collection at home", 44, 688, 800, 30, "#1b1530");
      const days = [["Today", "16"], ["Tomorrow", "17"], ["Fri", "18"]];
      days.forEach(([d, n], i) => { const X = 44 + i * 172; rr(x, X, 712, 156, 96, 20, i === 1 ? "#efe9ff" : "#fff", i === 1 ? "#7b5cf5" : "#e6e0f7"); txt(x, d, X + 78, 748, 700, 22, "#8a84a3", "center"); txt(x, n, X + 78, 790, 800, 34, "#1b1530", "center"); });
      ["6–8 am", "8–10 am", "4–6 pm"].forEach((s, i) => { const X = 44 + i * 172; rr(x, X, 830, 156, 60, 16, i === 0 ? "#efe9ff" : "#fff", i === 0 ? "#7b5cf5" : "#e6e0f7"); txt(x, s, X + 78, 868, 700, 24, i === 0 ? "#6343e6" : "#4b4466", "center"); });
      txt(x, "Free home collection  |  Pay after", 44, 952, 600, 24, "#0f7f58");
      rr(x, 44, 1080, SW - 88, 100, 50, "#7b5cf5"); txt(x, "Book home collection", SW / 2, 1142, 800, 32, "#fff", "center");
    },
    finding(x) {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, SW, SH); statusBar(x); appHeader(x);
      check(x, SW / 2, 380, 70, "#0f7f58");
      txt(x, "Booking confirmed", SW / 2, 520, 800, 44, "#1b1530", "center");
      txt(x, "CBC  |  Tomorrow, 6–8 am", SW / 2, 566, 500, 26, "#4b4466", "center");
      for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(SW / 2 - 50 + i * 50, 700, 14, 0, Math.PI * 2); x.fillStyle = ["#7b5cf5", "#bba7fb", "#e6deff"][i]; x.fill(); }
      txt(x, "Finding a phlebotomist near you", SW / 2, 780, 700, 28, "#1b1530", "center");
      txt(x, "Usually takes a few minutes", SW / 2, 820, 500, 24, "#8a84a3", "center");
    },
    accepted(x) {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, SW, SH); statusBar(x); appHeader(x);
      rr(x, 44, 196, SW - 88, 80, 20, "#e5f6ee"); check(x, 92, 236, 22, "#0f7f58"); txt(x, "Request accepted", 130, 246, 800, 30, "#0f7f58");
      // map
      rr(x, 44, 300, SW - 88, 470, 28, "#f2edff");
      x.save(); x.beginPath(); x.roundRect(44, 300, SW - 88, 470, 28); x.clip();
      x.strokeStyle = "#ffffff"; x.lineWidth = 26;
      [[44, 420, SW - 44, 420], [44, 640, SW - 44, 640], [180, 300, 180, 770], [420, 300, 420, 770]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
      x.strokeStyle = "#7b5cf5"; x.lineWidth = 10; x.setLineDash([2, 18]); x.lineCap = "round";
      x.beginPath(); x.moveTo(110, 640); x.lineTo(420, 640); x.lineTo(420, 420); x.lineTo(500, 420); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.arc(250, 640, 26, 0, Math.PI * 2); x.fillStyle = "#7b5cf5"; x.fill(); x.beginPath(); x.arc(250, 640, 12, 0, Math.PI * 2); x.fillStyle = "#fff"; x.fill();
      x.fillStyle = "#1b1530"; x.beginPath(); x.arc(500, 400, 26, Math.PI, 0); x.lineTo(500, 450); x.closePath(); x.fill(); x.beginPath(); x.arc(500, 400, 10, 0, Math.PI * 2); x.fillStyle = "#fff"; x.fill();
      x.restore();
      // phlebotomist card
      rr(x, 44, 800, SW - 88, 250, 28, "#ffffff", "#e6e0f7");
      x.beginPath(); x.arc(118, 880, 44, 0, Math.PI * 2); x.fillStyle = "#c9bcfd"; x.fill(); x.beginPath(); x.arc(118, 866, 18, 0, Math.PI * 2); x.fillStyle = "#7b5cf5"; x.fill(); x.beginPath(); x.ellipse(118, 905, 30, 18, 0, Math.PI, 0); x.fill();
      txt(x, "Your phlebotomist", 186, 868, 800, 30, "#1b1530");
      rr(x, 186, 886, 190, 36, 10, "#efe9ff"); txt(x, "Medz verified", 281, 912, 700, 21, "#6343e6", "center");
      txt(x, "On the way", 74, 990, 700, 26, "#4b4466"); txt(x, "Arriving in 18 min", 74, 1030, 800, 32, "#1b1530");
      rr(x, 44, 1080, SW - 88, 100, 50, "#1b1530"); txt(x, "Track live", SW / 2, 1142, 800, 32, "#fff", "center");
    },
    report(x) {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, SW, SH); statusBar(x); appHeader(x);
      check(x, 90, 236, 34, "#0f7f58"); txt(x, "Report ready", 140, 250, 800, 44, "#1b1530");
      txt(x, "Complete Blood Count", 44, 320, 700, 28, "#4b4466");
      const rows = [["Haemoglobin", "14.2 g/dL"], ["WBC count", "7,200 /µL"], ["Platelets", "2.6 lakh/µL"], ["RBC count", "4.9 mill/µL"]];
      rows.forEach(([n, v], i) => { const Y = 360 + i * 132; rr(x, 44, Y, SW - 88, 112, 22, "#f6f3ff"); txt(x, n, 74, Y + 48, 700, 28, "#1b1530"); txt(x, v, 74, Y + 86, 500, 24, "#4b4466"); rr(x, SW - 214, Y + 34, 140, 44, 12, "#e5f6ee"); txt(x, "Normal", SW - 144, Y + 64, 800, 22, "#0f7f58", "center"); });
      txt(x, "Collected 7:24 am  |  Reported 4:10 pm", 44, 930, 500, 24, "#8a84a3");
      rr(x, 44, 960, SW - 88, 96, 48, "#ffffff", "#e6e0f7"); txt(x, "Talk to a doctor", SW / 2, 1018, 800, 28, "#1b1530", "center");
      rr(x, 44, 1080, SW - 88, 100, 50, "#7b5cf5"); txt(x, "View full report", SW / 2, 1142, 800, 32, "#fff", "center");
    },
  };
  function makePhone(initial) {
    const g = new THREE.Group();
    const body = rbox(1.72, 3.5, 0.2, 0.24, mat(C.ink, { roughness: 0.3, clearcoat: 0.8, metalness: 0.2 }));
    g.add(body);
    const tex = canvasTex(SW, SH, screens[initial]);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 3.27), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screen.position.z = 0.103; g.add(screen);
    g.userData = { tex, state: initial, set(state) { if (this.state === state) return; this.state = state; const { x } = tex.userData; screens[state](x); tex.needsUpdate = true; } };
    return shadow(g);
  }
  const phone1 = makePhone("book"); phone1.position.set(-7, 2.0, 0); scene.add(phone1);
  const phone2 = makePhone("report"); phone2.position.set(32, 2.2, 0); scene.add(phone2);

  /* ---------------- world ---------------- */
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 60), mat(C.ground, { roughness: 1, clearcoat: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(44, 3.2), mat(C.road, { roughness: 0.9, clearcoat: 0 }));
  road.rotation.x = -Math.PI / 2; road.position.set(13, 0.01, 0); road.receiveShadow = true; scene.add(road);
  for (let x = -7; x < 35; x += 2.2) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.02, 0); scene.add(d); }
  const kerbMat = mat(C.white);
  [-1.75, 1.75].forEach((z) => { const k = new THREE.Mesh(new THREE.BoxGeometry(44, 0.12, 0.3), kerbMat); k.position.set(13, 0.06, z); k.receiveShadow = true; scene.add(k); });
  // trees and buildings
  const trunkM = mat(0xd8c9b5), leafA = mat(C.green, { roughness: 0.8 }), leafB = mat(C.lilacSoft, { roughness: 0.8 });
  function tree(x, z, s, leaf) { const t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.7, 8), trunkM); tr.position.y = 0.35; const l = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14), leaf); l.position.y = 1.0; l.scale.set(1, 1.15, 1); t.add(tr, l); t.position.set(x, 0, z); t.scale.setScalar(s); return shadow(t); }
  for (let x = -4; x < 34; x += 3.1) { scene.add(tree(x + (x % 2), -2.6, 0.9 + ((x * 7) % 3) * 0.12, (x | 0) % 3 ? leafA : leafB)); if ((x | 0) % 2) scene.add(tree(x + 1.4, 2.7, 0.8, leafA)); }
  const bMats = [mat(C.white), mat(C.lilacPale), mat(0xe2f3ec)];
  for (let x = -2, i = 0; x < 22; x += 3.6, i++) { const h = 2 + ((i * 37) % 5) * 0.7; const b = rbox(2.6, h, 2.4, 0.12, bMats[i % 3]); b.position.set(x, h / 2, -6.2 - (i % 2)); shadow(b); scene.add(b);
    for (let w = 0; w < Math.floor(h / 0.9); w++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.32), new THREE.MeshBasicMaterial({ color: 0xd6c9fe })); win.position.set(x, 0.7 + w * 0.9, -6.2 - (i % 2) + 1.205); scene.add(win); } }

  // the customer's home
  const home = new THREE.Group();
  const hb = rbox(4.2, 2.6, 3.2, 0.1, mat(C.white)); hb.position.y = 1.3; home.add(hb);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.7, 4), mat(C.lilac, { roughness: 0.5 })); roof.rotation.y = Math.PI / 4; roof.position.y = 3.45; roof.scale.set(1, 1, 0.8); home.add(roof);
  const door = rbox(0.85, 1.5, 0.1, 0.05, mat(0x6343e6)); door.position.set(0.6, 0.75, 1.62); home.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), mat(0xffd27a, { metalness: 0.6 })); knob.position.set(0.9, 0.75, 1.7); home.add(knob);
  [-1.2].forEach((x) => { const w = rbox(1.0, 0.8, 0.08, 0.05, mat(0xd6c9fe, { clearcoat: 1, roughness: 0.1 })); w.position.set(x, 1.5, 1.62); home.add(w); });
  const step = rbox(1.3, 0.12, 0.6, 0.04, mat(C.white)); step.position.set(0.6, 0.06, 1.9); home.add(step);
  home.position.set(27, 0, -4.9); home.scale.setScalar(1.45); shadow(home); scene.add(home);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.6), mat(C.road, { roughness: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.set(27.9, 0.015, -0.9); path.receiveShadow = true; scene.add(path);
  // location pin above the home
  const pin = new THREE.Group();
  const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 20), mat(C.lilac, { clearcoat: 1, roughness: 0.2 })); pinHead.position.y = 0.55;
  const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 24), mat(C.lilac, { clearcoat: 1, roughness: 0.2 })); pinTip.rotation.x = Math.PI; pinTip.position.y = 0.12;
  const pinDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); pinDot.position.set(0, 0.58, 0.3);
  pin.add(pinHead, pinTip, pinDot); pin.position.set(27.9, 7.0, -3.2); scene.add(pin);

  // route line along the road to the door
  const routePts = [new THREE.Vector3(1, 0.05, 0.75), new THREE.Vector3(24.5, 0.05, 0.75), new THREE.Vector3(27.9, 0.05, 0.6), new THREE.Vector3(27.9, 0.05, -1.6)];
  const curve = new THREE.CatmullRomCurve3(routePts, false, "catmullrom", 0.1);
  const routeGeo = new THREE.TubeGeometry(curve, 200, 0.07, 8, false);
  const route = new THREE.Mesh(routeGeo, new THREE.MeshBasicMaterial({ color: C.lilac }));
  routeGeo.setDrawRange(0, 0); scene.add(route);
  const routeTotal = routeGeo.index.count;

  /* ---------------- scooter + phlebotomist ---------------- */
  const shirtTex = canvasTex(1024, 512, (x, w, h) => {
    x.fillStyle = "#7b5cf5"; x.fillRect(0, 0, w, h);
    txt(x, "medz", w * 0.75, h * 0.56, 800, 150, "#ffffff", "center");           // back
    txt(x, "LAB TEAM", w * 0.75, h * 0.78, 700, 46, "#e6deff", "center");
    logo(x, w * 0.25 - 40, h * 0.3, 80);                                          // front chest
  });
  const boxTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#7b5cf5"; x.fillRect(0, 0, w, 70); x.fillRect(0, h - 40, w, 40);
    logo(x, w / 2 - 150, 150, 100); txt(x, "medz", w / 2 + 70, 230, 800, 100, "#1b1530", "center");
    txt(x, "Home sample kit", w / 2, 330, 700, 40, "#4b4466", "center");
    txt(x, "Sealed  |  Single use", w / 2, 390, 600, 32, "#7b5cf5", "center");
  });
  const scooter = new THREE.Group();
  const sBody = mat(C.white, { clearcoat: 1, roughness: 0.25 }), sAccent = mat(C.lilac, { clearcoat: 1, roughness: 0.25 }), tyre = mat(C.dark, { roughness: 0.8 });
  const wheels = [];
  [[-0.75], [0.8]].forEach(([x]) => { const wg = new THREE.Group(); const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.11, 14, 32), tyre); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 20), mat(0xcfd3dc, { metalness: 0.8, roughness: 0.3 })); hub.rotation.x = Math.PI / 2; wg.add(t, hub); wg.position.set(x, 0.41, 0); scooter.add(wg); wheels.push(wg); });
  const deck = rbox(1.1, 0.16, 0.5, 0.07, sBody); deck.position.set(0.05, 0.55, 0); scooter.add(deck);
  const rear = rbox(0.9, 0.5, 0.56, 0.2, sAccent); rear.position.set(-0.55, 0.78, 0); scooter.add(rear);
  const seat = rbox(0.72, 0.12, 0.42, 0.06, mat(C.dark)); seat.position.set(-0.5, 1.08, 0); scooter.add(seat);
  const front = rbox(0.28, 0.95, 0.46, 0.12, sBody); front.position.set(0.82, 0.95, 0); front.rotation.z = -0.25; scooter.add(front);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), mat(0xcfd3dc, { metalness: 0.8 })); stem.position.set(0.95, 1.55, 0); stem.rotation.z = -0.25; scooter.add(stem);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 10), mat(C.dark)); bar.rotation.x = Math.PI / 2; bar.position.set(1.0, 1.78, 0); scooter.add(bar);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3c4 })); lamp.position.set(1.08, 1.45, 0); scooter.add(lamp);
  const boxMats = [mat(C.white), new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.5 }), mat(C.lilac), mat(C.white), new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.5 }), mat(C.white)];
  const kit = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.6, 0.62, 3, 0.06), boxMats); kit.position.set(-0.95, 1.45, 0); scooter.add(kit);

  const rider = new THREE.Group();
  const shirtM = new THREE.MeshStandardMaterial({ map: shirtTex, roughness: 0.75 });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.78, 32, 1), shirtM); torso.position.y = 1.62; rider.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.lilac, { roughness: 0.75 })); shoulders.position.y = 2.0; shoulders.scale.y = 0.45; rider.add(shoulders);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 12), mat(C.skin)); neck.position.y = 2.1; rider.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), mat(C.skin, { roughness: 0.6 })); head.position.y = 2.33; rider.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.255, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.6), mat(C.white, { clearcoat: 1, roughness: 0.2 })); helmet.position.y = 2.36; rider.add(helmet);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 32, Math.PI), mat(C.lilac)); stripe.rotation.set(0, Math.PI / 2, 0); stripe.position.y = 2.38; rider.add(stripe);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.235, 24, 12, -0.9, 1.8, 1.2, 0.7), mat(C.dark, { clearcoat: 1, roughness: 0.1 })); visor.position.set(0.02, 2.34, 0); visor.rotation.y = Math.PI / 2; rider.add(visor);
  const pantsM = mat(0x3b3560, { roughness: 0.8 });
  const hipL = new THREE.Group(), hipR = new THREE.Group();
  [[hipL, 0.13], [hipR, -0.13]].forEach(([hip, z]) => {
    hip.position.set(0, 1.25, z);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 6, 12), pantsM); thigh.position.y = -0.3; hip.add(thigh);
    const shoe = rbox(0.26, 0.1, 0.14, 0.04, mat(C.white)); shoe.position.set(0.06, -0.62, 0); hip.add(shoe);
    rider.add(hip);
  });
  const armL = new THREE.Group(), armR = new THREE.Group();
  [[armL, 0.3], [armR, -0.3]].forEach(([arm, z]) => {
    arm.position.set(0, 1.92, z);
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), shirtM); up.position.y = -0.24; arm.add(up);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), mat(C.skin)); hand.position.y = -0.52; arm.add(hand);
    rider.add(arm);
  });
  const handKit = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.42, 0.42, 3, 0.05), boxMats); handKit.position.set(0.35, 1.05, -0.32); handKit.visible = false; rider.add(handKit);
  shadow(scooter); shadow(rider);
  const vehicle = new THREE.Group(); vehicle.add(scooter, rider); scene.add(vehicle);

  function pose(mode) {
    if (mode === "ride") {
      rider.position.set(-0.38, -0.12, 0); rider.rotation.set(0, 0, -0.08);
      hipL.rotation.set(0, 0, 1.45); hipR.rotation.set(0, 0, 1.45); hipL.scale.y = hipR.scale.y = 1;
      armL.rotation.set(0.25, 0, 1.15); armR.rotation.set(-0.25, 0, 1.15);
      handKit.visible = false; kit.visible = true;
    } else {
      rider.rotation.set(0, 0, 0);
      hipL.rotation.set(0, 0, 0); hipR.rotation.set(0, 0, 0); hipL.scale.y = hipR.scale.y = 1.95;
      armL.rotation.set(0, 0, 0.15); armR.rotation.set(0, 0, 0.55);
      handKit.visible = true; kit.visible = false;
    }
  }

  /* ---------------- camera path ---------------- */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const RIDE = [0.38, 0.72], X0 = 1, X1 = 22.6;
  const follow = (sx) => ({ pos: V(sx - 5.0, 3.1, 5.6), look: V(sx + 1.4, 0.8, -0.4) });
  let portrait = false;
  function keysA() {
    return [
      { p: 0.0, pos: portrait ? V(-7, -0.2, 7.6) : V(-7.9, 2.0, 6.0), look: portrait ? V(-7, -0.55, 0) : V(-9.2, 2.0, 0) },
      { p: 0.09, pos: V(-7, 1.55, 6.3), look: V(-7, 1.25, 0) },
      { p: 0.27, pos: V(-7, 1.55, 6.3), look: V(-7, 1.25, 0) },
      { p: 0.36, ...follow(X0) },
    ];
  }
  const keysB = () => [
    { p: RIDE[1], ...follow(X1) },
    { p: 0.8, pos: V(21.6, 4.2, 7.2), look: V(26.9, 1.8, -2.4) },
    { p: 0.88, pos: V(23.4, 3.4, 5.6), look: V(27.6, 1.6, -2.2) },
    { p: 0.96, pos: V(32, 1.75, 6.4), look: V(32, 1.45, 0) },
    { p: 1.0, pos: V(32, 1.75, 6.4), look: V(32, 1.45, 0) },
  ];
  function interp(keys, p, outPos, outLook) {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i], b = keys[i + 1];
    const k = sm(a.p, b.p, p);
    outPos.lerpVectors(a.pos, b.pos, k); outLook.lerpVectors(a.look, b.look, k);
  }
  const camPos = V(0, 0, 0), camLook = V(0, 0, 0), sx = { v: X0 };

  /* ---------------- resize + loop ---------------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.9;
    camera.fov = portrait ? 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) * 0.9 / camera.aspect) * 180 / Math.PI : 40;
    camera.updateProjectionMatrix();
    if (REDUCE) draw(0, 0);
  }
  new ResizeObserver(resize).observe(host);

  let visible = true, running = false, t0 = performance.now(), last = t0, slow = 0;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(host);
  document.addEventListener("visibilitychange", kick);

  function draw(t, dt) {
    const p = Math.min(1, Math.max(0, ctl.p || 0));
    // phone screens follow the story
    phone1.userData.set(p < 0.12 ? "book" : p < 0.22 ? "finding" : "accepted");
    phone1.rotation.y = Math.sin(t * 0.6) * 0.06 * (1 - sm(0.05, 0.12, p)) - 0.12 * (1 - sm(0, 0.09, p));
    phone1.position.y = 2.0 + Math.sin(t * 1.2) * 0.04;
    phone2.position.y = 2.2 + Math.sin(t * 1.2 + 1) * 0.04;
    // scooter travel
    const ride = sm(RIDE[0], RIDE[1], p);
    const prev = sx.v; sx.v = X0 + (X1 - X0) * ride;
    vehicle.position.set(sx.v, 0, 0.75);
    wheels.forEach((w) => (w.rotation.z -= (sx.v - prev) / 0.4));
    const moving = Math.abs(sx.v - prev) > 0.0005;
    scooter.position.y = moving ? Math.abs(Math.sin(t * 18)) * 0.015 : 0;
    // arrival: park, walk to the door with the kit
    const walk = sm(0.76, 0.86, p);
    if (walk > 0.001) {
      pose("stand");
      const from = V(X1 + 0.2, 0, 0.25), to = V(27.9, 0, -1.55);
      const pos = from.clone().lerp(to, walk);
      rider.position.set(pos.x - sx.v, 0, pos.z - 0.75);
      rider.rotation.y = walk < 0.98 ? Math.atan2(-(to.z - from.z), to.x - from.x) : Math.PI / 2;
      const step = Math.sin(walk * 40) * 0.5 * (walk < 0.98 ? 1 : 0);
      hipL.rotation.z = step; hipR.rotation.z = -step;
      rider.position.y = Math.abs(Math.sin(walk * 40)) * 0.03;
    } else pose("ride");
    // door opens at arrival
    door.rotation.y = -sm(0.85, 0.9, p) * 1.2; door.position.x = 0.6 - sm(0.85, 0.9, p) * 0.32; door.position.z = 1.62 + sm(0.85, 0.9, p) * 0.28;
    // route + pin
    routeGeo.setDrawRange(0, Math.floor(routeTotal * sm(0.27, RIDE[1] + 0.12, p) / 3) * 3);
    pin.position.y = 7.0 + Math.sin(t * 2) * 0.15; pin.rotation.y = t * 0.8;
    // camera
    if (p <= RIDE[0]) interp(keysA(), p, camPos, camLook);
    else if (p <= RIDE[1]) { const f = follow(sx.v); camPos.copy(f.pos); camLook.copy(f.look); }
    else interp(keysB(), p, camPos, camLook);
    camera.position.copy(camPos); camera.lookAt(camLook);
    sun.position.set(camLook.x - 6, 14, 10); sun.target.position.copy(camLook);
    renderer.render(scene, camera);
    if (!host.classList.contains("is-ready")) host.classList.add("is-ready");
  }
  function loop() {
    if (!visible || document.hidden) { running = false; return; }
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), raw = now - last; last = now;
    if (raw > 30) { if (++slow > 60) { slow = 0; if (dpr > 1) { dpr = 1; renderer.setPixelRatio(1); resize(); } else renderer.shadowMap.enabled = false; } } else if (slow > 0) slow--;
    draw((now - t0) / 1000, dt);
    requestAnimationFrame(loop);
  }
  function kick() { if (REDUCE) { draw(0, 0); return; } if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  if (REDUCE) addEventListener("scroll", () => requestAnimationFrame(() => draw(0, 0)), { passive: true });
  resize(); kick();
}
