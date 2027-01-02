// Apple Magic Trackpad（USB-C，2024）與一台無品牌 13 吋螢幕。單位 mm
// 160 x 114.9 x 4.9～10.9、230 g、白／黑兩色取自官方規格；四個力度感測器與 Taptic Engine 的做法取自 iFixit 對 2015 年 Lightning 版的拆解，USB-C 版未查到拆解
// 圓角、側邊收法、開關與接口的位置和大小、腳墊、內部零件尺寸與排列為估計值（未查證）；螢幕是示範用道具
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, mesh, rr, ext, key, start } from './stage.js';
import { SANS, label } from './slrkit.js';
import { group, bx, pile, face, led, makeGround, makeBlob, spot, tube } from './conkit.js';
import { createPad, W, H, TW, TH } from './trackpados.js';

const TC = '"PingFang TC","Noto Sans TC",sans-serif', PW = 160, PD = 114.9, RISE = 6 / PD, top = y => 7.9 + y * RISE, PZ = 112;
const mGlass = phys({ roughness: .42, clearcoat: .25, clearcoatRoughness: .4 }), mAl = phys({ color: 0xd8dadd, metalness: .55, roughness: .42 }), mIn = phys({ color: 0xb4b7bb, metalness: .7, roughness: .5 }), mDark = phys({ color: 0x0c0c0e, roughness: .6 }), mRub = phys({ color: 0xa9acb0, roughness: .85 }), mSteel = phys({ color: 0xc2c5c9, metalness: .95, roughness: .25 }), mBat = phys({ color: 0x1b1c1f, roughness: .45 }), mPcb = phys({ color: 0x17352b, roughness: .5 }), mCab = phys({ roughness: .7 }), mGauge = led(0xffa030), mTap = led(0x4aa8ff);
const world = group(phone), pad = group(world), flat = (s, m, x, y, z, p) => { const o = mesh(new THREE.ShapeGeometry(s, 24), m, x, y, z, p); o.castShadow = false; return o; };
pad.rotation.x = -Math.PI / 2; // 觸控板自己的座標：x 向右、y 向後（接口側）、z 向上

