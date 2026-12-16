/* Medz 3D hero scenes (three.js r170, vendored).
   <div data-scene="home|pharma|lab|pet|auth"></div> gets a WebGL canvas with
   glossy capsules, tablets, molecules, test tubes or a paw, that float, react
   to the pointer (objects drift away from the cursor) and to scroll.
   Pauses when off-screen or the tab is hidden. Honours reduced motion. */
import * as THREE from "../vendor/three.module.min.js";
import { RoomEnvironment } from "../vendor/RoomEnvironment.js";

const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
const C = { lilac: 0xc3b7f1, lilacDeep: 0x8c78ee, blue: 0x3a54d8, ink: 0x221d4d, white: 0xf5f3ff, mint: 0x7fd8b4, amber: 0xffc56b };

/* ---------- materials ---------- */
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({
  color, roughness: 0.24, metalness: 0.02, clearcoat: 1, clearcoatRoughness: 0.08,
  sheen: 0.35, sheenColor: new THREE.Color(0xffffff), ...o,
});
const M = {
  lilac: gloss(C.lilac),
  lilacDeep: gloss(C.lilacDeep),
  blue: gloss(C.blue, { roughness: 0.18 }),
  white: gloss(C.white, { roughness: 0.32 }),
  ink: gloss(C.ink, { roughness: 0.3 }),
  mint: gloss(C.mint),
  amber: gloss(C.amber),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xe9e5ff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
};

