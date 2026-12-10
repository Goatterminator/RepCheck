// Mannequin rig: pose → joint positions (torso frames + two-bone IK), and the
// segmented body meshes that follow them. Units: metres, y up, figure faces +z,
// the figure's left side is +x.
import * as T from '../vendor/three.min.js';

export const DIM = {
  hipW: 0.092, thigh: 0.445, shin: 0.435, ankleH: 0.075,
  abdomen: 0.22, chest: 0.29, shW: 0.2, shDrop: 0.05,
  neck: 0.085, headR: 0.102,
  upper: 0.29, fore: 0.26, grip: 0.07,
};
export const STAND_Y = DIM.thigh + DIM.shin + DIM.ankleH; // pelvis height when standing

const D2R = Math.PI / 180;
const V = (a) => new T.Vector3(a[0], a[1], a[2]);
const qEuler = (r = [0, 0, 0]) => new T.Quaternion().setFromEuler(new T.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R, 'YXZ'));

// ---------- torso ----------
export function torso(pose) {
  const p = V(pose.p || [0, STAND_Y, 0]);
  const qP = qEuler(pose.pr);
  const qC = qP.clone().multiply(qEuler(pose.b));
  const waist = p.clone().add(new T.Vector3(0, DIM.abdomen, 0).applyQuaternion(qP));
  const neck = waist.clone().add(new T.Vector3(0, DIM.chest, 0).applyQuaternion(qC));
  const sh = (s) => neck.clone().add(new T.Vector3(s * DIM.shW, -DIM.shDrop, 0).applyQuaternion(qC));
  const hip = (s) => p.clone().add(new T.Vector3(s * DIM.hipW, 0, 0).applyQuaternion(qP));
  return { p, qP, qC, waist, neck, lSh: sh(1), rSh: sh(-1), lHip: hip(1), rHip: hip(-1) };
}

// hand/foot target spec → world point. side: 1 left, -1 right
export function resolve(spec, tor, side, kind) {
  if (!spec) return null;
  if (Array.isArray(spec)) return V(spec);
  if (spec.w) return V(spec.w);
  if (spec.c) return tor.neck.clone().add(V(spec.c).applyQuaternion(tor.qC));
  if (spec.p) return tor.p.clone().add(V(spec.p).applyQuaternion(tor.qP));
  if (spec.s) return (kind === 'foot' ? (side > 0 ? tor.lHip : tor.rHip) : (side > 0 ? tor.lSh : tor.rSh)).clone().add(V(spec.s));
  return null;
}

// default hand: hanging along the side; default foot: under the hip
function defHand(tor, side) { return (side > 0 ? tor.lSh : tor.rSh).clone().add(new T.Vector3(side * 0.03, -(DIM.upper + DIM.fore + DIM.grip) + 0.02, 0.03)); }
function defFoot(tor, side) { const h = side > 0 ? tor.lHip : tor.rHip; return new T.Vector3(h.x + side * 0.02, DIM.ankleH, h.z); }

// two-bone IK: root a, target t, bone lengths, pole direction (world) → middle joint, clamped end
const _d = new T.Vector3(), _n = new T.Vector3();
function ik(a, t, l1, l2, pole) {
  _d.subVectors(t, a);
  let dist = _d.length();
  if (dist < 1e-5) { _d.set(0, -1, 0); dist = 1e-5; } else _d.divideScalar(dist);
  const d = Math.min(l1 + l2 - 1e-4, Math.max(Math.abs(l1 - l2) + 1e-3, dist));
  const end = a.clone().addScaledVector(_d, d);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _n.copy(pole).addScaledVector(_d, -pole.dot(_d));
  if (_n.lengthSq() < 1e-8) _n.set(0, 0, 1).addScaledVector(_d, -_d.z);
  _n.normalize();
  const mid = a.clone().addScaledVector(_d, l1 * cosA).addScaledVector(_n, l1 * sinA);
  return { mid, end };
}

// mirror a left-side local vector for the right side
const mir = (v, side) => [v[0] * side, v[1], v[2]];

