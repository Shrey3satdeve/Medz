/* Medz clay kit (three.js r170).
   Soft, toy-like 3D pieces shared by the home journey, the organ art on test
   cards and the live organ on test pages:
   - buildScooter(): chunky lilac scooter with the Medz sample-kit box
   - buildChibi():   big-helmet phlebotomist (or a customer without helmet)
   - buildOrgan():   heart, liver, kidneys, thyroid, lungs, blood, sugar, bone,
                     shield, urine cup, and a package cluster */
import * as THREE from "../vendor/three.module.min.js";
import { RoundedBoxGeometry } from "../vendor/RoundedBoxGeometry.js";

export const COL = {
  lilac: 0x8a6cff, lilacDeep: 0x6343e6, lilacSoft: 0xc9bcfd, lilacPale: 0xece6ff,
  white: 0xfdfcff, ink: 0x1b1530, dark: 0x1f1d26, skin: 0xf7c49b, purple: 0x6a3cf0, purpleDeep: 0x4f27c9, orange: 0x3f1fb0, red: 0xe8424f, rose: 0xf06a80,
};

export const clay = (color, o = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.12, sheenColor: new THREE.Color(0xffffff), ...o });
export const rbox = (w, h, d, r, m, seg = 5) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), m);
const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), m); s.scale.set(sx, sy, sz); return s; };
const cap = (r, l, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 10, 24), m);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export const shadowed = (o) => { o.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };

/* ------------------------------------------------------------------ scooter */
export function buildScooter({ boxTex } = {}) {
  const g = new THREE.Group();
  const body = clay(COL.purple, { roughness: 0.3, clearcoat: 0.9, sheen: 0 });
  const bodyDeep = clay(COL.purpleDeep, { roughness: 0.35, clearcoat: 0.8, sheen: 0 });
  const black = clay(COL.dark, { roughness: 0.6, clearcoat: 0.2 });
  const white = clay(COL.white, { roughness: 0.3, clearcoat: 0.8 });
  const wheels = [];
  [-0.72, 0.78].forEach((x) => {
    const w = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.15, 20, 40), black);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 32), clay(0x3a3844, { roughness: 0.45 })); rim.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 20), clay(0x55525f)); hub.rotation.x = Math.PI / 2;
    w.add(tyre, rim, hub); w.position.set(x, 0.42, 0); g.add(w); wheels.push(w);
  });
  // rear body: a fat rounded pod over the back wheel
  g.add(at(ball(0.5, body, 1.45, 0.78, 0.86), -0.55, 0.86, 0));
  g.add(at(ball(0.2, white, 0.5, 0.5, 0.5), -1.22, 0.9, 0));              // tail lamp housing
  g.add(at(ball(0.09, new THREE.MeshBasicMaterial({ color: 0xff6b7d })), -1.27, 0.92, 0));
  // floorboard
  g.add(at(rbox(0.86, 0.2, 0.62, 0.09, body), 0.1, 0.66, 0));
  // front shield (leg guard) and fender
  const shield = rbox(0.34, 1.0, 0.62, 0.16, body); shield.position.set(0.6, 1.02, 0); shield.rotation.z = -0.22; g.add(shield);
  const fender = ball(0.4, body, 1.05, 0.62, 0.74); fender.position.set(0.8, 0.74, 0); g.add(fender);
  [0.33, -0.33].forEach((z) => g.add(at(ball(0.065, white), 0.66, 1.2, z)));   // little side lights
  // steering head, handlebar, mirrors, headlamp
  const neck = cap(0.11, 0.42, bodyDeep); neck.position.set(0.74, 1.62, 0); neck.rotation.z = -0.22; g.add(neck);
  const head = rbox(0.38, 0.26, 0.56, 0.12, body); head.position.set(0.82, 1.86, 0); g.add(head);
  const lamp = ball(0.15, new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xfff3c8, emissiveIntensity: 0.6, clearcoat: 1, roughness: 0.1 }), 0.6, 1, 1); lamp.position.set(1.0, 1.85, 0); g.add(lamp);
  const bar = cap(0.045, 0.78, black); bar.rotation.x = Math.PI / 2; bar.position.set(0.8, 1.98, 0); g.add(bar);
  [0.42, -0.42].forEach((z) => { const grip = cap(0.07, 0.12, black); grip.rotation.x = Math.PI / 2; grip.position.set(0.8, 1.98, z); g.add(grip);
    const stalk = cap(0.02, 0.24, black); stalk.position.set(0.76, 2.13, z * 0.85); g.add(stalk);
    g.add(at(ball(0.08, black, 0.6, 1, 1.2), 0.76, 2.28, z * 0.85)); });
  // seat
  g.add(at(rbox(0.8, 0.16, 0.5, 0.08, black), -0.42, 1.3, 0));
  // rack + sample kit box (Medz)
  g.add(at(rbox(0.7, 0.06, 0.58, 0.03, black), -0.98, 1.4, 0));
  const kit = new THREE.Group();
  const orange = clay(COL.orange, { roughness: 0.35, clearcoat: 0.7, sheen: 0 });
  const side = boxTex ? new THREE.MeshPhysicalMaterial({ map: boxTex, roughness: 0.35, clearcoat: 0.7 }) : orange;
  const mats = [orange, side, orange, orange, side, side]; // +x, -x(back), +y, -y, +z, -z
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.64, 0.74, 5, 0.1), mats); box.position.y = 0.32; kit.add(box);
  const lid = rbox(0.84, 0.14, 0.8, 0.07, orange); lid.position.y = 0.68; kit.add(lid);
  kit.add(at(rbox(0.16, 0.24, 0.05, 0.03, clay(0xc9b8ff, { roughness: 0.4 })), 0.4, 0.58, 0.0).rotateY(Math.PI / 2));   // latch
  kit.position.set(-0.98, 1.43, 0); g.add(kit);
  shadowed(g);
  return { group: g, wheels, kit };
}