// ========== 本體：前低後高的鋁殼 ==========
{
  const s = rr(PW, PD, 10), g0 = s.holes.push(rr(PW - 3.6, PD - 3.6, 8.2, THREE.Path)) && ext(s, 1), a = g0.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) * (top(a.getY(i)) - 1.05)); mesh(g0, mAl, 0, 0, 0, pad);
  mesh(ext(rr(PW - 3.4, PD - 3.4, 8.3), 1), mAl, 0, 0, .05, pad); flat(rr(PW - 4, PD - 4, 8), mIn, 0, 0, 1.1, pad);
  for (const x of [-64, 64]) for (const y of [-43, 43]) mesh(new THREE.CylinderGeometry(4.6, 4.6, .6, 40).rotateX(Math.PI / 2), mRub, x, y, -.2, pad);
  label(110, 40, g => { g.fillStyle = 'rgba(60,64,70,.85)'; g.font = `600 4.4px ${SANS}`; g.fillText('MULTI-TOUCH TRACKPAD　USB-C　Bluetooth', 0, -9); g.font = `500 4.6px ${TC}`; g.fillText('愛好者網頁重現，非原廠產品', 0, 0); g.fillText('標示內容為示意', 0, 8); }, face(pad, [1, 0, 0], [0, -1, 0], 0, 0, 0), 0, 0, .04, 14);
}
// ---------- 後側：USB-C 與電源開關 ----------
const rear = face(pad, [-1, 0, 0], [0, 0, 1], 0, PD / 2, 4.9), slide = group(rear, -50, 0, 0), mOn = led(0x35c759); {
  flat(rr(9.8, 4, 2), mSteel, 0, 0, .03, rear); flat(rr(8.9, 3.1, 1.55), mDark, 0, 0, .05, rear); flat(rr(6.6, .8, .2), mSteel, 0, 0, .07, rear);
  flat(rr(12.4, 4.2, 2.1), mDark, -50, 0, .03, rear); flat(rr(11.6, 3.4, 1.7), mOn, -50, 0, .05, rear); key(mesh(ext(rr(6.4, 3.3, 1.6), .5, .2), mAl, 0, 0, .05, slide), 'power', slide); slide.userData.fixed = 1; const o = mesh(new THREE.PlaneGeometry(15, 8), phys({ transparent: true, opacity: 0, depthWrite: false }), -50, 0, .9, rear); o.castShadow = o.receiveShadow = false; key(o, 'power', slide);
}
// ---------- 內部：四角力度感測器、震動馬達、電池、電路板 ----------
for (const x of [-64, 64]) for (const y of [-43, 43]) { mesh(ext(rr(20, 11, 2), .5, .1), mSteel, x, y, 1.5, pad); flat(rr(8, 5, .6), mGauge, x, y, 2.2, pad); }
const taptic = group(pad, 0, -22, 1.2); mesh(new RoundedBoxGeometry(46, 20, 3, 3, .8), mSteel, 0, 0, 1.5, taptic); flat(rr(30, 9, 1.5), mTap, 0, 0, 3.05, taptic);
mesh(new RoundedBoxGeometry(104, 40, 4, 3, 1.2), mBat, 0, 24, 3.3, pad); label(90, 24, g => { g.fillStyle = '#d6d9dd'; g.font = `600 5px ${SANS}`; g.fillText('Li-ion', 0, -4); g.font = `500 4.4px ${TC}`; g.fillText('示意零件，非原廠標示', 0, 4); }, pad, 0, 24, 5.4, 14);
mesh(new THREE.BoxGeometry(34, 18, .8), mPcb, 46, -22, 1.8, pad); pile([bx(8, 8, 1, 40, -22, 2.6), bx(5, 5, .9, 52, -19, 2.6), bx(3, 2, .7, 58, -26, 2.5)], mDark, pad);
// ---------- 玻璃觸控面與手指 ----------
const lid = group(pad, 0, 0, 7), glass = mesh(ext(rr(PW - .3, PD - .3, 9.9), .9, .22), mGlass, 0, 0, 0, lid); lid.rotation.x = Math.atan(RISE); key(glass, 'screen'); glass.userData.fixed = 1;
const tips = [0, 1, 2, 3, 4].map(() => { const o = group(lid), a = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: .55, depthWrite: false }), b = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: .8, depthWrite: false }); mesh(new THREE.CircleGeometry(6, 40), a, 0, 0, 1.2, o).castShadow = false; const r = mesh(new THREE.RingGeometry(7, 7.8, 48), b, 0, 0, 1.22, o); r.castShadow = false; o.visible = false; return { o, r }; });

// ========== 充電線 ==========
const cable = group(pad, 0, PD / 2, 4.9); mesh(ext(rr(8.3, 2.5, 1.2), 6), mSteel, 0, -6, 0, cable).rotation.x = -Math.PI / 2; mesh(new RoundedBoxGeometry(11.6, 19, 5.6, 4, 2.4), mCab, 0, 9.8, 0, cable); cable.children.forEach(o => key(o, 'usb', cable)); cable.userData.fixed = 1; key(tube([[0, 18, 0], [0, 30, -2.6], [14, 50, -3.4], [72, 60, -3.4], [122, 88, -3.4], [132, 138, -3.4], [90, 196, -3.4]], 1.5, mCab, cable), 'usb', cable);

