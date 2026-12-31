// 共用舞台：渲染器、棚燈、幾何工具、輸入與主迴圈。單位 mm。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createOS, W } from './os.js';
import * as A from './audio.js';
import { inkOf, resetInk, sceneSign } from './idle.js';

const $ = s => document.querySelector(s), canvas = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { $('#err').style.display = 'grid'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // 只在零件或視角有變時重算，見 start()
 renderer.shadowMap.type = THREE.PCFShadowMap;
export const phone = new THREE.Group();
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 10, 1500); scene.add(phone);

// ---------- 攝影棚環境光 ----------
{
  const s = new THREE.Scene(), add = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 1.02), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: 0x23262a, side: 1 })));
  add(30, 14, 0, 38, 8, 9); add(10, 46, -38, 6, 14, 6); add(8, 46, 40, 0, 6, 5); add(14, 30, -16, 26, 40, 2.2); add(40, 20, 0, -40, 10, .7); add(34, 16, 10, 20, -40, 4); add(8, 40, -34, 0, -22, 5);
  add(26, 30, 14, 12, 44, .42); add(16, 44, -16, -4, 42, .26); add(60, 14, 0, -26, 40, .3);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, .015).texture;
}
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-50, 90, 130); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 78, bottom: -78, near: 20, far: 320 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .05; scene.add(sun);

export const phys = o => new THREE.MeshPhysicalMaterial(o);
export function tex(w, h, k, draw) { const e = document.createElement('canvas'); e.width = w * k; e.height = h * k; const g = e.getContext('2d'); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const redraw = (...a) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.width, e.height); g.setTransform(k, 0, 0, k, 0, 0); draw(g, ...a); t.needsUpdate = true; }; redraw(); return Object.assign(t, { redraw }); }
export const conic = (base, amp) => tex(256, 256, 2, g => { const q = g.createConicGradient(.4, 128, 128); for (let i = 0; i <= 48; i++) { const v = base + amp * (Math.cos(i / 48 * Math.PI * 4) * .7 + Math.cos(i / 48 * Math.PI * 10) * .3) | 0; q.addColorStop(i / 48, `rgb(${v},${v},${v + 3})`); } g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.lineWidth = .5; for (let r = 2; r < 180; r += 1.3) { g.strokeStyle = `rgba(${r * 7 % 2 > 1 ? 255 : 0},${r * 7 % 2 > 1 ? 255 : 0},${r * 7 % 2 > 1 ? 255 : 0},.06)`; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } });
export const LOGO = '"Eurostile","Avenir Next","Century Gothic","Segoe UI",sans-serif';

// ---------- 幾何工具 ----------
export const mesh = (g, m, x = 0, y = 0, z = 0, p = phone) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
export function rr(w, h, r, P = THREE.Shape) { const s = new P(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; }
export const ext = (s, d, b = 0, seg = 4) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 32 });
// 沿 z 疊合多個輪廓成平滑外殼，最後一圈封面（可帶孔）。st: [z, Shape][]，各輪廓需同構
export function loft(st, m, p = phone) {
  const P = [], I = []; let n; for (const [z, s] of st) { const a = s.getPoints(24); if (a[0].distanceTo(a[a.length - 1]) < 1e-6) a.pop(); if (!THREE.ShapeUtils.isClockWise(a)) a.reverse(); n = a.length; for (const q of a) P.push(q.x, q.y, z); }
  const back = st[1][0] < st[0][0]; for (let k = 0; k < st.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; back ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); mesh(g, m, 0, 0, 0, p);
  const [z, s] = st[st.length - 1], cap = mesh(new THREE.ShapeGeometry(s, 24), m, 0, 0, z, p); if (back) cap.rotation.y = Math.PI;
}
export const uv = (g, cx, cy, s) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - cx) / s + .5, (p.getY(i) - cy) / s + .5); return g; };
export const decal = (t, w, h, z, m = {}) => { const o = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, ...m }), 0, 0, z); o.castShadow = o.receiveShadow = false; return o; };

