import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEVELS, SECTIONS } from './levels.js';
import { LINES } from './narration.js';

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ */
/* Narrator: plays HeyGen-recorded clips, falls back to browser speech */
/* ------------------------------------------------------------------ */
const Narrator = {
  el: new Audio(),
  token: 0,
  talking: false,
  muted: localStorage.getItem('fa_muted') === '1',
  voice: null,
  clips: new Set(),   // ids listed in audio/manifest.json
  init() {
    fetch('audio/manifest.json').then(r => r.ok ? r.json() : []).then(l => { this.clips = new Set(l); }).catch(() => {});
    this.el.preload = 'auto';
    const pick = () => {
      const vs = speechSynthesis.getVoices();
      this.voice = vs.find(v => /en-AU/i.test(v.lang)) || vs.find(v => /en-GB/i.test(v.lang)) ||
        vs.find(v => /^en/i.test(v.lang)) || null;
    };
    if ('speechSynthesis' in window) { pick(); speechSynthesis.onvoiceschanged = pick; }
  },
  stop() {
    this.token++;
    this.talking = false;
    this.el.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  },
  async say(ids) {
    this.stop();
    const t = this.token;
    if (this.muted) return;
    this.talking = true;
    for (const id of [].concat(ids)) {
      if (t !== this.token) return;
      await this.one(id, t);
      if (t !== this.token) return;
      await new Promise(r => setTimeout(r, 250));
    }
    if (t === this.token) this.talking = false;
  },
  one(id, t) {
    return new Promise((done) => {
      const el = this.el;
      let finished = false;
      const end = () => { if (!finished) { finished = true; done(); } };
      const fallback = () => {
        if (finished || t !== this.token) return end();
        this.tts(LINES[id] || '').then(end);
      };
      if (!this.clips.has(id)) return fallback();
      el.onended = end;
      el.onerror = fallback;
      el.src = `audio/${id}.mp3`;
      const p = el.play();
      if (p) p.catch(fallback);
    });
  },
  tts(text) {
    return new Promise((done) => {
      if (!('speechSynthesis' in window) || !text) return done();
      const u = new SpeechSynthesisUtterance(text);
      if (this.voice) u.voice = this.voice;
      u.rate = 0.95; u.pitch = 1.05;
      u.onend = done; u.onerror = done;
      speechSynthesis.speak(u);
    });
  },
};

/* --------------------------------------- */
/* Tiny sound effects with the Web Audio API */
/* --------------------------------------- */
let actx = null;
function sfx(kind) {
  if (Narrator.muted) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const now = actx.currentTime;
    const tone = (freq, start, dur, type = 'sine', vol = 0.18, slideTo = null) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, now + start);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + start + dur);
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.exponentialRampToValueAtTime(vol, now + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      o.connect(g).connect(actx.destination); o.start(now + start); o.stop(now + start + dur + 0.05);
    };
    if (kind === 'pick') tone(520, 0, 0.12, 'sine', 0.15, 780);
    if (kind === 'place') { tone(220, 0, 0.15, 'triangle', 0.25, 140); tone(660, 0.08, 0.15, 'sine', 0.1); }
    if (kind === 'wrong') tone(260, 0, 0.25, 'square', 0.06, 180);
    if (kind === 'screw') for (let i = 0; i < 4; i++) tone(900 + i * 60, i * 0.08, 0.06, 'square', 0.04);
    if (kind === 'hammer') for (let i = 0; i < 3; i++) tone(180, i * 0.18, 0.08, 'triangle', 0.3, 90);
    if (kind === 'step') { tone(660, 0, 0.12); tone(880, 0.1, 0.18); }
    if (kind === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.14, 0.3, 'triangle', 0.2));
  } catch (e) { /* sound is optional */ }
}

