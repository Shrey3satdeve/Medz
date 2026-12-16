import * as THREE from "../assets/vendor/three.module.min.js";
import { RoomEnvironment } from "../assets/vendor/RoomEnvironment.js";

const W = 1200, H = 900;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;

/* ---------- helpers ---------- */
function tex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d"); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const font = (wt, px) => `${wt} ${px}px "Helvetica Neue", Arial, sans-serif`;
function text(x, s, X, Y, wt, px, col, align = "left") { x.font = font(wt, px); x.fillStyle = col; x.textAlign = align; x.fillText(s, X, Y); }
const std = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.35, ...o });
function lathe(profile, seg = 72) { return new THREE.LatheGeometry(profile.map(([a, b]) => new THREE.Vector2(a, b)), seg); }
function roundedProfile(R, Hh, neckR, neckH, shoulder = 0.35) {
  const p = [[0, 0]];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push([R - 0.08 + Math.sin(a) * 0.08, 0.08 - Math.cos(a) * 0.08]); }
  p.push([R, Hh]);
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; p.push([neckR + (R - neckR) * Math.cos(a), Hh + Math.sin(a) * shoulder]); }
  p.push([neckR, Hh + shoulder + neckH]); p.push([0, Hh + shoulder + neckH]);
  return p;
}
function bottleLabel({ band, brand, l1, l2, size, dark }) {
  return tex(1600, 700, (x, w, h) => {
    x.fillStyle = dark ? "#1f1b3a" : "#fbfbfd"; x.fillRect(0, 0, w, h);
    x.fillStyle = band; x.fillRect(0, 0, w, 120); x.fillRect(0, h - 70, w, 70);
    const ink = dark ? "#ffffff" : "#1f1b3a";
    text(x, brand, w / 2, 300, 800, 150, ink, "center");
    text(x, l1, w / 2, 400, 600, 62, dark ? "#d8d3ff" : "#3a3560", "center");
    if (l2) text(x, l2, w / 2, 475, 400, 50, dark ? "#b9b2e6" : "#5b577a", "center");
    text(x, size, w / 2, 590, 700, 64, ink, "center");
  });
}
function stage(build, { cam = [0, 1.6, 9.5], look = [0, 1.25, 0], fov = 28 } = {}) {
  const scene = new THREE.Scene(); scene.environment = env;
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.camera.left = -5; key.shadow.camera.right = 5; key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd9d2ff, 0.8); fill.position.set(5, 3, 4); scene.add(fill);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.18 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const g = build(); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); scene.add(g);
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 100); camera.position.set(...cam); camera.lookAt(...look);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
}

