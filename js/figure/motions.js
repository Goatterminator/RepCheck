// Movement library: key poses + timing + equipment per exercise.
// Pose fields (see rig.js): p pelvis [x,y,z] · pr pelvis rot [pitch,yaw,roll]° · b waist bend · h head [pitch,yaw]
// lh/rh hand target · lf/rf ankle target — world [x,y,z] or {c:} chest-local, {p:} pelvis-local, {s:} offset from shoulder/hip
// ep/kp elbow/knee pole (left side, mirrored) · lfp/rfp foot pitch (+ = toes down) · lfd/rfd foot direction
const SY = 0.955; // standing pelvis height

const mx = (spec) => {
  if (!spec) return spec;
  if (Array.isArray(spec)) return [-spec[0], spec[1], spec[2]];
  const k = Object.keys(spec)[0];
  return { [k]: [-spec[k][0], spec[k][1], spec[k][2]] };
};
const H = (spec) => ({ lh: spec, rh: mx(spec) }); // symmetric hands
const F = (spec) => ({ lf: spec, rf: mx(spec) }); // symmetric feet
const stand = (o = {}) => ({ p: [0, SY, 0], ...F([0.12, 0.075, 0]), ...o });
const HANG = { s: [0.03, -0.6, 0.04] };
const swapLR = (pose) => {
  // mirror a pose left↔right (for alternating moves)
  const o = { ...pose };
  const sw = (a, b) => { o[a] = mx(pose[b]); o[b] = mx(pose[a]); };
  sw('lh', 'rh'); sw('lf', 'rf');
  for (const [a, b] of [['lfp', 'rfp'], ['lfd', 'rfd'], ['lep', 'rep'], ['lkp', 'rkp']]) { o[a] = pose[b] && (a.endsWith('fd') ? mx(pose[b]) : pose[b]); o[b] = pose[a] && (a.endsWith('fd') ? mx(pose[a]) : pose[a]); }
  if (pose.p) o.p = [-pose.p[0], pose.p[1], pose.p[2]];
  if (pose.pr) o.pr = [pose.pr[0], -pose.pr[1], -pose.pr[2]];
  if (pose.b) o.b = [pose.b[0], -pose.b[1], -pose.b[2]];
  for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
  return o;
};
const rep = (A, B, up = 1.1, down = 1.5, extra = {}) => ({ frames: [A, B], dur: [up, down], hold: [0.12, 0.12], ...extra });

// ---------- equipment presets ----------
const BB = (o = {}) => ({ t: 'barbell', ...o });
const DB = (o = {}) => ({ t: 'db', ...o });
const flatBench = (z = -0.15) => ({ t: 'bench', pos: [0, 0.45, z] });
const PRONE_FEET = { lf: [0.1, 0.14, -0.85], rf: [-0.1, 0.14, -0.85], lfd: [0, -0.75, 0.66], rfd: [0, -0.75, 0.66] };

// ---------- squat family ----------
function squat(load = 'none') {
  const feet = F([0.15, 0.075, 0.02]);
  const A = stand({ ...feet, b: [4, 0, 0] });
  const B = { p: [0, 0.52, -0.2], pr: [36, 0, 0], b: [6, 0, 0], h: [-28, 0], ...feet, kp: [0.7, 0, 1] };
  const props = [];
  let hands = {};
  if (load === 'back') { hands = { ...H({ c: [0.4, 0.03, -0.08] }), ep: [0.4, -1, -0.5] }; props.push(BB()); }
  if (load === 'front') { hands = { ...H({ c: [0.2, -0.01, 0.13] }), ep: [0.35, 0.15, 1] }; props.push(BB()); }
  if (load === 'goblet') { hands = { ...H({ c: [0.055, -0.17, 0.2] }), ep: [0.3, -1, 0.15] }; props.push(DB({ grip: 'vert', r: 0.09 })); }
  if (load === 'none') { Object.assign(B, H({ c: [0.13, -0.08, 0.5] })); }
  if (load === 'hack') {
    hands = { ...H({ c: [0.26, 0.04, 0.05] }), ep: [0.3, -1, 0] };
    A.pr = [-12, 0, 0]; B.pr = [-4, 0, 0]; B.p = [0, 0.58, -0.32]; B.b = [0, 0, 0];
    Object.assign(A, F([0.15, 0.13, 0.32])); Object.assign(B, F([0.15, 0.13, 0.32]));
    A.p = [0, 0.97, -0.1];
    props.push({ t: 'follow', frame: 'C', off: [0, -0.22, -0.14], size: [0.42, 0.06, 0.62], rot: [90, 0, 0] },
      { t: 'follow', frame: 'C', off: [0, 0.03, -0.02], size: [0.5, 0.07, 0.14], rot: [0, 0, 0] },
      { t: 'pad', pos: [0, 0.06, 0.32], size: [0.7, 0.05, 0.42], rot: [-10, 0, 0] },
      { t: 'tube', a: [0.3, 0, -0.9], b: [0.3, 1.9, -0.25] }, { t: 'tube', a: [-0.3, 0, -0.9], b: [-0.3, 1.9, -0.25] });
  }
  Object.assign(A, hands); Object.assign(B, hands);
  return rep(A, B, 1.5, 1.2, { frames: [A, B], dur: [1.6, 1.2], props });
}

function wallSit() {
  const P = { p: [0, 0.5, -0.2], b: [0, 0, 0], ...F([0.15, 0.075, 0.27]), ...H({ p: [0.16, 0.04, 0.4] }), ep: [0.6, 0, -0.5] };
  return { frames: [P, { ...P, b: [2, 0, 0] }], dur: [1.6, 1.6], props: [{ t: 'pad', pos: [0, 0.9, -0.36], size: [1.3, 0.06, 1.8], rot: [90, 0, 0] }], cam: { yaw: 60 } };
}

function splitSquat(kind = 'split', load = 'db') {
  let A, B;
  const props = [];
  if (kind === 'bulgarian') {
    const feet = { lf: [0.11, 0.075, 0.42], rf: [-0.11, 0.53, -0.62], rfp: 150, rkp: [0, -1, 0.2] };
    A = { p: [0, 0.92, 0.04], pr: [8, 0, 0], ...feet };
    B = { p: [0, 0.52, -0.02], pr: [14, 0, 0], ...feet };
    props.push({ t: 'bench', pos: [0, 0.45, -0.72], rotY: 90 });
  } else if (kind === 'stepup') {
    A = { p: [0, SY, -0.05], lf: [0.11, 0.53, 0.33], rf: [-0.11, 0.075, -0.05] };
    B = { p: [0, 1.38, 0.24], pr: [4, 0, 0], lf: [0.11, 0.53, 0.33], rf: [-0.11, 0.78, 0.3], rfp: 25 };
    props.push({ t: 'box', pos: [0, 0, 0.4], size: [0.55, 0.45, 0.42] });
  } else {
    const feet = { lf: [0.11, 0.075, 0.36], rf: [-0.11, 0.12, -0.5], rfp: 55, rkp: [0, -1, 0.3] };
    A = { p: [0, 0.9, -0.05], b: [2, 0, 0], ...feet };
    B = { p: [0, 0.5, -0.07], b: [2, 0, 0], ...feet };
  }
  if (load === 'db') { Object.assign(A, H(HANG)); Object.assign(B, H(HANG)); props.push(DB({ grip: 'neutral' })); }
  if (load === 'none') { const hh = H({ p: [0.17, 0.08, 0.03] }); Object.assign(A, hh, { ep: [1, 0, -0.4] }); Object.assign(B, hh, { ep: [1, 0, -0.4] }); }
  if (kind === 'lunge') {
    // forward lunge, alternating legs
    const S = stand(H(HANG));
    const L = { p: [0, 0.52, 0.14], b: [2, 0, 0], lf: [0.11, 0.075, 0.56], rf: [-0.11, 0.12, -0.32], rfp: 60, rkp: [0, -1, 0.3], ...H(HANG) };
    if (load === 'none') Object.assign(S, H({ p: [0.17, 0.08, 0.03] }), { ep: [1, 0, -0.4] }), Object.assign(L, H({ p: [0.17, 0.08, 0.03] }), { ep: [1, 0, -0.4] });
    return { frames: [S, L, S, swapLR(L)], dur: [0.9, 1.0, 0.9, 1.0], hold: [0.1, 0.1, 0.1, 0.1], props };
  }
  return rep(A, B, 1.3, 1.1, { props });
}