/* ------------------------------------------------------------------- chibi */
export function buildChibi({ shirtTex, backTex, frontTex, shirt = COL.purple, helmet = true, straps = helmet, coat = false, hair = 0x2b2033, pants = COL.dark } = {}) {
  const g = new THREE.Group();
  const shirtM = shirtTex ? new THREE.MeshPhysicalMaterial({ map: shirtTex, roughness: 0.5, clearcoat: 0.3 }) : clay(shirt, { roughness: 0.55 });
  const sleeveM = clay(shirt, { roughness: 0.55 });
  const skin = clay(COL.skin, { roughness: 0.5, clearcoat: 0.3 });
  const black = clay(COL.dark, { roughness: 0.55 });
  const pantsM = clay(pants, { roughness: 0.6 });
  // torso: a chunky rounded jacket; flat back and front take the Medz print without stretching
  const plain = clay(shirt, { roughness: 0.5, sheen: 0 });
  const print = (t) => (t ? new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.5, clearcoat: 0.25 }) : plain);
  const torso = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.64, 0.7, 6, 0.2), [print(frontTex), print(backTex), plain, plain, plain, plain]);
  torso.position.y = 1.08; g.add(torso);
  const shade = new THREE.Color(shirt).multiplyScalar(0.82);
  const hem = rbox(0.6, 0.1, 0.74, 0.05, clay(straps ? 0x4f27c9 : shade, { roughness: 0.55 })); hem.position.y = 0.79; g.add(hem);       // jacket hem
  if (coat) { const flap = rbox(0.6, 0.4, 0.74, 0.08, plain); flap.position.y = 0.58; g.add(flap);
    [0.36, -0.36].forEach((z) => g.add(at(rbox(0.04, 0.12, 0.14, 0.02, clay(0xd9dce6)), 0.3, 0.98, z * 0.6))); }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 12, 32), straps ? black : clay(shade, { roughness: 0.55 })); collar.rotation.x = Math.PI / 2; collar.position.y = 1.4; g.add(collar);
  // black vest straps over the shoulders, down the chest, with a chest clip
  if (straps) [0.17, -0.17].forEach((z) => {
    g.add(at(rbox(0.05, 0.5, 0.1, 0.02, black), 0.29, 1.12, z));
    g.add(at(rbox(0.5, 0.05, 0.1, 0.02, black), 0.03, 1.41, z));
    g.add(at(rbox(0.05, 0.42, 0.1, 0.02, black), -0.29, 1.16, z * 1.35));
  });
  if (straps) { g.add(at(rbox(0.05, 0.06, 0.38, 0.02, black), 0.3, 1.16, 0)); g.add(at(rbox(0.06, 0.09, 0.12, 0.02, clay(0x9a94b0)), 0.32, 1.16, 0)); }
  // head + helmet
  const headG = new THREE.Group(); headG.position.y = 1.78; g.add(headG);
  const face = ball(0.33, skin); headG.add(face);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1b1530 });
  [0.11, -0.11].forEach((z) => { const e = cap(0.035, 0.05, eyeM); e.position.set(0.31, 0.02, z); headG.add(e); });
  if (helmet) {
    const hm = clay(COL.purple, { roughness: 0.28, clearcoat: 1, sheen: 0 });
    // shell with a face opening toward +x
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32, Math.PI * 1.2, Math.PI * 1.6), hm); headG.add(shell);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 16, 48), black); rim.rotation.y = Math.PI / 2; rim.position.x = 0.25; rim.scale.set(1, 1.05, 1); headG.add(rim);
    [0.39, -0.39].forEach((z) => { const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 28), black); ear.rotation.x = Math.PI / 2; ear.position.set(-0.02, -0.04, z); headG.add(ear); });
  } else {
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.35, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.55), clay(hair, { roughness: 0.7, clearcoat: 0.1 }));
    h.rotation.z = 0.35; h.position.x = -0.04; headG.add(h);
  }
  // arms (pivot at shoulder)
  const arms = [0.36, -0.36].map((z) => {
    const a = new THREE.Group(); a.position.set(0, 1.3, z);
    const up = cap(0.1, 0.36, sleeveM); up.position.y = -0.25; a.add(up);
    const hand = ball(0.105, skin); hand.position.y = -0.52; a.add(hand);
    g.add(a); return a;
  });
  // legs (hip -> knee): chunky pants, shoes with white soles and laces
  const legs = [0.16, -0.16].map((z) => {
    const hip = new THREE.Group(); hip.position.set(0, 0.8, z);
    const thigh = cap(0.145, 0.2, pantsM); thigh.position.y = -0.15; hip.add(thigh);
    const knee = new THREE.Group(); knee.position.y = -0.33; hip.add(knee);
    knee.add(at(ball(0.14, pantsM), 0, 0, 0));
    const shin = cap(0.135, 0.18, pantsM); shin.position.y = -0.15; knee.add(shin);
    const shoe = rbox(0.36, 0.17, 0.25, 0.08, black); shoe.position.set(0.07, -0.37, 0); knee.add(shoe);
    const sole = rbox(0.38, 0.06, 0.27, 0.025, clay(COL.white)); sole.position.set(0.07, -0.45, 0); knee.add(sole);
    [0, 1, 2].forEach((i) => knee.add(at(rbox(0.025, 0.02, 0.13, 0.008, clay(COL.white)), 0.04 + i * 0.06, -0.28 + i * 0.0, 0)));
    g.add(hip); return { hip, knee };
  });
  shadowed(g);
  return { group: g, torso, headG, arms, legs };
}