// ========== 無品牌 13 吋螢幕 ==========
const SW = 300, SH = 187.5, mon = group(world, 0, 0, -70), head = group(mon, 0, 122, 0); let lcd, scr; {
  const mFr = phys({ color: 0x1b1c1f, roughness: .5 }), mSt = phys({ color: 0x8f9398, metalness: .6, roughness: .4 }); mesh(new RoundedBoxGeometry(SW + 14, SH + 14, 9, 4, 4), mFr, 0, 0, -4.5, head); head.rotation.x = -.12; mesh(new RoundedBoxGeometry(44, 110, 7, 4, 3), mSt, 0, 58, -24, mon).rotation.x = -.14; mesh(new RoundedBoxGeometry(130, 5, 84, 4, 2), mSt, 0, 2.5, -20, mon);
  const el = document.createElement('canvas'); el.width = W * 3; el.height = H * 3; const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0, .1, head).castShadow = false;
  scr = mesh(new THREE.PlaneGeometry(SW, SH), phys({ color: 0, roughness: .35, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: .2 }), 0, 0, .2, head); scr.castShadow = scr.receiveShadow = false; scr.userData.mover = scr; lcd = { g: el.getContext('2d'), t, k: 3, glass };
}
// ---------- 內部標示 ----------
const tags = group(world), mLine = new THREE.MeshBasicMaterial({ color: 0x15181c }); for (const [s, a, b] of [['玻璃觸控面', [76, 91, PZ], [100, 91, PZ]], ['力度感測器（四角）', [68, 3, PZ + 43], [100, 3, PZ + 56]], ['鋰電池', [50, 6, PZ - 10], [100, 6, PZ - 10]], ['Taptic Engine', [16, 5, PZ + 22], [100, 5, PZ + 24]]]) { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), o = mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, .35, 8), mLine, 0, 0, 0, tags); o.castShadow = o.receiveShadow = false; mesh(new THREE.SphereGeometry(1.1, 16, 12), mLine, ...a, tags).castShadow = false; label(70, 12, g => { g.fillStyle = '#15181c'; g.textAlign = 'left'; g.font = `600 7px ${TC}`; g.fillText(s, -34, 0); }, tags, b[0] + 36, b[1], b[2], 14).rotation.x = -.62; }

// ========== 狀態 ==========
const ground = makeGround(world), bP = makeBlob(world), bM = makeBlob(world), near = (a, b, k, m = .002) => Math.abs(b - a) < m ? b : a + (b - a) * k; let os, focus = 'all', at, open = 0, sw = 1, first = true, plugV = 0;
const SIDE = { left: [1.2, .3], right: [-1.2, .3], top: [0, 1.5] }, VIEW = { all: { front: [0, .56], back: [Math.PI - .3, .4], ...SIDE }, pad: { front: [0, 1.05], back: [Math.PI, .5], ...SIDE }, scr: { front: [0, .12], back: [Math.PI - .3, .2], left: [1, .1], right: [-1, .1], top: [0, .8] }, rear: { front: [Math.PI - .25, .3], back: [0, .5], ...SIDE }, base: { front: [0, -1.25], back: [Math.PI, -1.25], left: [1.2, -.4], right: [-1.2, -.4], top: [0, 1.4] }, in: { front: [0, .62], back: [Math.PI, .6], ...SIDE } }, views = { ...VIEW.all };

// ---------- 觸控螢幕：真的多指直接對應到觸控板上 ----------
const gl = document.querySelector('#gl'), ray = new THREE.Raycaster(), P2 = new THREE.Vector2(), T = new Map(); let camRef = null; glass.onBeforeRender = scr.onBeforeRender = (r, s, c) => { camRef = c; };
const local = e => { const g = cfg.lcd.glass; if (!camRef) return null; P2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(P2, camRef); const h = ray.intersectObject(g)[0]; if (!h) return null; const q = g.worldToLocal(h.point); return q.z < -.1 ? null : [(q.x / cfg.touch.w + .5) * TW, (.5 - q.y / cfg.touch.h) * TH]; }, send = () => os.touches([...T.values()]);
addEventListener('pointerdown', e => { if (e.target !== gl || e.pointerType !== 'touch') return; const q = focus === 'rear' || focus === 'base' ? null : local(e); if (!q) return; T.set(e.pointerId, q); gl.setPointerCapture(e.pointerId); e.stopPropagation(); send(); }, true);
addEventListener('pointermove', e => { if (!T.has(e.pointerId)) return; e.stopPropagation(); const q = local(e); if (q) { T.set(e.pointerId, q); send(); } }, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (T.delete(e.pointerId)) { e.stopPropagation(); send(); } }, true);