function sissy() {
  const A = stand({ ...F([0.13, 0.075, 0]), ...H({ c: [0.15, -0.15, 0.45] }) });
  const B = { p: [0, 0.58, 0.16], pr: [-42, 0, 0], b: [0, 0, 0], h: [35, 0], ...F([0.13, 0.12, 0]), lfp: 40, rfp: 40, kp: [0.15, 0.2, 1], ...H({ c: [0.15, -0.05, 0.5] }) };
  return rep(A, B, 1.4, 1.2, { props: [], cam: { yaw: 75 } });
}

function legPress() {
  const seat = { lh: { p: [0.3, 0.02, 0.12] }, rh: { p: [-0.3, 0.02, 0.12] } };
  const fd = { lfd: [0, 0.78, -0.62], rfd: [0, 0.78, -0.62] };
  const A = { p: [0, 0.48, 0], pr: [-62, 0, 0], h: [35, 0], ...F([0.15, 1.08, 0.72]), ...fd, ...seat };
  const B = { ...A, ...F([0.15, 0.86, 0.42]) };
  return rep(A, B, 1.3, 1.6, {
    props: [
      { t: 'pad', pos: [0, 0.38, 0.05], size: [0.5, 0.08, 0.42] },
      { t: 'pad', pos: [0, 0.62, -0.28], size: [0.5, 0.08, 0.62], rot: [-62, 0, 0] },
      { t: 'platform', size: [0.62, 0.05, 0.5], normal: [0, 0.62, 0.78], off: 0.07, rails: [[0.3, 0.2, -0.2], [-0.3, 0.2, -0.2]] },
      { t: 'tube', a: [0.35, 0, 0.1], b: [0.35, 1.4, 1.05] }, { t: 'tube', a: [-0.35, 0, 0.1], b: [-0.35, 1.4, 1.05] },
      { t: 'tube', a: [0.35, 0, 0.1], b: [0.35, 0, 1.1] }, { t: 'tube', a: [-0.35, 0, 0.1], b: [-0.35, 0, 1.1] },
    ],
    cam: { yaw: 115, pitch: 20, dist: 4.4, ty: 0.7, tz: 0.35 },
  });
}

function legExt() {
  const base = { p: [0, 0.58, 0], pr: [-12, 0, 0], ...H({ p: [0.26, -0.05, 0.08] }) };
  const A = { ...base, ...F([0.12, 0.12, 0.48]), kp: [0.1, 1, 0.3] };
  const B = { ...base, ...F([0.12, 0.6, 0.88]), kp: [0.1, 1, 0.3] };
  return rep(A, B, 1.0, 1.6, {
    props: [
      { t: 'pad', pos: [0, 0.47, 0.18], size: [0.42, 0.08, 0.48] },
      { t: 'pad', pos: [0, 0.85, -0.17], size: [0.42, 0.07, 0.62], rot: [-78, 0, 0] },
      { t: 'roller', at: 'An', off: [0, 0.02, 0.06], pivot: [0.28, 0.55, 0.46] },
      { t: 'tube', a: [0.28, 0, 0.4], b: [0.28, 0.55, 0.46] }, { t: 'tube', a: [0, 0, 0.1], b: [0, 0.42, 0.1] },
    ],
    cam: { yaw: 70, pitch: 6 },
  });
}

function legCurl() {
  const base = { p: [0, 0.58, 0], pr: [90, 0, 0], h: [-15, 0], lh: [0.22, 0.5, 0.62], rh: [-0.22, 0.5, 0.62], ep: [0.3, -1, 0], lfd: [0, -0.2, -1], rfd: [0, -0.2, -1] };
  const A = { ...base, ...F([0.1, 0.57, -0.86]) };
  const B = { ...base, ...F([0.1, 1.02, -0.32]) };
  return rep(A, B, 1.0, 1.6, {
    props: [
      { t: 'pad', pos: [0, 0.44, 0.02], size: [0.34, 0.08, 1.3] },
      { t: 'roller', at: 'An', off: [0, 0.07, -0.02], pivot: [0.25, 0.48, -0.42] },
      { t: 'tube', a: [0, 0, 0.5], b: [0, 0.4, 0.5] }, { t: 'tube', a: [0, 0, -0.5], b: [0, 0.4, -0.5] },
      { t: 'handles', axis: 'x', len: 0.12 },
    ],
    cam: { yaw: 80, pitch: 10 },
  });
}

function nordic() {
  const feet = { ...F([0.1, 0.1, -0.42]), lfp: 70, rfp: 70, kp: [0.1, -0.4, 1] };
  const A = { p: [0, 0.5, 0.02], ...feet, ...H({ p: [0.18, 0.05, 0.06] }), ep: [1, 0, -0.3] };
  const B = { p: [0, 0.27, 0.38], pr: [62, 0, 0], ...feet, ...H({ c: [0.22, -0.32, 0.35] }), ep: [0.4, -0.5, -0.4], h: [-20, 0] };
  return rep(A, B, 2.2, 0.8, { props: [{ t: 'pad', pos: [0, 0.08, -0.42], size: [0.4, 0.08, 0.12], rot: [0, 0, 0] }, { t: 'mat', size: [0.7, 1.6] }], cam: { yaw: 80 } });
}

// ---------- hinge family ----------
function deadlift(kind = 'conv') {
  const feet = F([0.13, 0.075, 0]);
  if (kind === 'conv') {
    const A = { p: [0, 0.6, -0.28], pr: [58, 0, 0], b: [4, 0, 0], h: [-35, 0], ...feet, ...H([0.23, 0.225, 0.05]), kp: [0.3, 0, 1] };
    const B = stand({ ...feet, pr: [-3, 0, 0], ...H([0.23, 0.74, 0.08]) });
    return rep(A, B, 1.4, 1.3, { props: [BB()] });
  }
  const top = stand({ ...feet, ...H([0.22, 0.75, 0.09]) });
  const bot = { p: [0, 0.9, -0.22], pr: [74, 0, 0], h: [-30, 0], ...feet, ...H([0.22, 0.4, 0.14]) };
  if (kind === 'db') { Object.assign(top, H([0.2, 0.74, 0.07])); Object.assign(bot, H([0.17, 0.38, 0.13])); return rep(top, bot, 1.6, 1.1, { props: [DB({ grip: 'pron' })] }); }
  return rep(top, bot, 1.6, 1.1, { props: [BB()] });
}

function slRdl() {
  const A = stand({ lf: [0.1, 0.075, 0], rf: [-0.1, 0.14, -0.12], rfp: 20, ...H(HANG) });
  const B = { p: [0, 0.9, -0.08], pr: [80, 0, 0], h: [-30, 0], lf: [0.1, 0.075, 0], rf: { p: [-0.1, -0.86, -0.06] }, rfd: [0, -1, -0.1], ...H({ s: [0.02, -0.6, 0.04] }) };
  return rep(A, B, 1.6, 1.3, { props: [DB({ grip: 'neutral' })] });
}