/* ---------- geometry builders ---------- */
function halfCapsuleGeo(r, h) {
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI / 2;
    pts.push(new THREE.Vector2(Math.sin(a) * r, -h - Math.cos(a) * r));
  }
  pts.push(new THREE.Vector2(r, 0));
  return new THREE.LatheGeometry(pts, 56);
}
const capMat = new THREE.MeshBasicMaterial({ color: 0xece7ff });
function capsule(matA, matB, r = 0.5, h = 0.6) {
  const g = new THREE.Group();
  const geo = halfCapsuleGeo(r, h);
  const capGeo = new THREE.CircleGeometry(r * 0.97, 48);
  const half = (mat) => {
    const hg = new THREE.Group();
    hg.add(new THREE.Mesh(geo, mat));
    const cap = new THREE.Mesh(capGeo, capMat); // glowing inside, seen when the capsule opens
    cap.rotation.x = -Math.PI / 2;
    hg.add(cap);
    return hg;
  };
  const a = half(matA);
  const b = half(matB); b.rotation.z = Math.PI;
  const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 1.004, r * 0.03, 10, 64), M.white);
  seam.rotation.x = Math.PI / 2;
  g.add(a, b, seam);
  g.userData.halves = { a, b, seam };
  return g;
}
function tablet(mat, R = 0.6, t = 0.24) {
  const e = t / 2, pts = [new THREE.Vector2(0, -t / 2)];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (i / 14) * Math.PI;
    pts.push(new THREE.Vector2(R - e + Math.cos(a) * e, Math.sin(a) * e));
  }
  pts.push(new THREE.Vector2(0, t / 2));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 56), mat));
  const score = new THREE.Mesh(new THREE.BoxGeometry(R * 1.5, 0.012, 0.05), M.ink);
  score.position.y = t / 2 + 0.002;
  g.add(score);
  return g;
}
function molecule(matAtom, matBond, n = 5, spread = 0.9) {
  const g = new THREE.Group();
  const atoms = [new THREE.Vector3(0, 0, 0)];
  for (let i = 1; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(spread);
    atoms.push(v);
  }
  atoms.forEach((p, i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(i ? 0.2 : 0.3, 32, 24), i % 2 ? matAtom : M.white);
    s.position.copy(p); g.add(s);
    if (i) {
      const len = p.length();
      const bond = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 12), matBond);
      bond.position.copy(p).multiplyScalar(0.5);
      bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize());
      g.add(bond);
    }
  });
  return g;
}
function testTube(liquid, h = 2.4, r = 0.32) {
  const g = new THREE.Group();
  const prof = (rr, top) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * rr, -Math.cos(a) * rr)); }
    pts.push(new THREE.Vector2(rr, top));
    return pts;
  };
  const glass = new THREE.Mesh(new THREE.LatheGeometry([...prof(r, h), new THREE.Vector2(r * 1.18, h + 0.04)], 48), M.glass);
  const fluid = new THREE.Mesh(new THREE.LatheGeometry([...prof(r * 0.84, h * 0.46), new THREE.Vector2(0, h * 0.46)], 40),
    gloss(liquid, { emissive: new THREE.Color(liquid).multiplyScalar(0.25), roughness: 0.15 }));
  g.add(glass, fluid);
  g.children.forEach((m) => (m.position.y = -h / 2));
  return g;
}
function paw(mat) {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), mat);
  pad.scale.set(1.15, 0.9, 0.5); pad.position.y = -0.35; g.add(pad);
  [[-0.78, 0.42], [-0.28, 0.82], [0.28, 0.82], [0.78, 0.42]].forEach(([x, y]) => {
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), mat);
    toe.scale.set(0.9, 1.1, 0.55); toe.position.set(x, y, 0); g.add(toe);
  });
  return g;
}
function bone(mat) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.5, 24), mat);
  shaft.rotation.z = Math.PI / 2; g.add(shaft);
  [[-0.78, 0.16], [-0.78, -0.16], [0.78, 0.16], [0.78, -0.16]].forEach(([x, y]) => {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 20), mat); k.position.set(x, y, 0); g.add(k);
  });
  return g;
}
function dotTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.4, "rgba(255,255,255,.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/* ---------- compositions ---------- */
// Each entry: [object, position, scale, spin speed, float amplitude]
function compose(variant) {
  if (variant === "blood") return { list: [], ring: false, burst: [] };
  const L = [];
  const add = (o, p, s = 1, spin = 0.3, amp = 0.15, rot = [0, 0, 0]) => { o.rotation.set(...rot); L.push({ o, p: new THREE.Vector3(...p), s, spin, amp }); };
  let ring = null;
  if (variant === "lab") {
    add(testTube(C.lilacDeep), [-0.9, 0.1, 0.4], 1.05, 0.18, 0.12, [0, 0, 0.32]);
    add(testTube(C.blue), [0.35, 0.35, -0.2], 1.15, 0.15, 0.12, [0, 0, -0.08]);
    add(testTube(C.mint), [1.5, -0.1, 0.3], 0.95, 0.2, 0.14, [0, 0, -0.42]);
    add(molecule(M.lilacDeep, M.white, 6), [-2.3, -1.6, 0.6], 0.9, 0.35, 0.2);
    add(molecule(M.blue, M.lilac, 5), [2.6, 1.8, -0.5], 0.8, 0.4, 0.2);
    add(capsule(M.lilac, M.blue, 0.3, 0.35), [2.4, -2.0, 0.8], 1, 0.6, 0.2, [0.3, 0, 1]);
    add(tablet(M.white, 0.42), [-2.4, 1.9, -0.4], 1, 0.5, 0.2, [1.1, 0.3, 0]);
  } else if (variant === "pet") {
    add(paw(M.lilac), [0, 0.2, 0], 1.25, 0.2, 0.14, [0.15, -0.3, 0]);
    add(bone(M.white), [-2.2, -1.5, 0.6], 1, 0.4, 0.2, [0.4, 0.2, 0.5]);
    add(bone(M.blue), [2.3, 1.7, -0.6], 0.85, 0.35, 0.2, [0.2, 0.5, -0.6]);
    add(capsule(M.amber, M.white, 0.3, 0.35), [2.5, -1.6, 0.5], 1, 0.5, 0.18, [0.2, 0, 0.9]);
    add(tablet(M.lilacDeep, 0.45), [-2.5, 1.8, -0.3], 1, 0.45, 0.2, [1, 0.2, 0]);
    add(molecule(M.mint, M.white, 4, 0.7), [0.2, -2.4, 0.9], 0.7, 0.4, 0.15);
  } else {
    // home / pharma / auth: the Medz capsule
    add(capsule(M.lilac, M.blue, 0.85, 1.05), [0, 0, 0], 1, 0.25, 0.12, [0.2, 0, -0.62]);
    add(capsule(M.white, M.blue, 0.32, 0.38), [-1.9, 2.35, 0.4], 1, 0.6, 0.22, [0.5, 0.2, 0.9]);
    add(capsule(M.lilacDeep, M.white, 0.28, 0.34), [2.5, -2.0, 0.9], 1, 0.7, 0.2, [0.1, 0.4, -1.2]);
    add(capsule(M.blue, M.lilac, 0.24, 0.3), [2.7, 2.1, -0.8], 1, 0.55, 0.2, [0.9, 0.1, 0.4]);
    add(tablet(M.white, 0.5), [-2.1, -1.9, 0.7], 1, 0.5, 0.2, [1.15, 0.4, 0.2]);
    add(tablet(M.lilac, 0.4), [0.9, 2.7, 0.2], 1, 0.45, 0.18, [0.6, 0.2, 0.5]);
    add(molecule(M.blue, M.white, 5, 0.75), [0.5, -2.9, -0.6], 0.75, 0.35, 0.18);
    if (variant !== "pharma") add(tablet(M.blue, 0.32), [3.4, 0.1, -1.2], 1, 0.5, 0.2, [0.5, 0.3, 1.2]);
    ring = true;
  }
  // things that pour out of the big capsule when it opens on scroll (home only)
  const burst = [];
  if (variant === "home") {
    const mk = [() => tablet(M.white, 0.3), () => capsule(M.lilac, M.white, 0.16, 0.2), () => new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), M.blue),
      () => tablet(M.lilac, 0.26), () => capsule(M.blue, M.white, 0.15, 0.18), () => new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), M.white),
      () => tablet(M.blue, 0.24), () => capsule(M.white, M.lilacDeep, 0.15, 0.2), () => new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), M.lilacDeep)];
    mk.forEach((f, i) => {
      const o = f();
      const a = (i / mk.length) * Math.PI * 2;
      burst.push({ o, dir: new THREE.Vector3(Math.cos(a) * 1.25, Math.sin(a) * 0.85, (i % 3 - 1) * 0.5), d: 2.2 + (i % 3) * 0.7, spin: 0.8 + (i % 4) * 0.3 });
    });
  }
  return { list: L, ring, burst };
}