// ---------- 螢幕與光暈 ----------
const K = 4;
export function addScreen(w, h, y, z, H, gw = w + 1.6, gh = h + 1.45, p = phone, LW = W, k = K, r = 0) { // r：面板圓角半徑
  const pane = (w, h) => { if (!r) return new THREE.PlaneGeometry(w, h); const g = new THREE.ShapeGeometry(rr(w, h, r), 32), q = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, q.getX(i) / w + .5, q.getY(i) / h + .5); return g; };
  // 點亮的面板 + 只疊加反射的玻璃
  const el = document.createElement('canvas'); el.width = Math.round(LW * k); el.height = Math.round(H * k);
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  mesh(pane(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, y, z, p).receiveShadow = false;
  const o = mesh(pane(gw, gh), phys({ color: 0, roughness: .05, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: .8 }), 0, y, z + .07, p); o.castShadow = o.receiveShadow = false;
  return { g: el.getContext('2d'), t, k, glass: o };
}
export function makeGlow(parent, x, y, z) {
  const t = tex(64, 64, 2, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.2, 'rgba(235,244,255,.6)'); q.addColorStop(1, 'rgba(220,235,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(x, y, z); s.scale.set(48, 48, 1); s.visible = false; parent.add(s); return s;
}

// 磁吸充電器（通用造型），z 為背面玻璃的高度；回傳 moveDock(0..1)
export function magPuck(back, z) {
  const puck = new THREE.Group(), R = 27.9, al = phys({ color: 0xc9ccd0, metalness: .55, roughness: .36 }), white = phys({ color: 0xeeeff1, roughness: .45 }); back.add(puck);
  mesh(new THREE.CylinderGeometry(R - .6, R - .6, .6, 96).rotateX(Math.PI / 2), white, 0, 0, .3, puck); mesh(new THREE.LatheGeometry([[0, .6], [R - .3, .6], [R, 1], [R, 4.1], [R - .35, 4.7], [R - 1.1, 4.9], [0, 4.9]].map(p => new THREE.Vector2(...p)), 96).rotateX(Math.PI / 2), al, 0, 0, 0, puck);
  mesh(new RoundedBoxGeometry(4.6, 7, 3.4, 5, 1.5), white, 0, -R - 3, 2.7, puck); mesh(new THREE.CylinderGeometry(1.35, 1.35, 75, 20), white, 0, -R - 43, 2.7, puck);
  return v => { puck.visible = v > .01; puck.position.set(0, -(1 - v) * 30, z + .05 + (1 - v) * 60); };
}

// ---------- 可按的零件 ----------
export const hits = [];
export const key = (o, id, group) => { o.userData.key = id; o.userData.mover = group || o; hits.push(o); return o; };

// ---------- 背景柔影 ----------
const shadow = (() => { const t = tex(128, 192, 2, g => { g.filter = 'blur(14px)'; g.fillStyle = 'rgba(15,20,26,.75)'; g.beginPath(); g.roundRect(36, 40, 56, 112, 12); g.fill(); }); const o = new THREE.Mesh(new THREE.PlaneGeometry(105, 175), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.position.set(5, -9, -70); o.renderOrder = -1; scene.add(o); return o; })();

// 螺絲、刻字、薄片這類小零件的影子看不出來，不投影可省下大量陰影繪製
function trimCasters(root) { root.traverse(o => { if (!o.isMesh || !o.castShadow) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].sort((a, b) => a - b); if (d[2] < 3.2 || d[0] < .35 && d[2] < 14) o.castShadow = false; }); }

/** cfg: spec, colors, paint(C), light(lit, C), lcd, led, glow, cover, slider(滑蓋機), createOS 與 touch(觸控機), grow(推開後增加的半高), moveCover(0..1), half(機身半高), wide(機身半寬，超過 26 mm 才需要), split, keymap, travel, moveDock(0..1，無線充電板), dockView(先轉到哪一面看充電器吸上), dockGrow(充電板比機身寬多少)；userData.fixed 的按鍵不會下沉、sink 往下沉、turn 左右轉；coverView／ringView(按鈕要轉到的視角，null 為不轉)、fov(鏡頭視角，越小透視越平)、shade([x, y] 背景柔影比例，橫式機身用)、splitX({ 零件: [左, 右] } 依點擊的左右半邊分成兩個鍵)、widen(cover 打開後增加的半寬)、deep(背景柔影的距離，厚機身用)、views(各視角的 [左右, 上下] 角度)、from(進場角度)、near、far、sun(陰影涵蓋半徑)、multi(可同時按多鍵，os 需有 up)、sticks(可拖曳的搖桿，按下時會呼叫 os.hold)、hover(滑鼠移到螢幕上就回報位置，os 需有 hover)、focus(id，切換要看的物件)、tilt(拖曳時上下轉動的極限，預設 1)、step(dt, t，每格更新)、dockView 省略時轉到正面 */
export function start(cfg) {
  if (cfg.fov) { cam.fov = cfg.fov; cam.far = cfg.far || 5000; } if (cfg.near) cam.near = cfg.near;
  // ---------- 狀態與系統 ----------
  let coverT = 0, coverV = 0;
  const os = (cfg.createOS || createOS)(cfg.spec, { cover: v => { if (!cfg.slider) setCover(v); }, light: v => { if (!cfg.led) return; cfg.led.emissiveIntensity = v ? 6 : 0; cfg.glow.visible = v; } });
  function setCover(v) { if (!!coverT === !!v) return; coverT = v ? 1 : 0; A.slide(); }
  const toggleCover = () => { const v = !coverT; setCover(v); if (cfg.slider) v ? os.slideOpened() : os.slideClosed(); else v ? os.coverOpened() : os.coverClosed(); };
  const KEY = cfg.spec.id + '.body', box = $('#colors');
  for (const [n, C] of Object.entries(cfg.colors)) { const b = document.createElement('button'); b.className = 'sw'; b.dataset.c = n; b.style.background = C.swatch; b.setAttribute('aria-label', C.label); b.onclick = () => { setColor(n); try { localStorage.setItem(KEY, n); } catch { /* 忽略 */ } }; box.append(b); }
  let C;
  function setColor(n) {
    C = cfg.colors[n]; cfg.paint(C); // 只有使用者自己選色才記住，預設色為 colors 的第一個
    box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === n));
  }
  let saved; try { saved = localStorage.getItem(KEY); } catch { /* 忽略 */ }
  setColor(cfg.colors[saved] ? saved : Object.keys(cfg.colors)[0]);

  // ---------- 視角 ----------
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VIEWS = cfg.views || { front: [-.2, .05], back: [Math.PI - .28, .05], left: [1.3, .12], right: [-1.3, .12], top: [Math.PI - .3, .98] };
  let ry = calm ? VIEWS.front[0] : cfg.from || -2.4, rx = cfg.views ? VIEWS.front[1] : .05, ty = VIEWS.front[0], tx = rx, zoom = 1, tz = 1;
  const setView = v => { const [a, b] = VIEWS[v]; ty = a + Math.round((ry - a) / (2 * Math.PI)) * 2 * Math.PI; tx = b; };

  // ---------- 輸入 ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  function pick(e) {
    ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, cam);
    // 只接受最靠近鏡頭的實體面，避免隔著機身按到另一側；印刷貼圖與發光條（MeshBasic）不擋點擊
    const h = ray.intersectObject(phone, true).find(i => i.object.isMesh && (i.object.userData.key || !i.object.material.isMeshBasicMaterial)); if (!h || !h.object.userData.key) return null;
    const o = h.object, p = o.worldToLocal(h.point.clone()); let id = o.userData.key;
    if (cfg.splitX && cfg.splitX[id]) { const m = o.userData.mover; id = cfg.splitX[id][(m.userData.fixed ? m.parent.worldToLocal(h.point.clone()) : p).x < 0 ? 0 : 1]; } // 轉盤自己會轉，左右要以固定的底座為準
    else if (id === 'nav') id = Math.abs(p.x) > Math.abs(p.y) ? (p.x > 0 ? 'right' : 'left') : p.y > 0 ? 'up' : 'down'; else if (id === 'vol') id = p.y > 0 ? 'v+' : 'v-'; else if (cfg.split && cfg.split[id]) id = cfg.split[id][p.y > 0 ? 0 : 1];
    return { id, m: o.userData.mover, p };
  }
  const alias = {}; for (const m in cfg.split || {}) for (const id of cfg.split[m]) alias[id] = m; if (cfg.deep) { shadow.position.set(6, -34, -cfg.deep); Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 110, bottom: -110, far: 420 }); }
  if (cfg.sun) { sun.position.set(-50, 90, 130).multiplyScalar(cfg.sun / 65); Object.assign(sun.shadow.camera, { left: -cfg.sun, right: cfg.sun, top: cfg.sun, bottom: -cfg.sun, near: cfg.sun, far: cfg.sun * 4.4 }); sun.shadow.normalBias = .4; }
  const KEYOBJ = {}; for (const o of hits) KEYOBJ[o.userData.key] = o.userData.mover;
  const objFor = id => KEYOBJ[{ ...alias, up: 'nav', down: 'nav', left: 'nav', right: 'nav', 'v+': 'vol', 'v-': 'vol' }[id] || id] || KEYOBJ[id]; // 音量鍵分成兩顆的機型直接用 v+、v-
  let long;
  function press(id, m = objFor(id)) {
    if (id === 'cover') return cfg.cover && toggleCover();
    if (cfg.slider && !coverT && /^[0-9*#]$/.test(id)) setCover(true); // 數字鍵藏在滑蓋下，先推開
    if (m && m !== cfg.cover) { m.userData.p = 1; m.userData.id = id; } os.key(id); clearTimeout(long); long = setTimeout(() => os.longKey(id), 900);
  }
  const release = () => { clearTimeout(long); os.release && os.release(); for (const o of hits) o.userData.mover.userData.p = 0; };
  // 觸控螢幕：指標座標換算成螢幕邏輯座標；滑出面板時沿用最後位置
  let finger = null, lastXY = null; const toScreen = p => [(p.x / cfg.touch.w + .5) * cfg.touch.W, (.5 - p.y / cfg.touch.h) * cfg.touch.H];
  const plane = new THREE.Plane(), nv = new THREE.Vector3(), pv = new THREE.Vector3();
  function onScreen(e) {
    const g = cfg.lcd.glass; ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, cam);
    plane.setFromNormalAndCoplanarPoint(g.getWorldDirection(nv), g.getWorldPosition(pv)); const h = ray.ray.intersectPlane(plane, pv); if (h) lastXY = toScreen(g.worldToLocal(h)); return lastXY;
  }
  // 遊戲主機：每根手指、每個按鍵各自按下與放開，搖桿用拖的
  const grips = new Map(), down = (id, m = objFor(id)) => { if (id === 'cover') return cfg.cover && toggleCover(); if (m && m !== cfg.cover) { m.userData.p = 1; m.userData.id = id; } os.key(id); }, lift = id => { const m = objFor(id); if (m) m.userData.p = 0; os.up(id); };
  const grab = (e, h) => { grips.set(e.pointerId, { id: h.id, x: e.clientX, y: e.clientY, far: 0 }); if (!cfg.sticks.includes(h.id)) down(h.id, h.m); else if (os.hold) os.hold(h.id); };
  const DIR4 = /^(up|down|left|right)$/, pull = (e, g) => { if (cfg.slide && DIR4.test(g.id)) { const h = pick(e); if (h && DIR4.test(h.id) && h.id !== g.id) { lift(g.id); g.id = h.id; down(h.id, h.m); } return; } if (!cfg.sticks.includes(g.id)) return; const k = 45, x = (e.clientX - g.x) / k, y = (e.clientY - g.y) / k, l = Math.max(1, Math.hypot(x, y)); g.far = Math.max(g.far, Math.hypot(x, y)); os.stick(g.id, x / l, y / l); };
  const drop = e => { const g = grips.get(e.pointerId); grips.delete(e.pointerId); if (!cfg.sticks.includes(g.id)) return lift(g.id); os.stick(g.id, 0, 0); if (g.far < .1) { os.key(g.id); setTimeout(() => os.up(g.id), 90); } };
  const pts = new Map(); let drag = false, pinch = 0;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); if (cfg.multi) { const h = pick(e); if (h && h.id !== 'screen') return grab(e, h); } pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { if (finger != null) { finger = null; os.touch('up', -99, -99); } const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); release(); return; }
    const h = pick(e); if (h && h.id === 'screen') { finger = e.pointerId; const q = toScreen(h.p); os.touch('down', ...q); lastXY = q; } else if (h) press(h.id, h.m); else drag = true;
  });
  canvas.addEventListener('pointermove', e => {
    if (grips.has(e.pointerId)) return pull(e, grips.get(e.pointerId));
    const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') { const h = pick(e), s = h && h.id === 'screen'; canvas.style.cursor = s && cfg.hover ? 'none' : h ? 'pointer' : 'grab'; if (cfg.hover) os.hover(s ? toScreen(h.p) : null); } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(tz * d / pinch); pinch = d; return; }
    if (finger === e.pointerId) return os.touch('move', ...onScreen(e));
    if (drag) { ty += dx * .009; tx = Math.max(-(cfg.tilt || 1), Math.min(cfg.tilt || 1, tx + dy * .007)); canvas.style.cursor = 'grabbing'; }
  });
  const up = e => { if (grips.has(e.pointerId)) return drop(e); if (finger === e.pointerId) { finger = null; os.touch('up', ...lastXY); } pts.delete(e.pointerId); drag = false; pinch = 0; if (!cfg.multi) release(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const setZoom = v => { tz = Math.max(.7, Math.min(2.6, v)); };
  canvas.addEventListener('wheel', e => { e.preventDefault(); setZoom(tz * Math.exp(-e.deltaY * .0012)); }, { passive: false });
  const MAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Backspace: 'c', q: 's1', w: 's2', '+': 'v+', '=': 'v+', '-': 'v-', ' ': 'cam', l: 'cover', ...cfg.keymap };
  const keyOf = e => MAP[e.key] || MAP[e.key.toLowerCase()];
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    const k = MAP[e.key] || MAP[e.key.toLowerCase()] || (/^[0-9*#]$/.test(e.key) ? e.key : null); if (!k) return; e.preventDefault(); if (cfg.multi) { if (!e.repeat) down(k); return; } if (e.repeat && !/up|down|left|right|^c$/.test(k)) return; press(k);
  });
  if (cfg.multi) {
    addEventListener('keyup', e => { const k = keyOf(e); if (k) lift(k); }); addEventListener('blur', () => { for (const k of new Set(Object.values(MAP))) lift(k); });
    document.addEventListener('click', e => { if (e.detail) document.activeElement.blur(); }); // 滑鼠點過的按鈕不留焦點，Enter、空白鍵才能給手把用
  } else { addEventListener('keyup', release); addEventListener('blur', release); }
  document.querySelectorAll('#focus button').forEach(b => b.onclick = () => focusOn(b.dataset.f));
  const focusOn = f => { document.querySelectorAll('#focus button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f)); cfg.focus(f); tz = 1; setView('front'); };
  $('.model[aria-current]').scrollIntoView({ inline: 'center', block: 'nearest' }); // 手機版機型列可橫向捲動
  document.querySelectorAll('#views button').forEach(b => b.onclick = () => setView(b.dataset.v));
  let dockT = 0, dockV = 0; const dockTo = v => { dockT = v ? 1 : 0; $('#dock').setAttribute('aria-pressed', !!v); setView(cfg.dockView && v ? cfg.dockView : 'front'); if (cfg.dockView && v) setTimeout(() => { if (dockT) { setView('front'); os.charge(true); } }, 2300); else os.charge(!!v); }; if (cfg.moveDock) $('#dock').onclick = () => dockTo(!dockT); // 無線充電板
  if ($('#cover')) $('#cover').onclick = () => { setView(cfg.coverView || (cfg.slider ? 'front' : 'back')); toggleCover(); }; $('#ring').onclick = () => { if (cfg.ringView !== null) setView('front'); os.incoming(); };

  // ---------- 迴圈 ----------
  let active = 0, still = false; for (const n of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'keyup', 'click', 'resize']) addEventListener(n, () => { active = performance.now(); }, { capture: true, passive: true });
  let drawn = NaN, shade = NaN, lcdInk = NaN, pose = NaN; // 上一次畫出的內容、陰影與螢幕的指紋
  function resize() {
    const w = innerWidth, h = innerHeight, m = w <= 900; renderer.setSize(w, h, false); cam.aspect = w / h;
    if (m) cam.setViewOffset(w, h, 0, cfg.moveDock ? 80 : 65, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); drawn = NaN; // 改尺寸會清空畫布
  }
  addEventListener('resize', resize); resize();
  trimCasters(phone); let prev = 0;
  renderer.setAnimationLoop(t => {
    if (still && !(os.busy && os.busy()) && t - active > 1500 && t - prev < 24) return; // 沒人操作、機身也沒動：只剩桌布這類慢動畫，降到 30～40 FPS
    const dt = Math.min(.05, (t - prev) / 1000); prev = t; const e = 1 - Math.exp(-dt * (calm ? 60 : drag ? 22 : 6));
    ry += (ty - ry) * e; rx += (tx - rx) * e; zoom += (tz - zoom) * (1 - Math.exp(-dt * 10)); phone.rotation.set(rx, ry, 0);
    cfg.step && cfg.step(dt, t); const fit = innerWidth <= 900 ? (cfg.moveDock ? 1.42 : 1.32) : 1.13, half = Math.tan(cam.fov * Math.PI / 360); cam.position.z = Math.max((cfg.half + coverV * (cfg.grow || 0)) * fit / half, (Math.max(26, cfg.wide || 0) + dockV * (cfg.dockGrow || 0) + coverV * (cfg.widen || 0)) * 1.15 / half / (innerWidth <= 900 ? cam.aspect : Math.max(.5, (innerWidth - 540) / innerHeight))) / zoom + 7;
    shadow.scale.y = (cfg.shade ? cfg.shade[1] : 1) + coverV * (cfg.grow || 0) / cfg.half; shadow.scale.x = (.35 + .65 * Math.abs(Math.cos(ry))) * (cfg.shade ? cfg.shade[0] : 1);
    coverV += (coverT - coverV) * (1 - Math.exp(-dt * 14)); cfg.moveCover && cfg.moveCover(coverV); if (cfg.moveDock) { dockV += (dockT - dockV) * (1 - Math.exp(-dt * (calm ? 60 : 7))); cfg.moveDock(dockV); }
    for (const id in KEYOBJ) { const o = KEYOBJ[id], u = o.userData; if (o === cfg.cover || u.fixed) continue; if (!u.home) u.home = o.position.clone(); u.v = (u.v || 0) + ((u.p || 0) - (u.v || 0)) * (1 - Math.exp(-dt * 40)); o.position.copy(u.home); if (u.turn) o.rotation.y = (u.id === 'v+' ? -1 : 1) * u.v * .28; else if (u.sink) o.position.y -= u.v * .35; else if (id === 'cam' || id === 'action' || id[0] === 'v') o.position.x -= u.v * .35 * (u.home.x < 0 ? -1 : 1); else if (id === 'power' && !cfg.multi) { if (Math.abs(u.home.x) > 25) o.position.x -= u.v * .3 * Math.sign(u.home.x); else o.position.y -= u.v * .3; } else o.position.z -= u.v * (cfg.travel || .28); if (id === 'nav') { const d = u.id; o.rotation.set(u.v * .05 * ((d === 'down') - (d === 'up')), u.v * .05 * ((d === 'right') - (d === 'left')), 0); } }
    cfg.light(os.lit(), C);
    const el = cfg.lcd.g.canvas; resetInk(el); cfg.lcd.g.setTransform(cfg.lcd.k, 0, 0, cfg.lcd.k, 0, 0); os.frame(cfg.lcd.g, t);
    // 畫面、零件、視角都和上一格相同就不重畫，靜止時幾乎不耗電
    const ink = inkOf(el); if (ink !== lcdInk) { lcdInk = ink; cfg.lcd.t.needsUpdate = true; }
    const now = sceneSign(scene, false, cam, innerWidth, innerHeight, renderer.getPixelRatio()); if (now === drawn) { still = true; return; } drawn = now;
    const parts = sceneSign(phone, true), view = sceneSign(phone, true, cam); still = view === pose; pose = view; if (parts !== shade) { shade = parts; renderer.shadowMap.needsUpdate = true; } renderer.render(scene, cam);
  });
  canvas.addEventListener('webglcontextrestored', () => { drawn = shade = NaN; });
  window.__phone = { os, press: cfg.multi ? down : press, release: cfg.multi ? lift : release, setView, setColor, focusOn };
}
