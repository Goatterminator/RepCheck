// One shared WebGL stage for the exercise figure. The canvas is moved between
// hosts (views re-render often), rendering only runs while it is on screen.
import * as T from '../vendor/three.min.js';
import { buildBody, solve, lerpPose, STAND_Y } from './rig.js';
import { buildProps, materials } from './props.js';
import { motionFor, IDLE } from './motions.js';

let S = null; // stage singleton

function theme() {
  const dark = document.documentElement.dataset.theme !== 'light';
  return dark
    ? { body: 0xd6d7d1, hemiSky: 0xf2f4ee, hemiGround: 0x30322d, hemi: 1.05, key: 2.4, rim: 1.6, rimColor: 0xe9ffd0, shadow: 0.45, floor: [40, 42, 37] }
    : { body: 0xe4e5df, hemiSky: 0xffffff, hemiGround: 0x9a9c94, hemi: 1.25, key: 2.1, rim: 0.9, rimColor: 0xffffff, shadow: 0.22, floor: [205, 207, 199] };
}

function floorTexture(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, `rgba(${rgb},0.9)`); gr.addColorStop(0.55, `rgba(${rgb},0.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}

function createStage() {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: false });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.05, 40);
  const th = theme();
  const hemi = new T.HemisphereLight(th.hemiSky, th.hemiGround, th.hemi); scene.add(hemi);
  const key = new T.DirectionalLight(0xffffff, th.key);
  key.position.set(1.6, 4.2, 2.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1.2, near: 0.5, far: 10 });
  key.shadow.radius = 4; key.shadow.bias = -0.0004;
  scene.add(key); scene.add(key.target);
  const rim = new T.DirectionalLight(th.rimColor, th.rim); rim.position.set(-2.5, 2.4, -3); scene.add(rim);
  const fill = new T.DirectionalLight(0xffffff, 0.35); fill.position.set(-2, 1, 3); scene.add(fill);

  const floor = new T.Mesh(new T.CircleGeometry(2.6, 48), new T.MeshBasicMaterial({ map: floorTexture(th.floor.join(',')), transparent: true, depthWrite: false }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.001; scene.add(floor);
  const shadow = new T.Mesh(new T.PlaneGeometry(8, 8), new T.ShadowMaterial({ opacity: th.shadow }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; shadow.receiveShadow = true; scene.add(shadow);

  const bodyMat = new T.MeshStandardMaterial({ color: th.body, roughness: 0.58, metalness: 0.02 });
  const body = buildBody(bodyMat);
  scene.add(body.group);
  const M = materials();

  return {
    canvas, renderer, scene, camera, body, bodyMat, M, hemi, key, rim, floor, shadow,
    props: null, motion: null, exId: null, t0: performance.now(), yaw: 0, drag: null,
    visible: false, raf: 0, frame: null, mode: 'play', themeKey: '',
  };
}

function applyTheme() {
  const th = theme();
  const k = JSON.stringify(th);
  if (k === S.themeKey) return;
  S.themeKey = k;
  S.bodyMat.color.setHex(th.body);
  S.hemi.color.setHex(th.hemiSky); S.hemi.groundColor.setHex(th.hemiGround); S.hemi.intensity = th.hemi;
  S.key.intensity = th.key; S.rim.intensity = th.rim; S.rim.color.setHex(th.rimColor);
  S.shadow.material.opacity = th.shadow;
  S.floor.material.map?.dispose(); S.floor.material.map = floorTexture(th.floor.join(',')); S.floor.material.needsUpdate = true;
}

function setMotion(exId, state) {
  const m = state === 'rest' ? IDLE : motionFor(exId);
  if (S.motion === m && S.state === state) return;
  S.motion = m; S.exId = exId; S.state = state;
  if (S.props) { S.scene.remove(S.props.group); S.props.group.traverse((o) => o.geometry?.dispose()); }
  S.props = buildProps(m.props, S.M);
  S.scene.add(S.props.group);
  S.t0 = performance.now();
  frameCamera();
}

// camera: frame the joints over the whole cycle
function frameCamera() {
  const m = S.motion;
  const min = new T.Vector3(Infinity, Infinity, Infinity), max = new T.Vector3(-Infinity, -Infinity, -Infinity);
  for (let i = 0; i < 8; i++) {
    const J = solve(sample(m, (i / 8) * cycleLen(m)));
    for (const k of ['head', 'lGrip', 'rGrip', 'lToe', 'rToe', 'lHeel', 'rHeel', 'p', 'lKn', 'rKn', 'lEl', 'rEl']) { min.min(J[k]); max.max(J[k]); }
  }
  min.y = Math.min(min.y, 0); min.addScalar(-0.12); max.addScalar(0.12);
  const c = m.cam || {};
  const center = min.clone().add(max).multiplyScalar(0.5);
  const size = max.clone().sub(min);
  const radius = Math.max(size.y * 0.52, Math.hypot(size.x, size.z) * 0.44, 0.62);
  S.camTarget = new T.Vector3(c.tx ?? center.x, c.ty ?? center.y, c.tz ?? center.z);
  S.camDist = c.dist ?? (radius / Math.tan((S.camera.fov / 2) * Math.PI / 180)) * 1.18;
  S.camYaw = c.yaw ?? 32;
  S.camPitch = c.pitch ?? 12;
}

const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
const cycleLen = (m) => m.dur.reduce((a, b) => a + b, 0);

// pose at time t (s): segments frame[i] → frame[i+1] (wrapping), each with its duration
function sample(m, t) {
  const total = cycleLen(m);
  let tt = ((t % total) + total) % total;
  const n = m.frames.length;
  for (let i = 0; i < m.dur.length; i++) {
    if (tt <= m.dur[i]) {
      const a = m.frames[i % n], b = m.frames[(i + 1) % n];
      const hold = m.hold?.[i] || 0; // fraction of the segment spent holding the start pose
      const u = Math.max(0, (tt / m.dur[i] - hold) / (1 - hold));
      return lerpPose(a, b, m.linear ? u : ease(u));
    }
    tt -= m.dur[i];
  }
  return m.frames[0];
}

function resize() {
  const host = S.canvas.parentElement;
  if (!host) return;
  const w = host.clientWidth, h = host.clientHeight;
  if (!w || !h) return;
  if (S.canvas.width !== Math.round(w * S.renderer.getPixelRatio()) || S.canvas.height !== Math.round(h * S.renderer.getPixelRatio())) {
    S.renderer.setSize(w, h, false);
    S.camera.aspect = w / h;
    S.camera.updateProjectionMatrix();
  }
}

function draw(now) {
  applyTheme();
  resize();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = ((now - S.t0) / 1000) * (reduce ? 0.45 : 1) * (S.motion.speed || 1);
  const J = solve(sample(S.motion, S.frozen != null ? S.frozen * cycleLen(S.motion) : t));
  S.body.update(J);
  S.props.update(J);
  const yaw = (S.camYaw + S.yaw) * Math.PI / 180, pitch = S.camPitch * Math.PI / 180;
  const aspectBoost = S.camera.aspect < 1 ? 1 / Math.max(0.62, S.camera.aspect) : 1;
  const d = S.camDist * Math.min(1.5, aspectBoost * 0.9 + 0.1);
  S.camera.position.set(
    S.camTarget.x + Math.sin(yaw) * Math.cos(pitch) * d,
    S.camTarget.y + Math.sin(pitch) * d,
    S.camTarget.z + Math.cos(yaw) * Math.cos(pitch) * d,
  );
  S.camera.lookAt(S.camTarget);
  S.key.target.position.copy(S.camTarget);
  S.renderer.render(S.scene, S.camera);
}

function loop(now) {
  S.raf = 0;
  if (!S.canvas.isConnected) { S.visible = false; return; }
  if (S.visible && !document.hidden) draw(now);
  S.raf = requestAnimationFrame(loop);
}

function bindDrag() {
  const c = S.canvas;
  c.addEventListener('pointerdown', (e) => { S.drag = { x: e.clientX, yaw: S.yaw }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (S.drag) S.yaw = S.drag.yaw - (e.clientX - S.drag.x) * 0.45; });
  const end = () => { S.drag = null; };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('dblclick', () => { S.yaw = 0; });
  c.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true }); // don't swipe-close the sheet
  const io = new IntersectionObserver((es) => { S.visible = es.some((e) => e.isIntersecting); });
  io.observe(c);
  S.io = io;
}

// mount (or move) the shared canvas into host. state: 'play' | 'rest'
export function mountFigure(host, exId, { state = 'play' } = {}) {
  if (!S) {
    S = createStage();
    if (!S) { host.classList.add('stage-fallback'); return null; }
    bindDrag();
  }
  if (S.canvas.parentElement !== host) { host.replaceChildren(S.canvas); S.yaw = 0; S.visible = true; }
  S.frozen = null;
  setMotion(exId, state);
  if (!S.raf) S.raf = requestAnimationFrame(loop);
  return { setState: (st) => setMotion(S.exId, st), set: (id, st = 'play') => setMotion(id, st) };
}

// dev helper: render a still frame of any exercise into a data URL
export function still(exId, phase = 0, w = 320, h = 320, yaw = null) {
  if (!S) { S = createStage(); bindDrag(); }
  const holder = document.createElement('div');
  holder.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`;
  document.body.appendChild(holder);
  holder.appendChild(S.canvas);
  S.motion = null;
  setMotion(exId, 'play');
  S.frozen = phase; S.yaw = yaw ?? 0;
  draw(performance.now());
  const url = S.canvas.toDataURL('image/png');
  holder.remove();
  return url;
}

export { STAND_Y };
