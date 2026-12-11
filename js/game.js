import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LEVELS } from './levels.js';
import { LINES } from './narration.js';

const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ */
/* Narrator: plays HeyGen-recorded clips, falls back to browser speech */
/* ------------------------------------------------------------------ */
const Narrator = {
  el: new Audio(),
  token: 0,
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
    this.el.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  },
  async say(ids) {
    this.stop();
    const t = this.token;
    if (this.muted) return;
    for (const id of [].concat(ids)) {
      if (t !== this.token) return;
      await this.one(id, t);
      if (t !== this.token) return;
      await new Promise(r => setTimeout(r, 250));
    }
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

const EDGE_MAT = new THREE.LineBasicMaterial({ color: 0x5d4037, transparent: true, opacity: 0.35 });
const HIT_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const GHOST_MAT = new THREE.MeshBasicMaterial({ color: 0x29b6f6, transparent: true, opacity: 0.35, depthWrite: false });
const GHOST_EDGE = new THREE.LineBasicMaterial({ color: 0x0288d1, transparent: true, opacity: 0.9 });
const GOLD = new THREE.MeshLambertMaterial({ color: 0xffc107, emissive: 0x664400 });
const STEEL = new THREE.MeshLambertMaterial({ color: 0xb0bec5 });

function geometryFor(def) {
  const s = def.size;
  if (def.shape === 'cyl') return new THREE.CylinderGeometry(s[0], s[0], s[1], 28);
  if (def.shape === 'ball') return new THREE.SphereGeometry(s[0], 18, 12);
  return new THREE.BoxGeometry(s[0], s[1], s[2]);
}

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
  levelIdx: 0, stepIdx: 0, parts: {}, ghosts: [], holes: [], tool: null, toolActive: false,
  selected: null, mistakes: 0, stepWrong: 0, busy: false, assembly: null, won: false,
  firstPicks: 0, praise: 0, spin: false,
};

function clearLevel() {
  Narrator.stop();
  world.clear();
  tappables = []; tweens = [];
  Object.assign(S, { parts: {}, ghosts: [], holes: [], tool: null, toolActive: false, selected: null,
    mistakes: 0, stepWrong: 0, busy: false, won: false, firstPicks: 0, spin: false });
  confetti.forEach(c => scene.remove(c.mesh)); confetti = [];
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

  $('levelName').textContent = `Level ${i + 1}: ${L.title}`;
  showScreen('hud');
  setupStep();
  Narrator.say([L.intro, L.steps[0].say]);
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
  const polar = 0.95;
  camera.position.set(0, controls.target.y + dist * Math.cos(polar), controls.target.z + dist * Math.sin(polar));
  controls.update();
  S.baseDist = dist;
}

// Smoothly move the camera closer (f < 1) or back to normal (f = 1).
function zoomCam(f) {
  const dir = camera.position.clone().sub(controls.target).normalize();
  const from = camera.position.clone();
  const to = controls.target.clone().addScaledVector(dir, S.baseDist * f);
  tween(0.8, k => camera.position.lerpVectors(from, to, ease(k)));
}

function currentStep() { return LEVELS[S.levelIdx].steps[S.stepIdx]; }

function setupStep() {
  const L = LEVELS[S.levelIdx];
  const step = currentStep();
  S.stepWrong = 0;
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
      g.renderOrder = 2;
      const hb = addHitbox(g, geo, 'ghost', null, 0.24);
      const ghost = { mesh: g, hb, at: def.at, group: step.parts };
      hb.userData.ref = ghost;
      world.add(g);
      S.ghosts.push(ghost);
    }
  } else if (step.type === 'screw') {
    for (const at of step.at) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 20), GOLD);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(at[0], at[1] + 0.004, at[2]);
      const hb = addHitbox(ring, new THREE.BoxGeometry(0.1, 0.1, 0.02), 'hole', null, 0.26);
      const hole = { mesh: ring, hb, at, done: false };
      hb.userData.ref = hole;
      world.add(ring);
      S.holes.push(hole);
    }
    makeTool();
    zoomCam(0.6);
  }
}