/* ------------- */
/* Three.js scene */
/* ------------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfdf6ec);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.minDistance = 2;
controls.maxDistance = 14;
controls.maxPolarAngle = 1.38;
controls.target.set(0, 0.45, 0);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd7c4ae, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(3, 6, 4);
scene.add(sun);

const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshLambertMaterial({ color: 0xf1e4d3 }));
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshLambertMaterial({ color: 0xffe0b2 }));
rug.rotation.x = -Math.PI / 2; rug.position.y = 0.002;
scene.add(rug);

const world = new THREE.Group();     // everything belonging to the current level
scene.add(world);

// Secondary tool rack: drawn on top of the room at a fixed place on screen, so the tools are
// never hidden by furniture or the floor and always look the same size.
const overlay = new THREE.Scene();
overlay.add(new THREE.HemisphereLight(0xffffff, 0xd7c4ae, 1.6));
const overlaySun = new THREE.DirectionalLight(0xffffff, 1.5);
overlaySun.position.set(3, 6, 4);
overlay.add(overlaySun);
const rack = new THREE.Group();      // follows the camera every frame
overlay.add(rack);
renderer.autoClear = false;
const RACK_D = 2;                    // how far in front of the camera the rack hangs
const IDLE_HELP = 10;                // seconds of quiet before the right tool is highlighted

const EDGE_MAT = new THREE.LineBasicMaterial({ color: 0x5d4037, transparent: true, opacity: 0.35 });
const HIT_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const GHOST_MAT = new THREE.MeshBasicMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.35, depthWrite: false });
const GHOST_EDGE = new THREE.LineBasicMaterial({ color: 0x0288d1, transparent: true, opacity: 0.9 });
const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc107, emissive: 0x664400 });
// faint copy of each gold circle that shows through panels in front of it
const GOLD_XRAY = new THREE.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.45, depthTest: false, depthWrite: false });
const STEEL = new THREE.MeshLambertMaterial({ color: 0xb0bec5 });

function geometryFor(def) {
  const s = def.size;
  if (def.shape === 'cyl') return new THREE.CylinderGeometry(s[0], s[0], s[1], 28);
  if (def.shape === 'ball') return new THREE.SphereGeometry(s[0], 18, 12);
  if (def.shape === 'star') return starGeometry(s[0], s[1]);
  if (def.shape === 'ladder') return ladderGeometry(s[0], s[1], s[2]);
  if (def.shape === 'slats') return slatsGeometry(s[0], s[1], s[2], s[3]);
  if (def.shape === 'drawer') return drawerGeometry(s[0], s[1], s[2]);
  return new THREE.BoxGeometry(s[0], s[1], s[2]);
}

// Composite parts are several simple shapes merged into one geometry.
const boxAt = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
function starGeometry(r, arms) {
  // hub plus arms at the same angles as levels.js ring(arms, ...) uses
  const list = [new THREE.CylinderGeometry(0.06, 0.07, 0.09, 20)];
  for (let i = 0; i < arms; i++) {
    const a = (90 + (360 / arms) * i) * Math.PI / 180, len = r - 0.03;
    list.push(boxAt(len, 0.04, 0.055, 0.03 + len / 2, -0.015, 0).rotateY(a));
  }
  return mergeGeometries(list);
}
function ladderGeometry(w, h, rungs) {
  const list = [boxAt(0.04, h, 0.04, -w / 2 + 0.02), boxAt(0.04, h, 0.04, w / 2 - 0.02)];
  for (let i = 1; i <= rungs; i++) {
    list.push(new THREE.CylinderGeometry(0.015, 0.015, w - 0.06, 10).rotateZ(Math.PI / 2)
      .translate(0, -h / 2 + (h * i) / (rungs + 1), 0));
  }
  return mergeGeometries(list);
}
function slatsGeometry(w, h, d, n) {
  const sd = 0.09, list = [boxAt(0.03, h, d, -w / 2 + 0.015), boxAt(0.03, h, d, w / 2 - 0.015)];
  for (let i = 0; i < n; i++) list.push(boxAt(w - 0.06, h, sd, 0, 0, -d / 2 + sd / 2 + (i * (d - sd)) / (n - 1)));
  return mergeGeometries(list);
}
function drawerGeometry(w, h, d) {
  const t = 0.012, hs = h * 0.8, ys = -h / 2 + hs / 2;
  return mergeGeometries([
    boxAt(w + 0.02, h, 0.02, 0, 0, d / 2 - 0.01),                 // front
    boxAt(w - 0.04, t, d - 0.03, 0, -h / 2 + t / 2 + 0.005, -0.005), // bottom
    boxAt(t, hs, d - 0.03, -w / 2 + 0.02 + t / 2, ys, -0.005),     // sides
    boxAt(t, hs, d - 0.03, w / 2 - 0.02 - t / 2, ys, -0.005),
    boxAt(w - 0.04, hs, t, 0, ys, -d / 2 + t / 2),                 // back
  ]);
}
const quatOf = (def) => def.rot
  ? new THREE.Quaternion().setFromEuler(new THREE.Euler(def.rot[0], def.rot[1], def.rot[2]))
  : new THREE.Quaternion();

let tappables = [];
function addHitbox(obj, geo, kind, ref, min = 0.3) {
  geo.computeBoundingBox();
  const size = new THREE.Vector3();
  geo.boundingBox.getSize(size);
  const hb = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(size.x + 0.06, min), Math.max(size.y + 0.06, min), Math.max(size.z + 0.06, min)),
    HIT_MAT);
  hb.userData = { kind, ref };
  obj.add(hb);
  tappables.push(hb);
  return hb;
}
const removeTappable = (hb) => { tappables = tappables.filter(h => h !== hb); };

/* ----------------- */
/* Simple tween engine */
/* ----------------- */
let tweens = [];
function tween(dur, update, done) {
  tweens.push({ t: 0, dur, update, done });
}
const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

/* ---------------- */
/* Game state / flow */
/* ---------------- */
const save = JSON.parse(localStorage.getItem('fa_progress') || '{"stars":[]}');
const unlockAll = new URLSearchParams(location.search).has('all');
const S = {
  levelIdx: 0, stepIdx: 0, parts: {}, ghosts: [], holes: [], tools: [], tool: null,
  selected: null, mistakes: 0, stepWrong: 0, busy: false, assembly: null, won: false,
  firstPicks: 0, praise: 0, spin: false, noTool: 0, toolHelp: false, idle: 0,
};
const TOOL_NAMES = { screwdriver: 'screwdriver', allen: 'Allen key', hammer: 'hammer' };
const TOOL_LABELS = { screwdriver: 'Screwdriver', allen: 'Allen key', hammer: 'Hammer' };
const isSecondary = (i = S.levelIdx) => LEVELS[i].section === 'secondary';
const sectionOf = (i) => SECTIONS.find(s => s.key === LEVELS[i].section);
const levelNumber = (i) => LEVELS.slice(0, i + 1).filter(L => L.section === LEVELS[i].section).length;
function nextInSection(i) {
  for (let j = i + 1; j < LEVELS.length; j++) if (LEVELS[j].section === LEVELS[i].section) return j;
  return -1;
}
function prevInSection(i) {
  for (let j = i - 1; j >= 0; j--) if (LEVELS[j].section === LEVELS[i].section) return j;
  return -1;
}
const article = (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function clearLevel() {
  Narrator.stop();
  world.clear();
  rack.clear();
  document.body.style.setProperty('--rack', '0px');
  tappables = []; tweens = [];
  Object.assign(S, { parts: {}, ghosts: [], holes: [], tools: [], tool: null, selected: null,
    mistakes: 0, stepWrong: 0, busy: false, won: false, firstPicks: 0, spin: false });
  confetti.forEach(c => scene.remove(c.mesh)); confetti = [];
  $('quiz').classList.add('hidden');
  hideToast();
}

function startLevel(i) {
  clearLevel();
  S.levelIdx = i; S.stepIdx = 0;
  const L = LEVELS[i];
  S.assembly = new THREE.Group();
  world.add(S.assembly);

  // furniture footprint -> where to lay the loose parts
  let furnR = 0.5;
  for (const p of L.parts) {
    const g = geometryFor(p); g.computeBoundingSphere();
    furnR = Math.max(furnR, Math.hypot(p.at[0], p.at[2]) + Math.min(g.boundingSphere.radius, 0.3));
  }
  rug.scale.setScalar(furnR + 0.25);
  // half the width of the finished furniture (for the tool rack)
  S.halfWidth = Math.max(...L.parts.map(p => {
    const g = geometryFor(p); g.computeBoundingBox();
    return Math.abs(p.at[0]) + Math.max(-g.boundingBox.min.x, g.boundingBox.max.x);
  }));

  for (const def of L.parts) {
    const geo = geometryFor(def);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: def.color }));
    if (def.shape !== 'ball') mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), EDGE_MAT));
    const hb = addHitbox(mesh, geo, 'part', def.id);
    world.add(mesh);
    S.parts[def.id] = { def, mesh, hb, placed: false, wiggle: 0, shake: 0 };
  }
  const outerR = layoutParts(L, furnR);
  fitCamera(outerR, L);

  $('levelName').textContent = `${sectionOf(i).label} ${levelNumber(i)}: ${L.title}`;
  document.body.classList.toggle('secondary', isSecondary(i));
  showScreen('hud');
  setupStep();
  Narrator.say([...[].concat(L.intro), L.steps[0].say]);
}

