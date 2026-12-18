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
  let dpr = Math.min(devicePixelRatio, 2.5);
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
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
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
    report(x, n = 99) {
      x.fillStyle = "#ffffff"; x.fillRect(0, 0, SW, SH); statusBar(x); appHeader(x);
      check(x, 90, 236, 34, "#0f7f58"); txt(x, "Report ready", 140, 250, 800, 44, "#1b1530");
      txt(x, "Complete Blood Count", 44, 320, 700, 28, "#4b4466");
      const rows = [["Haemoglobin", "14.2 g/dL"], ["WBC count", "7,200 /µL"], ["Platelets", "2.6 lakh/µL"], ["RBC count", "4.9 mill/µL"]];
      rows.forEach(([nm, v], i) => { if (i >= n) return; const Y = 360 + i * 132; rr(x, 44, Y, SW - 88, 112, 22, "#f6f3ff"); txt(x, nm, 74, Y + 48, 700, 28, "#1b1530"); txt(x, v, 74, Y + 86, 500, 24, "#4b4466"); rr(x, SW - 214, Y + 34, 140, 44, 12, "#e5f6ee"); txt(x, "Normal", SW - 144, Y + 64, 800, 22, "#0f7f58", "center"); });
      if (n < 4) { for (let i = n; i < 4; i++) { const Y = 360 + i * 132; rr(x, 44, Y, SW - 88, 112, 22, "#faf8ff"); rr(x, 74, Y + 30, 220 - i * 20, 22, 11, "#ece6ff"); rr(x, 74, Y + 66, 140, 18, 9, "#f2eefc"); } return; }
      txt(x, "Collected 7:24 am  |  Reported 4:10 pm", 44, 930, 500, 24, "#8a84a3");
      rr(x, 44, 960, SW - 88, 96, 48, "#ffffff", "#e6e0f7"); txt(x, "Talk to a doctor", SW / 2, 1018, 800, 28, "#1b1530", "center");
      rr(x, 44, 1080, SW - 88, 100, 50, "#7b5cf5"); txt(x, "View full report", SW / 2, 1142, 800, 32, "#fff", "center");
    },
  };
  function makePhone(initial) {
    const g = new THREE.Group();
    const body = rbox(1.72, 3.5, 0.2, 0.24, mat(C.ink, { roughness: 0.3, clearcoat: 0.8, metalness: 0.2 }));
    g.add(body);
    const m = new THREE.MeshBasicMaterial({ toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 3.27), m);
    screen.position.z = 0.103; g.add(screen);
    g.userData = { state: initial, k: 0, m,
      paint() { const [name, arg] = this.state.split(":"); const { x, c } = this.tex.userData; x.setTransform(this.k, 0, 0, this.k, 0, 0); screens[name](x, arg === undefined ? 99 : +arg); this.tex.needsUpdate = true; },
      size(k) { if (this.k && Math.abs(k - this.k) / this.k < 0.15) return; this.k = k;
        if (this.tex) this.tex.dispose();
        this.tex = canvasTex(Math.round(SW * k), Math.round(SH * k), () => {});
        this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; m.map = this.tex; m.needsUpdate = true; this.paint(); },
      set(state) { if (this.state === state) return; this.state = state; if (this.tex) this.paint(); } };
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
  for (let x = 1.5; x < 34; x += 3.1) { scene.add(tree(x + (x % 2), -2.6, 0.9 + ((x * 7) % 3) * 0.12, (x | 0) % 3 ? leafA : leafB)); if ((x | 0) % 2) scene.add(tree(x + 1.4, 2.7, 0.8, leafA)); }
  const bMats = [mat(C.white), mat(C.lilacPale), mat(0xe2f3ec)];
  for (let x = 2.2, i = 0; x < 22; x += 3.6, i++) { const h = 2 + ((i * 37) % 5) * 0.7; const b = rbox(2.6, h, 2.4, 0.12, bMats[i % 3]); b.position.set(x, h / 2, -6.2 - (i % 2)); shadow(b); scene.add(b);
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
  const backTex = canvasTex(1024, 1024, (x, w, h) => { x.scale(2, 2); w = 512; h = 512;
    x.fillStyle = "#6a3cf0"; x.fillRect(0, 0, w, h);
    txt(x, "medz", w / 2, h * 0.55, 800, 104, "#ffffff", "center");
    txt(x, "LAB TEAM", w / 2, h * 0.68, 700, 34, "#d9ccff", "center");
  });
  const frontTex = canvasTex(1024, 1024, (x, w, h) => { x.scale(2, 2); w = 512; h = 512;
    x.fillStyle = "#6a3cf0"; x.fillRect(0, 0, w, h);
    logo(x, w * 0.6, h * 0.28, 84); txt(x, "medz", w * 0.6 + 42, h * 0.28 + 124, 800, 40, "#ffffff", "center");
  });
  const boxTex = canvasTex(1024, 1024, (x, w, h) => { x.scale(2, 2); w = 512; h = 512;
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
  [[8, 8.5, -11], [15, 7.8, -10], [24, 9, -12], [33, 8, -9]].forEach(([x, y, z], i) => {
    const c = new THREE.Group(); [[0, 0, 0.9], [0.9, -0.15, 0.65], [-0.9, -0.2, 0.6], [0.35, 0.35, 0.6]].forEach(([a, b2, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), cloudM); m.position.set(a, b2, 0); m.scale.z = 0.7; c.add(m); });
    c.position.set(x, y, z); c.userData.x0 = x; c.userData.k = 0.15 + i * 0.03; scene.add(c); clouds.push(c);
  });

  // hero: floating notification chips and little clay props around the first phone
  function chip(draw) {
    const g = new THREE.Group();
    const base = rbox(1.86, 0.7, 0.12, 0.16, mat(C.white, { roughness: 0.3, clearcoat: 0.8 })); g.add(base);
    const t = canvasTex(1120, 420, (x, w, h) => { x.scale(2, 2); draw(x, 560, 210); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.66), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); face.position.z = 0.065; g.add(face);
    return shadow(g);
  }
  const chipA = chip((x, w, h) => { x.clearRect(0, 0, w, h);
    x.beginPath(); x.arc(84, 105, 50, 0, Math.PI * 2); x.fillStyle = "#ece6ff"; x.fill(); logo(x, 56, 77, 56);
    txt(x, "Phlebotomist assigned", 154, 92, 800, 32, "#1b1530"); txt(x, "Arriving in 18 min", 154, 140, 600, 28, "#6343e6"); });
  const chipB = chip((x, w, h) => { x.clearRect(0, 0, w, h);
    check(x, 84, 105, 46, "#0f7f58");
    txt(x, "Report ready", 154, 92, 800, 34, "#1b1530"); txt(x, "All values normal", 154, 140, 600, 28, "#0f7f58"); });
  const hero = new THREE.Group(); hero.add(chipA, chipB); scene.add(hero);
  function placeHero() {
    if (slot.stacked) {
      const halfW = (3.5 / slot.fracH) * camera.aspect / 2, cs = Math.min(0.7, (halfW * 2) / 1.86 * 0.42);
      const off = Math.max(0.3, halfW - 0.93 * cs - 0.08);
      chipA.position.set(-7 - Math.min(0.95, off), 3.0, 0.6); chipB.position.set(-7 + Math.min(1.05, off), 0.85, 0.7); chipA.userData.s = chipB.userData.s = cs;
    } else {
      if (camera.aspect < 1.3) { chipA.position.set(-7.4, 3.65, 0.6); chipB.position.set(-6.3, 0.7, 0.7); chipA.userData.s = chipB.userData.s = 0.72; }
      else { chipA.position.set(-8.75, 3.25, 0.6); chipB.position.set(-8.55, 0.95, 0.7); chipA.userData.s = chipB.userData.s = 0.95; }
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
    const keysB = () => [
    { p: RIDE[1], ...follow(X1) },
    { p: 0.8, pos: V(21.6, 4.2, 7.2), look: V(26.9, 1.8, -2.4) },
    { p: 0.875, pos: V(23.6, 3.2, 5.4), look: V(27.7, 1.5, -2.4) },
    { p: 0.9, pos: V(26.6, 2.2, 2.4), look: V(28.0, 1.2, -3.0) },
  ];
  function interp(keys, p, outPos, outLook) {
    let i = 0; while (i < keys.length - 2 && p > keys[i + 1].p) i++;
    const a = keys[i], b = keys[i + 1];
    const k = sm(a.p, b.p, p);
    outPos.lerpVectors(a.pos, b.pos, k); outLook.lerpVectors(a.look, b.look, k);
  }
  const camPos = V(0, 0, 0), camLook = V(0, 0, 0), sx = { v: X0 };

  /* ================= after the door: sample at the bedside, then the lab ================= */
  const atP = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const A_END = 0.55, B0 = 0.555, C0 = 0.751, RX = 60, LX = 100;
  const ext = scene.children.filter((o) => !o.isLight && o !== sun.target && o !== phone2);
  const widen = (pos, look, pow = 1) => { const k = Math.min(1.9, Math.max(1, 0.58 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect))) ** pow; return { pos: look.clone().add(pos.clone().sub(look).multiplyScalar(k)), look }; };
  const glove = clay(0x8fcbe8, { roughness: 0.45 });
  function makeTube(cap, needle) {
    const g = new THREE.Group(), base = needle ? 0.3 : 0;
    if (needle) {
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 8), mat(0xd4d7e0, { metalness: 0.9, roughness: 0.2 })); n.position.y = 0.13; g.add(n);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.1, 16), mat(0xffffff)); hub.position.y = 0.27; g.add(hub);
    }
    const gm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.52, 24, 1, true), gm); glass.position.y = base + 0.26; g.add(glass);
    const bg = new THREE.CylinderGeometry(0.07, 0.07, 0.46, 20); bg.translate(0, 0.23, 0);
    const blood = new THREE.Mesh(bg, mat(0x9e0f1c, { roughness: 0.25, clearcoat: 1 })); blood.position.y = base + 0.02; blood.scale.y = 0.001; g.add(blood);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.15, 24), mat(cap, { roughness: 0.4, clearcoat: 0.6 })); c.position.y = base + 0.58; g.add(c);
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.083, 0.22, 24, 1, true, -1.3, 2.6), mat(0xffffff, { roughness: 0.6 })); label.position.y = base + 0.26; label.visible = false; g.add(label);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.05, 24, 1, true, -1.3, 2.6), mat(C.lilac)); stripe.position.y = base + 0.34; stripe.visible = false; g.add(stripe);
    return { g, blood, label: [label, stripe] };
  }
  function walkLegs(ch, k, on) { const st = on ? Math.sin(k) * 0.5 : 0; ch.legs[0].hip.rotation.z = st; ch.legs[1].hip.rotation.z = -st; ch.legs.forEach((l) => (l.knee.rotation.z = 0)); return st; }

  /* ---------- the bedroom ---------- */
  const room = new THREE.Group(); room.visible = false; scene.add(room);
  const fl = rbox(10, 0.2, 7.2, 0.05, mat(0xeedfcb, { roughness: 0.75, clearcoat: 0.15 })); fl.position.set(RX, -0.1, 0); room.add(fl);
  for (let x = -4.5; x <= 4.6; x += 0.75) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 7.2), new THREE.MeshBasicMaterial({ color: 0xe0cdb5 })); l.rotation.x = -Math.PI / 2; l.position.set(RX + x, 0.002, 0); room.add(l); }
  const rug = rbox(3.4, 0.03, 2.2, 0.3, mat(0xd9cffd, { roughness: 0.95, clearcoat: 0 })); rug.position.set(RX + 0.9, 0.015, 0.6); room.add(rug);
  const wallM = mat(0xf8f5ff, { roughness: 0.95, clearcoat: 0 });
  const bw = rbox(10, 4.4, 0.2, 0.04, wallM); bw.position.set(RX, 2.2, -3.1); room.add(bw);
  const sw = rbox(0.2, 4.4, 7.2, 0.04, mat(0xf1ecff, { roughness: 0.95, clearcoat: 0 })); sw.position.set(RX - 5, 2.2, 0.4); room.add(sw);
  const skirt = rbox(10, 0.14, 0.06, 0.02, mat(0xffffff)); skirt.position.set(RX, 0.07, -2.98); room.add(skirt);
  const winTex = canvasTex(1024, 768, (x, w, h) => { x.scale(2, 2); w = 512; h = 384; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#cfe3ff"); g.addColorStop(1, "#f4eeff"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "#ffe7a3"; x.beginPath(); x.arc(380, 110, 46, 0, Math.PI * 2); x.fill(); x.fillStyle = "#bfe3d0"; [[60, 340, 95], [175, 360, 75], [440, 350, 85]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); }); });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.4), new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false })); win.position.set(RX - 1.7, 2.45, -2.99); room.add(win);
  [[0, 0.75, 2.1, 0.1], [0, -0.75, 2.1, 0.1], [-1.0, 0, 0.1, 1.6], [1.0, 0, 0.1, 1.6], [0, 0, 0.06, 1.5]].forEach(([dx, dy, w, h]) => { const f = rbox(w, h, 0.1, 0.02, mat(0xffffff)); f.position.set(RX - 1.7 + dx, 2.45 + dy, -2.95); room.add(f); });
  [-1, 1].forEach((sd) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.4, 20), mat(0xc9bcfd, { roughness: 0.9, clearcoat: 0, sheen: 0.6 })); c.scale.z = 0.35; c.position.set(RX - 1.7 + sd * 1.25, 2.1, -2.86); room.add(c); });
  const art = canvasTex(256, 320, (x, w, h) => { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.fillStyle = "#efe9ff"; x.fillRect(16, 16, w - 32, h - 32); x.fillStyle = "#9ed9bf"; x.beginPath(); x.arc(128, 200, 70, Math.PI, 0); x.fill(); x.fillStyle = "#c9bcfd"; x.beginPath(); x.arc(90, 120, 34, 0, Math.PI * 2); x.fill(); });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.88), new THREE.MeshBasicMaterial({ map: art })); pic.position.set(RX + 1.8, 2.5, -2.99); room.add(pic);
  const wood = mat(0xd8b48c, { roughness: 0.6, clearcoat: 0.3 });
  const bed = new THREE.Group();
  const bf = rbox(3.4, 0.26, 1.9, 0.06, wood); bf.position.y = 0.2; bed.add(bf);
  const hbd = rbox(0.18, 1.25, 1.95, 0.08, wood); hbd.position.set(-1.72, 0.7, 0); bed.add(hbd);
  const mt = rbox(3.3, 0.2, 1.82, 0.09, mat(0xffffff, { roughness: 0.85, clearcoat: 0 })); mt.position.y = 0.4; bed.add(mt);
  const blk = rbox(1.9, 0.08, 1.86, 0.05, mat(0x9d86f7, { roughness: 0.9, clearcoat: 0, sheen: 0.5 })); blk.position.set(0.7, 0.52, 0); bed.add(blk);
  const pil = rbox(0.55, 0.2, 1.2, 0.1, mat(0xfbfaff, { roughness: 0.85, clearcoat: 0 })); pil.position.set(-1.3, 0.6, 0); pil.rotation.z = 0.18; bed.add(pil);
  bed.position.set(RX - 0.6, 0, -1.95); room.add(shadow(bed));
  const ns = rbox(0.6, 0.6, 0.55, 0.06, wood); ns.position.set(RX - 2.75, 0.3, -2.5); room.add(shadow(ns));
  const lampB = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.32, 24), mat(0xfff3d6, { emissive: 0xffe6a8, emissiveIntensity: 0.5 })); lampB.position.set(RX - 2.75, 0.95, -2.5); room.add(lampB);
  const lampS = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 10), mat(0xffffff)); lampS.position.set(RX - 2.75, 0.68, -2.5); room.add(lampS);
  const glassW = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 18), new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.6, roughness: 0.05 })); glassW.position.set(RX - 2.55, 0.68, -2.35); room.add(glassW);
  const plant = new THREE.Group(); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.5, 24), mat(0xffffff)); pot.position.y = 0.25; plant.add(pot);
  [[0, 0.75, 0, 0.32], [0.18, 0.95, 0.05, 0.24], [-0.16, 0.92, -0.05, 0.22]].forEach(([x, y, z, r]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), mat(C.green, { roughness: 0.8 })); l.position.set(x, y, z); plant.add(l); });
  plant.position.set(RX + 3.9, 0, -2.4); room.add(shadow(plant));

  // the patient (same person who opened the door), sitting on the bed edge
  const pat = buildChibi({ shirt: 0x58c4a0, helmet: false, pants: 0x3b4a7a });
  pat.group.position.set(RX + 0.35, -0.2, -1.05); pat.group.rotation.y = -Math.PI / 2;
  pat.legs.forEach((l) => { l.hip.rotation.z = 1.5; l.knee.rotation.z = -1.45; });
  pat.arms[0].rotation.set(-0.12, 0, 0.1);
  const pArm = pat.arms[1]; pArm.rotation.set(0.2, 0.5, 1.25);
  room.add(pat.group);
  const tq = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.035, 10, 28), mat(C.lilac, { roughness: 0.5 })); tq.rotation.x = Math.PI / 2; tq.position.y = -0.1; pArm.add(tq);
  const plaster = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 10, 28), mat(0xf1d6b4, { roughness: 0.7 })); plaster.rotation.x = Math.PI / 2; plaster.position.y = -0.3; plaster.visible = false; pArm.add(plaster);
  room.updateMatrixWorld(true);
  const shW = pArm.getWorldPosition(new THREE.Vector3()), hdW = pArm.localToWorld(new THREE.Vector3(0, -0.52, 0));
  const armDir = hdW.clone().sub(shW).normalize();
  const upP = new THREE.Vector3(0, 1, 0).addScaledVector(armDir, -armDir.y).normalize();
  const I = pArm.localToWorld(new THREE.Vector3(0, -0.3, 0)).addScaledVector(upP, 0.085);          // skin over the inner elbow
  const OUT = armDir.clone().multiplyScalar(Math.cos(0.35)).addScaledVector(upP, Math.sin(0.35)).normalize();  // tube lies along the forearm, 20 degrees up
  const TS = 0.42;                                                                                     // real-world size next to the people

  // the phlebotomist indoors: no helmet, mask and gloves on
  const P2 = buildChibi({ helmet: false, backTex, frontTex, hair: 0x2b2033 });
  P2.arms.forEach((a) => (a.children[1].material = glove));
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.345, 40, 20, Math.PI - 0.95, 1.9, 1.62, 0.78), clay(0xbfe3f2, { roughness: 0.65, side: THREE.DoubleSide })); P2.headG.add(mask);
  room.add(P2.group);
  const G = I.clone().addScaledVector(OUT, 0.32 * TS + 0.08);
  const S0 = new THREE.Vector3(G.x + 0.62, 0, G.z - 0.18);          // the phlebotomist sits on a stool here
  const faceY = Math.atan2(-(G.z - S0.z), G.x - S0.x);
  const stool = new THREE.Group(); const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 28), mat(C.lilac, { roughness: 0.4, clearcoat: 0.6 })); seat.position.y = 0.42; stool.add(seat);
  [0, 1, 2].forEach((i) => { const a = (i / 3) * Math.PI * 2, l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), mat(0xffffff)); l.position.set(Math.cos(a) * 0.17, 0.21, Math.sin(a) * 0.17); stool.add(l); });
  stool.position.set(S0.x + 0.05, 0, S0.z); room.add(shadow(stool));
  const roomKit = sc.kit.clone(true); roomKit.scale.setScalar(0.6); roomKit.position.set(S0.x + 0.55, 0, S0.z - 0.55); roomKit.rotation.y = -0.4; room.add(roomKit);
  const kitLid = roomKit.children[1], lid0 = kitLid.position.clone();
  const kitTop = roomKit.position.clone().add(new THREE.Vector3(0, 0.62, 0));
  const T1 = makeTube(0x8f6fe8, true); room.add(T1.g); T1.g.visible = false; const hold = 0.32 * TS;

  /* ---------- the partner lab ---------- */
  const lab = new THREE.Group(); lab.visible = false; scene.add(lab);
  const lfl = rbox(17, 0.2, 7.2, 0.05, mat(0xeef0f6, { roughness: 0.7, clearcoat: 0.3 })); lfl.position.set(LX + 2.5, -0.1, 0); lab.add(lfl);
  for (let x = -5.5; x <= 10.5; x += 0.9) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.015, 7.2), new THREE.MeshBasicMaterial({ color: 0xdfe2ec })); l.rotation.x = -Math.PI / 2; l.position.set(LX + x, 0.002, 0); lab.add(l); }
  const lbw = rbox(17, 4.6, 0.2, 0.04, mat(0xf6f7fc, { roughness: 0.95, clearcoat: 0 })); lbw.position.set(LX + 2.5, 2.3, -3.1); lab.add(lbw);
  const signTex = canvasTex(2048, 440, (x, w, h) => { x.scale(2, 2); w = 1024; h = 220; rr(x, 0, 0, w, h, 40, "#7b5cf5"); logo(x, 40, 50, 120); txt(x, "medz partner lab", 190, 118, 800, 76, "#ffffff"); txt(x, "Sample testing", 192, 176, 600, 40, "#e6ddff"); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.73), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: false })); sign.position.set(LX - 0.4, 3.35, -2.99); lab.add(sign);
  const bench = new THREE.Group();
  const top = rbox(9.4, 0.12, 1.35, 0.04, mat(0xffffff, { roughness: 0.3, clearcoat: 0.8 })); top.position.y = 0.98; bench.add(top);
  const cab = rbox(9.3, 0.9, 1.25, 0.04, mat(0xe9e4ff, { roughness: 0.6 })); cab.position.y = 0.46; bench.add(cab);
  for (let x = -4; x <= 4; x += 1.6) { const hd = rbox(0.4, 0.05, 0.05, 0.02, mat(0xbfb3f5)); hd.position.set(x, 0.8, 0.64); bench.add(hd); }
  bench.position.set(LX + 0.6, 0, -2.3); lab.add(shadow(bench));
  const BT = 1.04;
  // analyzer
  const an = new THREE.Group();
  an.add(atP(rbox(1.9, 1.35, 1.1, 0.1, mat(0xffffff, { roughness: 0.35, clearcoat: 0.7 })), 0, 0.675, 0));
  const stripeA = rbox(1.92, 0.12, 1.12, 0.05, mat(C.lilac)); stripeA.position.y = 0.2; an.add(stripeA);
  const bay = rbox(1.0, 0.32, 0.08, 0.04, mat(0x2a2540)); bay.position.set(-0.3, 0.42, 0.53); an.add(bay);
  const anTex = canvasTex(1280, 800, (x) => x.scale(2, 2));
  const anScr = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.6), new THREE.MeshBasicMaterial({ map: anTex, toneMapped: false })); anScr.position.set(0.32, 0.98, 0.556); an.add(anScr);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshBasicMaterial({ color: 0x3ddc97 })); led.position.set(0.82, 0.45, 0.56); an.add(led);
  an.position.set(LX + 0.7, BT, -2.35); lab.add(shadow(an));
  let anState = "";
  function anDraw(state, prog = 0) {
    const key = state + Math.round(prog * 40); if (key === anState) return; anState = key;
    const { x } = anTex.userData, w = 640, h = 400;
    x.fillStyle = "#1b1530"; x.fillRect(0, 0, w, h); logo(x, 28, 24, 46); txt(x, "medz lab", 86, 58, 800, 30, "#ffffff");
    if (state === "idle") { txt(x, "Ready", 28, 160, 800, 54, "#c9bcfd"); txt(x, "Load the sample rack", 28, 210, 500, 28, "#9c95b8"); }
    if (state === "run") {
      txt(x, "Testing sample", 28, 140, 800, 44, "#ffffff"); txt(x, "Complete Blood Count  |  24 values", 28, 182, 500, 25, "#c9bcfd");
      rr(x, 28, 214, w - 56, 26, 13, "#3a3157"); rr(x, 28, 214, Math.max(26, (w - 56) * prog), 26, 13, "#7b5cf5");
      txt(x, Math.round(prog * 100) + "%", w - 28, 280, 800, 30, "#ffffff", "right");
      for (let i = 0; i < 12; i++) { const hh = 14 + ((i * 37) % 60); rr(x, 28 + i * 40, 380 - hh, 26, hh, 5, i < prog * 12 ? "#8fd6b4" : "#3a3157"); }
    }
    if (state === "done") { check(x, 74, 178, 42, "#0f9d6b"); txt(x, "Test complete", 134, 168, 800, 42, "#ffffff"); txt(x, "All values checked", 134, 208, 500, 26, "#c9bcfd"); rr(x, 28, 270, w - 56, 86, 43, "#7b5cf5"); txt(x, "Sending report to phone", w / 2, 324, 800, 30, "#ffffff", "center"); }
    anTex.needsUpdate = true;
  }
  anDraw("idle");
  // centrifuge, microscope, fridge-style cabinet
  const cf = new THREE.Group(); cf.add(atP(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.5, 40), mat(0xffffff, { roughness: 0.35, clearcoat: 0.7 })), 0, 0.25, 0));
  const cfLid = new THREE.Group(); const cfl = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 40), mat(C.lilac, { clearcoat: 1, roughness: 0.25 })); cfLid.add(cfl);
  const mark = rbox(0.5, 0.02, 0.07, 0.01, mat(0xffffff)); mark.position.y = 0.035; cfLid.add(mark); cfLid.position.y = 0.53; cf.add(cfLid);
  cf.position.set(LX + 2.75, BT, -2.35); lab.add(shadow(cf));
  const ms = new THREE.Group(), msW = mat(0xffffff, { roughness: 0.35, clearcoat: 0.7 }), msD = mat(0x2a2540, { roughness: 0.4 });
  ms.add(atP(rbox(0.55, 0.08, 0.6, 0.03, msW), 0, 0.04, 0));
  const armM = rbox(0.14, 0.8, 0.16, 0.05, msW); armM.position.set(0, 0.45, -0.2); armM.rotation.x = 0.2; ms.add(armM);
  const stg = rbox(0.4, 0.04, 0.35, 0.02, msD); stg.position.set(0, 0.36, 0.05); ms.add(stg);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 18), msD); head.position.set(0, 0.78, -0.02); head.rotation.x = -0.5; ms.add(head);
  const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.18, 12), msD); obj.position.set(0, 0.5, 0.05); ms.add(obj);
  ms.position.set(LX - 2.4, BT, -2.35); lab.add(shadow(ms));
  // rack of tubes
  const rack = new THREE.Group(); const rb = rbox(0.66, 0.1, 0.18, 0.03, mat(C.lilacSoft)); rb.position.y = 0.06; rack.add(rb);
  [0x8f6fe8, 0xe8b93a, 0x9b9aa6, 0x8f6fe8, 0xe8b93a].forEach((c, i) => { if (i === 0) return; const t = makeTube(c, false); t.blood.scale.y = 0.6 + (i % 2) * 0.2; t.blood.material = mat(i % 3 ? 0x9e0f1c : 0xd9b23a, { roughness: 0.25, clearcoat: 1 }); t.g.scale.setScalar(0.42); t.g.position.set(-0.24 + i * 0.12, 0.08, 0); rack.add(t.g); });
  lab.add(rack);
  const rack0 = new THREE.Vector3(LX - 0.9, BT, -2.05), rack1 = new THREE.Vector3(LX + 0.4, BT, -1.88), rack2 = new THREE.Vector3(LX + 0.4, BT + 0.25, -2.4);
  const labKit = sc.kit.clone(true); labKit.scale.setScalar(0.6); labKit.position.set(LX - 1.6, BT, -2.25); labKit.rotation.y = 0.3; lab.add(labKit);
  labKit.children[1].position.set(-0.35, 0.7, 0); labKit.children[1].rotation.z = 1.2;
  const T2 = makeTube(0x8f6fe8, false); T2.blood.scale.y = 0.85; T2.label.forEach((m) => (m.visible = true)); T2.g.scale.setScalar(0.42); lab.add(T2.g);
  // lab technician at the microscope, white coat
  const tech = buildChibi({ shirt: 0xfdfdff, helmet: false, coat: true, pants: 0x3b4a7a, hair: 0x4a2f22 });
  tech.arms.forEach((a) => (a.children[1].material = glove));
  tech.group.position.set(LX - 2.4, 0, -1.45); tech.group.rotation.y = Math.PI / 2;
  tech.arms.forEach((a, i) => a.rotation.set(0, 0, 0.9)); lab.add(tech.group);
  phone2.position.set(LX + 5.4, 2.2, 0); phone2.visible = false;
  // report "sent" pulses from the analyzer to the phone
  const pulseCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(LX + 1.0, BT + 1.0, -1.75), new THREE.Vector3(LX + 3.4, 4.6, -0.6), new THREE.Vector3(LX + 5.2, 2.6, 0.2));
  const pulses = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: 0x9b82ff, transparent: true })); lab.add(m); m.visible = false; return m; });

  // camera paths indoors
  const roomKeys = () => {
    const wideA = widen(V(RX + 1.2, 2.6, 6.2), V(RX + 0.4, 0.95, -1.3), 0.75);
    const wideB = widen(V(RX + 1.4, 2.2, 5.0), V(RX + 0.6, 0.95, -1.2), 0.8);
    const close = widen(I.clone().add(V(-0.45, 0.8, 1.9)), I.clone().add(V(0.05, 0.0, 0)), 0.7);
    return [{ p: B0, ...wideA }, { p: 0.6, ...wideB }, { p: 0.635, ...close }, { p: 0.69, ...close }, { p: 0.715, ...wideB }, { p: C0, ...wideB }];
  };
  const labKeys = () => {
    const wideL = widen(V(LX + 0.3, 2.8, 6.6), V(LX + 0.1, 1.45, -1.6), 0.85);
    const rackV = widen(V(LX - 0.4, 1.9, 2.4), V(LX - 0.5, 1.2, -2.1), 0.8);
    const anV = widen(V(LX + 1.0, 2.0, 2.4), V(LX + 0.9, 1.85, -2.2), 0.8);
    const midV = widen(V(LX + 2.6, 2.8, 6.4), V(LX + 2.9, 1.9, -1.0));
    const ph = framePhone(LX + 5.4, portrait ? 0.48 : 0.6, portrait ? 0.36 : 0.37, 0.5); ph.pos.y += 0.2; ph.look.y += 0.2;
    return [{ p: C0, ...wideL }, { p: 0.79, ...rackV }, { p: 0.83, ...anV }, { p: 0.885, ...anV }, { p: 0.91, ...midV }, { p: 0.945, ...ph }, { p: 1.0, ...ph }];
  };
  const fadeEl = document.createElement("div");
  fadeEl.style.cssText = "position:absolute;inset:0;background:#f7f4ff;opacity:0;pointer-events:none;z-index:1";
  host.appendChild(fadeEl);
  const bump = (P, a, b, c) => (P < b ? sm(a, b, P) : 1 - sm(b + 0.004, c, P));
  let curPhase = -1;
  const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), UPV = V(0, 1, 0);

  function aim(arm, target) {
    const lt = P2.group.worldToLocal(tmp.copy(target)), sz = arm.position.z;
    const fwd = lt.x, down = arm.position.y - lt.y;
    arm.rotation.set(Math.atan2(sz - lt.z, Math.hypot(fwd, down)), 0, Math.atan2(fwd, down));
  }
  function updRoom(P, t) {
    const b = Math.min(1, Math.max(0, (P - 0.565) / (0.735 - 0.565)));
    // phlebotomist walks in and sits on the stool by the bed
    const w = sm(0, 0.15, b), sit = sm(0.15, 0.2, b);
    const from = V(RX + 4.2, 0, 1.8);
    P2.group.position.lerpVectors(from, S0, w);
    P2.group.rotation.y = w < 0.98 ? Math.atan2(-(S0.z - from.z), S0.x - from.x) : faceY;
    walkLegs(P2, w * 30, w < 0.98);
    P2.group.position.y = (w < 0.98 ? Math.abs(Math.sin(w * 30)) * 0.03 : 0) - 0.33 * sit;
    if (sit > 0) P2.legs.forEach((l) => { l.hip.rotation.z = 1.5 * sit; l.knee.rotation.z = -1.45 * sit; });
    P2.group.updateMatrixWorld(true);
    // kit opens and closes
    const open = sm(0.16, 0.24, b) * (1 - sm(0.9, 0.97, b));
    kitLid.position.set(lid0.x - 0.35 * open, lid0.y + 0.1 * open, lid0.z); kitLid.rotation.z = 1.2 * open;
    // tourniquet above the elbow, then a plaster
    const tqk = sm(0.22, 0.28, b) * (1 - sm(0.64, 0.68, b)); tq.visible = tqk > 0.01; tq.scale.setScalar(Math.max(0.01, tqk));
    plaster.visible = b > 0.71;
    // needle and tube: from the kit, lies along the forearm, needle into the inner elbow, fills, out, labelled, back
    let pos = null; const fill = sm(0.47, 0.64, b);
    const hover = I.clone().addScaledVector(OUT, 0.22).addScaledVector(upP, 0.12), inV = I.clone().addScaledVector(OUT, -0.035);
    if (b > 0.3 && b < 0.92) {
      if (b < 0.4) pos = kitTop.clone().lerp(hover, sm(0.3, 0.4, b));
      else if (b < 0.47) pos = hover.clone().lerp(inV, sm(0.42, 0.47, b));
      else if (b < 0.66) pos = inV.clone();
      else if (b < 0.8) pos = inV.clone().lerp(hover, sm(0.66, 0.71, b));
      else pos = hover.clone().lerp(kitTop, sm(0.8, 0.9, b));
    }
    T1.g.visible = !!pos;
    if (pos) {
      T1.g.position.copy(pos); T1.g.quaternion.setFromUnitVectors(UPV, OUT);
      T1.g.scale.setScalar(TS * Math.max(0.001, Math.min(sm(0.3, 0.33, b), 1 - sm(0.88, 0.92, b))));
      T1.blood.scale.y = Math.max(0.001, fill * 0.85);
      T1.label.forEach((m) => (m.visible = b > 0.74));
    }
    // hands: right hand holds the tube, left hand steadies the patient's wrist
    if (sit > 0.98) {
      if (pos) aim(P2.arms[1], tmp2.copy(pos).addScaledVector(OUT, hold)); else P2.arms[1].rotation.set(0, 0, 0.5);
      if (b > 0.24 && b < 0.72) aim(P2.arms[0], hdW); else P2.arms[0].rotation.set(0, 0, 0.5);
    } else { P2.arms[1].rotation.set(0, 0, 0.1); P2.arms[0].rotation.set(0, 0, 0.1); }
    P2.headG.rotation.z = sit > 0.98 ? -0.3 : 0;
    // patient: breathes, looks at the phlebotomist, thumbs up at the end
    pat.torso.scale.y = 1 + Math.sin(t * 2) * 0.01;
    pat.headG.rotation.y = -0.35 * sm(0.1, 0.2, b);
    pat.arms[0].rotation.z = b > 0.92 ? 0.1 + sm(0.92, 0.97, b) * 1.9 : 0.1;
  }

  function updLab(P, t) {
    const c = Math.min(1, Math.max(0, (P - 0.765) / (0.885 - 0.765)));
    // patient's tube: kit -> rack slot 0
    const slot = rack.position.clone().add(V(-0.28 * 0.8 - 0.02, 0.08, 0));
    const a = sm(0.02, 0.22, c);
    rack.position.copy(rack0).lerp(rack1, sm(0.25, 0.4, c)).lerp(rack2, sm(0.4, 0.5, c));
    rack.visible = c < 0.5;
    const tubeFrom = labKit.position.clone().add(V(0, 0.55, 0));
    T2.g.position.copy(tubeFrom).lerp(rack0.clone().add(V(-0.24, 0.08, 0)), a);
    T2.g.position.y += Math.sin(a * Math.PI) * 0.45;
    if (c > 0.22) T2.g.position.copy(rack.position).add(V(-0.24, 0.08, 0));
    T2.g.visible = c < 0.5;
    // analyzer
    if (c < 0.5) anDraw("idle"); else if (c < 0.86) anDraw("run", sm(0.5, 0.85, c)); else anDraw("done");
    led.material.color.setHex(c > 0.5 && c < 0.86 ? (Math.sin(t * 10) > 0 ? 0xffc14d : 0x8a6d2e) : 0x3ddc97);
    cfLid.rotation.y = t * 14;
    // technician looks into the microscope, then checks the screen
    tech.headG.rotation.z = c < 0.6 ? -0.45 : -0.1; tech.group.rotation.y = c < 0.6 ? Math.PI / 2 : Math.PI / 2 - 0.5;
    // report pulses to the phone
    pulses.forEach((m, i) => { const k = (P - 0.895) / 0.04 - i * 0.12; m.visible = k > 0 && k < 1; if (m.visible) { pulseCurve.getPoint(k, m.position); m.material.opacity = Math.sin(k * Math.PI); } });
    // phone: list fills in, then the full report
    phone2.rotation.y = -0.15 * (1 - sm(0.92, 0.95, P));
    phone2.userData.set(P < 0.93 ? "report:0" : P < 0.975 ? "report:" + Math.min(4, Math.floor(sm(0.93, 0.972, P) * 5)) : "report");
  }

  /* ---------------- resize + loop ---------------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = camera.aspect < 0.9;
    camera.fov = portrait ? 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) * 0.9 / camera.aspect) * 180 / Math.PI : 40;
    camera.updateProjectionMatrix(); measure(); placeHero();
    // paint phone screens at the pixel size they reach on screen (sharp text, no mipmap blur)
    const scr = Math.max(portrait ? 0.48 : 0.6, slot.stacked ? slot.fracH : 0.66) * h * dpr * 0.934;
    const k = Math.min(1.6, Math.max(0.5, (scr * 1.1) / SH));
    phone1.userData.size(k); phone2.userData.size(k);
    if (REDUCE) draw(0, 0);
  }
  new ResizeObserver(resize).observe(host);

  let visible = true, running = false, t0 = performance.now(), last = t0, slow = 0;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(host);
  document.addEventListener("visibilitychange", kick);

  function draw(t, dt) {
    const P = Math.min(1, Math.max(0, ctl.p || 0));
    const p = Math.min(0.9, (P / A_END) * 0.9);
    const phase = P < B0 ? 0 : P < C0 ? 1 : 2;
    if (phase !== curPhase) { curPhase = phase; ext.forEach((o) => (o.visible = phase === 0)); room.visible = phase === 1; lab.visible = phase === 2; phone2.visible = phase === 2; }
    fadeEl.style.opacity = Math.max(bump(P, 0.535, B0, 0.578), bump(P, 0.731, C0, 0.772)).toFixed(3);
    if (phase === 1) { updRoom(P, t); interp(roomKeys(), P, camPos, camLook); }
    else if (phase === 2) { updLab(P, t); interp(labKeys(), P, camPos, camLook); }
    else {
    // phone screens follow the story
    phone1.userData.set(p < 0.12 ? "book" : p < 0.22 ? "finding" : "accepted");
    phone1.rotation.y = Math.sin(t * 0.6) * 0.06 * (1 - sm(0.05, 0.12, p)) - 0.12 * (1 - sm(0, 0.09, p));
    phone1.position.y = 2.0 + Math.sin(t * 1.2) * 0.04;
    const hk = 1 - sm(0.01, 0.07, p);
    hero.visible = hk > 0.001 && !slot.stacked;
    if (hero.visible) {
      const e = Math.max(0.001, hk);
      chipA.scale.setScalar(e * chipA.userData.s); chipB.scale.setScalar(e * chipB.userData.s);
      chipA.position.y = chipA.userData.y + Math.sin(t * 1.4) * 0.06; chipB.position.y = chipB.userData.y + Math.sin(t * 1.4 + 2) * 0.06;
      chipA.rotation.set(0.05, 0.22 + Math.sin(t * 0.8) * 0.05, -0.04); chipB.rotation.set(0.05, -0.18 + Math.sin(t * 0.8 + 1) * 0.05, 0.03);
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
    }
    camera.position.copy(camPos); camera.lookAt(camLook);
    sun.position.set(camLook.x - 6, 14, 10); sun.target.position.copy(camLook);
    renderer.render(scene, camera);
    if (!host.classList.contains("is-ready")) host.classList.add("is-ready");
  }
  function loop() {
    if (!visible || document.hidden) { running = false; return; }
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000), raw = now - last; last = now;
    if (raw > 30) { if (++slow > 60) { slow = 0; if (renderer.shadowMap.enabled) renderer.shadowMap.enabled = false; else if (dpr > 2) { dpr = 2; renderer.setPixelRatio(dpr); resize(); } else if (dpr > 1.5) { dpr = 1.5; renderer.setPixelRatio(dpr); resize(); } } } else if (slow > 0) slow--;
    draw((now - t0) / 1000, dt);
    requestAnimationFrame(loop);
  }
  function kick() { if (REDUCE) { draw(0, 0); return; } if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  if (REDUCE) addEventListener("scroll", () => requestAnimationFrame(() => draw(0, 0)), { passive: true });
  resize(); kick();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  addEventListener("orientationchange", () => setTimeout(resize, 250));
}
