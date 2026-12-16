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
export function buildChibi({ shirtTex, backTex, frontTex, shirt = COL.purple, helmet = true, hair = 0x2b2033, pants = COL.dark } = {}) {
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
  const hem = rbox(0.6, 0.1, 0.74, 0.05, clay(0x4f27c9, { roughness: 0.55 })); hem.position.y = 0.79; g.add(hem);       // jacket hem
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 12, 32), black); collar.rotation.x = Math.PI / 2; collar.position.y = 1.4; g.add(collar);
  // black vest straps over the shoulders, down the chest, with a chest clip
  [0.17, -0.17].forEach((z) => {
    g.add(at(rbox(0.05, 0.5, 0.1, 0.02, black), 0.29, 1.12, z));
    g.add(at(rbox(0.5, 0.05, 0.1, 0.02, black), 0.03, 1.41, z));
    g.add(at(rbox(0.05, 0.42, 0.1, 0.02, black), -0.29, 1.16, z * 1.35));
  });
  g.add(at(rbox(0.05, 0.06, 0.38, 0.02, black), 0.3, 1.16, 0));
  g.add(at(rbox(0.06, 0.09, 0.12, 0.02, clay(0x9a94b0)), 0.32, 1.16, 0));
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

/* ------------------------------------------------------------------- organs */
const ORGAN_COL = { heart: 0xe23f5b, liver: 0xb44638, kidney: 0xcc4658, thyroid: 0xe0506e, lungs: 0xec7088, blood: 0xd92b3d };

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -1.05);
  s.bezierCurveTo(-0.35, -0.7, -1.1, -0.25, -1.05, 0.3);
  s.bezierCurveTo(-1.0, 0.85, -0.35, 1.0, 0, 0.55);
  s.bezierCurveTo(0.35, 1.0, 1.0, 0.85, 1.05, 0.3);
  s.bezierCurveTo(1.1, -0.25, 0.35, -0.7, 0, -1.05);
  return s;
}
function tube(points, r, m, closed = false) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
  return new THREE.Mesh(new THREE.TubeGeometry(c, 64, r, 18, closed), m);
}
function capTube(points, r, m) {
  const g = new THREE.Group(); g.add(tube(points, r, m));
  [points[0], points[points.length - 1]].forEach((p) => g.add(at(ball(r, m), ...p)));
  return g;
}
function drop(m, s = 1) {
  const pts = [];
  for (let i = 0; i <= 48; i++) { const t = Math.PI * (1 - i / 48); pts.push(new THREE.Vector2(Math.max(0.0001, 0.72 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15)), 0.82 * Math.cos(t))); }
  const d = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), m); d.scale.setScalar(s); return d;
}
function rbc(m) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.13, 20, 40), m); const c = ball(0.2, m, 1, 1, 0.35); const g = new THREE.Group(); g.add(t, c); return g; }