// Lay the loose parts flat on the floor in arcs in front of the furniture.
function layoutParts(L, furnR) {
  const list = Object.values(S.parts).sort(() => Math.random() - 0.5);
  const sized = list.map(p => {
    const b = new THREE.Box3().setFromBufferAttribute(p.mesh.geometry.attributes.position);
    const s = b.getSize(new THREE.Vector3());
    const base = new THREE.Quaternion();
    // smallest dimension goes up/down so the piece lies flat
    if (s.x < s.y && s.x <= s.z) base.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
    else if (s.z < s.y && s.z < s.x) base.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const dims = [s.x, s.y, s.z].sort((a, b) => a - b);
    const along = (s.x < s.y && s.x <= s.z) ? s.y : s.x;   // extent along local x after lying down
    return { p, base, thick: dims[0], len: Math.max(along, 0.25), dep: dims[1] };
  });
  let R = furnR + 0.8, i = 0, outer = R;
  const maxSpan = 3.6; // radians of arc available per row (about 200°)
  while (i < sized.length) {
    // fill one row
    const row = [];
    let span = 0;
    while (i < sized.length) {
      const add = (sized[i].len + 0.4) / Math.max(R - sized[i].dep / 2, 0.8);
      if (row.length && span + add > maxSpan) break;
      row.push(sized[i]); span += add; i++;
    }
    let a = -span / 2;
    const shift = Math.max(0, furnR + 0.35 - (R - Math.max(...row.map(r => r.dep)) / 2));
    R += shift;
    for (const it of row) {
      const step = (it.len + 0.4) / Math.max(R - it.dep / 2, 0.8);
      const ang = a + step / 2; a += step;
      const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang + (Math.random() - 0.5) * 0.25);
      const m = it.p.mesh;
      m.quaternion.copy(yaw).multiply(it.base);
      m.position.set(Math.sin(ang) * R, it.thick / 2 + 0.003, Math.cos(ang) * R);
      it.p.home = { pos: m.position.clone(), quat: m.quaternion.clone() };
    }
    const rowDep = Math.max(...row.map(r => r.dep));
    outer = R + rowDep / 2;
    R += rowDep + 0.45;
  }
  return outer + 0.4;
}

function fitCamera(outerR, L) {
  const aspect = window.innerWidth / window.innerHeight;
  let dist = Math.max(outerR * 2.25, 3.4);
  if (aspect < 1.2) dist *= Math.min(2.8, 1.25 / aspect);
  const tall = Math.max(...L.parts.map(p => p.at[1]));
  controls.target.set(0, Math.min(0.75, tall * 0.5), outerR * 0.3);
  const polar = 0.95, yaw = L.yaw || 0;   // yaw: optional three-quarter view for some builds
  camera.position.set(dist * Math.sin(polar) * Math.sin(yaw), controls.target.y + dist * Math.cos(polar),
    controls.target.z + dist * Math.sin(polar) * Math.cos(yaw));
  controls.update();
  S.baseDist = dist;
  S.baseTarget = controls.target.clone();
}

// Smoothly move the camera closer (f < 1) or back to normal (f = 1).
function zoomCam(f) { focusCam(controls.target.clone(), f); }
// Move the point the camera looks at (keeping the viewing direction) and zoom.
function focusCam(target, f) {
  const dir = camera.position.clone().sub(controls.target).normalize();
  const fromP = camera.position.clone(), fromT = controls.target.clone();
  const toT = target.clone(), toP = toT.clone().addScaledVector(dir, S.baseDist * f);
  tween(0.8, k => {
    const e = ease(k);
    controls.target.lerpVectors(fromT, toT, e);
    camera.position.lerpVectors(fromP, toP, e);
  });
}

function currentStep() { return LEVELS[S.levelIdx].steps[S.stepIdx]; }
const isFix = (step) => step.type === 'fix' || step.type === 'screw';

function setupStep() {
  const L = LEVELS[S.levelIdx];
  const step = currentStep();
  S.stepWrong = 0; S.noTool = 0; S.toolHelp = false; S.idle = 0;
  $('stepText').textContent = LINES[step.say];
  $('dots').innerHTML = L.steps.map((_, k) =>
    `<span class="${k < S.stepIdx ? 'done' : k === S.stepIdx ? 'now' : ''}"></span>`).join('');

  if (step.type === 'place') {
    for (const id of step.parts) {
      const def = S.parts[id].def;
      const geo = geometryFor(def);
      const g = new THREE.Mesh(geo, GHOST_MAT);
      if (def.shape !== 'ball') g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), GHOST_EDGE));
      g.position.fromArray(def.at);
      g.quaternion.copy(quatOf(def));
      g.renderOrder = 2;
      const hb = addHitbox(g, geo, 'ghost', null, 0.24);
      const ghost = { mesh: g, hb, at: def.at, def };
      hb.userData.ref = ghost;
      world.add(g);
      S.ghosts.push(ghost);
    }
  } else if (isFix(step)) {
    for (const at of step.at) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 20), GOLD);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(at[0], at[1] + 0.004, at[2]);
      const xray = new THREE.Mesh(ring.geometry, GOLD_XRAY);
      xray.renderOrder = 3;
      ring.add(xray);
      const hb = addHitbox(ring, new THREE.BoxGeometry(0.1, 0.1, 0.02), 'hole', null, 0.26);
      const hole = { mesh: ring, hb, at, done: false };
      hb.userData.ref = hole;
      world.add(ring);
      S.holes.push(hole);
    }
    // circles may grow when the camera is far away, but never so much that they overlap
    let gap = Infinity;
    for (const a of step.at) for (const b of step.at) if (a !== b) gap = Math.min(gap, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
    S.ringMax = THREE.MathUtils.clamp(0.4 * gap / 0.074, 1, 1.4);
    if (L.toolChoice) {
      // look at the fixing points and hang all three tools in a rack beside them
      const c = new THREE.Vector3();
      step.at.forEach(a => c.add(new THREE.Vector3().fromArray(a)));
      c.divideScalar(step.at.length);
      const target = new THREE.Vector3(c.x * 0.5, Math.max(0.35, c.y), S.baseTarget.z * 0.5);
      makeTools(step);
      // close enough to see the circles clearly, far enough to keep them and the tool rack on screen
      const spread = Math.max(...step.at.map(a => target.distanceTo(new THREE.Vector3().fromArray(a))));
      const halfH = Math.max(spread, 1.1) + 0.3, halfW = S.halfWidth + 0.95;
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const dist = 1.15 * Math.max(halfH / t, halfW / (t * camera.aspect));
      focusCam(target, THREE.MathUtils.clamp(dist / S.baseDist, 0.3, 0.9));
    } else {
      makeTools(step);
      zoomCam(0.6);
    }
  }
}