function swing(kind = 'kb') {
  const feet = F([0.2, 0.075, 0]);
  const A = { p: [0, 0.8, -0.24], pr: [62, 0, 0], h: [-35, 0], ...feet, lh: [0.025, 0.46, -0.12], rh: [-0.025, 0.46, -0.12], kp: [0.3, 0, 1] };
  const B = stand({ ...feet, pr: [-4, 0, 0], lh: [0.025, 1.38, 0.6], rh: [-0.025, 1.38, 0.6] });
  if (kind === 'cable') {
    Object.assign(B, { lh: [0.04, 0.86, 0.26], rh: [-0.04, 0.86, 0.26] });
    return rep(A, B, 0.9, 1.3, { props: [{ t: 'tower', pos: [0, 0, -1.5], py: 0.15, hand: 'mid', att: 'rope' }], cam: { yaw: 75 } });
  }
  return { frames: [A, B], dur: [0.55, 0.7], hold: [0.05, 0.15], props: [{ t: 'kb' }], cam: { yaw: 70 } };
}

function hipThrust(kind = 'bb') {
  const feet = F([0.15, 0.075, 0.46]);
  if (kind === 'bridge') {
    const fl = { lf: [0.12, 0.075, 0.42], rf: { p: [-0.1, -0.86, 0.18] }, rfd: [0, 0.5, 0.86], ...H([0.26, 0.04, -0.3]) };
    const A = { p: [0, 0.13, 0.02], pr: [-95, 0, 0], h: [20, 0], ...fl };
    const B = { p: [0, 0.42, 0.02], pr: [-128, 0, 0], h: [45, 0], ...fl };
    return rep(A, B, 0.9, 1.3, { props: [{ t: 'mat', size: [0.7, 1.7], pos: [0, 0, 0] }], cam: { yaw: 85, pitch: 10 } });
  }
  const bar = { ...H({ p: [0.3, 0.06, 0.16] }), ep: [0.5, 0.2, 1] };
  const A = { p: [0, 0.24, 0.02], pr: [-58, 0, 0], h: [38, 0], ...feet, ...bar };
  const B = { p: [0, 0.52, 0.06], pr: [-88, 0, 0], h: [62, 0], ...feet, ...bar };
  return rep(A, B, 0.9, 1.4, { props: [{ t: 'bench', pos: [0, 0.45, -0.62], rotY: 90, len: 1.1 }, BB({ plate: 0.2 })], cam: { yaw: 80, pitch: 10 } });
}

// ---------- horizontal push ----------
const BENCH_BODY = { p: [0, 0.56, 0.26], pr: [-90, 0, 0], ...F([0.28, 0.075, 0.72]), kp: [0.25, 0, 1] };
function benchPress(impl = 'bb') {
  if (impl === 'bb') return rep({ ...BENCH_BODY, ...H([0.3, 1.16, -0.16]) }, { ...BENCH_BODY, ...H([0.3, 0.74, -0.09]) }, 1.5, 1.1, { props: [flatBench(), BB(), { t: 'tube', a: [0.55, 0, -0.38], b: [0.55, 1.15, -0.38] }, { t: 'tube', a: [-0.55, 0, -0.38], b: [-0.55, 1.15, -0.38] }], cam: { yaw: 58, pitch: 18 } });
  return rep({ ...BENCH_BODY, ...H([0.19, 1.14, -0.16]), ep: [0.6, -0.1, -1] }, { ...BENCH_BODY, ...H([0.36, 0.74, -0.12]), ep: [0.6, -0.1, -1] }, 1.5, 1.1, { props: [flatBench(), DB({ grip: 'pron' })], cam: { yaw: 58, pitch: 18 } });
}
function inclinePress(impl = 'db') {
  const body = { p: [0, 0.57, 0.07], pr: [-55, 0, 0], h: [20, 0], ...F([0.25, 0.075, 0.55]) };
  const props = [{ t: 'bench', pos: [0, 0.45, 0.1], incline: 35 }];
  if (impl === 'bb') { props.push(BB()); return rep({ ...body, ...H([0.3, 1.45, -0.32]) }, { ...body, ...H([0.3, 1.0, -0.26]) }, 1.5, 1.1, { props, cam: { yaw: 60, pitch: 12 } }); }
  props.push(DB({ grip: 'pron' }));
  return rep({ ...body, ...H([0.2, 1.44, -0.32]) }, { ...body, ...H([0.38, 0.98, -0.28]), ep: [0.6, -0.1, -1] }, 1.5, 1.1, { props, cam: { yaw: 60, pitch: 12 } });
}
function pushup(kind = 'std') {
  const ep = { ep: [0.45, -1, 0.1] };
  let A = { p: [0, 0.43, -0.03], pr: [68, 0, 0], h: [-15, 0], ...PRONE_FEET, ...H([0.26, 0.03, 0.42]), ...ep };
  let B = { p: [0, 0.18, 0.03], pr: [85, 0, 0], h: [-15, 0], ...PRONE_FEET, ...H([0.26, 0.03, 0.42]), ...ep };
  const props = [{ t: 'mat', size: [0.7, 1.7], pos: [0, 0, -0.2] }];
  if (kind === 'diamond') { Object.assign(A, H([0.06, 0.03, 0.4]), { ep: [0.12, -1, -0.2] }); Object.assign(B, H([0.06, 0.03, 0.4]), { ep: [0.12, -1, -0.2] }); }
  if (kind === 'decline') {
    const df = { lf: [0.1, 0.56, -0.85], rf: [-0.1, 0.56, -0.85], lfd: [0, -0.6, 0.8], rfd: [0, -0.6, 0.8] };
    A = { ...A, ...df, p: [0, 0.6, 0.02], pr: [88, 0, 0] };
    B = { ...B, ...df, p: [0, 0.36, 0.02], pr: [103, 0, 0], h: [-25, 0] };
    props.push({ t: 'bench', pos: [0, 0.45, -0.95], rotY: 90, len: 0.9 });
  }
  if (kind === 'pike') {
    const pf = { lf: [0.12, 0.1, -0.62], rf: [-0.12, 0.1, -0.62], lfd: [0, -0.4, 0.92], rfd: [0, -0.4, 0.92] };
    A = { p: [0, 0.92, -0.14], pr: [140, 0, 0], h: [10, 0], ...pf, ...H([0.25, 0.03, 0.32]), ep: [0.5, -0.4, -1] };
    B = { p: [0, 0.84, -0.06], pr: [158, 0, 0], h: [10, 0], ...pf, ...H([0.25, 0.03, 0.32]), ep: [0.5, -0.4, -1] };
  }
  if (kind === 'archer') {
    Object.assign(A, H([0.5, 0.03, 0.42]));
    B = { ...B, p: [0.13, 0.22, 0.03], pr: [84, 0, 6], ...H([0.5, 0.03, 0.42]) };
    return { frames: [A, B, A, swapLR(B)], dur: [1.1, 1.0, 1.1, 1.0], hold: [0.1, 0.1, 0.1, 0.1], props, cam: { yaw: 30, pitch: 18 } };
  }
  if (kind === 'clap') {
    const C = { ...A, p: [0, 0.6, -0.05], pr: [60, 0, 0], ...H({ c: [0.03, -0.22, 0.3] }), ep: [0.4, -1, 0] };
    return { frames: [A, B, C], dur: [0.7, 0.3, 0.45], hold: [0.1, 0, 0], props, cam: { yaw: 55, pitch: 14 } };
  }
  return rep(A, B, 1.2, 0.9, { props, cam: { yaw: 55, pitch: 14 } });
}
function dips() {
  const feet = { ...F([0.08, 0.66, -0.36]), lfp: 30, rfp: 30 };
  const A = { p: [0, 1.36, -0.05], pr: [8, 0, 0], ...feet, ...H([0.27, 1.24, 0]), ep: [0.15, -0.3, -1] };
  const B = { p: [0, 1.02, -0.13], pr: [24, 0, 0], ...F([0.08, 0.32, -0.46]), lfp: 30, rfp: 30, ...H([0.27, 1.24, 0]), ep: [0.15, -0.3, -1] };
  return rep(A, B, 1.5, 1.1, { props: [{ t: 'dipbars' }], cam: { yaw: 55, pitch: 8 } });
}
function fly(kind = 'db') {
  if (kind === 'db') return rep({ ...BENCH_BODY, ...H([0.1, 1.13, -0.18]), ep: [1, 0, -0.6] }, { ...BENCH_BODY, ...H([0.64, 0.68, -0.16]), ep: [0.3, 0, -1] }, 1.6, 1.1, { props: [flatBench(), DB({ grip: 'neutral' })], cam: { yaw: 40, pitch: 22 } });
  if (kind === 'cable') {
    const st = { pr: [12, 0, 0], lf: [0.12, 0.075, 0.16], rf: [-0.12, 0.12, -0.26], rfp: 25 };
    const A = stand({ ...st, ...H([0.72, 1.58, -0.04]), ep: [0.3, 0.3, -1] });
    const B = stand({ ...st, ...H([0.07, 1.24, 0.46]), ep: [0.8, 0, -1] });
    return rep(A, B, 1.6, 1.1, { props: [{ t: 'tower', pos: [0.95, 0, -0.12], py: 1.95, hand: 'l', att: 'none' }, { t: 'tower', pos: [-0.95, 0, -0.12], py: 1.95, hand: 'r', att: 'none' }, { t: 'handles', axis: 'y', len: 0.12 }], cam: { yaw: 25, pitch: 6 } });
  }
  // pec deck
  const seat = { p: [0, 0.6, 0], pr: [-6, 0, 0], ...F([0.16, 0.075, 0.45]) };
  return rep({ ...seat, ...H([0.62, 1.24, 0.06]), ep: [0, -1, -0.3] }, { ...seat, ...H([0.08, 1.24, 0.42]), ep: [0, -1, -0.3] }, 1.6, 1.1, { props: machineSeat({ levers: [[0.14, 1.85, 0.0], [-0.14, 1.85, 0.0]], axis: 'y' }), cam: { yaw: 30, pitch: 10 } });
}
function machineSeat({ levers, axis = 'y', back = true, chestPad = false } = {}) {
  const out = [
    { t: 'pad', pos: [0, 0.47, 0.1], size: [0.46, 0.08, 0.42] },
    { t: 'tube', a: [0, 0, 0.1], b: [0, 0.43, 0.1] },
    { t: 'tube', a: [0, 0, -0.45], b: [0, 2.0, -0.45] },
  ];
  if (back) out.push({ t: 'pad', pos: [0, 0.95, -0.2], size: [0.44, 0.07, 0.72], rot: [-84, 0, 0] });
  if (chestPad) out.push({ t: 'pad', pos: [0, 1.12, 0.3], size: [0.4, 0.07, 0.42], rot: [-90, 0, 0] });
  if (levers) out.push({ t: 'handles', axis, len: 0.13, levers });
  return out;
}
function chestPress() {
  const seat = { p: [0, 0.6, 0], pr: [-8, 0, 0], ...F([0.16, 0.075, 0.45]), ep: [0.7, -0.6, -1] };
  return rep({ ...seat, ...H([0.24, 1.15, 0.72]) }, { ...seat, ...H([0.26, 1.12, 0.2]) }, 1.5, 1.1, { props: machineSeat({ levers: [[0.42, 1.9, -0.3], [-0.42, 1.9, -0.3]], axis: 'y' }), cam: { yaw: 40, pitch: 10 } });
}