function makeTool() {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.22, 16),
    new THREE.MeshLambertMaterial({ color: 0xff7043 }));
  handle.position.y = 0.26;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.24, 8), STEEL);
  shaft.position.y = 0.04;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 8), STEEL);
  tip.rotation.x = Math.PI; tip.position.y = -0.1;
  g.add(handle, shaft, tip);
  g.scale.setScalar(1.4);
  const hb = addHitbox(g, new THREE.BoxGeometry(0.2, 0.5, 0.2), 'tool', null, 0.45);
  hb.position.y = 0.12;
  const rugR = rug.scale.x;
  g.userData.idle = new THREE.Vector3(rugR * 0.75, 0.75, rugR * 0.75);
  g.position.copy(g.userData.idle);
  g.userData.bob = true;
  world.add(g);
  S.tool = g;
  S.toolActive = false;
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
  const ndc = new THREE.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(tappables, false)[0];
  if (!hit) return;
  const { kind, ref } = hit.object.userData;
  const step = currentStep();

  if (step.type === 'place') {
    if (kind === 'part') return tapPart(S.parts[ref], step);
    if (kind === 'ghost') return tapGhost(ref);
  } else {
    if (kind === 'tool') return tapTool();
    if (kind === 'hole') return tapHole(ref);
    if (kind === 'part') {
      toast('Use the screwdriver on the gold circles.');
      return Narrator.say([S.toolActive ? step.say : 'tool']);
    }
  }
}