/* ---------- lab tests: blood tube → red cells → DNA helix (scroll-driven) ---------- */
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function tubeLabelTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const x = c.getContext("2d");
  x.fillStyle = "#fbfaff"; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = "#c3b7f1"; x.fillRect(0, 0, 1024, 92);
  x.fillStyle = "#221d4d"; x.font = "700 54px sans-serif"; x.fillText("MEDZ LAB", 40, 66);
  x.font = "600 44px sans-serif"; x.fillText("CBC  EDTA K2", 40, 170);
  x.font = "400 34px sans-serif"; x.fillStyle = "#4a4670";
  x.fillText("Sample ID  MZ-24-10571", 40, 228); x.fillText("Collected  07:42  Home", 40, 276);
  let bx = 40; // barcode
  while (bx < 760) { const w = 3 + Math.floor(Math.random() * 9); if (Math.random() > 0.35) { x.fillStyle = "#221d4d"; x.fillRect(bx, 320, w, 140); } bx += w + 3; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rbcGeometry(R) {
  const pts = [];
  const th = (r) => 0.5 * Math.sqrt(Math.max(0, 1 - r * r)) * (0.21 + 2.0 * r * r - 1.12 * r ** 4);
  for (let i = 0; i <= 24; i++) { const r = i / 24; pts.push(new THREE.Vector2(r * R, th(r) * R + 0.002)); }
  for (let i = 24; i >= 0; i--) { const r = i / 24; pts.push(new THREE.Vector2(r * R, -th(r) * R - 0.002)); }
  const g = new THREE.LatheGeometry(pts.reverse(), 40);
  g.computeVertexNormals();
  return g;
}
function bloodScene(root, small, fillTo = 0.32) {
  const H = 3.0, R = 0.56;
  const tube = new THREE.Group();
  // glass
  const prof = [];
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI / 2; prof.push(new THREE.Vector2(Math.sin(a) * R, -Math.cos(a) * R)); }
  prof.push(new THREE.Vector2(R, H));
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xcfc4ff, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), glassMat);
  tube.add(glass);
  // blood (unit height, scaled by fill)
  const bProf = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; bProf.push(new THREE.Vector2(Math.sin(a) * R * 0.92, -Math.cos(a) * R * 0.92)); }
  bProf.push(new THREE.Vector2(R * 0.92, 1)); bProf.push(new THREE.Vector2(0, 1));
  const bloodMat = new THREE.MeshPhysicalMaterial({ color: 0x6e0718, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.25, sheenColor: new THREE.Color(0xff4d6d), emissive: new THREE.Color(0x1c0005) });
  const blood = new THREE.Mesh(new THREE.LatheGeometry(bProf, 48), bloodMat);
  tube.add(blood);
  // label (front 200°)
  const label = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.012, R * 1.012, H * 0.62, 64, 1, true, -Math.PI * 0.55, Math.PI * 1.1),
    new THREE.MeshStandardMaterial({ map: tubeLabelTexture(), roughness: 0.55, side: THREE.DoubleSide }));
  label.position.y = H * 0.42;
  tube.add(label);
  // lavender EDTA cap with grip ridges
  const capMat = gloss(0xb9a7f6, { roughness: 0.35, clearcoat: 0.6 });
  const cap = new THREE.Group();
  const capBody = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.2, R * 1.2, 0.78, 48), capMat); cap.add(capBody);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.05, R * 1.2, 0.16, 48), capMat); capTop.position.y = 0.47; cap.add(capTop);
  for (let i = 0; i < 28; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.06), capMat);
    const a = (i / 28) * Math.PI * 2; rib.position.set(Math.cos(a) * R * 1.21, 0, Math.sin(a) * R * 1.21); rib.rotation.y = -a; cap.add(rib);
  }
  cap.position.y = H + 0.3;
  tube.add(cap);
  tube.position.y = -H / 2 + 0.1;
  const tubeHolder = new THREE.Group(); tubeHolder.add(tube); tubeHolder.rotation.z = 0.16;
  root.add(tubeHolder);

  // red cells (instanced) + a few white cells
  const N = small ? 70 : 150;
  const cells = new THREE.InstancedMesh(rbcGeometry(0.3), gloss(0xc22a42, { roughness: 0.3, sheen: 0.8, sheenColor: new THREE.Color(0xff8fa3), clearcoat: 0.5 }), N);
  cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const helixGroup = new THREE.Group(); helixGroup.rotation.order = "ZXY"; root.add(helixGroup);
  helixGroup.add(cells);
  const info = [];
  for (let i = 0; i < N; i++) {
    const strand = i % 2, k = Math.floor(i / 2), n = Math.ceil(N / 2), u = k / n;
    const ang = u * Math.PI * 5 + strand * Math.PI;
    info.push({
      cloud: new THREE.Vector3((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 7.5, -4 + Math.random() * 6),
      helix: new THREE.Vector3((u - 0.5) * 10, Math.sin(ang) * 1.15, Math.cos(ang) * 1.15),
      speed: 0.25 + Math.random() * 0.5, rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, 0), spin: 0.3 + Math.random() * 0.8, s: 0.75 + Math.random() * 0.45,
    });
  }
  const whites = [];
  const wMat = gloss(0xe9e4ff, { roughness: 0.6, clearcoat: 0.2 });
  for (let i = 0; i < 5; i++) {
    const g = new THREE.IcosahedronGeometry(0.42, 3);
    const pos = g.attributes.position; // bumpy surface
    for (let v = 0; v < pos.count; v++) { const p = new THREE.Vector3().fromBufferAttribute(pos, v); p.multiplyScalar(1 + (Math.sin(p.x * 9) * Math.cos(p.y * 8) * 0.06)); pos.setXYZ(v, p.x, p.y, p.z); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wMat); m.userData.base = new THREE.Vector3((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 6, -3 + Math.random() * 3);
    m.scale.setScalar(0.0001); root.add(m); whites.push(m);
  }
  // helix rungs
  const rungs = [];
  const rungMat = new THREE.MeshBasicMaterial({ color: 0x7b5cf5, transparent: true, opacity: 0 });
  for (let k = 0; k < 22; k++) {
    const u = k / 22, ang = u * Math.PI * 5;
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 8), rungMat);
    r.position.set((u - 0.5) * 10, 0, 0);
    r.rotation.x = Math.PI / 2 - ang;
    helixGroup.add(r); rungs.push(r);
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), e = new THREE.Euler();
  return {
    center: (p) => sm(0.22, 0.45, p),
    update(t, dt, p, still) {
      const intro = still ? 1 : sm(0.3, 2.4, t);
      const fill = Math.max(fillTo * intro, sm(0.02, 0.3, p) * 0.98 + 0.02);
      blood.scale.y = Math.max(0.001, fill * (H - 0.05));
      blood.visible = fill > 0.005;
      // gentle slosh
      blood.rotation.z = still ? 0 : Math.sin(t * 1.6) * 0.02 * (1 - sm(0.3, 0.5, p));
      const zoom = sm(0.3, 0.56, p);
      tubeHolder.position.set(zoom * 1.2, -zoom * zoom * 9, zoom * 3.5);
      tubeHolder.rotation.x = zoom * 0.5;
      tubeHolder.rotation.z = 0.16 - zoom * 0.9;
      tubeHolder.rotation.y = (still ? 0 : t * 0.35) * (1 - zoom);
      tubeHolder.visible = zoom < 0.98;
      const appear = sm(0.36, 0.56, p);
      const toHelix = sm(0.64, 0.9, p);
      for (let i = 0; i < N; i++) {
        const c = info[i];
        let fx = c.cloud.x + (still ? 0 : t * c.speed);
        fx = ((fx + 7.5) % 15 + 15) % 15 - 7.5;
        const fy = c.cloud.y + (still ? 0 : Math.sin(t * 0.7 + i) * 0.25);
        pv.set(fx + (c.helix.x - fx) * toHelix, fy + (c.helix.y - fy) * toHelix, c.cloud.z + (c.helix.z - c.cloud.z) * toHelix);
        e.set(c.rot.x + t * c.spin * (1 - toHelix * 0.7), c.rot.y + t * c.spin * 0.6, 0);
        q.setFromEuler(e);
        const s = Math.max(0.0001, appear * c.s * (1 - toHelix * 0.25));
        sc.set(s, s, s);
        m4.compose(pv, q, sc);
        cells.setMatrixAt(i, m4);
      }
      cells.instanceMatrix.needsUpdate = true;
      helixGroup.rotation.x = toHelix * (still ? 0 : t * 0.5);
      helixGroup.rotation.z = root.userData.portrait ? toHelix * Math.PI / 2 : 0;
      helixGroup.scale.setScalar(root.userData.portrait ? 1 + toHelix * 0.25 : 1);
      whites.forEach((w, i) => {
        const k = appear * (1 - toHelix);
        w.scale.setScalar(Math.max(0.0001, k));
        w.position.set(((w.userData.base.x + t * 0.18 + 6) % 12 + 12) % 12 - 6, w.userData.base.y + Math.sin(t * 0.5 + i) * 0.3, w.userData.base.z);
        w.rotation.y = t * 0.3;
      });
      rungMat.opacity = sm(0.82, 0.95, p) * 0.75;
      rungs.forEach((r) => { r.visible = rungMat.opacity > 0.01; });
    },
  };
}