// ---------- vertical push ----------
function press(kind = 'bb') {
  if (kind === 'bb' || kind === 'push') {
    const feet = F([0.14, 0.075, 0]);
    const A = stand({ ...feet, ...H({ c: [0.24, 0.02, 0.15] }), ep: [0.25, -0.6, 1], h: [5, 0] });
    const B = stand({ ...feet, ...H({ c: [0.24, 0.6, 0.03] }), ep: [0.6, -0.3, 0.6] });
    if (kind === 'push') {
      const D = { ...A, p: [0, 0.86, -0.04], pr: [4, 0, 0] };
      const C = { ...B, lfp: 25, rfp: 25, p: [0, SY + 0.05, 0] };
      return { frames: [A, D, C], dur: [0.6, 0.35, 1.3], hold: [0.15, 0, 0.15], props: [BB()], cam: { yaw: 40 } };
    }
    return rep(A, B, 1.3, 1.4, { props: [BB()], cam: { yaw: 40 } });
  }
  if (kind === 'machine') {
    const seat = { p: [0, 0.6, 0], pr: [-6, 0, 0], ...F([0.16, 0.075, 0.45]) };
    return rep({ ...seat, ...H({ c: [0.27, 0.06, 0.1] }), ep: [1, -0.7, 0] }, { ...seat, ...H({ c: [0.2, 0.6, 0.06] }), ep: [1, -0.4, 0] }, 1.4, 1.3, { props: machineSeat({ levers: [[0.3, 0.9, -0.55], [-0.3, 0.9, -0.55]], axis: 'z' }), cam: { yaw: 40 } });
  }
  // seated dumbbell (db, arnold)
  const seat = { p: [0, 0.57, 0.04], pr: [-6, 0, 0], ...F([0.24, 0.075, 0.5]) };
  const props = [{ t: 'bench', pos: [0, 0.45, 0.1], incline: 84 }, DB({ grip: kind === 'arnold' ? 'neutral' : 'pron' })];
  const low = kind === 'arnold' ? { ...H({ c: [0.1, -0.03, 0.2] }), ep: [0.2, -1, 0.6] } : { ...H({ c: [0.3, 0.04, 0.06] }), ep: [1, -0.6, 0.1] };
  return rep({ ...seat, ...low }, { ...seat, ...H({ c: [0.17, 0.6, 0.02] }), ep: [1, -0.4, 0] }, 1.3, 1.4, { props, cam: { yaw: 38 } });
}
function lateral(kind = 'db') {
  if (kind === 'cable') {
    const A = stand({ lh: { s: [-0.12, -0.56, 0.1] }, rh: { p: [-0.18, 0.06, 0.04] }, rep: [-1, 0, -0.4], ep: [0.2, 1, -0.2] });
    const B = { ...A, lh: { s: [0.58, -0.06, 0.06] } };
    return rep(A, B, 1.1, 1.5, { props: [{ t: 'tower', pos: [-0.55, 0, 0.05], py: 0.15, hand: 'l', att: 'none' }, { t: 'handles', axis: 'z', len: 0.1 }], cam: { yaw: 20 } });
  }
  if (kind === 'prone-y' || kind === 'prone-t') {
    const body = { p: [0, 0.12, 0], pr: [90, 0, 0], h: [-12, 0], ...F([0.1, 0.06, -0.88]), lfd: [0, -0.6, -0.8], rfd: [0, -0.6, -0.8] };
    const y = kind === 'prone-y';
    return rep({ ...body, ...H(y ? [0.42, 0.06, 1.05] : [0.74, 0.05, 0.5]), ep: [0, 1, 0] }, { ...body, ...H(y ? [0.45, 0.3, 1.0] : [0.74, 0.27, 0.48]), ep: [0, 1, 0] }, 1.2, 1.4, { props: [{ t: 'mat', size: [0.8, 1.9], pos: [0, 0, 0] }], cam: { yaw: 38, pitch: 22 } });
  }
  const A = stand({ ...H({ s: [0.05, -0.6, 0.06] }), ep: [0.2, 1, -0.2] });
  const B = stand({ ...H({ s: [0.58, -0.06, 0.06] }), ep: [0.2, 1, -0.2] });
  return rep(A, B, 1.1, 1.5, { props: [DB({ grip: 'pron' })], cam: { yaw: 18 } });
}

