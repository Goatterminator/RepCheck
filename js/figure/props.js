// Gym equipment built from primitives. Static pieces are placed once; attached
// pieces (bar, dumbbells, cables, rollers) follow the solved joints every frame.
import * as T from '../vendor/three.min.js';

const D2R = Math.PI / 180;
const UP = new T.Vector3(0, 1, 0);
const _v = new T.Vector3(), _w = new T.Vector3(), _q = new T.Quaternion();
const V = (a) => new T.Vector3(a[0], a[1], a[2]);

export function materials() {
  return {
    steel: new T.MeshStandardMaterial({ color: 0x5b5f58, metalness: 0.75, roughness: 0.32 }),
    dark: new T.MeshStandardMaterial({ color: 0x2b2d29, metalness: 0.45, roughness: 0.5 }),
    rubber: new T.MeshStandardMaterial({ color: 0x1b1c1a, metalness: 0.05, roughness: 0.85 }),
    pad: new T.MeshStandardMaterial({ color: 0x232521, metalness: 0.0, roughness: 0.72 }),
    accent: new T.MeshStandardMaterial({ color: 0xc8f04b, metalness: 0.1, roughness: 0.45 }),
    cable: new T.MeshStandardMaterial({ color: 0x9a9d96, metalness: 0.6, roughness: 0.4 }),
    wood: new T.MeshStandardMaterial({ color: 0x3a3428, metalness: 0.0, roughness: 0.8 }),
  };
}

// unit cylinder along +y (0..1), stretched between two points
const unitCyl = (r, seg = 14) => { const g = new T.CylinderGeometry(r, r, 1, seg); g.translate(0, 0.5, 0); return g; };
function stretch(mesh, a, b) {
  mesh.position.copy(a);
  _v.subVectors(b, a);
  const len = _v.length() || 1e-4;
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(UP, _v.divideScalar(len));
}
// orient group so its local +x runs from a to b, centred between them
function alignX(obj, a, b) {
  obj.position.copy(a).add(b).multiplyScalar(0.5);
  _v.subVectors(b, a);
  if (_v.lengthSq() < 1e-8) _v.set(1, 0, 0);
  obj.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), _v.normalize());
}