const cfg = {
  spec: { id: 'trackpad', name: 'Magic Trackpad' }, createOS: () => { os = createPad(); const k0 = os.key; os.key = id => id === 'usb' ? document.querySelector('#dock').click() : k0(id); return os; },
  touch: { w: PW, h: PD, W: TW, H: TH }, colors: { white: { label: '白色', swatch: '#f1f1f2', glass: 0xe9eaec, cab: 0xe6e7e9, tip: 0x2f6fd0 }, black: { label: '黑色', swatch: '#1d1d1f', glass: 0x131315, cab: 0x1a1a1c, tip: 0x7ab4ff } }, half: 165, wide: 180, fov: 16, near: 300, far: 9000, deep: 420, sun: 300, from: .6, tilt: 1.5, lcd, ringView: 'front', shade: [.001, .001], views, multi: true, sticks: [],
  keymap: { 1: 'f1', 2: 'f2', 3: 'f3', 4: 'f4', g: 'pinch', ' ': 'press', p: 'power', u: 'usb', x: 'clear', l: null, q: null, w: null, '+': null, '=': null, '-': null, Enter: null, Backspace: 'clear', ArrowUp: null, ArrowDown: null, ArrowLeft: null, ArrowRight: null },
  moveDock(v) { plugV = v; },
  focus(f) { focus = f; Object.assign(views, VIEW[f]); const d = f === 'scr'; cfg.lcd.glass = d ? scr : glass; cfg.touch.w = d ? SW : PW; cfg.touch.h = d ? SH : PD; scr.userData.key = d ? 'screen' : undefined; }, // 只看螢幕時，在螢幕上滑動就等於在觸控板上滑動
  step(dt, t) {
    const k = first ? 1 : 1 - Math.exp(-dt * 8), st = os.st, all = focus === 'all'; open = near(open, +(focus === 'in'), k); sw = near(sw, +st.power, k);
    const age = t - st.hapt, shake = age < 110 ? Math.sin(age * .5) * (1 - age / 110) * st.amp : 0; lid.position.set(shake * .22, 0, 6.78 + open * 84); taptic.position.x = shake * 1.2; mTap.emissiveIntensity = Math.abs(shake) * 4; mGauge.emissiveIntensity = st.press * (.9 + st.deep * 2.4);
    slide.position.x = -50 + (sw * 2 - 1) * 2.5; mOn.emissiveIntensity = sw * .9; cable.position.y = PD / 2 + (1 - plugV) * 26; cable.position.z = plugV > .02 && focus !== 'in' ? 4.9 : -9000;
    tips.forEach(({ o, r }, i) => { const p = st.pts[i]; o.visible = !!p && st.power; if (p) o.position.set(Math.max(-74, Math.min(74, (p[0] / TW - .5) * PW)), Math.max(-51, Math.min(51, (.5 - p[1] / TH) * PD)), 0); r.scale.setScalar(st.deep ? 1.5 : st.press ? 1 : .8); });
    const showPad = focus !== 'scr', showMon = all || !showPad; pad.position.set(0, showPad ? .5 : -9000, PZ); mon.position.y = showMon ? 0 : -9000; tags.position.y = open > .9 ? 0 : -9000; ground.visible = all; spot(bP, 0, PZ, 200, 150, all ? .8 : 0); spot(bM, 0, -84, 190, 130, all ? .7 : 0);
    const G = { all: [0, 84, 26, 148, 176], pad: [0, 8, PZ, 72, 96], scr: [0, 122, -70, 108, 164], rear: [0, 6, PZ, 60, 92], base: [0, 4, PZ, 78, 96], in: [26, 42, PZ, 100, 138] }[focus]; at = at ? at.map((v, i) => near(v, G[i], k, .01)) : [...G]; world.position.set(-at[0], -at[1], -at[2]); this.half = at[3]; this.wide = at[4]; first = false;
  },
  paint(C) { mGlass.color.setHex(C.glass); mCab.color.setHex(C.cab); for (const { o } of tips) for (const m of o.children) m.material.color.setHex(C.tip); }, light() {},
};
start(cfg);