// ---------- pulls ----------
function row(kind = 'bb') {
  if (kind === 'bb') {
    const base = { p: [0, 0.82, -0.2], pr: [55, 0, 0], h: [-30, 0], ...F([0.14, 0.075, 0]) };
    return rep({ ...base, ...H({ s: [0.06, -0.6, 0.05] }) }, { ...base, ...H({ c: [0.23, -0.33, 0.16] }), ep: [0.25, 0.4, -1] }, 1.0, 1.5, { props: [BB()], cam: { yaw: 70 } });
  }
  if (kind === 'db') {
    const base = { p: [-0.04, 0.84, -0.22], pr: [76, 0, 0], h: [-25, 0], lf: [0.2, 0.075, -0.05], rf: [-0.18, 0.5, -0.62], rfd: [0, -0.15, -1], rkp: [0, -1, 0.4], rh: [-0.22, 0.47, 0.32] };
    return rep({ ...base, lh: { s: [0, -0.6, 0.03] } }, { ...base, lh: { s: [0.03, -0.16, -0.18] }, lep: [0.1, 0.4, -1] }, 1.0, 1.4, { props: [{ t: 'bench', pos: [-0.2, 0.45, -0.15], len: 1.15 }, DB({ hand: 'l', grip: 'neutral' })], cam: { yaw: 70, pitch: 14 } });
  }
  if (kind === 'cable') {
    const base = { p: [0, 0.42, 0], ...F([0.14, 0.24, 0.72]), lfd: [0, 0.6, 0.8], rfd: [0, 0.6, 0.8] };
    return rep({ ...base, pr: [22, 0, 0], ...H([0.07, 0.68, 0.74]) }, { ...base, pr: [-8, 0, 0], ...H([0.07, 0.8, 0.22]), ep: [0.2, 0, -1] }, 1.0, 1.5, {
      props: [{ t: 'pad', pos: [0, 0.3, -0.05], size: [0.34, 0.07, 0.9] }, { t: 'pad', pos: [0, 0.3, 0.82], size: [0.5, 0.36, 0.06], rot: [-35, 0, 0] }, { t: 'tower', pos: [0, 0, 1.25], py: 0.45, hand: 'mid', att: 'none', frame: true }, { t: 'handles', axis: 'y', len: 0.1 }],
      cam: { yaw: 72, pitch: 10 },
    });
  }
  if (kind === 'inverted') {
    const fe = { ...F([0.1, 0.08, 1.0]), lfd: [0, 0.9, 0.4], rfd: [0, 0.9, 0.4] };
    return rep({ p: [0, 0.28, 0.14], pr: [-77, 0, 0], h: [10, 0], ...fe, ...H([0.36, 1.0, -0.36]) }, { p: [0, 0.52, 0.24], pr: [-60, 0, 0], h: [10, 0], ...fe, ...H([0.36, 1.0, -0.36]), ep: [0.4, 0, -1] }, 1.0, 1.4, { props: [{ t: 'pullbar', h: 1.0, w: 1.3, z: -0.36 }], cam: { yaw: 70, pitch: 8 } });
  }
  if (kind === 'machine') {
    const seat = { p: [0, 0.6, 0], pr: [12, 0, 0], ...F([0.16, 0.075, 0.42]) };
    return rep({ ...seat, ...H([0.2, 1.14, 0.72]) }, { ...seat, ...H([0.2, 1.12, 0.22]), ep: [0.4, 0.2, -1] }, 1.0, 1.5, { props: machineSeat({ back: false, chestPad: true, levers: [[0.2, 1.95, 0.6], [-0.2, 1.95, 0.6]], axis: 'y' }), cam: { yaw: 70 } });
  }
  if (kind === 'face') {
    const st = stand({ pr: [-5, 0, 0], ...F([0.14, 0.075, 0]) });
    return rep({ ...st, ...H({ c: [0.08, 0.08, 0.6] }), ep: [1, 0.3, -0.3] }, { ...st, ...H({ c: [0.22, 0.16, 0.1] }), ep: [1, 0.3, -0.3] }, 1.0, 1.4, { props: [{ t: 'tower', pos: [0, 0, 1.35], py: 1.72, hand: 'mid', att: 'rope' }], cam: { yaw: 120, pitch: 10 } });
  }
  if (kind === 'reverse-fly') {
    const base = { p: [0, 0.86, -0.2], pr: [72, 0, 0], h: [-30, 0], ...F([0.13, 0.075, 0]) };
    return rep({ ...base, ...H({ s: [0.03, -0.58, 0.02] }), ep: [0.2, 0, -1] }, { ...base, ...H({ s: [0.56, -0.12, 0] }), ep: [0.2, 0, -1] }, 1.1, 1.4, { props: [DB({ grip: 'neutral' })], cam: { yaw: 30, pitch: 14 } });
  }
  return null;
}
function pullup(kind = 'pull') {
  const w = kind === 'chin' ? 0.17 : 0.34;
  const legs = (y) => ({ ...F([0.06, y, -0.24]), lfp: 30, rfp: 30 });
  const ep = kind === 'chin' ? [0.2, -1, 0.4] : [0.7, -0.6, -0.3];
  if (kind === 'knee' || kind === 'leg') {
    const A = { p: [0, 1.25, 0], pr: [-4, 0, 0], ...legs(0.46), ...H([0.34, 2.3, 0]) };
    const B = kind === 'knee' ? { p: [0, 1.27, 0.02], pr: [-18, 0, 0], ...F([0.08, 1.05, 0.36]), lfp: 30, rfp: 30, ...H([0.34, 2.3, 0]) }
      : { p: [0, 1.27, 0.04], pr: [-24, 0, 0], ...F([0.08, 1.3, 0.86]), lfp: 20, rfp: 20, ...H([0.34, 2.3, 0]) };
    return rep(A, B, 1.0, 1.4, { props: [{ t: 'pullbar' }], cam: { yaw: 62, pitch: 4 } });
  }
  const A = { p: [0, 1.24, 0], pr: [-5, 0, 0], ...legs(0.46), ...H([w, 2.3, 0]), ep };
  const B = { p: [0, 1.62, 0.03], pr: [-10, 0, 0], h: [-10, 0], ...legs(0.84), ...H([w, 2.3, 0]), ep };
  return rep(A, B, 1.2, 1.5, { props: [{ t: 'pullbar' }], cam: { yaw: 40, pitch: 4 } });
}
function pulldown(kind = 'lat') {
  if (kind === 'straight') {
    const st = stand({ pr: [22, 0, 0], ...F([0.13, 0.075, 0]) });
    return rep({ ...st, ...H([0.25, 1.62, 0.6]), ep: [0.3, 0, -1] }, { ...st, ...H([0.25, 0.86, 0.26]), ep: [0.3, 0, -1] }, 1.0, 1.5, { props: [{ t: 'tower', pos: [0, 0, 1.05], py: 1.95, hand: 'mid', att: 'bar' }], cam: { yaw: 72 } });
  }
  const seat = { p: [0, 0.6, 0], pr: [-12, 0, 0], h: [12, 0], ...F([0.17, 0.075, 0.5]) };
  return rep({ ...seat, ...H([0.42, 2.02, 0.12]), ep: [0.7, -0.6, -0.3] }, { ...seat, ...H([0.42, 1.18, 0.1]), ep: [0.7, -0.6, -0.3] }, 1.2, 1.5, {
    props: [
      { t: 'pad', pos: [0, 0.47, 0.08], size: [0.44, 0.08, 0.4] },
      { t: 'pad', pos: [0, 0.8, 0.36], size: [0.5, 0.09, 0.14] },
      { t: 'tube', a: [0, 0, -0.45], b: [0, 2.5, -0.45] }, { t: 'tube', a: [0, 2.5, -0.45], b: [0, 2.5, 0.12] },
      { t: 'tower', pos: [0, 0, 0.12], py: 2.45, hand: 'mid', att: 'bar', frame: false },
    ],
    cam: { yaw: 45, pitch: 6 },
  });
}