/* ------------------------------------------------------------------- organs
   Medical-illustration style: anatomical shapes from displaced spheres, tissue
   colour variation, glossy wet surface, tapered vessels. */
const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function hash3(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t, H = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  return L(L(L(H(0, 0, 0), H(1, 0, 0), u), L(H(0, 1, 0), H(1, 1, 0), u), v), L(L(H(0, 0, 1), H(1, 0, 1), u), L(H(0, 1, 1), H(1, 1, 1), u), v), w);
}
function fbm(x, y, z, oct = 3) { let a = 0.5, f = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f); n += a; f *= 2.03; a *= 0.5; } return s / n; }
function weld(geo) {
  const pos = geo.attributes.position, map = new Map(), out = [], remap = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    if (!map.has(k)) { map.set(k, out.length / 3); out.push(pos.getX(i), pos.getY(i), pos.getZ(i)); }
    remap[i] = map.get(k);
  }
  const src = geo.index ? geo.index.array : Array.from({ length: pos.count }, (_, i) => i), idx = [];
  for (let i = 0; i < src.length; i += 3) { const a = remap[src[i]], b = remap[src[i + 1]], c = remap[src[i + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.setIndex(idx); return g;
}
const tissue = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0xffffff, roughness: o.rough ?? 0.42, clearcoat: o.coat ?? 0.75, clearcoatRoughness: 0.26, sheen: o.sheenAmt ?? 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color(o.sheen ?? 0xff9a9a) });
const wet = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.36, clearcoat: o.coat ?? 0.8, clearcoatRoughness: 0.22, sheen: 0.35, sheenColor: new THREE.Color(o.sheen ?? 0xffffff), ...(o.extra || {}) });
/* displaced sphere: fn(d, o) sets o.p (position) and o.s (darkening) for unit direction d */
function blob(fn, o = {}) {
  const g = weld(new THREE.SphereGeometry(1, o.ws || 120, o.hs || 90));
  const pos = g.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  const base = new THREE.Color(o.color ?? 0xa02030), d = new THREE.Vector3(), out = { p: new THREE.Vector3(), s: 0 };
  const sd = o.seed || 1.7, mf = o.microFreq || 9, ma = o.micro ?? 0.012, mot = o.mottle ?? 0.16;
  for (let i = 0; i < n; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    out.s = 0; out.p.copy(d); fn(d, out);
    const m = fbm(d.x * mf + sd, d.y * mf - sd, d.z * mf, 3) - 0.5;
    out.p.addScaledVector(d, m * ma * 2);
    pos.setXYZ(i, out.p.x, out.p.y, out.p.z);
    const mm = fbm(d.x * 3.3 + sd * 3, d.y * 3.3, d.z * 3.3 - sd, 3) - 0.5;
    const k = Math.max(0.22, 1 - out.s + mm * mot * 2 + m * 0.18);
    col[i * 3] = base.r * k; col[i * 3 + 1] = base.g * k; col[i * 3 + 2] = base.b * k;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, tissue(o));
}
const ell = (rx, ry, rz, extra) => (d, o) => { o.p.set(d.x * rx, d.y * ry, d.z * rz); if (extra) extra(d, o); };
const placed = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); return m; };
/* point on a shape's surface in direction (x, y, z) */
function surf(fn, x, y, z, lift = 1.012) { const d = new THREE.Vector3(x, y, z).normalize(), o = { p: d.clone(), s: 0 }; fn(d, o); return o.p.multiplyScalar(lift).toArray(); }
/* tapered vessel along points, radius r0 -> r1 */
function vessel(pts, r0, r1, color, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const segs = o.segs || 64, rad = o.rad || 18;
  const g = new THREE.TubeGeometry(curve, segs, 1, rad, false);
  const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    curve.getPointAt(i / segs, c); const r = r0 + (r1 - r0) * (i / segs);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
  }
  const m = o.mat || wet(color, o); const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, m));
  const e0 = new THREE.Mesh(new THREE.SphereGeometry(r0, 20, 14), m); e0.position.copy(curve.getPointAt(0));
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(r1, 20, 14), m); e1.position.copy(curve.getPointAt(1));
  grp.add(e0, e1); return grp;
}
const ART = 0xb0222b, VEIN = 0x4656b0, FAT = 0xe6c97e, CART = 0xeadfd8;
/* red blood cell: biconcave disc */
function rbcGeo(R = 0.42) {
  const pts = [], N = 40, z = (r) => R * Math.sqrt(Math.max(0, 1 - r * r)) * (0.13 + 0.9 * r * r - 0.62 * r ** 4);
  for (let i = 0; i <= N; i++) { const r = i / N; pts.push(new THREE.Vector2(Math.max(1e-4, r * R), z(r))); }
  for (let i = N - 1; i >= 0; i--) { const r = i / N; pts.push(new THREE.Vector2(Math.max(1e-4, r * R), -z(r))); }
  return new THREE.LatheGeometry(pts, 72);
}
const rbcMat = () => new THREE.MeshPhysicalMaterial({ color: 0xb3141f, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.8, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xff5a5a) });
function rbcs(list, m = rbcMat(), g = rbcGeo()) { const grp = new THREE.Group(); list.forEach(([x, y, z, rx, ry, s = 1]) => { const c = new THREE.Mesh(g, m); placed(c, x, y, z, rx, ry, 0); c.scale.setScalar(s); grp.add(c); }); return grp; }
function wbc(r = 0.5, color = 0xe4dcf0) { return blob(ell(r, r, r), { color, micro: 0.05 * r * 2, microFreq: 13, mottle: 0.08, sheen: 0xffffff, sheenAmt: 0.7, rough: 0.5, coat: 0.4 }); }
function platelet(s = 0.12, seed = 1) { const m = blob(ell(s, s * 0.45, s * 0.85), { color: 0xd49ac0, micro: 0.02, microFreq: 6, seed, ws: 40, hs: 30, sheen: 0xffd6ee }); return m; }
function cartRings(x, y0, y1, r, step, grp) { for (let y = y0; y <= y1; y += step) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 12, 40), wet(0xf3e9e4, { rough: 0.5 })); t.rotation.x = Math.PI / 2; t.position.set(x, y, 0); grp.add(t); } }