export function solve(pose) {
  const tor = torso(pose);
  const qH = tor.qC.clone().multiply(qEuler([...(pose.h || [0, 0]), 0]));
  const headBase = tor.neck.clone().add(new T.Vector3(0, DIM.neck, 0.005).applyQuaternion(tor.qC));
  const head = headBase.clone().add(new T.Vector3(0, DIM.headR * 0.95, 0.012).applyQuaternion(qH));
  const J = { ...tor, qH, headBase, head };

  for (const side of [1, -1]) {
    const k = side > 0 ? 'l' : 'r';
    // arm
    const sh = side > 0 ? tor.lSh : tor.rSh;
    const target = resolve(pose[k + 'h'], tor, side, 'hand') || defHand(tor, side);
    const ep = pose[k + 'ep'] || mir(pose.ep || [0.35, -0.25, -1], side);
    const arm = ik(sh, target, DIM.upper, DIM.fore + DIM.grip, V(ep).applyQuaternion(tor.qC));
    J[k + 'El'] = arm.mid;
    J[k + 'Grip'] = arm.end;
    const fdir = arm.end.clone().sub(arm.mid).normalize();
    J[k + 'Wr'] = arm.mid.clone().addScaledVector(fdir, DIM.fore);
    J[k + 'Fd'] = fdir;
    const pn = new T.Vector3().crossVectors(fdir, arm.mid.clone().sub(sh)).normalize();
    J[k + 'Pn'] = pn.lengthSq() > 0.5 ? pn : new T.Vector3(1, 0, 0);
    // leg
    const hip = side > 0 ? tor.lHip : tor.rHip;
    const ankT = resolve(pose[k + 'f'], tor, side, 'foot') || defFoot(tor, side);
    const kp = pose[k + 'kp'] || mir(pose.kp || [0.12, 0, 1], side);
    const leg = ik(hip, ankT, DIM.thigh, DIM.shin, V(kp).applyQuaternion(tor.qP));
    J[k + 'Kn'] = leg.mid;
    J[k + 'An'] = leg.end;
    // foot direction: given (world) or pelvis-forward on the ground, toes slightly out
    let fd = pose[k + 'fd'] ? V(pose[k + 'fd']) : new T.Vector3(0, 0, 1).applyQuaternion(tor.qP);
    if (!pose[k + 'fd']) { fd.y = 0; if (fd.lengthSq() < 1e-4) fd.set(0, 0, 1); fd.applyAxisAngle(new T.Vector3(0, 1, 0), side * 9 * D2R); }
    fd.normalize();
    const side3 = new T.Vector3().crossVectors(fd, new T.Vector3(0, 1, 0));
    if (side3.lengthSq() < 1e-4) side3.set(1, 0, 0);
    side3.normalize();
    const pitch = (pose[k + 'fp'] || 0) * D2R;
    fd.applyAxisAngle(side3, -pitch).normalize(); // positive pitch: toes down (heel up)
    const fup = new T.Vector3().crossVectors(side3, fd).normalize();
    J[k + 'Fu'] = fup;
    J[k + 'Toe'] = leg.end.clone().addScaledVector(fd, 0.165).addScaledVector(fup, -0.055);
    J[k + 'Heel'] = leg.end.clone().addScaledVector(fd, -0.045).addScaledVector(fup, -0.06);
  }
  return J;
}

// ---------- pose interpolation ----------
const lerpA = (a, b, t) => a.map((v, i) => v + ((b[i] ?? v) - v) * t);
const LIMBS = ['lh', 'rh', 'lf', 'rf'];
const specType = (s) => (!s ? 'none' : Array.isArray(s) ? 'w' : Object.keys(s)[0]);