function buildTool(kind, withHit = true) {
  const g = new THREE.Group();
  let hit;
  if (kind === 'screwdriver') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.22, 16),
      new THREE.MeshLambertMaterial({ color: 0xff7043 }));
    handle.position.y = 0.26;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.24, 8), STEEL);
    shaft.position.y = 0.04;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 8), STEEL);
    tip.rotation.x = Math.PI; tip.position.y = -0.1;
    g.add(handle, shaft, tip);
    hit = { size: [0.2, 0.5, 0.2], at: [0, 0.12, 0] };
  } else if (kind === 'allen') {
    // L-shaped hexagonal key; the long arm points down to the bolt
    const mat = new THREE.MeshLambertMaterial({ color: 0x37474f });
    const long = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 6), mat);
    long.position.y = 0.025;
    const short = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.13, 6), mat);
    short.rotation.z = Math.PI / 2; short.position.set(0.057, 0.175, 0);
    g.add(long, short);
    hit = { size: [0.24, 0.5, 0.2], at: [0.04, 0.05, 0] };
  } else {
    // hammer: head points down, handle sticks out sideways
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.06), new THREE.MeshLambertMaterial({ color: 0x607d8b }));
    head.position.y = -0.05;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.32, 10),
      new THREE.MeshLambertMaterial({ color: 0xd7a86e }));
    handle.rotation.z = Math.PI / 2; handle.position.set(0.18, 0, 0);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 10),
      new THREE.MeshLambertMaterial({ color: 0xe53935 }));
    grip.rotation.z = Math.PI / 2; grip.position.set(0.28, 0, 0);
    g.add(head, handle, grip);
    hit = { size: [0.44, 0.3, 0.16], at: [0.13, -0.02, 0] };
  }
  g.scale.setScalar(1.4);
  if (!withHit) return { kind, g, center: hit.at };
  const hb = addHitbox(g, new THREE.BoxGeometry(...hit.size), 'tool', kind, 0.45);
  hb.position.fromArray(hit.at);
  return { kind, g, hb };
}

// Name tag drawn on a canvas; lit = yellow when the tool is being pointed out.
function drawLabel(ctx, text, lit) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = lit ? '#ffd54f' : '#ffffff';
  ctx.strokeStyle = lit ? '#ff8f00' : '#d7ccc8';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 44px "Comic Sans MS", "Chalkboard SE", "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);
}

// One place in the tool rack: a white disc, the tool rocking gently in front of it and its name.
// Built at size 1; layoutRack() scales it to the screen.
function buildRackSlot(kind, i) {
  const t = buildTool(kind, false);
  const slot = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.48, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  disc.position.z = -0.25;
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.53, 48), new THREE.MeshBasicMaterial({ color: 0xff8f00 }));
  glow.position.z = -0.24;
  glow.visible = false;
  const pivot = new THREE.Group();
  pivot.position.y = 0.1;
  const s = { screwdriver: 1.24, allen: 1.5, hammer: 1.6 }[kind];   // each tool about 0.6 of the slot
  t.g.scale.setScalar(s);
  t.g.position.set(-t.center[0] * s, -t.center[1] * s, -t.center[2] * s);
  pivot.add(t.g);
  const cv = document.createElement('canvas');
  cv.width = 320; cv.height = 84;
  const ctx = cv.getContext('2d');
  drawLabel(ctx, TOOL_LABELS[kind], false);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
  label.scale.set(0.8, 0.8 * 84 / 320, 1);
  label.position.set(0, -0.33, 0.1);
  slot.add(disc, glow, pivot, label);
  slot.userData = { phase: i * 1.3 };
  const hb = addHitbox(slot, new THREE.BoxGeometry(0.9, 0.9, 0.05), 'tool', kind, 0);
  rack.add(slot);
  return { kind, g: t.g, hb, slot, pivot, disc, glow, ctx, tex };
}

// Put the rack slots in a column at the right (landscape) or a row at the bottom (portrait).
function layoutRack() {
  const list = S.tools.filter(t => t.slot && t.slot.visible);
  document.body.style.setProperty('--rack', '0px');
  if (!list.length) return;
  const w = window.innerWidth, h = window.innerHeight, n = list.length;
  const k = 2 * RACK_D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / h;   // world units per pixel
  const top = Math.min(h * 0.4, document.querySelector('#hud .topbar').getBoundingClientRect().bottom + 6);
  let place;
  if (w >= h) {
    const sz = Math.max(60, Math.min((h - top - 36) / n, w * 0.17, 170));
    const cx = w - sz / 2 - 10, cy = Math.max(top + sz * n / 2, (top + h - 36) / 2);
    place = i => [cx, cy + (i - (n - 1) / 2) * sz, sz];
  } else {
    const sz = Math.max(60, Math.min((w - 20) / n, h * 0.17, 150));
    const cy = h - 34 - sz / 2;           // just above "Drag to turn"; hint messages move up above it
    document.body.style.setProperty('--rack', `${Math.round(sz + 40)}px`);
    place = i => [w / 2 + (i - (n - 1) / 2) * sz, cy, sz];
  }
  list.forEach((t, i) => {
    const [x, y, sz] = place(i);
    t.slot.position.set((x - w / 2) * k, (h / 2 - y) * k, -RACK_D);
    t.slot.scale.setScalar(sz * k * 0.95);
  });
}

const anim = (t) => (t.slot ? t.slot.userData : t.g.userData);

// Point out the right tool: it glows and hops, its name turns yellow and the hint is read out.
function toolHelp(prefix = '') {
  const want = currentStep().tool;
  const t = S.tools.find(x => x.kind === want);
  if (!t || S.tool) return;
  S.toolHelp = true;
  anim(t).hop = 3;
  if (t.slot) {
    t.slot.userData.glow = true;
    t.glow.visible = true;
    drawLabel(t.ctx, TOOL_LABELS[want], true);
    t.tex.needsUpdate = true;
  }
  showHint('s_hint_' + want, prefix);
}

// Tapped a circle or a piece without holding a tool.
function needTool() {
  S.noTool++;
  if (S.noTool >= 2) return toolHelp('Choose the right tool first. ');
  toast('Choose the right tool first!');
  return Narrator.say(['s_choosetool']);
}