function tapPart(part, step) {
  if (!step.parts.includes(part.def.id)) {
    S.mistakes++; S.stepWrong++;
    part.shake = 0.5;
    sfx('wrong');
    const want = S.parts[step.parts.find(id => !S.parts[id].placed)].def.name;
    toast(`That's the ${part.def.name}. Find the ${want}!`);
    if (S.stepWrong >= 2) {
      step.parts.forEach(id => { if (!S.parts[id].placed) S.parts[id].wiggle = 4; });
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
  if (!p) { toast('Pick a piece first!'); return Narrator.say(['pick']); }
  S.selected = null;
  S.busy = true;
  p.mesh.material.emissive.setHex(0x000000);
  p.placed = true;
  removeTappable(p.hb);
  removeTappable(ghost.hb);
  world.remove(ghost.mesh);
  S.ghosts = S.ghosts.filter(g => g !== ghost);
  const fromP = p.mesh.position.clone(), fromQ = p.mesh.quaternion.clone();
  const toP = new THREE.Vector3().fromArray(ghost.at), toQ = new THREE.Quaternion();
  const lift = Math.max(fromP.y, toP.y) + 0.6;
  tween(0.75, (k) => {
    const e = ease(k);
    p.mesh.position.lerpVectors(fromP, toP, e);
    p.mesh.position.y += (lift - (fromP.y + (toP.y - fromP.y) * e)) * Math.sin(Math.PI * e) * 0.8;
    p.mesh.quaternion.slerpQuaternions(fromQ, toQ, Math.min(1, e * 1.4));
  }, () => {
    p.mesh.position.copy(toP); p.mesh.quaternion.identity();
    S.assembly.attach(p.mesh);
    sfx('place');
    tween(0.25, k => p.mesh.scale.setScalar(1 + Math.sin(Math.PI * k) * 0.06));
    S.busy = false;
    if (S.ghosts.length === 0) nextStep();
  });
}

function tapTool() {
  if (S.toolActive) return;
  S.toolActive = true;
  S.tool.userData.bob = false;
  sfx('pick');
  hideToast();
  const hole = S.holes.find(h => !h.done);
  S.busy = true;
  moveTool(hole.at, 0.5, () => { S.busy = false; });
}

function moveTool(at, dur, done) {
  const t = S.tool, from = t.position.clone();
  const to = new THREE.Vector3(at[0], at[1] + 0.18, at[2]);
  tween(dur, k => {
    t.position.lerpVectors(from, to, ease(k));
    t.position.y += Math.sin(Math.PI * k) * 0.25;
  }, done);
}

function tapHole(hole) {
  if (hole.done) return;
  if (!S.toolActive) {
    toast('Tap the screwdriver first!');
    S.tool.userData.wiggle = 3;
    return Narrator.say(['tool']);
  }
  S.busy = true;
  hole.done = true;
  removeTappable(hole.hb);
  moveTool(hole.at, 0.35, () => {
    const screw = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 12), STEEL);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.004, 0.008), new THREE.MeshBasicMaterial({ color: 0x546e7a }));
    slot.position.y = 0.008;
    screw.add(head, slot);
    screw.position.set(hole.at[0], hole.at[1] + 0.06, hole.at[2]);
    S.assembly.add(screw);
    world.remove(hole.mesh);
    sfx('screw');
    const tool = S.tool, y0 = tool.position.y;
    tween(0.55, k => {
      screw.position.y = hole.at[1] + 0.06 * (1 - k) + 0.007;
      screw.rotation.y = k * Math.PI * 4;
      tool.rotation.y = k * Math.PI * 4;
      tool.position.y = y0 - 0.06 * k;
    }, () => {
      S.busy = false;
      if (S.holes.every(h => h.done)) {
        world.remove(S.tool); removeTappable(S.tool.children.find(c => c.userData.kind === 'tool'));
        S.tool = null; S.holes = [];
        zoomCam(1);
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
  Narrator.say(['good' + S.praise, currentStep().say]);
}

function finishLevel() {
  S.won = true;
  const L = LEVELS[S.levelIdx];
  $('dots').innerHTML = L.steps.map(() => '<span class="done"></span>').join('');
  $('stepText').textContent = `You built the ${L.title.toLowerCase()}!`;
  const stars = S.mistakes <= 1 ? 3 : S.mistakes <= 4 ? 2 : 1;
  save.stars[S.levelIdx] = Math.max(save.stars[S.levelIdx] || 0, stars);
  localStorage.setItem('fa_progress', JSON.stringify(save));
  sfx('win');
  burstConfetti();
  S.spin = true;
  zoomCam(0.55);
  const last = S.levelIdx === LEVELS.length - 1;
  Narrator.say([last ? 'alldone' : 'done']);
  setTimeout(() => {
    $('winIcon').textContent = L.icon;
    $('winTitle').textContent = `You built a ${L.title.toLowerCase()}!`;
    $('winStars').innerHTML = [1, 2, 3].map(n => `<span class="${n <= stars ? '' : 'off'}">⭐</span>`).join('');
    $('winText').textContent = last ? LINES.alldone :
      S.mistakes === 0 ? 'Perfect! No mistakes!' : `Mistakes: ${S.mistakes}. Can you get 3 stars?`;
    $('nextBtn').classList.toggle('hidden', last);
    $('win').classList.remove('hidden');
  }, 1800);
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
  toastTimer = setTimeout(hideToast, 3500);
}
function hideToast() { $('toast').classList.add('hidden'); }

function showScreen(name) {
  for (const id of ['splash', 'menu', 'hud', 'win']) $(id).classList.toggle('hidden', id !== name);
}

function buildMenu() {
  $('levelGrid').innerHTML = '';
  LEVELS.forEach((L, i) => {
    const open = unlockAll || i === 0 || (save.stars[i - 1] || 0) > 0;
    const st = save.stars[i] || 0;
    const b = document.createElement('button');
    b.className = 'level' + (open ? '' : ' locked');
    b.innerHTML = `<span class="ic">${open ? L.icon : '🔒'}</span><span class="nm">${L.title}</span>
      <span class="lv">Level ${i + 1} · ${L.parts.length} parts</span>
      <span class="st">${st ? '⭐'.repeat(st) : ''}</span>`;
    b.onclick = () => {
      if (!open) { toastMenu(); return; }
      startLevel(i);
    };
    $('levelGrid').appendChild(b);
  });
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
$('nextBtn').onclick = () => startLevel(Math.min(S.levelIdx + 1, LEVELS.length - 1));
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
  for (const h of S.holes) if (!h.done) h.mesh.scale.setScalar(1 + 0.25 * Math.sin(time * 5));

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

  if (S.tool) {
    const t = S.tool;
    if (t.userData.bob) {
      t.position.y = t.userData.idle.y + Math.sin(time * 3) * 0.06;
      t.rotation.y += dt * 1.5;
      if (t.userData.wiggle > 0) { t.userData.wiggle -= dt; t.rotation.z = Math.sin(time * 20) * 0.3; }
      else t.rotation.z = 0;
    }
  }

  if (S.spin && S.assembly) S.assembly.rotation.y += dt * 0.6;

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
  renderer.render(scene, camera);
}
function loop() { frame(); requestAnimationFrame(loop); }

// Teacher/dev helper: add ?debug to the URL, then call faDebug.solveStep() in the console.
if (new URLSearchParams(location.search).has('debug')) {
  const idle = () => new Promise(r => { const c = () => (!S.busy && !tweens.length) ? r() : setTimeout(c, 50); c(); });
  setInterval(frame, 33); // keeps animating in background tabs while testing
  window.faDebug = {
    S, camera, controls,
    async solveStep() {
      const st = currentStep();
      if (st.type === 'place') {
        for (const id of st.parts) {
          if (S.parts[id].placed) continue;
          tapPart(S.parts[id], st); await idle(); tapGhost(S.ghosts[0]); await idle();
        }
      } else {
        tapTool(); await idle();
        for (const h of [...S.holes]) { tapHole(h); await idle(); }
      }
    },
  };
}

Narrator.init();
showMenuScene();
showScreen('splash');
loop();