export function lerpPose(A, B, t) {
  if (t <= 0) return A;
  if (t >= 1) return B;
  const out = {};
  const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
  let torA = null, torB = null;
  for (const k of keys) {
    const a = A[k], b = B[k];
    if (LIMBS.includes(k)) continue;
    if (Array.isArray(a) && Array.isArray(b)) out[k] = lerpA(a, b, t);
    else out[k] = t < 0.5 ? a ?? b : b ?? a;
  }
  for (const k of LIMBS) {
    const a = A[k], b = B[k];
    if (!a && !b) continue;
    const ta = specType(a), tb = specType(b);
    if (ta === tb) { out[k] = ta === 'w' ? lerpA(a, b, t) : { [ta]: lerpA(a[ta], b[ta], t) }; continue; }
    // different spaces: blend in world
    torA ||= torso(A); torB ||= torso(B);
    const side = k[0] === 'l' ? 1 : -1, kind = k[1] === 'h' ? 'hand' : 'foot';
    const wa = resolve(a, torA, side, kind) || (kind === 'hand' ? defHand(torA, side) : defFoot(torA, side));
    const wb = resolve(b, torB, side, kind) || (kind === 'hand' ? defHand(torB, side) : defFoot(torB, side));
    out[k] = wa.lerp(wb, t).toArray();
  }
  return out;
}

// ---------- body meshes ----------
function limbGeo(L, keys, seg = 18) {
  // keys: [[t, r], ...] radius profile along the bone (t 0..1), rounded caps at both ends
  const r = (t) => {
    for (let i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        const [t0, r0] = keys[i - 1], [t1, r1] = keys[i];
        const u = (t - t0) / (t1 - t0 || 1), s = u * u * (3 - 2 * u);
        return r0 + (r1 - r0) * s;
      }
    }
    return keys[keys.length - 1][1];
  };
  const pts = [];
  const r0 = keys[0][1], r1 = keys[keys.length - 1][1];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new T.Vector2(Math.max(1e-4, Math.sin(a) * r0), -Math.cos(a) * r0 * 0.7)); }
  for (let i = 1; i < 24; i++) { const t = i / 24; pts.push(new T.Vector2(r(t), t * L)); }
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * r1), L + Math.sin(a) * r1 * 0.7)); }
  return new T.LatheGeometry(pts, seg);
}

const UP = new T.Vector3(0, 1, 0);
const _q = new T.Quaternion(), _v = new T.Vector3();
function placeBone(mesh, a, b) {
  mesh.position.copy(a);
  _v.subVectors(b, a).normalize();
  mesh.quaternion.setFromUnitVectors(UP, _v);
}