function roundedBox(w, h, d, r = 0.02) {
  const s = new T.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new T.ExtrudeGeometry(s, { depth: h - 2 * Math.min(r, h / 3), bevelEnabled: true, bevelThickness: Math.min(r, h / 3), bevelSize: Math.min(r, h / 3) * 0.9, bevelSegments: 3, curveSegments: 4 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2 + Math.min(r, h / 3), 0);
  return g;
}

export function buildProps(list, M) {
  const g = new T.Group();
  const updaters = [];
  const mesh = (geo, mat, parent = g) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const tube = (a, b, r = 0.025, mat = M.steel, parent = g) => { const m = mesh(unitCyl(r), mat, parent); stretch(m, V(a), V(b)); return m; };
  const pad = (pos, size, rot = [0, 0, 0], mat = M.pad, parent = g) => {
    const m = mesh(roundedBox(size[0], size[1], size[2], Math.min(0.03, size[1] / 2.2)), mat, parent);
    m.position.set(...pos); m.rotation.set(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, 'YXZ');
    return m;
  };

  const builders = {
    // flat / incline bench. pos = centre of the seat top; along: 'z' (default) or 'x'; incline: back pad angle
    bench({ pos = [0, 0.45, 0], rotY = 0, len = 1.15, incline = 0, seat = 0.36, w = 0.28 }) {
      const b = new T.Group(); b.position.set(pos[0], 0, pos[2]); b.rotation.y = rotY * D2R; g.add(b);
      const h = pos[1];
      if (!incline) {
        pad([0, h - 0.035, 0], [w, 0.07, len], [0, 0, 0], M.pad, b);
        tube([0, 0, -len / 2 + 0.08], [0, h - 0.07, -len / 2 + 0.08], 0.03, M.dark, b);
        tube([0, 0, len / 2 - 0.08], [0, h - 0.07, len / 2 - 0.08], 0.03, M.dark, b);
        tube([0, h - 0.08, -len / 2 + 0.08], [0, h - 0.08, len / 2 - 0.08], 0.03, M.dark, b);
        for (const z of [-len / 2 + 0.08, len / 2 - 0.08]) tube([-0.2, 0.02, z], [0.2, 0.02, z], 0.025, M.dark, b);
      } else {
        // seat at +z side, back pad rising toward -z
        pad([0, h - 0.035, seat / 2 - 0.05], [w, 0.07, seat], [0, 0, 0], M.pad, b);
        const L = 0.78, a = incline * D2R;
        const c = [0, h + Math.sin(a) * L / 2, -0.05 - Math.cos(a) * L / 2];
        pad(c, [w, 0.07, L], [-incline, 0, 0], M.pad, b);
        tube([0, 0, 0.1], [0, h - 0.07, 0.1], 0.03, M.dark, b);
        tube([0, 0, -0.05 - Math.cos(a) * L * 0.85], [0, h + Math.sin(a) * L * 0.7, -0.05 - Math.cos(a) * L * 0.85], 0.03, M.dark, b);
        tube([0, 0.03, 0.25], [0, 0.03, -0.05 - Math.cos(a) * L * 0.85], 0.03, M.dark, b);
        for (const z of [0.25, -0.05 - Math.cos(a) * L * 0.85]) tube([-0.22, 0.02, z], [0.22, 0.02, z], 0.025, M.dark, b);
      }
    },
    pad({ pos, size, rot }) { pad(pos, size, rot); },
    tube({ a, b, r = 0.025, mat = 'dark' }) { tube(a, b, r, M[mat]); },
    box({ pos = [0, 0, 0.6], size = [0.6, 0.5, 0.5] }) {
      pad([pos[0], pos[1] + size[1] / 2, pos[2]], size, [0, 0, 0], M.wood);
    },
    mat({ pos = [0, 0, 0], size = [0.7, 1.8], rotY = 0 }) {
      pad([pos[0], 0.006, pos[2]], [size[0], 0.012, size[1]], [0, rotY, 0], M.rubber);
    },
    pullbar({ h = 2.3, w = 1.3, z = 0 }) {
      tube([-w / 2, h, z], [w / 2, h, z], 0.016, M.steel);
      for (const x of [-w / 2, w / 2]) tube([x, 0, z - 0.05], [x, h + 0.08, z - 0.05], 0.035, M.dark);
    },
    dipbars({ h = 1.22, x = 0.27, z = 0 }) {
      for (const s of [-1, 1]) {
        tube([s * x, h, z - 0.35], [s * x, h, z + 0.35], 0.02, M.steel);
        tube([s * (x + 0.05), 0, z - 0.3], [s * x, h, z - 0.3], 0.03, M.dark);
        tube([s * (x + 0.05), 0, z + 0.3], [s * x, h, z + 0.3], 0.03, M.dark);
      }
    },
    // cable tower with a pulley at height `py`; `hand`: 'l' | 'r' | 'mid' | 'bar' | 'rope'
    tower({ pos = [0, 0, -1.0], py = 1.9, hand = 'mid', att = 'rope', frame = true }) {
      const P = V([pos[0], py, pos[2]]);
      if (frame) {
        const back = Math.sign(pos[2] || 1) * 0.12;
        tube([pos[0] - 0.12, 0, pos[2] + back], [pos[0] - 0.12, 2.2, pos[2] + back], 0.035, M.dark);
        tube([pos[0] + 0.12, 0, pos[2] + back], [pos[0] + 0.12, 2.2, pos[2] + back], 0.035, M.dark);
        tube([pos[0] - 0.14, 2.2, pos[2] + back], [pos[0] + 0.14, 2.2, pos[2] + back], 0.035, M.dark);
        pad([pos[0], 0.35, pos[2] + back], [0.2, 0.5, 0.1], [0, 0, 0], M.rubber); // weight stack
        tube([pos[0], 0.6, pos[2] + back], [pos[0], 2.1, pos[2] + back], 0.008, M.steel);
      }
      const pul = mesh(new T.TorusGeometry(0.045, 0.014, 8, 20), M.steel); pul.position.copy(P);
      const line = mesh(unitCyl(0.005, 6), M.cable);
      let bar = null;
      if (att === 'bar') { bar = mesh(unitCyl(0.013), M.steel); }
      updaters.push((J) => {
        let end;
        if (hand === 'l' || hand === 'r') end = J[hand + 'Grip'];
        else end = _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5);
        if (att === 'rope' && hand === 'mid') end = end.clone().add(_v.subVectors(P, end).normalize().multiplyScalar(0.12));
        stretch(line, P, end);
        if (att === 'rope' && hand === 'mid') {
          // two rope tails from the knot to each hand
          ropeL ||= mesh(unitCyl(0.011, 8), M.rubber); ropeR ||= mesh(unitCyl(0.011, 8), M.rubber);
          stretch(ropeL, end, J.lGrip); stretch(ropeR, end, J.rGrip);
        }
        if (bar) {
          const a = J.lGrip.clone().sub(J.rGrip).normalize();
          const c = _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5);
          stretch(bar, c.clone().addScaledVector(a, -0.5), c.clone().addScaledVector(a, 0.5));
        }
      });
      let ropeL = null, ropeR = null;
    },
    barbell({ plate = 0.225, plates = 2, len = 2.0, kind = 'olympic' }) {
      const b = new T.Group(); g.add(b);
      const ez = kind === 'ez';
      mesh(new T.CylinderGeometry(0.0135, 0.0135, ez ? 1.2 : len, 14).rotateZ(Math.PI / 2), M.steel, b);
      const sleeveX = ez ? 0.47 : 0.65;
      for (const s of [-1, 1]) {
        mesh(new T.CylinderGeometry(0.025, 0.025, ez ? 0.18 : 0.38, 14).rotateZ(Math.PI / 2), M.steel, b).position.x = s * (sleeveX + (ez ? 0.06 : 0.12));
        let x = sleeveX - 0.02;
        for (let i = 0; i < plates; i++) {
          const r = i === 0 ? plate : plate * 0.72, th = i === 0 ? 0.05 : 0.035;
          const pm = mesh(new T.CylinderGeometry(r, r, th, 36).rotateZ(Math.PI / 2), M.rubber, b);
          pm.position.x = s * (x + th / 2); x += th + 0.004;
        }
        mesh(new T.CylinderGeometry(0.035, 0.035, 0.03, 16).rotateZ(Math.PI / 2), M.accent, b).position.x = s * (x + 0.015);
      }
      updaters.push((J) => alignX(b, J.rGrip, J.lGrip));
    },
    // dumbbell per hand. grip: 'pron' (handle across body), 'neutral' (along forearm-normal), 'vert' (one db held upright by both hands)
    db({ hand = 'both', grip = 'pron', r = 0.085 }) {
      const make = () => {
        const d = new T.Group(); g.add(d);
        mesh(new T.CylinderGeometry(0.017, 0.017, 0.15, 12).rotateZ(Math.PI / 2), M.steel, d);
        for (const s of [-1, 1]) {
          const h = mesh(new T.CylinderGeometry(r, r, 0.065, 8).rotateZ(Math.PI / 2), M.rubber, d); h.position.x = s * 0.105;
          mesh(new T.CylinderGeometry(r * 0.55, r * 0.55, 0.02, 12).rotateZ(Math.PI / 2), M.accent, d).position.x = s * 0.145;
        }
        return d;
      };
      if (grip === 'vert') {
        const d = make();
        updaters.push((J) => {
          const c = _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5);
          d.position.copy(c).addScaledVector(UP, -0.02);
          d.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), UP);
        });
        return;
      }
      for (const s of hand === 'both' ? ['l', 'r'] : [hand]) {
        const d = make();
        updaters.push((J) => {
          const f = J[s + 'Fd'];
          let ax;
          if (grip === 'neutral') ax = new T.Vector3().crossVectors(f, J[s + 'Pn']);
          else ax = J[s + 'Pn'].clone();
          ax.addScaledVector(f, -ax.dot(f));
          if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0);
          d.position.copy(J[s + 'Grip']);
          d.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), ax.normalize());
        });
      }
    },
    kb({ hand = 'both' }) {
      const k = new T.Group(); g.add(k);
      const bell = mesh(new T.SphereGeometry(0.1, 24, 16), M.rubber, k); bell.scale.set(1, 0.95, 1); bell.position.y = -0.14;
      const hnd = mesh(new T.TorusGeometry(0.065, 0.013, 8, 24, Math.PI), M.dark, k); hnd.position.y = -0.04;
      updaters.push((J) => {
        const c = hand === 'both' ? _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5) : J[hand + 'Grip'];
        const f = hand === 'both' ? J.lFd.clone().add(J.rFd).normalize() : J[hand + 'Fd'];
        k.position.copy(c);
        k.quaternion.setFromUnitVectors(UP, f.clone().negate());
      });
    },
    ball({ r = 0.12 }) {
      const b = mesh(new T.SphereGeometry(r, 28, 18), M.rubber);
      const band = mesh(new T.TorusGeometry(r * 1.002, 0.006, 6, 40), M.accent);
      updaters.push((J) => {
        const c = _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5);
        b.position.copy(c).addScaledVector(J.lFd.clone().add(J.rFd).normalize(), r * 0.6);
        band.position.copy(b.position);
        band.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), J.lGrip.clone().sub(J.rGrip).normalize());
      });
    },
    plate({ r = 0.2 }) {
      const p = mesh(new T.CylinderGeometry(r, r, 0.04, 36), M.rubber);
      updaters.push((J) => {
        const c = _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5);
        p.position.copy(c);
        const n = J.lFd.clone().add(J.rFd).normalize();
        p.quaternion.setFromUnitVectors(UP, n);
      });
    },
    wheel() {
      const w = mesh(new T.CylinderGeometry(0.1, 0.1, 0.06, 28).rotateZ(Math.PI / 2), M.rubber);
      const ax = mesh(new T.CylinderGeometry(0.012, 0.012, 0.34, 10).rotateZ(Math.PI / 2), M.steel);
      updaters.push((J) => {
        const c = _w.copy(J.lGrip).add(J.rGrip).multiplyScalar(0.5);
        w.position.set(c.x, 0.1, c.z); ax.position.copy(w.position);
      });
    },
    // pad that follows a joint (leg extension / leg curl roller, pec-deck arm)
    roller({ at = 'An', off = [0, 0, 0.06], pivot, len = 0.36 }) {
      const r = mesh(new T.CylinderGeometry(0.055, 0.055, len, 20).rotateZ(Math.PI / 2), M.pad);
      const arm = pivot ? mesh(unitCyl(0.022), M.dark) : null;
      updaters.push((J) => {
        const c = _w.copy(J['l' + at]).add(J['r' + at]).multiplyScalar(0.5).add(V(off));
        r.position.copy(c);
        if (arm) stretch(arm, V(pivot), c);
      });
    },
    // pad that rides on a body frame (hack-squat back pad, shoulder pads). frame: 'C' chest | 'P' pelvis
    follow({ frame = 'C', off = [0, -0.2, -0.13], size = [0.42, 0.06, 0.5], rot = [90, 0, 0] }) {
      const m = pad([0, 0, 0], size, [0, 0, 0]);
      const local = new T.Quaternion().setFromEuler(new T.Euler(rot[0] * D2R, rot[1] * D2R, rot[2] * D2R, 'YXZ'));
      updaters.push((J) => {
        const q = frame === 'C' ? J.qC : J.qP;
        m.position.copy(frame === 'C' ? J.neck : J.p).add(V(off).applyQuaternion(q));
        m.quaternion.copy(q).multiply(local);
      });
    },
    // foot platform under both feet (leg press, calf block). normal: platform facing direction
    platform({ size = [0.7, 0.04, 0.45], normal = [0, 0.62, 0.78], off = 0.06, rails }) {
      const m = pad([0, 0, 0], size, [0, 0, 0], M.dark);
      const n = V(normal).normalize();
      const q = new T.Quaternion().setFromUnitVectors(UP, n.clone().negate());
      const rl = rails ? [mesh(unitCyl(0.03), M.steel), mesh(unitCyl(0.03), M.steel)] : null;
      updaters.push((J) => {
        const c = _w.copy(J.lAn).add(J.rAn).multiplyScalar(0.5).addScaledVector(n, off);
        m.position.copy(c); m.quaternion.copy(q);
        if (rl) rl.forEach((r, i) => stretch(r, V(rails[i]), c.clone().add(V([i ? -0.3 : 0.3, 0, 0]))));
      });
    },
    // short handle bars in each hand (machines)
    handles({ axis = 'y', len = 0.14, levers }) {
      for (const s of ['l', 'r']) {
        const h = mesh(unitCyl(0.018), M.rubber);
        const lev = levers ? mesh(unitCyl(0.022), M.dark) : null;
        updaters.push((J) => {
          const c = J[s + 'Grip'];
          const ax = axis === 'y' ? UP.clone() : axis === 'x' ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 0, 1);
          stretch(h, c.clone().addScaledVector(ax, -len / 2), c.clone().addScaledVector(ax, len / 2));
          if (lev) { const p = V(levers[s === 'l' ? 0 : 1]); stretch(lev, p, c); }
        });
      }
    },
  };

  for (const it of list || []) builders[it.t]?.(it);
  return { group: g, update: (J) => updaters.forEach((f) => f(J)) };
}