const ORGANS = {
  heart() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.heart, { roughness: 0.38 });
    const geo = new THREE.ExtrudeGeometry(heartShape(), { depth: 0.42, bevelEnabled: true, bevelThickness: 0.32, bevelSize: 0.26, bevelSegments: 10, curveSegments: 48 });
    geo.center(); const h = new THREE.Mesh(geo, m); h.rotation.z = -0.18; g.add(h);
    const v = clay(0xf7a1ae, { roughness: 0.4 });
    g.add(capTube([[-0.1, 0.45, 0], [-0.05, 1.3, 0.05], [0.42, 1.52, 0], [0.75, 1.2, 0]], 0.15, v));   // aorta arch
    g.add(capTube([[-0.45, 0.6, -0.1], [-0.6, 1.3, -0.1]], 0.1, clay(0x7d8ff0)));                    // vein
    g.add(capTube([[0.22, 0.6, -0.18], [0.3, 1.32, -0.22]], 0.085, clay(0x7d8ff0)));
    return g;
  },
  liver() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.liver, { roughness: 0.4 });
    const big = ball(0.62, m, 1.35, 0.85, 0.8); big.position.set(0.32, 0, 0); big.rotation.z = -0.2; g.add(big);
    const small = ball(0.5, m, 1.25, 0.62, 0.7); small.position.set(-0.62, 0.18, 0.02); small.rotation.z = 0.28; g.add(small);
    g.add(at(ball(0.18, clay(0x8fd27a, { roughness: 0.35 }), 1, 1.35, 1), 0.15, -0.48, 0.32));            // gallbladder
    return g;
  },
  kidney() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.kidney, { roughness: 0.4 });
    const u = clay(0xf5b0b8, { roughness: 0.4 });
    [-1, 1].forEach((sd) => {
      const pts = []; for (let i = 0; i <= 12; i++) { const a = -1.75 + (3.5 * i) / 12; pts.push([sd * (Math.cos(a) * 0.32 - 0.1), Math.sin(a) * 0.42, 0]); }
      const k = capTube(pts, 0.34, m); k.position.x = sd * 0.72; g.add(k);
      g.add(capTube([[sd * 0.45, -0.05, 0.1], [sd * 0.3, -0.6, 0.15], [sd * 0.15, -1.05, 0.1]], 0.05, u));
    });
    g.add(at(ball(0.2, u, 1.3, 0.9, 1), 0, -1.12, 0.1));
    return g;
  },
  thyroid() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.thyroid, { roughness: 0.38 });
    const tr = clay(0xf2e9f5, { roughness: 0.5 });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 2.0, 32), tr); t.position.z = -0.25; g.add(t);
    for (let y = -0.85; y <= 0.9; y += 0.22) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 10, 32), clay(0xe5d9ef)); r.rotation.x = Math.PI / 2; r.position.set(0, y, -0.25); g.add(r); }
    [-1, 1].forEach((sd) => { const l = ball(0.36, m, 0.95, 1.7, 0.8); l.position.set(sd * 0.48, -0.05, 0.08); l.rotation.z = sd * 0.22; g.add(l); });
    const isth = cap(0.17, 0.45, m); isth.rotation.z = Math.PI / 2; isth.position.set(0, -0.3, 0.15); g.add(isth);
    return g;
  },
  lungs() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.lungs, { roughness: 0.42 });
    const tr = clay(0xf2e9f5, { roughness: 0.5 });
    [-1, 1].forEach((sd) => { const l = ball(0.5, m, 0.95, 1.6, 0.75); l.position.set(sd * 0.62, -0.15, 0); l.rotation.z = sd * -0.12; g.add(l); });
    g.add(capTube([[0, 1.25, 0.05], [0, 0.55, 0.1]], 0.11, tr));
    [-1, 1].forEach((sd) => g.add(capTube([[0, 0.55, 0.1], [sd * 0.25, 0.3, 0.3], [sd * 0.5, 0.0, 0.35]], 0.075, tr)));
    return g;
  },
  blood() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.blood, { roughness: 0.2, clearcoat: 1 });
    const d = drop(m, 1.15); d.position.y = -0.05; g.add(d);
    const cm = clay(0xf05a66, { roughness: 0.4 });
    [[0.95, 0.35, 0.2, 0.6, 0.4], [-0.95, -0.25, 0.25, -0.4, 0.8], [0.8, -0.7, 0.35, 1.2, -0.3]].forEach(([x, y, z, rx, ry]) => { const c = rbc(cm); c.position.set(x, y, z); c.rotation.set(rx, ry, 0); c.scale.setScalar(1.05); g.add(c); });
    return g;
  },
  sugar() {
    const g = new THREE.Group(); const m = clay(ORGAN_COL.blood, { roughness: 0.2, clearcoat: 1 });
    const d = drop(m, 1.0); d.position.set(-0.35, 0.05, 0); g.add(d);
    const cube = clay(0xffffff, { roughness: 0.6, clearcoat: 0.3 });
    [[0.72, -0.55, 0.3, 0.3], [0.55, 0.1, -0.1, -0.5], [1.05, -0.05, 0.4, 0.9]].forEach(([x, y, z, r], i) => { const c = rbox(0.48, 0.48, 0.48, 0.09, cube); c.position.set(x, y, z); c.rotation.set(r, r * 0.7, i * 0.2); g.add(c); });
    return g;
  },
  bone() {
    const g = new THREE.Group(); const m = clay(0xfbf6ee, { roughness: 0.5 });
    const shaft = cap(0.2, 1.5, m); shaft.rotation.z = -0.75; g.add(shaft);
    const dir = new THREE.Vector2(Math.sin(0.75), Math.cos(0.75));
    [1, -1].forEach((sd) => { const cx = dir.x * 0.95 * sd, cy = dir.y * 0.95 * sd;
      [[0.2, 0.0], [-0.0, 0.2]].forEach(([ox, oy]) => g.add(at(ball(0.27, m), cx + (ox - 0.1) * sd * 1.2 + (sd > 0 ? 0.05 : -0.05), cy + (oy - 0.1) * sd * 1.2, 0))); });
    const sun = new THREE.Group(); const sm = clay(0xffc94a, { roughness: 0.35, emissive: 0xffb000, emissiveIntensity: 0.15 });
    sun.add(ball(0.3, sm)); for (let i = 0; i < 8; i++) { const r = cap(0.05, 0.12, sm); const a = (i / 8) * Math.PI * 2; r.position.set(Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0); r.rotation.z = a - Math.PI / 2; sun.add(r); }
    sun.position.set(0.85, 0.85, 0.2); g.add(sun);
    return g;
  },
  shield() {
    const g = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(0, 1); s.bezierCurveTo(0.45, 0.82, 0.75, 0.82, 0.9, 0.78); s.bezierCurveTo(0.95, 0.0, 0.7, -0.65, 0, -1.05); s.bezierCurveTo(-0.7, -0.65, -0.95, 0.0, -0.9, 0.78); s.bezierCurveTo(-0.75, 0.82, -0.45, 0.82, 0, 1);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 8, curveSegments: 40 }); geo.center();
    g.add(new THREE.Mesh(geo, clay(COL.lilac, { roughness: 0.3, clearcoat: 1 })));
    const w = clay(0xffffff); const a = rbox(0.2, 0.8, 0.14, 0.07, w); a.position.z = 0.32; const b = rbox(0.8, 0.2, 0.14, 0.07, w); b.position.z = 0.32; g.add(a, b);
    const rm = clay(0xf05a66, { roughness: 0.4 }); [[1.0, -0.6, 0.3], [-1.05, 0.5, 0.2]].forEach(([x, y, z]) => { const c = rbc(rm); c.position.set(x, y, z); c.rotation.set(0.6, 0.5, 0); c.scale.setScalar(0.8); g.add(c); });
    return g;
  },
  urine() {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 1.2, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.6, thickness: 0.2, roughness: 0.1, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    g.add(cup);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.46, 0.7, 48), clay(0xffd65a, { roughness: 0.2, clearcoat: 1 })); liq.position.y = -0.22; g.add(liq);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 48), clay(COL.lilac, { roughness: 0.3, clearcoat: 1 })); lid.position.y = 0.7; g.add(lid);
    const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.505, 0.38, 48, 1, true, -0.8, 1.6), clay(0xffffff)); lab.position.y = 0.12; g.add(lab);
    g.add(at(rbox(0.35, 0.06, 0.02, 0.01, clay(COL.lilac)), 0, 0.2, 0.54));
    return g;
  },
  pack() {
    const g = new THREE.Group();
    const add = (k, s, x, y, z, ry = 0) => { const o = ORGANS[k](); fit(o, s); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); };
    add("heart", 1.35, 0, 0.05, 0.5);
    add("liver", 1.0, -0.85, -0.7, -0.1, 0.3);
    add("kidney", 0.95, 0.9, -0.72, -0.1, -0.3);
    add("blood", 0.85, 0.88, 0.72, -0.3);
    add("thyroid", 0.8, -0.85, 0.72, -0.4);
    return g;
  },
};
ORGANS.cup = ORGANS.urine;
export const ORGAN_KEYS = Object.keys(ORGANS);

function fit(o, size = 2) {
  const box = new THREE.Box3().setFromObject(o); const s = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
  const k = size / Math.max(s.x, s.y, s.z);
  const wrap = o; wrap.children.forEach((ch) => ch.position.sub(c)); wrap.scale.setScalar(k); return wrap;
}
export function buildOrgan(key, size = 2) {
  const f = ORGANS[key] || ORGANS.blood; const o = f(); fit(o, size); return shadowed(o);
}

/* soft studio lights for small organ stages */
export function studio(scene, renderer) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdcd2ff, 0.7));
  if (renderer) renderer.toneMappingExposure = 0.92;
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9bcfd, 1.6); rim.position.set(-5, 2, -4); scene.add(rim);
  return { key, rim };
}