const heartFn = (d, o) => {
  const { x, y, z } = d;
  const taper = 1 - 0.5 * Math.pow(Math.max(0, -y), 1.7);
  let px = x * 0.92 * taper, py = y * 1.12, pz = z * 0.8 * taper;
  if (y < 0) px += 0.17 * y * y;
  const up = sstep(0.55, 0.95, y); px *= 1 - 0.2 * up; pz *= 1 - 0.2 * up;
  o.p.set(px, py, pz);
  o.p.addScaledVector(d, 0.08 * Math.exp(-((x + 0.2) ** 2 + (y + 0.05) ** 2 + (z - 0.62) ** 2) / 0.2));
  const gl = x - (0.3 + 0.1 * y), g1 = Math.exp((-gl * gl) / 0.006) * sstep(0.1, 0.5, z) * (1 - sstep(0.5, 0.7, y));
  const g2 = Math.exp(-((y - 0.6) ** 2) / 0.004);
  o.p.addScaledVector(d, -0.045 * g1 - 0.05 * g2);
  o.s = 0.35 * g1 + 0.3 * g2;
};
const liverFn = (d, o) => {
  const { x, y, z } = d;
  const th = 0.32 + 0.68 * sstep(0.95, -0.75, x);
  let py = y * 0.82 * th; if (y < 0) py *= 0.55;
  const pz = z * 0.92 * (1 - 0.35 * sstep(0.45, 1, x));
  o.p.set(x * 1.55, py - 0.12 * x * x + 0.08, pz);
  const f = Math.exp(-((x - 0.28) ** 2) / 0.004) * sstep(-0.1, 0.4, y + z);
  o.p.addScaledVector(d, -0.04 * f); o.s = 0.3 * f + 0.25 * sstep(0.1, -0.6, y);
};
const kidneyFn = (side) => (d, o) => {
  const { x, y, z } = d;
  o.p.set(x * 0.42, y * 0.8, z * 0.3);
  const h = Math.exp(-(y * y) / 0.1 - (z * z) / 0.12) * Math.pow(Math.max(0, x * side), 1.4);
  o.p.x -= side * 0.26 * h; o.s = 0.45 * h;
};
const lungFn = (side, notch) => (d, o) => {
  const { x, y, z } = d;
  const k = sstep(-0.2, 1, y);
  let px = x * 0.62 * (1 - 0.45 * k ** 1.5), pz = z * 0.72 * (1 - 0.4 * k ** 1.5);
  if (x * side < 0) px *= 0.62;
  o.p.set(px, y * 1.2 + 0.38 * Math.pow(Math.max(0, -y), 4), pz);
  const n = new THREE.Vector3(0, 1, side > 0 ? 0.75 : 0.85).normalize(), dist = d.dot(n) + 0.05;
  const f1 = Math.exp(-(dist * dist) / 0.0025);
  const f2 = side < 0 ? Math.exp(-((y - 0.22) ** 2) / 0.0025) * sstep(0.05, 0.4, z) * sstep(-0.1, 0.3, dist) : 0;
  let cut = 0; if (notch) cut = Math.exp(-((x + 0.6 * side) ** 2 + (y + 0.35) ** 2 + (z - 0.6) ** 2) / 0.08);
  o.p.addScaledVector(d, -0.06 * (f1 + f2) - 0.22 * cut);
  o.s = 0.55 * (f1 + f2) + 0.25 * fbm(d.x * 7 + 3, d.y * 7, d.z * 7) * sstep(0.55, 0.75, fbm(d.x * 5, d.y * 5 + 9, d.z * 5));
};