/* ---------- products ---------- */
function blister({ name, sub, ink, round }) {
  const g = new THREE.Group();
  const foilTex = tex(1400, 660, (x, w, h) => {
    x.fillStyle = "#dfe2ea"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) text(x, name, 30 + i * 330 - (j % 2) * 160, 60 + j * 140, 700, 34, "rgba(40,40,80,.18)");
    x.fillStyle = ink; x.fillRect(0, h - 90, w, 90);
    text(x, `${name}  ${sub}`, 40, h - 30, 700, 46, "#ffffff");
  });
  const foil = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.7, 0.04), [
    std({ color: 0xcfd3dc, metalness: 0.9, roughness: 0.3 }), std({ color: 0xcfd3dc, metalness: 0.9, roughness: 0.3 }),
    std({ color: 0xcfd3dc, metalness: 0.9, roughness: 0.3 }), std({ color: 0xcfd3dc, metalness: 0.9, roughness: 0.3 }),
    std({ map: foilTex, metalness: 0.75, roughness: 0.32 }), std({ color: 0xc3c7d2, metalness: 0.9, roughness: 0.25 }),
  ]);
  g.add(foil);
  const tabMat = std({ color: 0xffffff, roughness: 0.75 });
  const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.32, depthWrite: false });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const x = -1.36 + c * 0.68, y = 0.5 - r * 0.42 + 0.05;
    const tab = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), tabMat);
    round ? tab.scale.set(0.17, 0.17, 0.08) : tab.scale.set(0.25, 0.13, 0.08);
    tab.position.set(x, y, 0.08); g.add(tab);
    const bub = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), bubMat);
    round ? bub.scale.set(0.21, 0.21, 0.13) : bub.scale.set(0.3, 0.17, 0.13);
    bub.position.set(x, y, 0.03); g.add(bub);
  }
  // second strip lying behind for depth
  const back = foil.clone(); back.position.set(0.5, -0.86, -0.7); back.rotation.set(-Math.PI / 2 + 0.05, 0, 0.18); g.add(back);
  foil.position.y = 0; g.position.y = 1.05; g.rotation.set(-0.12, -0.35, 0.03);
  return g;
}
function bottle({ bodyCol, capCol, R = 0.9, Hh = 2.1, label, amber, cup }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(lathe(roundedProfile(R, Hh, R * 0.45, 0.22)),
    amber ? new THREE.MeshPhysicalMaterial({ color: bodyCol, roughness: 0.08, clearcoat: 1, transmission: 0, transparent: true, opacity: 0.92 }) : std({ color: bodyCol, roughness: 0.28, clearcoat: 0.6 }));
  g.add(body);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.006, R * 1.006, Hh * 0.62, 96, 1, true, -Math.PI * 0.62, Math.PI * 1.24), std({ map: label, roughness: 0.5 }));
  lab.position.y = Hh * 0.48; g.add(lab);
  const capH = 0.55, capR = R * 0.55;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(capR, capR, capH, 64), std({ color: capCol, roughness: 0.45 }));
  cap.position.y = Hh + 0.35 + 0.22 + capH / 2 - 0.05; g.add(cap);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, capH * 0.86, 0.03), std({ color: capCol, roughness: 0.5 })); rib.position.set(Math.cos(a) * capR, cap.position.y, Math.sin(a) * capR); g.add(rib); }
  if (cup) {
    const cupM = new THREE.Mesh(lathe([[0, 0], [capR * 1.05, 0], [capR * 1.3, 0.75], [capR * 1.25, 0.75], [capR * 1.0, 0.04], [0, 0.04]], 64),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
    cupM.position.y = cap.position.y - capH / 2 - 0.02; g.add(cupM);
  }
  g.rotation.y = -0.25;
  return g;
}
function softgels(g) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xc77a1a, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.9, emissive: 0x3a1a00 });
  [[1.35, 0.17, 0.9, 0.4], [1.9, 0.17, 0.5, -0.6]].forEach(([x, y, z, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); s.scale.set(0.34, 0.17, 0.17); s.position.set(x, y, z); s.rotation.y = r; g.add(s); });
}
function sachet() {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(2.3, 3.2, 0.36, 40, 40, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 1.15, y = pos.getY(i) / 1.6;
    const b = (1 - Math.pow(Math.abs(x), 6)) * (1 - Math.pow(Math.abs(y), 6));
    pos.setZ(i, pos.getZ(i) * Math.max(0.05, b));
  }
  geo.computeVertexNormals();
  const label = tex(800, 1100, (x, w, h) => {
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#2f5bd3"; x.fillRect(0, 0, w, 210);
    x.fillStyle = "#e8f0ff"; x.beginPath(); x.arc(w / 2, 720, 190, 0, Math.PI * 2); x.fill();
    text(x, "ELECTRAL", w / 2, 400, 800, 118, "#1f2a6b", "center");
    text(x, "Oral Rehydration Salts IP", w / 2, 480, 600, 44, "#2f5bd3", "center");
    text(x, "WHO formula", w / 2, 540, 400, 38, "#5b577a", "center");
    x.strokeStyle = "#2f5bd3"; x.lineWidth = 10; x.strokeRect(w / 2 - 70, 640, 140, 170);
    x.fillStyle = "rgba(47,91,211,.35)"; x.fillRect(w / 2 - 65, 720, 130, 85);
    text(x, "21.8 g", w / 2, 980, 800, 70, "#1f2a6b", "center");
    text(x, "Makes 1 litre", w / 2, 1045, 500, 36, "#5b577a", "center");
  });
  const film = std({ color: 0xffffff, roughness: 0.28, clearcoat: 0.8 });
  const front = std({ map: label, roughness: 0.3, clearcoat: 0.8 });
  const m = new THREE.Mesh(geo, [film, film, film, film, front, film]);
  g.add(m);
  [1.6, -1.6].forEach((y) => { const crimp = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.03, 40, 1, 1), std({ color: 0xe9edf7, roughness: 0.5 })); crimp.position.y = y; g.add(crimp); });
  g.position.y = 1.75; g.rotation.set(-0.08, -0.32, 0.06);
  return g;
}
function lotion() {
  const g = new THREE.Group();
  const R = 0.95, Hh = 2.7;
  const body = new THREE.Mesh(lathe(roundedProfile(R, Hh, 0.38, 0.12, 0.42)), std({ color: 0xffffff, roughness: 0.32, clearcoat: 0.5 }));
  body.scale.z = 0.52; g.add(body);
  const label = tex(1000, 1300, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    text(x, "CETAPHIL", w / 2, 300, 800, 120, "#1d3c8f", "center");
    x.fillStyle = "#1d3c8f"; x.fillRect(w / 2 - 260, 345, 520, 6);
    text(x, "Moisturising", w / 2, 480, 600, 80, "#1f1b3a", "center");
    text(x, "Lotion", w / 2, 570, 600, 80, "#1f1b3a", "center");
    text(x, "Dry, sensitive skin", w / 2, 680, 400, 52, "#4a4670", "center");
    text(x, "Fragrance free", w / 2, 750, 400, 46, "#77739a", "center");
    text(x, "250 ml", w / 2, 1100, 700, 64, "#1f1b3a", "center");
  });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.004, R * 1.004, Hh * 0.8, 96, 1, true, -Math.PI * 0.42, Math.PI * 0.84), std({ map: label, transparent: true, roughness: 0.4 }));
  face.scale.z = 0.52; face.position.y = Hh * 0.5; g.add(face);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.62, 64), std({ color: 0xf4f5f8, roughness: 0.4 }));
  cap.scale.z = 0.75; cap.position.y = Hh + 0.42 + 0.12 + 0.3; g.add(cap);
  g.rotation.y = -0.3;
  return g;
}
function thermometer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 3.1, 12, 48), std({ color: 0xffffff, roughness: 0.35, clearcoat: 0.6 }));
  body.scale.z = 0.55; body.rotation.z = Math.PI / 2; g.add(body);
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.335, 0.9, 12, 48), std({ color: 0x3a54d8, roughness: 0.4, clearcoat: 0.6 }));
  grip.scale.z = 0.57; grip.rotation.z = Math.PI / 2; grip.position.x = 1.05; g.add(grip);
  const lcdTex = tex(600, 220, (x, w, h) => { x.fillStyle = "#b9c3b5"; x.fillRect(0, 0, w, h); text(x, "98.6", 380, 168, 700, 150, "#1f2620", "right"); text(x, "°F", 470, 168, 600, 80, "#1f2620", "center"); });
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.38), std({ map: lcdTex, roughness: 0.15, clearcoat: 1 }));
  lcd.position.set(-0.05, 0, 0.181); g.add(lcd);
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 32), std({ color: 0x6c58d4, roughness: 0.4 }));
  btn.rotation.x = Math.PI / 2; btn.position.set(0.85, 0, 0.18); g.add(btn);
  const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 8, 24), std({ color: 0xd9dde6, metalness: 1, roughness: 0.18 }));
  tip.rotation.z = Math.PI / 2; tip.position.x = -2.05; g.add(tip);
  const brand = tex(700, 120, (x, w, h) => { x.clearRect(0, 0, w, h); text(x, "Dr Morepen  MT-111", w / 2, 82, 700, 60, "#1f1b3a", "center"); });
  const bl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.2), std({ map: brand, transparent: true }));
  bl.position.set(-1.25, 0, 0.176); g.add(bl);
  g.position.set(0, 0.36, 0); g.rotation.set(-1.05, 0.0, 0.32);
  // retail card behind
  const cardTex = tex(900, 1200, (x, w, h) => {
    x.fillStyle = "#eef0ff"; x.fillRect(0, 0, w, h); x.fillStyle = "#3a54d8"; x.fillRect(0, 0, w, 260);
    text(x, "Digital", w / 2, 130, 800, 90, "#fff", "center"); text(x, "Thermometer", w / 2, 220, 800, 90, "#fff", "center");
    text(x, "Beep alert  |  Memory", w / 2, 1050, 500, 46, "#3a3560", "center"); text(x, "°C / °F", w / 2, 1120, 700, 50, "#1f1b3a", "center");
  });
  const card = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.9, 0.08), [std({ color: 0xdcdde8 }), std({ color: 0xdcdde8 }), std({ color: 0xdcdde8 }), std({ color: 0xdcdde8 }), std({ map: cardTex, roughness: 0.45 }), std({ color: 0xdcdde8 })]);
  card.position.set(0.9, 1.45, -1.4); card.rotation.set(-0.06, -0.3, 0); const wrap = new THREE.Group(); wrap.add(card, g);
  return wrap;
}