function makeTools(step) {
  const L = LEVELS[S.levelIdx];
  const kinds = L.toolChoice ? shuffle(['screwdriver', 'allen', 'hammer']) : ['screwdriver'];
  S.tool = null;
  if (L.toolChoice) {
    S.tools = kinds.map((kind, i) => buildRackSlot(kind, i));
    layoutRack();
    return;
  }
  const rugR = rug.scale.x;
  const spots = [new THREE.Vector3(rugR * 0.75, 0.75, rugR * 0.75)];
  S.tools = kinds.map((kind, i) => {
    const t = buildTool(kind);
    t.g.userData.idle = spots[i];
    t.g.userData.bob = true;
    t.g.userData.phase = i * 1.3;
    t.g.position.copy(spots[i]);
    world.add(t.g);
    return t;
  });
  S.tool = null;
}

function removeTools() {
  for (const t of S.tools) { t.g.removeFromParent(); t.slot?.removeFromParent(); removeTappable(t.hb); }
  document.body.style.setProperty('--rack', '0px');
  S.tools = []; S.tool = null;
}

/* ------------- */
/* Tap handling   */
/* ------------- */
const ray = new THREE.Raycaster();
const pointers = new Map();
let gesture = null;
canvas.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, true);
  if (pointers.size === 1) gesture = { x: e.clientX, y: e.clientY, t: performance.now(), multi: false };
  else if (gesture) gesture.multi = true;
});
const endPointer = (e) => {
  pointers.delete(e.pointerId);
  if (!gesture || e.type === 'pointercancel') { gesture = null; return; }
  const moved = Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y);
  const isTap = !gesture.multi && moved < 12 && performance.now() - gesture.t < 600;
  if (pointers.size === 0) gesture = null;
  if (isTap) onTap(e.clientX, e.clientY);
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

function onTap(x, y) {
  if (S.busy || S.won || $('hud').classList.contains('hidden')) return;
  S.idle = 0;
  const ndc = new THREE.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(tappables, false);
  if (!hits.length) return;
  const step = currentStep();
  const kindOf = (h) => h.object.userData.kind;
  let hit = hits[0];

  if (step.type === 'place') {
    if (!S.selected) {
      // nothing picked yet: a piece on the floor wins over a glowing spot in front of it
      hit = hits.find(h => kindOf(h) === 'part') || hit;
    } else if (kindOf(hit) === 'ghost') {
      // overlapping spots: prefer one that fits the piece in hand
      hit = hits.find(h => kindOf(h) === 'ghost' && h.object.userData.ref.def.name === S.selected.def.name) || hit;
    }
    const { kind, ref } = hit.object.userData;
    if (kind === 'part') return tapPart(S.parts[ref], step);
    if (kind === 'ghost') return tapGhost(ref);
  } else {
    // once a tool is in hand it hovers over a circle: taps there must reach the circle, not the tool
    hit = (S.tool && hits.find(h => kindOf(h) === 'hole' && !h.object.userData.ref.done)) ||
      hits.find(h => kindOf(h) === 'tool' || kindOf(h) === 'hole') || hit;
    const { kind, ref } = hit.object.userData;
    if (kind === 'tool') return tapTool(ref);
    if (kind === 'hole') return tapHole(ref);
    if (kind === 'part') {
      if (isSecondary()) {
        if (!S.tool) return needTool();
        toast('Use the tool on the gold circles.'); return Narrator.say([step.say]);
      }
      toast('Use the screwdriver on the gold circles.');
      return Narrator.say([S.tool ? step.say : 'tool']);
    }
  }
}

// After a few wrong tries the step's own hint is read out and shown.
function showHint(id, prefix = '') {
  toast(`${prefix}Hint: ${LINES[id]}`);
  Narrator.say([id]);
}

function tapPart(part, step) {
  const fits = S.ghosts.some(g => g.def.name === part.def.name);
  if (!fits) {
    S.mistakes++; S.stepWrong++;
    part.shake = 0.5;
    sfx('wrong');
    if (isSecondary()) {
      // secondary: the right part is not named; escalate from "read again" to a hint to a wiggle
      if (S.stepWrong >= 3) wiggleWanted();
      if (S.stepWrong >= 2 && step.hint) return showHint(step.hint, `That's the ${part.def.name}. `);
      toast(`That's the ${part.def.name}. Read the instruction again.`);
      return Narrator.say(['s_readagain']);
    }
    const want = S.ghosts[0].def.name;
    toast(`That's the ${part.def.name}. Find the ${want}!`);
    if (S.stepWrong >= 2) {
      wiggleWanted();
      Narrator.say(['tryagain', 'hint']);
    } else Narrator.say(['tryagain']);
    return;
  }
  if (S.selected === part) return deselect();
  deselect();
  S.selected = part;
  sfx('pick');
  part.mesh.material.emissive.setHex(0x553300);
  const from = part.mesh.position.y;
  tween(0.2, k => { part.mesh.position.y = from + 0.25 * ease(k); });
  hideToast();
  if (S.levelIdx === 0 && S.firstPicks < 2) { S.firstPicks++; Narrator.say(['spot']); }
}

function wiggleWanted() {
  const names = new Set(S.ghosts.map(g => g.def.name));
  Object.values(S.parts).forEach(p => { if (!p.placed && names.has(p.def.name)) p.wiggle = 4; });
}

function deselect() {
  const p = S.selected;
  if (!p) return;
  S.selected = null;
  p.mesh.material.emissive.setHex(0x000000);
  const from = p.mesh.position.y, to = p.home.pos.y;
  tween(0.2, k => { p.mesh.position.y = from + (to - from) * ease(k); });
}