// orient a mesh so local +y follows dir and local +z follows the up hint
const _m = new T.Matrix4(), _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3();
function placeFrame(mesh, a, dir, upHint) {
  mesh.position.copy(a);
  _y.copy(dir).normalize();
  _z.copy(upHint).addScaledVector(_y, -upHint.dot(_y)).normalize();
  _x.crossVectors(_y, _z);
  mesh.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

export function buildBody(material) {
  const g = new T.Group();
  const add = (geo) => { const m = new T.Mesh(geo, material); m.castShadow = true; g.add(m); return m; };
  const sph = (r, sx = 1, sy = 1, sz = 1) => { const geo = new T.SphereGeometry(r, 24, 18); geo.scale(sx, sy, sz); return add(geo); };

  // pelvis + abdomen (pelvis frame), chest (chest frame)
  const hipsGeo = limbGeo(0.30, [[0, 0.118], [0.35, 0.122], [0.75, 0.11], [1, 0.116]], 28); hipsGeo.translate(0, -0.08, 0); hipsGeo.scale(1.18, 1, 0.8);
  const chestGeo = limbGeo(0.33, [[0, 0.118], [0.3, 0.132], [0.62, 0.158], [0.86, 0.155], [1, 0.09]], 28); chestGeo.translate(0, -0.035, 0.004); chestGeo.scale(1.36, 1, 0.7);
  const parts = {
    hips: add(hipsGeo),
    chest: add(chestGeo),
    lGlute: sph(0.082, 1, 0.95, 0.9), rGlute: sph(0.082, 1, 0.95, 0.9),
    lTrap: sph(0.066, 1.5, 0.75, 0.9), rTrap: sph(0.066, 1.5, 0.75, 0.9),
    neck: add(limbGeo(DIM.neck + 0.02, [[0, 0.06], [1, 0.05]], 16)),
    head: sph(DIM.headR, 0.86, 1.06, 0.98),
    jaw: sph(0.07, 1.05, 0.7, 1),
  };
  for (const s of ['l', 'r']) {
    parts[s + 'Delt'] = sph(0.074, 1.05, 1.05, 1.05);
    parts[s + 'Upper'] = add(limbGeo(DIM.upper, [[0, 0.063], [0.4, 0.061], [0.75, 0.05], [1, 0.042]]));
    parts[s + 'Elbow'] = sph(0.042);
    parts[s + 'Fore'] = add(limbGeo(DIM.fore, [[0, 0.043], [0.28, 0.048], [0.8, 0.034], [1, 0.029]]));
    const hand = new T.CapsuleGeometry(0.03, 0.06, 6, 14); hand.scale(1.12, 1, 0.68); hand.translate(0, 0.045, 0);
    parts[s + 'Hand'] = add(hand);
    parts[s + 'Thigh'] = add(limbGeo(DIM.thigh, [[0, 0.094], [0.3, 0.09], [0.78, 0.066], [1, 0.056]], 20));
    parts[s + 'Knee'] = sph(0.052);
    parts[s + 'Shin'] = add(limbGeo(DIM.shin, [[0, 0.052], [0.25, 0.059], [0.7, 0.041], [1, 0.035]]));
    const foot = new T.CapsuleGeometry(0.038, 0.15, 6, 14); foot.scale(1.15, 1, 0.72); foot.translate(0, 0.075, 0);
    parts[s + 'Foot'] = add(foot);
  }

  function update(J) {
    parts.hips.position.copy(J.p); parts.hips.quaternion.copy(J.qP);
    parts.chest.position.copy(J.waist); parts.chest.quaternion.copy(J.qC);
    const inP = (m, x, y, z) => { m.position.copy(J.p).add(_v.set(x, y, z).applyQuaternion(J.qP)); m.quaternion.copy(J.qP); };
    const inC = (m, x, y, z) => { m.position.copy(J.neck).add(_v.set(x, y, z).applyQuaternion(J.qC)); m.quaternion.copy(J.qC); };
    inP(parts.lGlute, 0.062, -0.03, -0.055); inP(parts.rGlute, -0.062, -0.03, -0.055);
    inC(parts.lTrap, 0.09, -0.01, -0.03); inC(parts.rTrap, -0.09, -0.01, -0.03);
    placeBone(parts.neck, J.neck.clone().add(_v.set(0, -0.02, 0).applyQuaternion(J.qC)), J.headBase);
    parts.head.position.copy(J.head); parts.head.quaternion.copy(J.qH);
    parts.jaw.position.copy(J.head).add(_v.set(0, -0.055, 0.028).applyQuaternion(J.qH)); parts.jaw.quaternion.copy(J.qH);
    for (const s of ['l', 'r']) {
      const sh = J[s + 'Sh'], el = J[s + 'El'], wr = J[s + 'Wr'];
      parts[s + 'Delt'].position.copy(sh); parts[s + 'Delt'].quaternion.copy(J.qC);
      placeBone(parts[s + 'Upper'], sh, el);
      parts[s + 'Elbow'].position.copy(el);
      placeBone(parts[s + 'Fore'], el, wr);
      placeFrame(parts[s + 'Hand'], wr, J[s + 'Fd'], J[s + 'Pn']);
      const hip = J[s + 'Hip'], kn = J[s + 'Kn'], an = J[s + 'An'];
      placeBone(parts[s + 'Thigh'], hip, kn);
      parts[s + 'Knee'].position.copy(kn);
      placeBone(parts[s + 'Shin'], kn, an);
      placeFrame(parts[s + 'Foot'], J[s + 'Heel'], _v.subVectors(J[s + 'Toe'], J[s + 'Heel']).clone(), J[s + 'Fu']);
    }
  }
  return { group: g, update };
}
