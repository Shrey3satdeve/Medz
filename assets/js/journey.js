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
import { buildScooter, buildChibi, buildOrgan, clay } from "./clay.js";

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
  scene.environmentIntensity = 0.6;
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

  /* ---------------- scooter + phlebotomist (clay toy style) ---------------- */
  const backTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = "#6a3cf0"; x.fillRect(0, 0, w, h);
    txt(x, "medz", w / 2, h * 0.55, 800, 104, "#ffffff", "center");
    txt(x, "LAB TEAM", w / 2, h * 0.68, 700, 34, "#d9ccff", "center");
  });
  const frontTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = "#6a3cf0"; x.fillRect(0, 0, w, h);
    logo(x, w * 0.6, h * 0.28, 84); txt(x, "medz", w * 0.6 + 42, h * 0.28 + 124, 800, 40, "#ffffff", "center");
  });
  const boxTex = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = "#3f1fb0"; x.fillRect(0, 0, w, h);
    // white capsule mark, like the icon on the reference box
    x.save(); x.translate(w / 2, 190); x.rotate(-0.6);
    rr(x, -95, -42, 190, 84, 42, "#ffffff"); x.fillStyle = "#c9b8ff"; x.beginPath(); x.roundRect(0, -42, 95, 84, [0, 42, 42, 0]); x.fill();
    x.restore();
    txt(x, "medz", w / 2, 360, 800, 112, "#ffffff", "center");
  });
  const sc = buildScooter({ boxTex }); const scooter = sc.group; const wheels = sc.wheels;
  const R = buildChibi({ backTex, frontTex }); const rider = R.group;
  const handKit = sc.kit.clone(); handKit.scale.setScalar(0.62); handKit.position.set(0.12, 0.5, -0.5); handKit.visible = false; rider.add(handKit);
  const vehicle = new THREE.Group(); vehicle.add(scooter, rider); scene.add(vehicle);

  function pose(mode) {
    if (mode === "ride") {
      rider.position.set(-0.15, 0.6, 0); rider.rotation.set(0, 0, -0.2);
      R.legs.forEach((l) => { l.hip.rotation.z = 1.15; l.knee.rotation.z = -0.95; });
      R.arms.forEach((a, i) => { a.rotation.set((i ? -1 : 1) * 0.1, 0, 1.63); });
      handKit.visible = false; sc.kit.visible = true;
    } else {
      rider.rotation.set(0, 0, 0);
      R.legs.forEach((l) => { l.hip.rotation.z = 0; l.knee.rotation.z = 0; });
      R.arms[0].rotation.set(0.15, 0, 0.1); R.arms[1].rotation.set(-0.5, 0, 0.35);
      handKit.visible = true; sc.kit.visible = false;
    }
  }

  // the customer, waiting inside the door
  const cust = buildChibi({ shirt: 0x58c4a0, helmet: false, pants: 0x3b4a7a });
  cust.group.scale.setScalar(1.05); cust.group.rotation.y = -Math.PI / 2; cust.group.visible = false; scene.add(cust.group);

  // street lamps and puffy clouds
  const lampPole = clay(0xffffff, { roughness: 0.4 }), lampHead = clay(C.lilac, { roughness: 0.3, clearcoat: 1 });
  for (let x = 2; x < 26; x += 7) {
    const l = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 2.6, 6, 14), lampPole); pole.position.y = 1.35; l.add(pole);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.5, 6, 12), lampPole); arm.rotation.x = Math.PI / 2; arm.position.set(0, 2.68, 0.25); l.add(arm);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), lampHead); hd.scale.set(1, 0.7, 1.3); hd.position.set(0, 2.62, 0.52); l.add(hd);
    l.position.set(x, 0, -2.05); scene.add(shadow(l));
  }
  const cloudM = clay(0xffffff, { roughness: 0.6, clearcoat: 0.1 }), clouds = [];
  [[-4, 7.5, -9], [6, 8.5, -11], [15, 7.8, -10], [24, 9, -12], [33, 8, -9]].forEach(([x, y, z], i) => {
    const c = new THREE.Group(); [[0, 0, 0.9], [0.9, -0.15, 0.65], [-0.9, -0.2, 0.6], [0.35, 0.35, 0.6]].forEach(([a, b2, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), cloudM); m.position.set(a, b2, 0); m.scale.z = 0.7; c.add(m); });
    c.position.set(x, y, z); c.userData.x0 = x; c.userData.k = 0.15 + i * 0.03; scene.add(c); clouds.push(c);
  });

  // hero: floating notification chips and little clay props around the first phone
  function chip(draw) {
    const g = new THREE.Group();
    const base = rbox(1.86, 0.7, 0.12, 0.16, mat(C.white, { roughness: 0.3, clearcoat: 0.8 })); g.add(base);
    const t = canvasTex(560, 210, draw);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.66), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); face.position.z = 0.065; g.add(face);
    return shadow(g);
  }
  const chipA = chip((x, w, h) => { x.clearRect(0, 0, w, h);
    x.beginPath(); x.arc(84, 105, 50, 0, Math.PI * 2); x.fillStyle = "#ece6ff"; x.fill(); logo(x, 56, 77, 56);
    txt(x, "Phlebotomist assigned", 154, 92, 800, 32, "#1b1530"); txt(x, "Arriving in 18 min", 154, 140, 600, 28, "#6343e6"); });
  const chipB = chip((x, w, h) => { x.clearRect(0, 0, w, h);
    check(x, 84, 105, 46, "#0f7f58");
    txt(x, "Report ready", 154, 92, 800, 34, "#1b1530"); txt(x, "All values normal", 154, 140, 600, 28, "#0f7f58"); });
  const propDrop = buildOrgan("blood", 1.0);
  const hero = new THREE.Group(); hero.add(chipA, chipB, propDrop); scene.add(hero);
  function placeHero() {
    if (slot.stacked) {
      const halfW = (3.5 / slot.fracH) * camera.aspect / 2, cs = Math.min(0.7, (halfW * 2) / 1.86 * 0.42);
      const off = Math.max(0.3, halfW - 0.93 * cs - 0.08);
      chipA.position.set(-7 - Math.min(0.95, off), 3.0, 0.6); chipB.position.set(-7 + Math.min(1.05, off), 0.85, 0.7); chipA.userData.s = chipB.userData.s = cs;
      propDrop.position.set(-5.55, 3.75, -1.1); propDrop.userData.s = 0.62;
    } else {
      if (camera.aspect < 1.3) { chipA.position.set(-7.4, 3.65, 0.6); chipB.position.set(-6.3, 0.7, 0.7); chipA.userData.s = chipB.userData.s = 0.72; }
      else { chipA.position.set(-8.75, 3.25, 0.6); chipB.position.set(-8.55, 0.95, 0.7); chipA.userData.s = chipB.userData.s = 0.95; }
      propDrop.position.set(-5.55, 3.85, -1.5); propDrop.userData.s = 0.62;
    }
    chipA.userData.y = chipA.position.y; chipB.userData.y = chipB.position.y;
  }


  /* ---------------- camera path ---------------- */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const RIDE = [0.38, 0.72], X0 = 1, X1 = 22.6;
  const follow = (sx) => ({ pos: V(sx - 5.0, 3.1, 5.6), look: V(sx + 1.4, 0.8, -0.4) });
  let portrait = false;
  // Frame the app phone (3.5 tall, 1.72 wide, centre y=2) so it fills a set share of the
  // screen at a set spot, whatever the window shape: laptop, tall phone, narrow window.
  const PH = 3.5, PW = 1.72;
  function framePhone(x0, fracH, top, left) {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    fracH = Math.min(fracH, (0.78 * PH * camera.aspect) / PW);           // never wider than 78% of the screen
    const H = PH / fracH, W = H * camera.aspect, d = H / (2 * t);
    const look = V(x0 - (left - 0.5) * W, 2.0 - (0.5 - top) * H, 0);
    return { pos: look.clone().add(V(0, 0, d)), look };
  }
  // Where the hero text leaves room. When the text sits under the phone (phones, tablets,
  // narrow windows), fit the 3D phone into the gap between the header and the text.
  const slot = { stacked: false, fracH: 0.4, top: 0.28 };
  function measure() {
    const hb = host.getBoundingClientRect(), H = hb.height; if (!H) return;
    const heroEl = document.querySelector(".journey-hero");
    const first = heroEl && heroEl.firstElementChild; if (!first) return;
    const fb = first.getBoundingClientRect();
    const textW = Array.from(heroEl.children).reduce((m, c) => Math.max(m, c.getBoundingClientRect().width), 0);
    slot.stacked = textW > hb.width * 0.6 || portrait;
    if (!slot.stacked) return;
    const header = document.querySelector(".header");
    const top = (header ? header.getBoundingClientRect().height : 64) + 14;
    const bottom = fb.top - hb.top - 16;
    const gap = Math.max(H * 0.18, bottom - top);
    slot.fracH = Math.min(0.62, (gap / H) * 0.94);
    slot.top = (top + gap / 2) / H;
  }
  function keysA() {
    const narrow = camera.aspect < 1.3;
    const hero = slot.stacked ? framePhone(-7, slot.fracH, slot.top, 0.5) : framePhone(-7, narrow ? 0.58 : 0.66, 0.52, narrow ? 0.76 : 0.74);
    const stage = portrait ? framePhone(-7, 0.48, 0.36, 0.5) : framePhone(-7, 0.6, 0.37, 0.5);
    return [
      { p: 0.0, ...hero },
      { p: 0.09, ...stage },
      { p: 0.27, ...stage },
      { p: 0.36, ...follow(X0) },
    ];
  }
  const endFrame = () => { const f = framePhone(32, portrait ? 0.48 : 0.6, portrait ? 0.36 : 0.37, 0.5); f.pos.y += 0.2; f.look.y += 0.2; return f; };
  const keysB = () => [
    { p: RIDE[1], ...follow(X1) },
    { p: 0.8, pos: V(21.6, 4.2, 7.2), look: V(26.9, 1.8, -2.4) },
    { p: 0.88, pos: V(23.4, 3.4, 5.6), look: V(27.6, 1.6, -2.2) },
    { p: 0.96, ...endFrame() },
    { p: 1.0, ...endFrame() },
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
    camera.updateProjectionMatrix(); measure(); placeHero();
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
    const hk = 1 - sm(0.01, 0.07, p);
    hero.visible = hk > 0.001;
    if (hero.visible) {
      const e = Math.max(0.001, hk);
      chipA.scale.setScalar(e * chipA.userData.s); chipB.scale.setScalar(e * chipB.userData.s);
      chipA.position.y = chipA.userData.y + Math.sin(t * 1.4) * 0.06; chipB.position.y = chipB.userData.y + Math.sin(t * 1.4 + 2) * 0.06;
      chipA.rotation.set(0.05, 0.22 + Math.sin(t * 0.8) * 0.05, -0.04); chipB.rotation.set(0.05, -0.18 + Math.sin(t * 0.8 + 1) * 0.05, 0.03);
      propDrop.rotation.y = t * 0.7; propDrop.scale.setScalar(e * propDrop.userData.s);
    }
    clouds.forEach((c) => (c.position.x = c.userData.x0 + Math.sin(t * c.userData.k) * 0.8));
    // scooter travel
    const ride = sm(RIDE[0], RIDE[1], p);
    const prev = sx.v; sx.v = X0 + (X1 - X0) * ride;
    vehicle.position.set(sx.v, 0, 0.75);
    wheels.forEach((w) => (w.rotation.z -= (sx.v - prev) / 0.42));
    const moving = Math.abs(sx.v - prev) > 0.0005;
    scooter.position.y = moving ? Math.abs(Math.sin(t * 18)) * 0.015 : 0;
    // arrival: park, walk to the door with the kit
    const walk = sm(0.76, 0.86, p);
    if (walk > 0.001) {
      pose("stand");
      const from = V(X1 + 0.2, 0, 0.25), to = V(27.35, 0, -1.6);
      const pos = from.clone().lerp(to, walk);
      rider.position.set(pos.x - sx.v, 0, pos.z - 0.75);
      rider.rotation.y = walk < 0.98 ? Math.atan2(-(to.z - from.z), to.x - from.x) : Math.PI / 2;
      const step = Math.sin(walk * 40) * 0.5 * (walk < 0.98 ? 1 : 0);
      R.legs[0].hip.rotation.z = step; R.legs[1].hip.rotation.z = -step;
      R.arms[0].rotation.z = 0.1 - step * 0.5;
      rider.position.y = Math.abs(Math.sin(walk * 40)) * 0.03;
    } else pose("ride");
    // door opens at arrival
    const open = sm(0.85, 0.9, p);
    cust.group.visible = open > 0.02;
    if (cust.group.visible) { cust.group.position.set(28.15, 0.18, -2.95 + open * 0.5); R.headG.rotation.z = 0; cust.arms[0].rotation.set(0, 0, open > 0.95 ? 2.6 + Math.sin(t * 6) * 0.25 : 0.1); }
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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  addEventListener("orientationchange", () => setTimeout(resize, 250));
}