const SHOTS = {
  "m-dolo650": () => stage(() => blister({ name: "DOLO-650", sub: "Paracetamol Tablets IP 650 mg", ink: "#2f5bd3" }), { cam: [0, 2.6, 8.5], look: [0, 0.8, 0] }),
  "m-shelcal": () => stage(() => blister({ name: "SHELCAL 500", sub: "Calcium + Vitamin D3 Tablets", ink: "#0f8a6a", round: true }), { cam: [0, 2.6, 8.5], look: [0, 0.8, 0] }),
  "m-electral": () => stage(sachet, { cam: [0, 2.0, 9.5], look: [0, 1.6, 0] }),
  "m-betadine": () => stage(() => bottle({ bodyCol: 0x4a1a0c, capCol: 0x2b2b30, amber: true, label: bottleLabel({ band: "#7a1f2b", brand: "BETADINE", l1: "10% w/v Povidone-Iodine", l2: "Solution IP  |  For external use", size: "100 ml" }) }), { cam: [0, 2.0, 9.2], look: [0, 1.5, 0] }),
  "m-benadryl": () => stage(() => bottle({ bodyCol: 0x7a3a0e, capCol: 0xf3f3f6, amber: true, cup: true, label: bottleLabel({ band: "#c8323f", brand: "BENADRYL", l1: "Cough Formula", l2: "Syrup", size: "150 ml" }) }), { cam: [0, 2.2, 9.6], look: [0, 1.6, 0] }),
  "m-revital": () => stage(() => { const g = bottle({ bodyCol: 0xfafafa, capCol: 0xf5f5f7, R: 0.85, Hh: 1.9, label: bottleLabel({ band: "#d4572a", brand: "REVITAL H", l1: "Multivitamin with Ginseng", l2: "Calcium + Zinc", size: "30 capsules" }) }); softgels(g); return g; }, { cam: [0.4, 2.0, 9.2], look: [0.4, 1.3, 0] }),
  "m-cetaphil": () => stage(lotion, { cam: [0, 2.1, 9.8], look: [0, 1.75, 0] }),
  "m-thermo": () => stage(thermometer, { cam: [0, 3.2, 7.8], look: [0.2, 0.9, 0] }),
};

window.__shots = {};
for (const [id, fn] of Object.entries(SHOTS)) window.__shots[id] = fn();
window.__done = true;
document.title = "done";