/* ---------- scene ---------- */
function init(host) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) { return; }
  const small = matchMedia("(max-width: 760px)").matches;
  const lowEnd = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  let dpr = Math.min(devicePixelRatio, small || lowEnd ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const variant = host.dataset.scene || "home";
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);

  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 8); scene.add(key);
  const rimA = new THREE.PointLight(0x9a86ff, 40, 30); rimA.position.set(-5, -2, 4); scene.add(rimA);
  const rimB = new THREE.PointLight(0x4f6bff, 36, 30); rimB.position.set(6, -3, 2); scene.add(rimB);

  const stage = new THREE.Group(); scene.add(stage);
  const root = new THREE.Group(); stage.add(root);
  const { list, ring, burst } = compose(variant);
  const custom = variant === "blood" ? bloodScene(root, small, host.dataset.fill ? +host.dataset.fill : 0.32) : null;
  const ctl = (window.medzScene = window.medzScene || { p: 0 });
  burst.forEach((b) => { b.o.scale.setScalar(0.0001); root.add(b.o); });
  list.forEach((it, i) => {
    it.o.position.copy(it.p);
    it.o.scale.setScalar(0.0001);
    it.phase = i * 1.7;
    it.delay = 0.15 + i * 0.09;
    it.push = new THREE.Vector3();
    it.base = it.o.rotation.clone();
    root.add(it.o);
  });

  // orbit ring + satellite
  let orbit = null, sat = null;
  if (ring) {
    orbit = new THREE.Group();
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.01, 12, 220),
      new THREE.MeshBasicMaterial({ color: 0x9a86f5, transparent: true, opacity: 0.55 }));
    const torus2 = new THREE.Mesh(new THREE.TorusGeometry(3.35, 0.006, 12, 220),
      new THREE.MeshBasicMaterial({ color: 0x7b5cf5, transparent: true, opacity: 0.3 }));
    sat = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), new THREE.MeshBasicMaterial({ color: 0x7b5cf5 }));
    orbit.add(torus, torus2, sat);
    orbit.rotation.set(1.18, 0.28, 0);
    orbit.scale.setScalar(0.0001);
    root.add(orbit);
  }

  // particle field
  const N = small || lowEnd ? 180 : 420;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(3 + Math.random() * 6);
    pos.set([v.x * 1.6, v.y, v.z - 2], i * 3);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.06, map: dotTexture(), color: 0x9a86f5, transparent: true, opacity: 0.45, depthWrite: false }));
  stage.add(dust);
  if (host.dataset.nodust !== undefined) dust.visible = false;

  /* layout: keep objects in the right part on wide screens, centred and higher on narrow ones */
  let halfW = 1, halfH = 1;
  const base = { x: 0, y: 0, s: 1 };
  const setBase = (x, y, sc) => { base.x = x; base.y = y; base.s = sc; stage.position.set(x, y, 0); stage.scale.setScalar(sc); };
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
    root.userData.portrait = camera.aspect < 0.85;
    const sc = variant === "blood" ? Math.min(1.05, camera.aspect * 1.25) : Math.min(1, camera.aspect * 0.8);
    setBase(0, variant === "blood" ? 0 : 0.05, sc);
    if (REDUCE) render(performance.now() / 1000, 0, true);
  }
  new ResizeObserver(resize).observe(host);

  /* pointer: world-space cursor on z=0 plane */
  const ptr = { x: 0, y: 0, nx: 0, ny: 0, inside: false };
  const cursorW = new THREE.Vector3();
  window.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    ptr.inside = e.clientY >= r.top && e.clientY <= r.bottom;
    ptr.nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
  }, { passive: true });

  /* visibility */
  let visible = true, running = false;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }, { threshold: 0 }).observe(host);
  document.addEventListener("visibilitychange", kick);

  const easeOutBack = (x) => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const t0 = performance.now() / 1000;
  const startAt = () => (window.__medzIntro ? window.__medzIntro : 0);
  window.medzKick = () => kick();
  let last = performance.now() / 1000;

  function render(now, dt, still) {
    const t = now - t0 - startAt();
    // pointer smoothing
    ptr.x += (ptr.nx - ptr.x) * 0.06; ptr.y += (ptr.ny - ptr.y) * 0.06;
    const home = variant === "home";
    let scrollP = 0, e = 0;
    const storyP = host.dataset.story !== undefined ? Math.min(1, Math.max(0, ctl.p || 0)) : 0;
    if (home || custom) {
      const p = storyP;
      e = custom ? custom.center(p) : p * p * (3 - 2 * p); // smoothstep
      stage.position.set(base.x + (0 - base.x) * e, base.y + (0.1 - base.y) * e, 0);
      stage.scale.setScalar(base.s * (1 + e * 0.22));
    } else {
      const rect = host.getBoundingClientRect();
      scrollP = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
    }
    const calm = 1 - e * 0.6;
    root.rotation.y = (ptr.x * 0.38 + (still ? 0 : Math.sin(t * 0.15) * 0.08)) * calm;
    root.rotation.x = (-ptr.y * 0.22) * calm + scrollP * 0.6;
    root.position.y = scrollP * 2.2;

    // cursor in root space for the repel effect
    cursorW.set(ptr.x * halfW, ptr.y * halfH, 0);
    stage.worldToLocal(cursorW);

    list.forEach((it, i) => {
      const k = still ? 1 : Math.min(1, Math.max(0, (t - it.delay) / 0.9));
      it.o.scale.setScalar(it.s * (still ? 1 : easeOutBack(k)) * (1 - scrollP * 0.15));
      // repel
      if (ptr.inside && !still) {
        const d = it.p.distanceTo(cursorW);
        if (d < 2.1) {
          const f = (2.1 - d) / 2.1;
          it.push.lerp(it.p.clone().sub(cursorW).setZ(0).normalize().multiplyScalar(f * 0.9), 0.08);
        } else it.push.multiplyScalar(0.93);
      } else it.push.multiplyScalar(0.93);
      const spread = i === 0 ? 1 : 1 + e * 0.9;
      it.o.position.set(
        it.p.x * spread + it.push.x,
        it.p.y * spread + it.push.y + (still ? 0 : Math.sin(t * 0.9 + it.phase) * it.amp),
        it.p.z
      );
      if (!still) {
        it.o.rotation.y += it.spin * dt;
        it.o.rotation.x = it.base.x + Math.sin(t * 0.5 + it.phase) * 0.12 + it.push.y * 0.4;
        it.o.rotation.z = it.base.z + it.push.x * -0.3;
      }
      if (i === 0 && home && it.o.userData.halves) {
        // big capsule swings flat across the screen and opens: damp its own spin so the split faces the camera
        const spinY = ((it.o.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const wrapped = spinY > Math.PI ? spinY - Math.PI * 2 : spinY;
        it.o.rotation.y = wrapped * (1 - e);
        it.o.rotation.x = it.base.x * (1 - e) + Math.sin(t * 0.5) * 0.06 * (1 - e) + 0.18 * e;
        it.o.rotation.z = it.base.z + (-Math.PI / 2 - it.base.z) * e + it.push.x * -0.3 * (1 - e);
        const h = it.o.userData.halves, sep = e * 1.35;
        h.a.position.y = -sep; h.seam.position.y = -sep; h.b.position.y = sep;
      }
    });
    if (custom) custom.update(t, dt, storyP, still);
    if (burst.length) {
      const main = list[0].o;
      burst.forEach((b, i) => {
        const k = Math.min(1, Math.max(0, (e - 0.12 - i * 0.025) / 0.6));
        const kk = k * k * (3 - 2 * k);
        b.o.visible = kk > 0.001;
        b.o.scale.setScalar(Math.max(0.0001, kk * 1.7));
        b.o.position.set(main.position.x + b.dir.x * b.d * kk, main.position.y + b.dir.y * b.d * kk + Math.sin(t + i) * 0.08 * kk, b.dir.z * kk);
        b.o.rotation.x += b.spin * dt; b.o.rotation.y += b.spin * 0.7 * dt;
      });
    }
    if (orbit) {
      const k = still ? 1 : Math.min(1, Math.max(0, (t - 0.5) / 1.1));
      orbit.scale.setScalar(easeOutBack(k) * (1 + e * 0.45));
      orbit.children[0].material.opacity = 0.55 * (1 - e * 0.7);
      orbit.children[1].material.opacity = 0.35 * (1 - e * 0.7);
      orbit.rotation.z = t * 0.12;
      const a = t * 0.9;
      sat.position.set(Math.cos(a) * 2.7, Math.sin(a) * 2.7, 0);
    }
    dust.rotation.y = t * 0.02 + ptr.x * 0.1;
    dust.rotation.x = ptr.y * 0.06;
    renderer.render(scene, camera);
    if (!host.classList.contains("is-ready")) host.classList.add("is-ready");
  }

  let slow = 0, frames = 0;
  function loop() {
    if (!visible || document.hidden) { running = false; return; }
    const now = performance.now() / 1000;
    const raw = now - last;
    const dt = Math.min(0.05, raw); last = now;
    // adaptive quality: if frames keep running long, drop resolution once, then particles
    if (++frames > 20 && raw > 0.028) { if (++slow > 45) { slow = 0; if (dpr > 1) { dpr = 1; renderer.setPixelRatio(1); resize(); } else dust.visible = false; } }
    else if (slow > 0) slow--;
    render(now, dt, false);
    requestAnimationFrame(loop);
  }
  function kick() {
    if (REDUCE) return;
    if (!running && visible && !document.hidden) { running = true; last = performance.now() / 1000; requestAnimationFrame(loop); }
  }
  resize();
  if (REDUCE) render(performance.now() / 1000, 0, true); else kick();
}

document.querySelectorAll("[data-scene]").forEach((h) => {
  try { init(h); } catch (e) { console.warn("Medz scene unavailable:", e); }
});