const ORGANS = {
  heart() {
    const g = new THREE.Group(), h = new THREE.Group(); g.add(h);
    h.add(blob(heartFn, { color: 0x9c1c29, micro: 0.01 }));
    h.add(placed(blob(ell(0.42, 0.4, 0.42), { color: 0x8d1b31, seed: 3 }), -0.62, 0.8, 0.05));
    h.add(placed(blob(ell(0.27, 0.16, 0.2), { color: 0x951d30, micro: 0.014, microFreq: 8, seed: 5 }), 0.58, 0.74, 0.47, 0, 0, -0.3));
    h.add(vessel([[0.05, 0.75, 0.05], [0.02, 1.35, 0.08], [0.15, 1.75, 0], [0.5, 1.86, -0.15], [0.75, 1.55, -0.35], [0.8, 0.9, -0.45]], 0.2, 0.17, ART));
    [[[0.1, 1.8, 0], [0.04, 2.32, 0.02]], [[0.33, 1.9, -0.06], [0.36, 2.36, -0.08]], [[0.56, 1.84, -0.18], [0.66, 2.26, -0.22]]].forEach((p) => h.add(vessel(p, 0.08, 0.065, ART)));
    h.add(vessel([[0.25, 0.68, 0.56], [0.3, 1.15, 0.5], [0.15, 1.45, 0.3]], 0.19, 0.16, VEIN));
    h.add(vessel([[0.15, 1.45, 0.3], [-0.25, 1.52, 0.16], [-0.78, 1.46, 0.02]], 0.13, 0.1, VEIN));
    h.add(vessel([[0.15, 1.45, 0.3], [0.55, 1.56, 0.16], [0.98, 1.46, 0.02]], 0.13, 0.1, VEIN));
    h.add(vessel([[-0.62, 1.05, 0.05], [-0.6, 1.55, 0], [-0.58, 2.05, -0.05]], 0.16, 0.15, VEIN));
    const lad = [], gcv = [], rca = [], fat = [];
    for (let i = 0; i <= 7; i++) { const t = i / 7, y = 0.55 - 1.45 * t; lad.push(surf(heartFn, 0.3 + 0.1 * y, y, 0.78)); gcv.push(surf(heartFn, 0.37 + 0.1 * y, y, 0.75)); }
    for (let i = 0; i <= 7; i++) { const a = 0.1 + 1.5 * (i / 7); rca.push(surf(heartFn, -Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8, 1.02)); fat.push(surf(heartFn, -Math.sin(a) * 0.8 + 0.3, 0.59, Math.cos(a) * 0.8, 1.0)); }
    h.add(vessel(fat, 0.06, 0.045, FAT, { rough: 0.5, coat: 0.4 }));
    h.add(vessel(lad, 0.032, 0.016, ART)); h.add(vessel(gcv, 0.028, 0.014, VEIN)); h.add(vessel(rca, 0.03, 0.022, ART));
    h.rotation.set(0, -0.25, 0.35);
    return g;
  },
  liver() {
    const g = new THREE.Group();
    g.add(blob(liverFn, { color: 0x7a2520, micro: 0.008, mottle: 0.2, sheen: 0xff9c8a }));
    g.add(placed(blob(ell(0.16, 0.34, 0.16), { color: 0x587f35, sheen: 0xd8ffb0, mottle: 0.1 }), -0.25, -0.38, 0.62, 0.7, 0, 0.25));
    g.add(vessel([[-0.05, -0.3, 0.1], [0, -0.7, 0.25], [0.05, -1.05, 0.3]], 0.12, 0.11, 0x5a4f86));
    g.add(vessel([[0.12, -0.3, 0.18], [0.16, -0.7, 0.33], [0.2, -1.05, 0.4]], 0.05, 0.045, ART));
    g.add(vessel([[-0.2, -0.3, 0.3], [-0.16, -0.7, 0.42], [-0.12, -1.05, 0.48]], 0.045, 0.04, 0x6d9a3e));
    g.add(vessel([[-0.2, 0.95, -0.62], [-0.2, -0.2, -0.68], [-0.2, -0.95, -0.66]], 0.16, 0.15, VEIN));
    g.rotation.set(0.25, -0.2, 0);
    return g;
  },
  kidney() {
    const g = new THREE.Group();
    g.add(vessel([[0.14, 1.45, -0.1], [0.14, -1.4, -0.1]], 0.12, 0.11, ART));
    g.add(vessel([[-0.16, 1.45, -0.12], [-0.16, -1.4, -0.12]], 0.14, 0.13, VEIN));
    [[-1, -0.95, 0.02, -0.18], [1, 0.95, 0.18, 0.18]].forEach(([sd, x, y, rz]) => {
      const k = blob(kidneyFn(-sd), { color: 0x8a2a27, micro: 0.008, sheen: 0xffa08a }); placed(k, x, y, 0, 0, 0, rz); g.add(k);
      g.add(placed(blob(ell(0.22, 0.12, 0.13, (d, o) => { o.p.y += 0.06 * (1 - Math.abs(d.x)); }), { color: 0xd39a35, sheen: 0xffe2a0, micro: 0.02, microFreq: 12 }), x + sd * 0.1, y + 0.82, 0, 0, 0, rz * 1.5));
      const hx = x - sd * 0.24;
      g.add(vessel([[hx, y + 0.12, 0.05], [(hx + 0.14 * sd) * 0.55, y + 0.18, 0], [0.14 * sd < 0 ? 0.14 : 0.14, y + 0.2, -0.1]], 0.055, 0.05, ART));
      g.add(vessel([[hx, y - 0.02, 0.1], [hx * 0.55, y - 0.04, 0.04], [-0.16, y - 0.05, -0.1]], 0.07, 0.065, VEIN));
      g.add(vessel([[hx, y - 0.15, 0.08], [x - sd * 0.15, y - 0.75, 0.12], [sd * 0.35, -1.3, 0.2], [sd * 0.12, -1.62, 0.2]], 0.04, 0.035, 0xe0c38f, { rough: 0.5 }));
    });
    g.add(placed(blob(ell(0.34, 0.27, 0.3), { color: 0xd8a29a, sheen: 0xffe0da, mottle: 0.08 }), 0, -1.78, 0.2));
    return g;
  },
  thyroid() {
    const g = new THREE.Group();
    g.add(vessel([[0, -1.35, 0], [0, 0.95, 0]], 0.27, 0.27, 0xe7d3cd, { rough: 0.5, coat: 0.5 }));
    cartRings(0, -1.25, 0.7, 0.275, 0.17, g);
    g.add(placed(blob(ell(0.44, 0.34, 0.36, (d, o) => { o.p.z += 0.14 * Math.pow(Math.max(0, d.z), 4) * sstep(-0.5, 0.6, d.y); }), { color: CART, sheen: 0xffffff, mottle: 0.06 }), 0, 1.18, 0.04));
    g.add(placed(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.07, 14, 40), wet(CART, { rough: 0.45 })), 0, 0.82, 0, Math.PI / 2));
    [-1, 1].forEach((sd) => {
      g.add(placed(blob(ell(0.25, 0.62, 0.21), { color: 0xa0283b, micro: 0.025, microFreq: 11, mottle: 0.12, seed: 2 + sd }), sd * 0.4, -0.2, 0.22, 0, 0, sd * 0.13));
      g.add(vessel([[sd * 0.42, 0.38, 0.25], [sd * 0.55, 0.75, 0.2], [sd * 0.75, 1.05, 0.05]], 0.035, 0.03, ART));
      g.add(vessel([[sd * 0.12, -0.55, 0.38], [sd * 0.16, -1.0, 0.36], [sd * 0.2, -1.35, 0.3]], 0.035, 0.03, VEIN));
    });
    g.add(placed(blob(ell(0.32, 0.12, 0.1), { color: 0xa0283b, micro: 0.02, microFreq: 11 }), 0, -0.48, 0.36));
    g.rotation.y = -0.2;
    return g;
  },
  lungs() {
    const g = new THREE.Group();
    g.add(vessel([[0, 1.85, 0.05], [0, 0.85, 0.05]], 0.14, 0.14, 0xe9d8d2, { rough: 0.5, coat: 0.5 })); cartRings(0, 0.95, 1.75, 0.142, 0.14, g);
    [-1, 1].forEach((sd) => g.add(vessel([[0, 0.88, 0.05], [sd * 0.4, 0.55, 0.05], [sd * 0.62, 0.3, 0]], 0.1, 0.08, 0xe9d8d2, { rough: 0.5, coat: 0.5 })));
    [-1, 1].forEach((sd) => g.add(placed(blob(lungFn(sd, sd > 0), { color: 0xd07a84, micro: 0.008, mottle: 0.22, sheen: 0xffd0d6, seed: 4 + sd }), sd * 0.8, 0, 0)));
    g.rotation.y = -0.15;
    return g;
  },
  blood() {
    const g = new THREE.Group();
    g.add(rbcs([[0, 0.1, 0.4, 1.2, 0.2, 1.15], [0.75, 0.55, -0.1, 0.4, 0.9], [-0.8, 0.45, -0.2, 1.9, -0.5], [0.65, -0.55, 0.2, 2.4, 0.6], [-0.55, -0.6, 0.35, 0.8, -1.1, 0.95], [0.05, 0.85, -0.6, 1.5, 1.2, 0.9], [-0.1, -0.85, -0.5, 0.2, 0.4, 0.9]]));
    g.add(placed(wbc(0.42), -0.95, -0.05, -0.75));
    [[0.95, 0.05, 0.45, 2], [-0.35, 0.65, 0.55, 3], [0.3, -0.95, 0.5, 4]].forEach(([x, y, z, sd]) => g.add(placed(platelet(0.13, sd), x, y, z, sd, sd * 0.7, 0)));
    return g;
  },
  sugar() {
    const g = new THREE.Group();
    g.add(rbcs([[-0.55, 0.35, -0.5, 1.1, 0.3, 1.1], [0.6, -0.55, -0.6, 2.2, -0.4], [-0.75, -0.7, -0.1, 0.5, 0.8, 0.9]]));
    const mol = new THREE.Group(), C = wet(0x3c3a45, { rough: 0.3 }), O = wet(0xd3262e, { rough: 0.3 }), Hm = wet(0xf3f3f3, { rough: 0.3 }), B = wet(0xbcbcc8, { rough: 0.35 });
    const atom = (m, r, p) => { const a = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); a.position.copy(p); mol.add(a); return p; };
    const bond = (a, b) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, d.length(), 12), B); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); mol.add(c); };
    const ring = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ring.push(new THREE.Vector3(Math.cos(a) * 0.36, (i % 2 ? 0.07 : -0.07), Math.sin(a) * 0.36)); }
    ring.forEach((p, i) => { atom(i === 0 ? O : C, i === 0 ? 0.11 : 0.1, p); bond(p, ring[(i + 1) % 6]); });
    ring.forEach((p, i) => { if (i === 0) return; const out = p.clone().setY(0).normalize(); const o = p.clone().addScaledVector(out, 0.26).add(new THREE.Vector3(0, i % 2 ? 0.14 : -0.14, 0)); atom(i === 5 ? C : O, i === 5 ? 0.1 : 0.1, o); bond(p, o);
      const hpos = o.clone().addScaledVector(out, 0.16).add(new THREE.Vector3(0, i % 2 ? 0.08 : -0.08, 0)); atom(Hm, 0.06, hpos); bond(o, hpos); });
    mol.rotation.set(1.1, 0.3, 0.2); mol.scale.setScalar(1.35); mol.position.set(0.35, 0.25, 0.55); g.add(mol);
    return g;
  },
  bone() {
    const g = new THREE.Group(), m = { color: 0xe6d6b8, sheen: 0xfff3dc, micro: 0.012, microFreq: 14, mottle: 0.14, rough: 0.55, coat: 0.3 };
    const pts = []; for (let i = 0; i <= 40; i++) { const y = -1 + (2 * i) / 40, r = 0.13 + 0.17 * sstep(0.55, 0.98, Math.abs(y)); pts.push(new THREE.Vector2(r * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y), 14))) + 1e-4, y)); }
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), wet(0xe6d6b8, { rough: 0.55, coat: 0.3 })); g.add(shaft);
    g.add(placed(blob(ell(0.25, 0.25, 0.25), { ...m, seed: 2 }), -0.42, 1.12, 0));
    g.add(vessel([[-0.05, 0.85, 0], [-0.32, 1.06, 0]], 0.12, 0.11, null, { mat: wet(0xe6d6b8, { rough: 0.55, coat: 0.3 }) }));
    g.add(placed(blob(ell(0.17, 0.2, 0.16), { ...m, seed: 3 }), 0.2, 1.0, 0));
    [-1, 1].forEach((sd) => g.add(placed(blob(ell(0.2, 0.18, 0.24), { ...m, seed: 4 + sd }), sd * 0.16, -1.02, 0.04)));
    g.rotation.z = -0.5;
    const cap = new THREE.MeshPhysicalMaterial({ color: 0xffb81a, roughness: 0.06, transmission: 0.75, thickness: 0.35, ior: 1.45, clearcoat: 1, attenuationColor: new THREE.Color(0xd98200), attenuationDistance: 0.5 });
    [[0.9, 0.55, 0.3, 0.6], [1.05, 0.05, 0.1, -0.4]].forEach(([x, y, z, r]) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.25, 12, 28), cap); placed(c, x, y, z, 0.4, 0, r); g.add(c); });
    return g;
  },
  shield() {
    const g = new THREE.Group();
    g.add(wbc(0.62, 0xe2d9ef));
    const bm = wet(0x86b54a, { rough: 0.5, coat: 0.4, sheen: 0xe6ffc0 });
    [[0.62, 0.38, 0.32, 0.4, 0.9], [-0.7, 0.4, 0.3, -0.6, 0.2], [0.75, -0.48, 0.1, 1.2, -0.4], [-0.2, 0.72, 0.4, 1.4, 0.6], [0.95, 0.05, -0.2, 0.2, 1.5]].forEach(([x, y, z, rx, rz]) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.3, 10, 20), bm); placed(b, x, y, z, rx, 0, rz); g.add(b); });
    g.add(rbcs([[-0.75, -0.6, 0.35, 0.9, -0.6, 0.8], [0.1, -0.9, 0.5, 1.8, 0.4, 0.75]]));
    return g;
  },
  urine() {
    const g = new THREE.Group();
    const prof = [[0.001, -0.6], [0.47, -0.6], [0.5, -0.56], [0.55, 0.38], [0.56, 0.42], [0.56, 0.48], [0.001, 0.48]].map(([r, y]) => new THREE.Vector2(r, y));
    g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshPhysicalMaterial({ color: 0xf4f6ff, roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })));
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.515, 0.47, 0.62, 64), new THREE.MeshPhysicalMaterial({ color: 0xf1b318, roughness: 0.1, clearcoat: 1, sheen: 0.4, sheenColor: new THREE.Color(0xffe08a), emissive: 0x5a3a00, emissiveIntensity: 0.18 }));
    liq.position.y = -0.27; g.add(liq);
    const capM = wet(0xf5f3f8, { rough: 0.35, coat: 0.5 });
    const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.26, 64), capM); capB.position.y = 0.62; g.add(capB);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, r = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.22, 0.03), capM); r.position.set(Math.cos(a) * 0.605, 0.62, Math.sin(a) * 0.605); r.rotation.y = -a; g.add(r); }
    const lc = document.createElement("canvas"); lc.width = 512; lc.height = 256; const x = lc.getContext("2d");
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#6a3cf0"; x.fillRect(0, 0, 512, 54);
    x.fillStyle = "#fff"; x.font = "800 38px Figtree, Arial"; x.fillText("medz", 96, 40);
    x.fillStyle = "#1b1530"; x.font = "700 28px Figtree, Arial"; x.fillText("URINE  ROUTINE", 96, 100);
    for (let i = 0; i < 38; i++) { const w = [2, 4, 3, 6][(i * 7) % 4]; x.fillRect(96 + i * 8.6, 130, w, 70); }
    x.font = "600 22px Figtree, Arial"; x.fillText("MZ 240718 2291", 96, 232);
    const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
    const label = new THREE.Mesh(new THREE.CylinderGeometry(0.556, 0.53, 0.5, 64, 1, true, -1.05, 2.1), new THREE.MeshPhysicalMaterial({ map: lt, roughness: 0.55 })); label.position.y = 0.02; g.add(label);
    g.rotation.set(0.14, 0.05, 0);
    return g;
  },
  pack() {
    const g = new THREE.Group();
    const add = (k, s, x, y, z, ry = 0) => { const o = new THREE.Group(); o.add(ORGANS[k]()); fit(o, s); o.position.set(x, y, z); o.rotation.y += ry; g.add(o); };
    add("lungs", 2.1, 0, 0.55, -0.7);
    add("heart", 1.15, 0.1, 0.35, 0.45);
    add("liver", 1.15, -0.55, -0.85, 0.2, 0.2);
    add("kidney", 1.05, 0.75, -0.9, 0.0);
    return g;
  },
};
ORGANS.cup = ORGANS.urine;
export const ORGAN_KEYS = Object.keys(ORGANS);

function fit(o, size = 2) {
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o); const s = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z);
  o.children.forEach((ch) => ch.position.sub(c.clone().divideScalar(o.scale.x)));
  o.scale.multiplyScalar(k); return o;
}
export function buildOrgan(key, size = 2) {
  const f = ORGANS[key] || ORGANS.blood; const o = new THREE.Group(); o.add(f()); fit(o, size); return shadowed(o);
}

/* soft studio lights for small organ stages */
export function studio(scene, renderer) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcd2ff, 0.7));
  if (renderer) renderer.toneMappingExposure = 0.92;
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9bcfd, 1.6); rim.position.set(-5, 2, -4); scene.add(rim);
  return { key, rim };
}