function tapGhost(ghost) {
  const p = S.selected;
  if (!p) {
    if (isSecondary()) { toast('Pick a piece first!'); return; }
    toast('Pick a piece first!'); return Narrator.say(['pick']);
  }
  if (ghost.def.name !== p.def.name) {
    // mixed steps: this spot is for a different kind of piece
    S.mistakes++; S.stepWrong++;
    sfx('wrong');
    if (S.stepWrong >= 2 && currentStep().hint) return showHint(currentStep().hint, `The ${p.def.name} doesn't fit there. `);
    toast(`The ${p.def.name} doesn't fit there. Compare the shapes.`);
    return Narrator.say(['s_wrongspot']);
  }
  S.selected = null;
  S.busy = true;
  p.mesh.material.emissive.setHex(0x000000);
  p.placed = true;
  removeTappable(p.hb);
  removeTappable(ghost.hb);
  world.remove(ghost.mesh);
  S.ghosts = S.ghosts.filter(g => g !== ghost);
  const fromP = p.mesh.position.clone(), fromQ = p.mesh.quaternion.clone();
  const toP = new THREE.Vector3().fromArray(ghost.at), toQ = quatOf(ghost.def);
  const lift = Math.max(fromP.y, toP.y) + 0.6;
  tween(0.75, (k) => {
    const e = ease(k);
    p.mesh.position.lerpVectors(fromP, toP, e);
    p.mesh.position.y += (lift - (fromP.y + (toP.y - fromP.y) * e)) * Math.sin(Math.PI * e) * 0.8;
    p.mesh.quaternion.slerpQuaternions(fromQ, toQ, Math.min(1, e * 1.4));
  }, () => {
    p.mesh.position.copy(toP); p.mesh.quaternion.copy(toQ);
    S.assembly.attach(p.mesh);
    sfx('place');
    tween(0.25, k => p.mesh.scale.setScalar(1 + Math.sin(Math.PI * k) * 0.06));
    S.busy = false;
    if (S.ghosts.length === 0) nextStep();
  });
}

function tapTool(kind) {
  if (S.tool) return;                       // a tool is already in use
  const step = currentStep();
  const t = S.tools.find(x => x.kind === kind);
  const want = step.tool || 'screwdriver';
  if (kind !== want) {
    S.mistakes++; S.stepWrong++;
    sfx('wrong');
    anim(t).wiggle = 0.6;
    if (S.stepWrong >= 2) return toolHelp(`That's the ${TOOL_NAMES[kind]}. `);
    toast(`That's the ${TOOL_NAMES[kind]}. Read the instruction again.`);
    return Narrator.say(['s_wrongtool']);
  }
  S.tool = t;
  sfx('pick');
  hideToast();
  const hole = S.holes.find(h => !h.done);
  S.busy = true;
  if (t.slot) {
    // lift the tool out of the rack into the room; the rest of the rack goes away
    world.attach(t.g);
    for (const x of S.tools) { x.slot.visible = false; removeTappable(x.hb); }
    layoutRack();
    const s0 = t.g.scale.x, q0 = t.g.quaternion.clone(), q1 = new THREE.Quaternion();
    moveTool(hole.at, 0.6, () => { S.busy = false; }, k => {
      t.g.scale.setScalar(s0 + (1.4 - s0) * ease(k));
      t.g.quaternion.slerpQuaternions(q0, q1, ease(k));
    });
    return;
  }
  t.g.userData.bob = false;
  t.g.rotation.set(0, 0, 0);
  moveTool(hole.at, 0.5, () => { S.busy = false; });
}

function moveTool(at, dur, done, extra) {
  const t = S.tool.g, from = t.position.clone();
  const to = new THREE.Vector3(at[0], at[1] + 0.18, at[2]);
  tween(dur, k => {
    t.position.lerpVectors(from, to, ease(k));
    t.position.y += Math.sin(Math.PI * k) * 0.25;
    if (extra) extra(k);
  }, done);
}

// What goes into each gold circle: a screw, a hex-headed bolt or a wooden dowel.
function makeFastener(kind) {
  const g = new THREE.Group();
  if (kind === 'allen') {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 6), new THREE.MeshLambertMaterial({ color: 0x546e7a }));
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 6), new THREE.MeshBasicMaterial({ color: 0x212121 }));
    socket.position.y = 0.008;
    g.add(head, socket);
  } else if (kind === 'hammer') {
    const dowel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), new THREE.MeshLambertMaterial({ color: 0xe6c08f }));
    dowel.position.y = 0.025;
    g.add(dowel);
  } else {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 12), STEEL);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.004, 0.008), new THREE.MeshBasicMaterial({ color: 0x546e7a }));
    slot.position.y = 0.008;
    g.add(head, slot);
  }
  return g;
}

function tapHole(hole) {
  if (hole.done) return;
  if (!S.tool) {
    if (isSecondary()) return needTool();
    toast('Tap the screwdriver first!');
    S.tools[0].g.userData.wiggle = 3;
    return Narrator.say(['tool']);
  }
  S.busy = true;
  hole.done = true;
  removeTappable(hole.hb);
  moveTool(hole.at, 0.35, () => {
    const kind = S.tool.kind;
    const f = makeFastener(kind);
    const sunk = kind === 'hammer' ? -0.025 : 0.007;    // dowels end up mostly in the hole
    f.position.set(hole.at[0], hole.at[1] + 0.06, hole.at[2]);
    S.assembly.add(f);
    world.remove(hole.mesh);
    sfx(kind === 'hammer' ? 'hammer' : 'screw');
    const tool = S.tool.g, y0 = tool.position.y;
    tween(0.55, k => {
      f.position.y = hole.at[1] + sunk + (0.06 - sunk) * (1 - k);
      if (kind === 'hammer') {
        tool.position.y = y0 + 0.1 * Math.abs(Math.sin(k * Math.PI * 3)) - 0.06 * k;
      } else {
        f.rotation.y = k * Math.PI * 4;
        tool.rotation.y = k * Math.PI * 4;
        tool.position.y = y0 - 0.06 * k;
      }
    }, () => {
      S.busy = false;
      if (S.holes.every(h => h.done)) {
        removeTools();
        S.holes = [];
        if (isSecondary()) focusCam(S.baseTarget, 1); else zoomCam(1);
        nextStep();
      }
    });
  });
}

function nextStep() {
  sfx('step');
  const L = LEVELS[S.levelIdx];
  S.stepIdx++;
  if (S.stepIdx >= L.steps.length) return finishLevel();
  setupStep();
  S.praise = (S.praise % 3) + 1;
  Narrator.say([(isSecondary() ? 's_good' : 'good') + S.praise, currentStep().say]);
}

function finishLevel() {
  S.won = true;
  const L = LEVELS[S.levelIdx];
  $('dots').innerHTML = L.steps.map(() => '<span class="done"></span>').join('');
  $('stepText').textContent = `You built the ${L.title.toLowerCase()}!`;
  hideToast();
  sfx('win');
  burstConfetti();
  S.spin = true;
  zoomCam(0.55);
  if (L.quiz) {
    // secondary: a comprehension question before the stars
    Narrator.say(['s_built', L.quiz.say]);
    setTimeout(() => { if (S.won && S.levelIdx === LEVELS.indexOf(L)) showQuiz(L); }, 1800);
    return;
  }
  const last = nextInSection(S.levelIdx) < 0;
  Narrator.say([last ? 'alldone' : 'done']);
  setTimeout(() => showWin(L), 1800);
}