// ---------- arms ----------
function curl(kind = 'ez') {
  const ep = { ep: [0.05, -0.35, -1] };
  const x = kind === 'ez' || kind === 'cable' ? -0.02 : 0.03;
  const A = stand({ ...H({ s: [x, -0.6, 0.07] }), ...ep });
  const B = stand({ ...H({ s: [x, -0.07, 0.22] }), ...ep });
  if (kind === 'iso') { const M = stand({ ...H({ s: [-0.03, -0.32, 0.29] }), ...ep }); return { frames: [M, { ...M, b: [2, 0, 0] }], dur: [1.2, 1.2], props: [{ t: 'handles', axis: 'x', len: 0.2 }] }; }
  const props = kind === 'ez' ? [BB({ kind: 'ez', plate: 0.13, plates: 1 })] : kind === 'cable' ? [{ t: 'tower', pos: [0, 0, 0.6], py: 0.12, hand: 'mid', att: 'bar' }] : [DB({ grip: 'neutral' })];
  return rep(A, B, 1.0, 1.5, { props, cam: { yaw: 50 } });
}
function triceps(kind = 'pushdown') {
  if (kind === 'pushdown') {
    const st = stand({ pr: [10, 0, 0], ...F([0.14, 0.075, 0]), ep: [0.05, -0.4, -1] });
    return rep({ ...st, ...H({ c: [0.07, -0.22, 0.3] }) }, { ...st, ...H({ c: [0.08, -0.6, 0.17] }) }, 0.9, 1.4, { props: [{ t: 'tower', pos: [0, 0, 0.45], py: 2.0, hand: 'mid', att: 'rope' }], cam: { yaw: 62 } });
  }
  if (kind === 'overhead') {
    const st = stand({ ep: [0.15, 1, 0.4] });
    return rep({ ...st, ...H({ c: [0.03, 0.2, -0.14] }) }, { ...st, ...H({ c: [0.03, 0.62, 0.04] }) }, 1.0, 1.5, { props: [DB({ grip: 'vert', r: 0.09 })], cam: { yaw: 55 } });
  }
  if (kind === 'cable-oh') {
    const st = { p: [0, SY - 0.02, 0], pr: [28, 0, 0], lf: [0.12, 0.075, 0.25], rf: [-0.12, 0.12, -0.3], rfp: 25, ep: [0.15, 1, 0.4] };
    return rep({ ...st, ...H({ c: [0.06, 0.16, -0.08] }) }, { ...st, ...H({ c: [0.06, 0.55, 0.34] }) }, 1.0, 1.5, { props: [{ t: 'tower', pos: [0, 0, -0.8], py: 1.3, hand: 'mid', att: 'rope' }], cam: { yaw: 70 } });
  }
  // skull crusher
  return rep({ ...BENCH_BODY, ...H([0.12, 1.14, -0.2]), ep: [0.1, 0.2, 1] }, { ...BENCH_BODY, ...H([0.12, 0.84, -0.47]), ep: [0.1, 0.2, 1] }, 1.0, 1.6, { props: [flatBench(), BB({ kind: 'ez', plate: 0.13, plates: 1 })], cam: { yaw: 60, pitch: 18 } });
}

// ---------- calves ----------
function calf(kind = 'stand') {
  if (kind === 'seated') {
    const base = { p: [0, 0.58, 0], pr: [-4, 0, 0], ...H({ p: [0.2, 0.15, 0.4] }), ep: [1, -0.5, 0] };
    return rep({ ...base, ...F([0.12, 0.17, 0.44]), lfp: -15, rfp: -15 }, { ...base, ...F([0.12, 0.28, 0.44]), lfp: 38, rfp: 38 }, 0.8, 1.2, {
      props: [{ t: 'pad', pos: [0, 0.47, 0.05], size: [0.44, 0.08, 0.4] }, { t: 'roller', at: 'Kn', off: [0, 0.07, -0.02] }, { t: 'pad', pos: [0, 0.07, 0.55], size: [0.5, 0.08, 0.24] }],
      cam: { yaw: 70 },
    });
  }
  const one = kind === 'single';
  const lift = (y, fp) => one
    ? { p: [0, SY + y, 0], lf: [0.1, 0.075 + 0.08 + y, 0.03], lfp: fp, rf: { p: [-0.07, -0.72, -0.22] }, rfd: [0, -0.7, -0.4], lh: { s: [0.02, -0.6, 0.05] }, rh: [-0.35, 1.2, 0.35] }
    : { p: [0, SY + y, 0], ...F([0.12, 0.075 + 0.08 + y, 0.03]), lfp: fp, rfp: fp, ...H(HANG) };
  return rep(lift(0.0, -12), lift(0.11, 38), 0.8, 1.2, { props: [{ t: 'pad', pos: [0, 0.04, 0.12], size: [0.6, 0.08, 0.2] }, ...(one ? [{ t: 'tube', a: [-0.35, 0, 0.42], b: [-0.35, 1.5, 0.42] }] : [DB({ grip: 'neutral' })])], cam: { yaw: 70, pitch: 4 } });
}

// ---------- core ----------
function plank(kind = 'front') {
  if (kind === 'side') {
    const A = { p: [0.04, 0.33, 0], pr: [0, 0, 78], ...{ lf: [0.86, 0.21, 0.02], rf: [0.86, 0.09, -0.02] }, lfd: [0, 0, 1], rfd: [0, 0, 1], rh: [-0.42, 0.04, 0.3], rep: [-0.2, -1, 0], lh: { s: [0, 0.6, 0] } };
    return { frames: [A, { ...A, p: [0.04, 0.35, 0] }], dur: [1.5, 1.5], props: [{ t: 'mat', size: [1.8, 0.7], pos: [0.2, 0, 0.1] }], cam: { yaw: 8, pitch: 12 } };
  }
  if (kind === 'hollow') {
    const A = { p: [0, 0.12, 0], pr: [-100, 0, 0], b: [-10, 0, 0], h: [30, 0], ...F([0.08, 0.32, 0.86]), lfd: [0, 0.2, 1], rfd: [0, 0.2, 1], ...H([0.2, 0.35, -1.05]), ep: [0.2, 0, 1] };
    return { frames: [A, { ...A, ...F([0.08, 0.36, 0.86]) }], dur: [1.4, 1.4], props: [{ t: 'mat', size: [0.7, 1.9] }], cam: { yaw: 80, pitch: 10 } };
  }
  const A = { p: [0, 0.27, -0.1], pr: [79, 0, 0], h: [-10, 0], ...PRONE_FEET, lf: [0.1, 0.12, -0.95], rf: [-0.1, 0.12, -0.95], ...H([0.1, 0.05, 0.74]), ep: [0.1, -0.2, 1] };
  return { frames: [A, { ...A, p: [0, 0.285, -0.1] }], dur: [1.5, 1.5], props: [{ t: 'mat', size: [0.7, 1.8], pos: [0, 0, -0.1] }], cam: { yaw: 70, pitch: 12 } };
}
function deadBug() {
  const A = { p: [0, 0.12, 0], pr: [-90, 0, 0], h: [10, 0], ...F([0.12, 0.56, 0.43]), ...H([0.2, 0.74, -0.45]) };
  const B = { ...A, lh: [0.2, 0.1, -1.05], rf: [-0.12, 0.16, 0.86] };
  return { frames: [A, B, A, swapLR(B)], dur: [1.0, 1.0, 1.0, 1.0], hold: [0.1, 0.15, 0.1, 0.15], props: [{ t: 'mat', size: [0.7, 1.9] }], cam: { yaw: 70, pitch: 18 } };
}
function cableCrunch() {
  const knees = { ...F([0.12, 0.1, -0.42]), lfp: 70, rfp: 70, kp: [0.1, -0.5, 1], ...H({ c: [0.09, 0.12, 0.12] }), ep: [0.3, -0.3, 1] };
  return rep({ p: [0, 0.52, 0.02], pr: [14, 0, 0], b: [8, 0, 0], ...knees }, { p: [0, 0.48, -0.02], pr: [32, 0, 0], b: [55, 0, 0], h: [20, 0], ...knees }, 1.0, 1.5, { props: [{ t: 'tower', pos: [0, 0, 0.8], py: 2.0, hand: 'mid', att: 'rope' }, { t: 'mat', size: [0.7, 1.0], pos: [0, 0, -0.1] }], cam: { yaw: 72 } });
}
function abWheel() {
  const k = { ...F([0.1, 0.1, -0.42]), lfp: 70, rfp: 70, kp: [0.1, -0.5, 1] };
  return rep({ p: [0, 0.48, 0.02], pr: [62, 0, 0], h: [-15, 0], ...k, ...H([0.08, 0.1, 0.42]) }, { p: [0, 0.3, 0.3], pr: [82, 0, 0], h: [-15, 0], ...k, ...H([0.08, 0.1, 1.18]) }, 1.8, 1.4, { props: [{ t: 'wheel' }, { t: 'mat', size: [0.7, 1.9], pos: [0, 0, 0.2] }], cam: { yaw: 70, pitch: 12 } });
}
function twist() {
  const base = { p: [0, 0.14, 0], pr: [-42, 0, 0], h: [10, 0], ...F([0.1, 0.36, 0.58]), lfd: [0, 0.3, 1], rfd: [0, 0.3, 1], lh: { c: [0.06, -0.28, 0.32] }, rh: { c: [-0.06, -0.28, 0.32] } };
  return { frames: [{ ...base, b: [0, 38, 0] }, { ...base, b: [0, -38, 0] }], dur: [0.75, 0.75], hold: [0.1, 0.1], props: [{ t: 'plate', r: 0.17 }, { t: 'mat', size: [0.8, 1.4] }], cam: { yaw: 25, pitch: 16 } };
}
function pallof() {
  const st = stand({ ...F([0.17, 0.075, 0]), ep: [0.3, -1, 0] });
  return rep({ ...st, lh: { c: [0.03, -0.2, 0.13] }, rh: { c: [-0.03, -0.2, 0.13] } }, { ...st, lh: { c: [0.03, -0.2, 0.6] }, rh: { c: [-0.03, -0.2, 0.6] } }, 1.0, 1.3, { props: [{ t: 'tower', pos: [-1.1, 0, 0.3], py: 1.15, hand: 'mid', att: 'none' }, { t: 'handles', axis: 'y', len: 0.1 }], cam: { yaw: 18 } });
}
function woodchop() {
  const feet = F([0.22, 0.075, 0]);
  const A = { p: [0, SY - 0.03, 0], b: [0, -42, 0], pr: [0, -10, 0], ...feet, lfp: 20, lh: [-0.5, 1.72, 0.18], rh: [-0.56, 1.66, 0.12] };
  const B = { p: [0, 0.84, 0], b: [10, 38, 0], pr: [8, 12, 0], ...feet, rfp: 25, lh: [0.48, 0.66, 0.38], rh: [0.42, 0.62, 0.42] };
  return rep(A, B, 0.9, 1.4, { props: [{ t: 'tower', pos: [-1.0, 0, -0.25], py: 2.0, hand: 'mid', att: 'none' }, { t: 'handles', axis: 'x', len: 0.1 }], cam: { yaw: 10, pitch: 8 } });
}
function climber() {
  const top = { p: [0, 0.43, -0.03], pr: [68, 0, 0], h: [-15, 0], ...PRONE_FEET, ...H([0.26, 0.03, 0.42]), ep: [0.45, -1, 0.1] };
  const A = { ...top, lf: [0.1, 0.22, -0.02], lfd: [0, -0.5, 0.86] };
  return { frames: [A, swapLR(A)], dur: [0.33, 0.33], props: [{ t: 'mat', size: [0.7, 1.7], pos: [0, 0, -0.2] }], cam: { yaw: 62, pitch: 12 } };
}
function walk(kind = 'farmer') {
  const hands = kind === 'farmer' ? H({ s: [0.07, -0.6, 0.02] }) : { lh: { s: [0.07, -0.6, 0.02] }, rh: { s: [-0.05, -0.6, 0.02] } };
  const W1 = { p: [0, SY - 0.03, 0.03], lf: [0.11, 0.075, 0.3], rf: [-0.11, 0.12, -0.24], rfp: 30, ...hands };
  const W2 = { p: [0, SY, 0], lf: [0.11, 0.075, 0.0], rf: [-0.11, 0.22, 0.05], rfp: 10, ...hands };
  return { frames: [W1, W2, swapLR(W1), swapLR(W2)], dur: [0.33, 0.33, 0.33, 0.33], linear: false, props: [DB({ hand: kind === 'farmer' ? 'both' : 'l', grip: 'neutral', r: 0.09 })], cam: { yaw: 50 } };
}

// ---------- explosive & finishers ----------
const ARMS_BACK = { ...H({ s: [0.05, -0.48, -0.36] }), ep: [0.2, -1, 0.2] };
const ARMS_UP = { ...H({ s: [0.06, 0.58, 0.12] }), ep: [1, 0, 0] };
function boxJump() {
  const S0 = stand(H(HANG));
  const C = { p: [0, 0.66, -0.12], pr: [42, 0, 0], h: [-25, 0], ...F([0.13, 0.075, 0]), ...ARMS_BACK };
  const AIR = { p: [0, 1.42, 0.28], pr: [8, 0, 0], ...F([0.12, 0.88, 0.38]), lfp: 35, rfp: 35, ...ARMS_UP };
  const L = { p: [0, 1.08, 0.6], pr: [30, 0, 0], ...F([0.13, 0.575, 0.62]), ...H({ c: [0.15, -0.2, 0.45] }) };
  const T = { p: [0, 1.455, 0.62], ...F([0.12, 0.575, 0.62]), ...H(HANG) };
  return { frames: [S0, C, AIR, L, T], dur: [0.6, 0.28, 0.3, 0.5, 1.0], hold: [0.2, 0, 0, 0, 0.3], props: [{ t: 'box', pos: [0, 0, 0.66], size: [0.6, 0.5, 0.5] }], cam: { yaw: 70, pitch: 6 } };
}
function broadJump() {
  const S0 = stand(H(HANG));
  const C = { p: [0, 0.68, -0.12], pr: [45, 0, 0], h: [-25, 0], ...F([0.13, 0.075, 0]), ...ARMS_BACK };
  const AIR = { p: [0, 1.15, 0.55], pr: [20, 0, 0], ...F([0.12, 0.45, 0.6]), lfp: 30, rfp: 30, ...H({ c: [0.18, 0.2, 0.5] }) };
  const L = { p: [0, 0.68, 1.05], pr: [40, 0, 0], ...F([0.14, 0.075, 1.25]), ...H({ c: [0.16, -0.2, 0.45] }) };
  const T = { p: [0, SY, 1.25], ...F([0.12, 0.075, 1.25]), ...H(HANG) };
  return { frames: [S0, C, AIR, L, T], dur: [0.6, 0.28, 0.32, 0.5, 1.1], hold: [0.2, 0, 0, 0, 0.3], props: [], cam: { yaw: 80, pitch: 6 } };
}
function slam() {
  const A = stand({ ...F([0.16, 0.075, 0]), lfp: 18, rfp: 18, p: [0, SY + 0.04, 0], ...H({ c: [0.13, 0.6, 0.1] }), ep: [1, 0, 0.3] });
  const B = { p: [0, 0.6, -0.22], pr: [55, 0, 0], h: [-30, 0], ...F([0.16, 0.075, 0]), ...H([0.12, 0.16, 0.42]) };
  return { frames: [A, B], dur: [0.32, 0.95], hold: [0.15, 0.1], props: [{ t: 'ball' }], cam: { yaw: 62 } };
}
function jumpSquat() {
  const S0 = stand(H({ c: [0.13, -0.15, 0.4] }));
  const Q = { p: [0, 0.56, -0.18], pr: [34, 0, 0], h: [-25, 0], ...F([0.15, 0.075, 0.02]), ...H({ c: [0.13, -0.1, 0.5] }) };
  const AIR = { p: [0, 1.2, 0], ...F([0.13, 0.3, 0.02]), lfp: 45, rfp: 45, ...ARMS_UP };
  return { frames: [S0, Q, AIR, Q], dur: [0.5, 0.3, 0.3, 0.45], hold: [0.15, 0, 0, 0.1], props: [], cam: { yaw: 50 } };
}
function burpee() {
  const S0 = stand(H(HANG));
  const Q = { p: [0, 0.48, -0.15], pr: [48, 0, 0], h: [-20, 0], ...F([0.14, 0.075, 0]), ...H([0.22, 0.03, 0.36]) };
  const P = { p: [0, 0.43, -0.03], pr: [68, 0, 0], h: [-15, 0], ...PRONE_FEET, ...H([0.26, 0.03, 0.42]), ep: [0.45, -1, 0.1] };
  const AIR = { p: [0, 1.15, 0], ...F([0.12, 0.27, 0]), lfp: 40, rfp: 40, ...ARMS_UP };
  return { frames: [S0, Q, P, Q, AIR], dur: [0.4, 0.35, 0.35, 0.4, 0.45], hold: [0.1, 0, 0.1, 0, 0], props: [{ t: 'mat', size: [0.7, 1.7], pos: [0, 0, -0.25] }], cam: { yaw: 70, pitch: 8 } };
}
function thruster() {
  const feet = F([0.15, 0.075, 0.02]);
  const rack = { ...H({ c: [0.28, 0.03, 0.1] }), ep: [0.6, -1, 0.5] };
  const Q = { p: [0, 0.55, -0.18], pr: [32, 0, 0], h: [-25, 0], ...feet, kp: [0.35, 0, 1], ...rack };
  const T = stand({ ...feet, ...H({ c: [0.17, 0.6, 0.02] }), ep: [1, -0.4, 0] });
  return { frames: [Q, T], dur: [0.9, 1.1], hold: [0.1, 0.15], props: [DB({ grip: 'neutral' })], cam: { yaw: 45 } };
}