function showQuiz(L) {
  const q = L.quiz;
  $('quizQ').textContent = LINES[q.say].replace(/^Question:\s*(.)/, (_, c) => c.toUpperCase());
  $('quizMsg').textContent = '';
  const box = $('quizOpts');
  box.innerHTML = '';
  shuffle(q.options.map((text, i) => ({ text, ok: i === q.answer }))).forEach(o => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.textContent = o.text;
    b.onclick = () => {
      if (b.disabled || $('quiz').classList.contains('hidden')) return;
      if (o.ok) {
        b.classList.add('right');
        box.querySelectorAll('button').forEach(x => { x.disabled = true; });
        $('quizMsg').textContent = LINES.s_right;
        sfx('step');
        const last = nextInSection(S.levelIdx) < 0;
        Narrator.say(['s_right', last ? 's_alldone' : 's_done']);
        setTimeout(() => { $('quiz').classList.add('hidden'); showWin(L); }, 1300);
      } else {
        S.mistakes++;
        b.classList.add('wrong'); b.disabled = true;
        $('quizMsg').textContent = LINES.s_wrong;
        sfx('wrong');
        Narrator.say(['s_wrong']);
      }
    };
    box.appendChild(b);
  });
  $('quiz').classList.remove('hidden');
}

function showWin(L) {
  const stars = S.mistakes <= 1 ? 3 : S.mistakes <= 4 ? 2 : 1;
  save.stars[S.levelIdx] = Math.max(save.stars[S.levelIdx] || 0, stars);
  localStorage.setItem('fa_progress', JSON.stringify(save));
  const last = nextInSection(S.levelIdx) < 0;
  $('winIcon').textContent = L.icon;
  $('winTitle').textContent = `You built ${article(L.title.toLowerCase())}!`;
  $('winStars').innerHTML = [1, 2, 3].map(n => `<span class="${n <= stars ? '' : 'off'}">⭐</span>`).join('');
  $('winText').textContent = last ? LINES[isSecondary() ? 's_alldone' : 'alldone'] :
    S.mistakes === 0 ? 'Perfect! No mistakes!' :
    stars === 3 ? 'Only 1 mistake. Three stars!' : `Mistakes: ${S.mistakes}. Can you get 3 stars?`;
  $('winWords').innerHTML = L.words
    ? `<div class="wlabel">Key words</div>` + L.words.map(w => `<span>${w}</span>`).join('') : '';
  $('nextBtn').classList.toggle('hidden', last);
  $('win').classList.remove('hidden');
}

/* -------- */
/* Confetti  */
/* -------- */
let confetti = [];
function burstConfetti() {
  const colors = [0xff8a80, 0xffd54f, 0x81c784, 0x64b5f6, 0xba68c8, 0xff8a65];
  const geo = new THREE.PlaneGeometry(0.06, 0.1);
  for (let i = 0; i < 90; i++) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
    mesh.position.set((Math.random() - 0.5) * 0.4, 1.2, (Math.random() - 0.5) * 0.4);
    const v = new THREE.Vector3((Math.random() - 0.5) * 3, 2.5 + Math.random() * 2.5, (Math.random() - 0.5) * 3);
    scene.add(mesh);
    confetti.push({ mesh, v, life: 3 + Math.random() });
  }
}

/* ---------------- */
/* Messages & screens */
/* ---------------- */
let toastTimer = 0;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, Math.max(3500, msg.length * 75));
}
function hideToast() { $('toast').classList.add('hidden'); }

function showScreen(name) {
  for (const id of ['splash', 'menu', 'hud', 'win', 'quiz']) $(id).classList.toggle('hidden', id !== name);
}

function buildMenu() {
  const root = $('levelGrid');
  root.innerHTML = '';
  for (const sec of SECTIONS) {
    const head = document.createElement('h2');
    head.className = 'section ' + sec.key;
    head.innerHTML = `${sec.title} <small>${sec.sub}</small>`;
    const grid = document.createElement('div');
    grid.className = 'grid';
    root.append(head, grid);
    LEVELS.forEach((L, i) => {
      if (L.section !== sec.key) return;
      // the first level of each section is always open; the rest unlock in order
      const prev = prevInSection(i);
      const open = unlockAll || prev < 0 || (save.stars[prev] || 0) > 0;
      const st = save.stars[i] || 0;
      const b = document.createElement('button');
      b.className = `level ${sec.key}` + (open ? '' : ' locked');
      b.innerHTML = `<span class="ic">${open ? L.icon : '🔒'}</span><span class="nm">${L.title}</span>
        <span class="lv">${sec.label} ${levelNumber(i)} · ${L.parts.length} parts</span>
        <span class="st">${st ? '⭐'.repeat(st) : ''}</span>`;
      b.onclick = () => {
        if (!open) { toastMenu(); return; }
        startLevel(i);
      };
      grid.appendChild(b);
    });
  }
  $('muteBtn').textContent = Narrator.muted ? '🔇 Sound off' : '🔊 Sound on';
}
function toastMenu() { sfx('wrong'); }

function openMenu() {
  clearLevel();
  showMenuScene();
  buildMenu();
  showScreen('menu');
}

function showMenuScene() {
  // a little finished stool turns slowly behind the menu
  const L = LEVELS[0];
  const g = new THREE.Group();
  for (const def of L.parts) {
    const geo = geometryFor(def);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: def.color }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), EDGE_MAT));
    m.position.fromArray(def.at);
    g.add(m);
  }
  world.add(g);
  S.assembly = g; S.spin = true;
  rug.scale.setScalar(0.8);
  controls.target.set(0, 0.35, 0);
  camera.position.set(0, 1.4, 2.6);
  controls.update();
}

$('playBtn').onclick = () => {
  Narrator.say(['welcome']);
  sfx('pick');
  openMenu();
};
$('homeBtn').onclick = openMenu;
$('menuBtn').onclick = openMenu;
$('sayBtn').onclick = () => { if (!S.won) Narrator.say([currentStep().say]); };
$('againBtn').onclick = () => startLevel(S.levelIdx);
$('nextBtn').onclick = () => { const n = nextInSection(S.levelIdx); if (n >= 0) startLevel(n); };
$('quizSay').onclick = () => { const q = LEVELS[S.levelIdx].quiz; if (q) Narrator.say([q.say]); };
$('muteBtn').onclick = () => {
  Narrator.muted = !Narrator.muted;
  localStorage.setItem('fa_muted', Narrator.muted ? '1' : '0');
  if (Narrator.muted) Narrator.stop(); else Narrator.say(['good1']);
  buildMenu();
};
$('resetBtn').onclick = () => {
  if (!confirm('Start over and clear all stars?')) return;
  save.stars = [];
  localStorage.setItem('fa_progress', JSON.stringify(save));
  buildMenu();
};

/* ---------- */
/* Main loop   */
/* ---------- */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutRack();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  // tweens started inside a done() callback join the list for the next frame
  for (const tw of tweens.slice()) {
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.dur);
    tw.update(k);
    if (k >= 1) {
      const i = tweens.indexOf(tw);
      if (i < 0) continue; // level was cleared meanwhile
      tweens.splice(i, 1);
      if (tw.done) tw.done();
    }
  }

  const pulse = 0.25 + 0.2 * (0.5 + 0.5 * Math.sin(time * 4));
  GHOST_MAT.opacity = S.selected ? pulse + 0.15 : pulse;
  for (const h of S.holes) {
    if (h.done) continue;
    // bigger when the camera is far away, so the circles stay easy to see and tap
    const base = THREE.MathUtils.clamp(camera.position.distanceTo(h.mesh.position) / 3.2, 1, S.ringMax);
    h.mesh.scale.setScalar(base * (1 + 0.25 * Math.sin(time * 5)));
  }

  for (const p of Object.values(S.parts)) {
    if (p.placed || !p.home) continue;
    if (p.shake > 0) {
      p.shake -= dt;
      p.mesh.position.x = p.home.pos.x + Math.sin(time * 60) * 0.03 * (p.shake > 0 ? 1 : 0);
    }
    if (p.wiggle > 0 && S.selected !== p) {
      p.wiggle -= dt;
      p.mesh.position.y = p.home.pos.y + Math.abs(Math.sin(time * 8)) * 0.12 * (p.wiggle > 0 ? 1 : 0);
    }
  }

  for (const tl of S.tools) {
    if (tl.slot) {
      // rack tools rock gently instead of spinning, so they never turn edge-on
      const u = tl.slot.userData, pv = tl.pivot;
      let hop = 0;
      if (u.hop > 0) { u.hop -= dt; hop = Math.abs(Math.sin(time * 8)) * 0.12; }
      pv.position.y = 0.1 + Math.sin(time * 2.5 + u.phase) * 0.02 + hop;
      pv.rotation.y = Math.sin(time * 1.4 + u.phase) * 0.45;
      if (u.wiggle > 0) { u.wiggle -= dt; pv.rotation.z = Math.sin(time * 20) * 0.3; } else pv.rotation.z = 0;
      if (u.glow) {
        const g = 0.5 + 0.5 * Math.sin(time * 6);
        tl.disc.material.color.setRGB(1, 0.88 + 0.1 * g, 0.45 + 0.4 * g);
        tl.glow.scale.setScalar(1 + 0.06 * g);
      }
      continue;
    }
    const t = tl.g;
    if (!t.userData.bob) continue;
    const u = t.userData;
    let hop = 0;
    if (u.hop > 0) { u.hop -= dt; hop = Math.abs(Math.sin(time * 8)) * 0.15; }
    t.position.y = u.idle.y + Math.sin(time * 3 + u.phase) * 0.06 + hop;
    t.rotation.y += dt * 1.5;
    if (u.wiggle > 0) { u.wiggle -= dt; t.rotation.z = Math.sin(time * 20) * 0.3; }
    else t.rotation.z = 0;
  }

  if (S.spin && S.assembly) S.assembly.rotation.y += dt * 0.6;

  // still stuck on choosing a tool after a quiet spell: point out the right one
  if (S.tools[0]?.slot && !S.tool && !S.toolHelp && !S.won && !S.busy) {
    S.idle = Narrator.talking ? 0 : S.idle + dt;
    if (S.idle > IDLE_HELP) toolHelp();
  }

  confetti = confetti.filter(c => {
    c.life -= dt;
    c.v.y -= 6 * dt;
    c.mesh.position.addScaledVector(c.v, dt);
    c.mesh.rotation.x += dt * 5; c.mesh.rotation.y += dt * 3;
    if (c.mesh.position.y < 0.01) { c.mesh.position.y = 0.01; c.v.set(0, 0, 0); }
    if (c.life <= 0) { scene.remove(c.mesh); return false; }
    return true;
  });

  controls.update();
  rack.position.copy(camera.position);
  rack.quaternion.copy(camera.quaternion);
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(overlay, camera);
}
function loop() { frame(); requestAnimationFrame(loop); }

// Teacher/dev helper: add ?debug to the URL, then call faDebug.solveStep() in the console.
if (new URLSearchParams(location.search).has('debug')) {
  const idle = () => new Promise(r => { const c = () => (!S.busy && !tweens.length) ? r() : setTimeout(c, 50); c(); });
  setInterval(frame, 33); // keeps animating in background tabs while testing
  window.faDebug = {
    S, camera, controls,
    LEVELS, startLevel, tapPart, tapGhost, tapTool, tapHole, idle, toolHelp,
    async solveStep() {
      const st = currentStep(), at = S.stepIdx;
      if (st.type === 'place') {
        while (S.ghosts.length && S.stepIdx === at && !S.won) {
          const g = S.ghosts[0];
          const p = Object.values(S.parts).find(x => !x.placed && x.def.name === g.def.name);
          tapPart(p, st); await idle(); tapGhost(g); await idle();
        }
      } else {
        tapTool(st.tool || 'screwdriver'); await idle();
        for (const h of [...S.holes]) { tapHole(h); await idle(); }
      }
    },
    // jump to a level and solve up to a given step, e.g. faDebug.goto(7, 5)
    async goto(lv, step = 0) {
      if (S.levelIdx !== lv || S.won || S.stepIdx > step || $('hud').classList.contains('hidden')) { startLevel(lv); await idle(); }
      while (S.stepIdx < step && !S.won) await this.solveStep();
      return S.stepIdx;
    },
    async solveLevel() {
      const i = S.levelIdx;
      while (!S.won && S.levelIdx === i) await this.solveStep();
    },
    answerQuiz(right = true) {
      const L = LEVELS[S.levelIdx];
      const want = L.quiz.options[L.quiz.answer];
      [...$('quizOpts').children].find(b => (b.textContent === want) === right && !b.disabled)?.click();
    },
  };
}

Narrator.init();
showMenuScene();
showScreen('splash');
loop();