// ---------- idle ----------
export const IDLE = { frames: [stand({ b: [2, 0, 0], ...H({ s: [0.04, -0.6, 0.03] }) }), stand({ b: [0, 0, 0], p: [0, SY - 0.006, 0], ...H({ s: [0.05, -0.6, 0.03] }) })], dur: [2, 2], props: [], cam: { yaw: 28 } };

// ---------- exercise → motion ----------
const MAP = {
  'back-squat': () => squat('back'), 'front-squat': () => squat('front'), 'goblet-squat': () => squat('goblet'),
  'bulgarian': () => splitSquat('bulgarian', 'db'), 'bw-squat-pause': () => ({ ...squat('none'), hold: [0.1, 0.45] }), 'leg-press': legPress,
  'step-up': () => splitSquat('stepup', 'db'), 'sissy-squat': sissy, 'lunge': () => splitSquat('lunge', 'db'), 'walking-lunge': () => splitSquat('lunge', 'none'),
  'deadlift': () => deadlift('conv'), 'rdl': () => deadlift('rdl'), 'db-rdl': () => deadlift('db'), 'sl-rdl': slRdl,
  'hip-thrust': () => hipThrust('bb'), 'glute-bridge': () => hipThrust('bridge'), 'leg-curl': legCurl, 'nordic': nordic, 'slider-curl': () => sliderCurl(),
  'bench': () => benchPress('bb'), 'db-bench': () => benchPress('db'), 'pushup': () => pushup('std'), 'incline-db': () => inclinePress('db'),
  'decline-pushup': () => pushup('decline'), 'dips': dips, 'cable-fly': () => fly('cable'), 'db-fly': () => fly('db'), 'archer-pushup': () => pushup('archer'),
  'ohp': () => press('bb'), 'db-ohp': () => press('db'), 'pike-pushup': () => pushup('pike'), 'lat-raise': () => lateral('db'), 'y-raise': () => lateral('prone-y'),
  'bb-row': () => row('bb'), 'cable-row': () => row('cable'), 'db-row': () => row('db'), 'inverted-row': () => row('inverted'),
  'lat-pulldown': () => pulldown('lat'), 'pullup': () => pullup('pull'), 'chinup': () => pullup('chin'), 'face-pull': () => row('face'),
  'reverse-fly': () => row('reverse-fly'), 'prone-t': () => lateral('prone-t'),
  'ez-curl': () => curl('ez'), 'db-curl': () => curl('hammer'), 'towel-curl': () => curl('iso'), 'pushdown': () => triceps('pushdown'),
  'db-ext': () => triceps('overhead'), 'diamond-pushup': () => pushup('diamond'),
  'calf-raise': () => calf('stand'), 'sl-calf': () => calf('single'), 'hanging-knee': () => pullup('knee'), 'cable-crunch': cableCrunch,
  'plank': () => plank('front'), 'dead-bug': deadBug, 'suitcase': () => walk('suitcase'),
  // new
  'hack-squat': () => squat('hack'), 'leg-ext': legExt, 'chest-press': chestPress, 'pec-deck': () => fly('deck'), 'machine-press': () => press('machine'),
  'machine-row': () => row('machine'), 'seated-calf': () => calf('seated'),
  'cable-lat-raise': () => lateral('cable'), 'cable-curl': () => curl('cable'), 'cable-oh-ext': () => triceps('cable-oh'), 'woodchop': woodchop,
  'pallof': pallof, 'pull-through': () => swing('cable'), 'straight-pulldown': () => pulldown('straight'),
  'skullcrusher': () => triceps('skull'), 'arnold': () => press('arnold'), 'push-press': () => press('push'), 'incline-bench': () => inclinePress('bb'),
  'box-jump': boxJump, 'kb-swing': () => swing('kb'), 'ball-slam': slam, 'jump-squat': jumpSquat, 'clap-pushup': () => pushup('clap'), 'broad-jump': broadJump,
  'ab-wheel': abWheel, 'side-plank': () => plank('side'), 'hollow': () => plank('hollow'), 'russian-twist': twist, 'hanging-leg': () => pullup('leg'),
  'burpee': burpee, 'climber': climber, 'thruster': thruster, 'farmer': () => walk('farmer'), 'wall-sit': wallSit,
};

function sliderCurl() {
  const base = { pr: [-118, 0, 0], h: [30, 0], ...H([0.25, 0.04, -0.3]), lfd: [0, 0.8, 0.6], rfd: [0, 0.8, 0.6] };
  return rep({ ...base, p: [0, 0.33, 0.0], ...F([0.1, 0.1, 0.84]) }, { ...base, p: [0, 0.45, 0.0], ...F([0.1, 0.1, 0.36]) }, 1.2, 1.5, { props: [{ t: 'mat', size: [0.7, 1.8] }], cam: { yaw: 85, pitch: 10 } });
}

const cache = new Map();
export function motionFor(exId) {
  if (!cache.has(exId)) {
    let m = null;
    try { m = MAP[exId]?.() || null; } catch (e) { console.warn('motion', exId, e); }
    cache.set(exId, m || IDLE);
  }
  return cache.get(exId);
}
export const MOTION_IDS = Object.keys(MAP);
