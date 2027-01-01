// BB Call：Bravo Plus 數字型呼叫器（1995）。單位 mm，正面朝 +z、液晶在頂面。正面比例與零件位置量自說明書線稿
// 整體尺寸以 AA 電池反推；厚度、背夾、電池方向、液晶字的朝向與內部零件為估計（未查證）。不使用品牌標誌
import * as THREE from 'three';
import { phone, phys, mesh, rr, ext, loft, key, start, addScreen } from './stage.js';
import { SANS, cylZ, label, lathe } from './slrkit.js';
import { group, bx, pile, face, tube, led } from './conkit.js';
import { createBravo, CODES, W, H } from './bravoos.js';

const { PI, sin, min, max } = Math, m = (c, r = .5, o) => phys({ color: c, roughness: r, ...o }), TC = `"PingFang TC","Noto Sans TC",${SANS}`;
const COLORS = { black: { label: '黑', swatch: '#1d1e21', body: 0x1b1c1f }, clear: { label: '透明', swatch: 'linear-gradient(135deg,#eef4f6,#a9bcc4)', body: 0xdcebf0, clear: .3, ink: 0x1c2a34 }, blue: { label: '透明藍', swatch: 'linear-gradient(135deg,#4a86e0,#1c4aa4)', body: 0x2a66cc, clear: .5 }, red: { label: '紅', swatch: '#b8202c', body: 0xa81624 }, teal: { label: '藍綠', swatch: '#12807e', body: 0x0c6c6c }, yellow: { label: '黃', swatch: '#f0b81c', body: 0xeaa80c, ink: 0x1b1c1f } };
const mBody = m(0x1b1c1f, .46, { side: THREE.DoubleSide }), mTrim = m(0x1b1c1f, .38), mDark = m(0x0b0b0d, .6), mGap = m(0x050506, .9), mKey = m(0x34363b, .5), mSteel = m(0xc4c7cb, .25, { metalness: .95 }), mGold = m(0xc9a04c, .3, { metalness: .85 }), mPcb = m(0x16703e, .45), mChip = m(0x0d0d0f, .35), mGhost = new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0, depthWrite: false }), mLamp = led(0xff1c0c), mPanel = m(0x1b1c1f, .38); mLamp.color.set(0x5c0e0a);
const BW = 52, BH = 78.8, CY = -.6, TOP = 38.8, BOT = -40, ZF = 9.5; // 頂面另有 1.2 高的液晶框，全高 80
const world = group(phone), body = group(world), L = {}; for (const k of ['front', 'back', 'top', 'lcd', 'pcb', 'bat', 'door']) L[k] = group(body);
const ghost = (w, h, d, p, x, y, z, id, mv) => { const o = mesh(new THREE.BoxGeometry(w, h, d), mGhost, x, y, z, p); o.castShadow = o.receiveShadow = false; return key(o, id, mv); };

// ========== 前後殼 ==========
const shell = (s, p) => loft([[.06, 0], [7.9, 0], [8.5, .12], [9, .42], [9.35, .9], [9.49, 1.4], [9.5, 1.6]].map(([z, i]) => [z * s, rr(BW - i * 2, BH - i * 2, 5 - i)]), mBody, p);
for (const [s, k] of [[1, 'front'], [-1, 'back']]) { const o = group(L[k], 0, CY, 0); shell(s, o); }
{ const o = mesh(ext(rr(BW - .7, BH - .7, 4.7), .3), mGap, 0, CY, -.15, L.back); L.seam = o; }
const F = L.front; mesh(ext(rr(31, 64, 3), .25, .12, 2), mPanel, 3, -5.8, ZF - .05, F); { const e = rr(31.9, 64.9, 3.4); e.holes.push(rr(31, 64, 3, THREE.Path)); mesh(ext(e, .04), mGap, 3, -5.8, ZF, F); }
pile([-21, -18, -15].map(x => bx(.75, 63.4, .06, x, -5.8, ZF + .01)), mGap, F); // 左側三道直溝
const print = label(28, 12, g => { g.textAlign = 'right'; g.fillStyle = '#d9dce0'; g.font = `italic 800 4.2px ${SANS}`; g.fillText('BB CALL', 12.5, -2); g.font = `italic 700 2px ${SANS}`; g.fillText('NUMERIC PAGER', 12.5, 2.6); }, F, 3, -31, ZF + .36, 40);
for (const s of [-1, 1]) pile(Array.from({ length: 16 }, (_, i) => bx(.8, 2, 11, s * 26.05, 16 - i * 3, 0, .3)), mTrim, L.back); // 兩側防滑條
// ---------- 按鍵列：讀取、飾條、警示燈、選單 ----------
{ const y = 31; mesh(ext(rr(37.6, 7.4, 1.2), .05), mGap, 0, y, ZF, F); pile([-4.6, -2.5, -.4].map(x => bx(1.1, 5.6, .5, x, y, ZF + .2, .15)), mTrim, F); mesh(ext(rr(5.8, 5.8, .7), .5, .2, 3), mLamp, 4.2, y, ZF, F);
  for (const [id, x, w, d] of [['read', -13.7, 9, g => { g.beginPath(); g.moveTo(0, 1.7); g.lineTo(0, -1.6); g.moveTo(-1.4, -.2); g.lineTo(0, -1.7); g.lineTo(1.4, -.2); g.stroke(); }], ['menu', 13.5, 9.4, g => { g.beginPath(); g.roundRect(-2.6, -1.1, 5.2, 2.2, 1); g.stroke(); }]]) { const k = group(F, x, y, ZF); key(mesh(ext(rr(w, 6, .9), .7, .3, 3), mKey, 0, 0, 0, k), id, k); label(w, 6, g => { g.lineWidth = .5; d(g); }, k, 0, 0, 1.36, 50); key(ghost(w + 1, 9, .6, k, 0, 0, 1.2, id, k), id, k); } }
// ---------- 右側三段開關 ----------
const SWY = 21.5, knob = (() => { const o = face(L.back, [0, 0, -1], [0, 1, 0], BW / 2, SWY, 0); mesh(ext(rr(5.2, 10.6, .8), .3, .1, 2), mDark, 0, 0, 0, o); const k = group(o); mesh(ext(rr(4, 3.6, .5), 1.1, .25, 3), mKey, 0, 0, .2, k); pile([-1, 0, 1].map(y => bx(3.6, .35, .25, 0, y, 1.65)), mTrim, k); const h = ghost(7, 13, 2.4, o, 0, 0, 1.2, 'sw'); h.userData.fixed = 1;
  label(4, 11, g => { g.scale(.8, .8); g.lineWidth = .36; const spk = y => { g.beginPath(); g.moveTo(-1.1, y - .5); g.lineTo(-.4, y - .5); g.lineTo(.6, y - 1.3); g.lineTo(.6, y + 1.3); g.lineTo(-.4, y + .5); g.lineTo(-1.1, y + .5); g.closePath(); g.stroke(); }; spk(-4); spk(0); g.beginPath(); g.moveTo(-1.5, -1.4); g.lineTo(1.2, 1.4); g.stroke(); g.beginPath(); g.arc(-.2, 4, 1, 0, 7); g.stroke(); }, o, 5, 0, .05, 50); return k; })();

// ========== 頂面液晶 ==========
const LW = 39, LH = LW * H / W, up = face(L.top, [1, 0, 0], [0, 0, -1], 0, TOP, 0); { const s = rr(44, 14.6, 2); s.holes.push(rr(LW + .6, LH + .6, .8, THREE.Path)); mesh(ext(s, .9, .3, 3), mTrim, 0, 0, -.3, up); }
const well = face(L.lcd, [1, 0, 0], [0, 0, -1], 0, TOP, 0); mesh(new THREE.BoxGeometry(LW + 1, LH + 1, .3), m(0x8f998a, .3), 0, 0, 0, well); const screen = addScreen(LW + .5, LH + .5, 0, .2, H, LW + .5, LH + .5, well, W, 4); screen.glass.raycast = () => {}; screen.glass.material.specularIntensity = .03; // 頂面正對棚燈，反射調弱才看得到字


// ========== 底部電池門與 AA 電池（直放，負極朝外） ==========
const BX = -14; { const o = face(L.back, [1, 0, 0], [0, 0, 1], BX, BOT, 0); mesh(ext(rr(17.6, 16.4, 2), .06), mGap, 0, 0, 0, o); label(13, 4, g => { g.font = `700 2px ${SANS}`; g.fillText('1.5V  AA', 0, 0); }, face(L.back, [1, 0, 0], [0, 0, 1], 12, CY - BH / 2, 4.6), 0, 0, .06, 40); }
const hinge = group(L.door, BX + 9, BOT - .1, 0); { const o = face(hinge, [1, 0, 0], [0, 0, 1], -9, 0, 0); mesh(ext(rr(17.4, 16.2, 2), .9, .3, 3), mTrim, 0, 0, 0, o); pile([-2, -1, 0, 1, 2].map(i => bx(.5, 6, .3, i * 1.3 - 3, 0, .95)), mTrim, o); label(8, 3, g => { g.font = `700 1.7px ${SANS}`; g.fillText('◀ OPEN', 0, 0); }, o, 3.6, 0, .96, 50); hinge.traverse(q => q.isMesh && !q.material.isMeshBasicMaterial && key(q, 'cover', hinge)); hinge.userData.fixed = 1; }
const cell = group(L.bat, BX, BOT + .2, 0); { const o = face(cell, [1, 0, 0], [0, 0, -1], 0, 0, 0); lathe([[0, -.32], [5, -.32], [6.9, -.1], [7.1, .2]], mSteel, o, 48); lathe([[7.1, .2], [7.15, .6], [7.15, 33]], m(0x17181b, .35), o, 64); lathe([[7.15, 33], [7.15, 48.5], [6.8, 49]], m(0xc8843c, .3, { metalness: .6 }), o, 64); lathe([[6.8, 49], [2.7, 49.1], [2.7, 50.3], [0, 50.4]], mSteel, o, 48); label(20, 6, g => { g.font = `800 4px ${SANS}`; g.fillText('ALKALINE', 0, 0); }, face(cell, [0, 1, 0], [-1, 0, 0], 0, 17, 7.2), 0, 0, 0, 30).rotation.z = 0; cell.traverse(q => q.isMesh && !q.material.isMeshBasicMaterial && key(q, 'bat', cell)); cell.userData.fixed = 1; }

// ========== 背夾與貼紙 ==========
{ const o = face(L.back, [-1, 0, 0], [0, 1, 0], 0, 0, -ZF); mesh(ext(rr(21, 50, 3), 1.8, .6, 3), mTrim, 0, 20, 3.4, o); pile([-1, 1].map(k => bx(2, 9, 4.4, k * 7.5, 21, 2, .5)), mTrim, o); const a = mesh(new THREE.CylinderGeometry(1.3, 1.3, 17, 24).rotateZ(PI / 2), mSteel, 0, 21, 2.3, o); a.castShadow = false; mesh(new THREE.CylinderGeometry(1.7, 1.7, 18, 24).rotateZ(PI / 2), mTrim, 0, -3, 2.6, o); pile([0, 1, 2, 3, 4].map(i => bx(14, .7, .4, 0, 41 - i * 1.8, 5.3, .15)), mTrim, o);
  mesh(ext(rr(40, 24, 1.2), .08), m(0xe6e4dc, .6), 0, -23.5, 0, o); label(39, 23, g => { g.fillStyle = '#24262a'; g.font = `700 2.5px ${TC}`; g.fillText('愛好者網頁重現．非原廠產品', 0, -8.6); g.font = `600 2.1px ${SANS}`; g.fillText('FAN-MADE REPLICA OF 1995', 0, -4.9); g.font = `700 2.6px ${SANS}`; g.fillText('CAP CODE  0000520', 0, -.6); for (let i = 0, x = -15, s = 7; x < 15; i++) { s = s * 16807 % 2147483647; const w = .25 + s % 4 * .16; if (i % 2 === 0) g.fillRect(x, 2.4, w, 5.4); x += w; } g.font = `600 1.7px ${SANS}`; g.fillText('USE 1 x AA ALKALINE', 0, 9.6); }, o, 0, -23.5, .14, 50); }

// ========== 內部：電路板、解碼晶片、晶體、環形天線、震動馬達、蜂鳴器 ==========
{ const o = L.pcb, s = new THREE.Shape([[-23, 14], [-5, 14], [-5, -37], [23, -37], [23, 35], [-23, 35]].map(p => new THREE.Vector2(...p))); mesh(ext(s, 1), mPcb, 0, 0, 1, o); const c = [], g = [], chip = (x, y, w, h, n) => { c.push(bx(w, h, 1.3, x, y, 2.8, .15)); for (let i = 0; i < n; i++) for (const k of [-1, 1]) g.push(bx(.9, .35, .2, x + k * (w / 2 + .35), y - h / 2 + (i + .5) * h / n, 2.2)); }; chip(8, 10, 12, 12, 14); chip(13, -7, 7, 9, 10); chip(2, -8, 5, 6, 7); chip(-14, 24, 8, 6, 7); pile(c, mChip, o); for (let i = 0; i < 22; i++) g.push(bx(.7, 1.1, .5, -1 + i % 11 * 2, i < 11 ? 19.5 : -15, 2.3)); pile(g, mGold, o);
  label(11, 5, q => { q.fillStyle = '#aab0b8'; q.font = `600 1.9px ${SANS}`; q.fillText('DECODER', 0, 0); }, o, 8, 10, 3.5, 40); mesh(ext(rr(8, 3.4, 1.6), 2.4, .3, 2), mSteel, 12, 25, 2, o); pile([bx(1.2, 46, 3.4, 22, -9, 3.6), bx(1.2, 46, 3.4, 19.6, -9, 3.6), bx(3.6, 1.2, 3.4, 20.8, 14, 3.6)], m(0xb8723a, .32, { metalness: .8 }), o);
  const v = group(o, 4, -25, 5); mesh(new THREE.CylinderGeometry(3, 3, 12, 32).rotateZ(PI / 2), mSteel, 0, 0, 0, v); tube([[-6, 1, 0], [-9, 4, -1], [-7, 10, -2.6]], .35, m(0xc02a2a, .5), v, 24); const w = L.eccentric = group(v, 8, 0, 0); mesh(new THREE.CylinderGeometry(2.8, 2.8, 3, 24, 1, false, 0, PI).rotateZ(PI / 2), mGold, 0, 0, 0, w); const b = group(o, -13, 24, -3.6); cylZ(7, 7, 3.6, mChip, 2, b); cylZ(1.1, 1.1, .1, mGap, .15, b); mesh(ext(rr(40, 8, .6), 1.4), mPcb, 0, 31, -4, o); tube([[-16, 34, 1], [-16, 37, 0], [-16, 38.4, -1]], .3, mGold, o, 12); pile(Array.from({ length: 20 }, (_, i) => bx(.8, 3.6, .3, -15 + i * 1.6, 36.4, 1.2)), mGold, o); }

// ========== 撥號面板：手機上也能自己留言 ==========
const css = document.createElement('style'); css.textContent = '#now{position:fixed;left:50%;transform:translateX(-50%);bottom:26px;padding:6px 14px;border-radius:7px;background:rgba(255,255,255,.72);font-size:14px;white-space:nowrap;pointer-events:none;transition:opacity .25s;opacity:0;z-index:2}#dial{position:fixed;left:40px;top:50%;transform:translateY(-50%);width:200px;display:grid;gap:10px}#dial[hidden]{display:none}#dial output{min-height:38px;padding:8px 10px;border-radius:7px;background:#a3ad93;font:600 16px/22px ui-monospace,Menlo,monospace;overflow-wrap:anywhere}#dial .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#dial .pad button{padding:9px 0;font-size:17px}body.dialing #keys{display:none}@media(max-width:900px){#now{bottom:auto;top:44px}#dial{left:50%;top:84px;transform:translateX(-50%);width:min(300px,92vw);padding:12px;border-radius:12px;background:rgba(214,219,223,.94);z-index:1}}'; document.head.append(css);
const now = Object.assign(document.createElement('div'), { id: 'now' }); now.setAttribute('role', 'status'); document.body.append(now);
const panel = Object.assign(document.createElement('section'), { id: 'dial', hidden: true }); panel.setAttribute('aria-label', '撥號留言'); const out = document.createElement('output'), pad = Object.assign(document.createElement('div'), { className: 'pad' }), chips = Object.assign(document.createElement('div'), { className: 'row' }); panel.append(out, pad, chips); document.body.append(panel);
let os; const btn = (p, s, f, l) => { const b = document.createElement('button'); b.textContent = s; if (l) b.setAttribute('aria-label', l); b.onclick = f; p.append(b); }, dial = v => { panel.hidden = !v; document.body.classList.toggle('dialing', !!v); }, sent = () => { if (innerWidth <= 900) document.querySelector('#dock').click(); };
for (const c of '123456789*0#') btn(pad, c === '*' ? '−' : c === '#' ? '送出' : c, () => { const go = c === '#' && os.buf; os.key(c); if (go) sent(); }, c === '*' ? '連字號' : ''); btn(chips, '刪除', () => os.key('c')); for (const c of ['520', '530', '0837', '7456', '886']) btn(chips, `${c} ${CODES[c]}`, () => { if (os.send(c)) sent(); });

document.addEventListener('click', e => { if (e.detail) document.activeElement.blur(); }); // 滑鼠點過的按鈕不留焦點，Enter 才會送出留言

// ========== 舞台 ==========
const near = (a, b, k, e = .002) => Math.abs(b - a) < e ? b : a + (b - a) * k, ease = v => v * v * (3 - 2 * v), BOTV = [-.35, -.95];
const VF = { front: [-.3, .72], back: [PI - .35, .22], left: [1.25, .3], right: [-1.25, .3], top: [0, 1.42], bot: BOTV }, views = { ...VF }, VIEW = { all: VF, lcd: { ...VF, front: [0, 1.3] }, sw: { ...VF, front: [-1.1, .3] }, back: { ...VF, front: VF.back }, bot: { ...VF, front: BOTV }, in: { ...VF, front: [-.75, .3], back: [PI - .8, .25] } };
const GAP = { front: [0, 30], pcb: [0, 0], lcd: [9, 0], top: [18, 0], bat: [0, 14], door: [-12, 0], back: [0, -26] }; let focus = 'all', first = true, xv = 0, cv = 0, bv = 0, kv = 0, see = false;
start({
  spec: { id: 'bravo', name: 'BB Call' }, colors: COLORS, half: 50, wide: 34, fov: 18, near: 30, far: 4000, deep: 90, sun: 100, tilt: 1.5, travel: .6, shade: [.7, .7], views, lcd: screen, cover: hinge, coverView: 'bot', split: { sw: ['sw+', 'sw-'] },
  createOS: () => { os = createBravo(); const k = os.key; os.key = id => id === 'focus' ? __phone.focusOn(Object.keys(VIEW)[(Object.keys(VIEW).indexOf(focus) + 1) % 6]) : id === 'ring' ? os.incoming() : k(id); os.charge = dial; return os; },
  keymap: { r: 'read', ArrowUp: 'read', ' ': 'read', f: 'menu', ArrowRight: 'menu', m: 'menu', p: 'sw', b: 'light', o: 'cover', l: 'cover', y: 'bat', t: 'ring', v: 'focus', Enter: '#' },
  focus(f) { focus = f; Object.assign(views, VIEW[f]); }, moveCover(v) { cv = v; }, moveDock() {},
  step(dt, t) {
    const k = first ? 1 : 1 - Math.exp(-dt * 8), small = innerWidth <= 900, a = os.alert; xv = near(xv, focus === 'in' ? 1 : 0, k); for (const n in GAP) { L[n].position.y = GAP[n][0] * xv; L[n].position.z = GAP[n][1] * xv; } const inner = see || xv > .004; L.pcb.visible = inner;
    kv = near(kv, (os.D.sw - 1) * 3, first ? 1 : 1 - Math.exp(-dt * 20)); knob.position.y = kv; hinge.position.x = BX + 9 - ease(min(1, cv * 2.5)) * 1.6; hinge.rotation.z = ease(max(0, (cv - .4) / .6)) * 1.9;
    bv = near(bv, os.D.bat ? 0 : 1, k); cell.position.y = BOT + .2 - bv * 62; cell.visible = bv < .97 && (inner || cv > .05 || bv > 0); if (bv >= .97) cell.position.y = -9000;
    const buzz = a && os.D.sw === 1 && (t - a.t) % 1000 < 700; world.rotation.z = buzz ? sin(t * .19) * .012 : 0; L.eccentric.rotation.x = buzz ? t * .05 : 0; mLamp.emissiveIntensity = a && (t - a.t) % 400 < 220 ? 5 : 0;
    const s = os.toast; if (s && now.textContent !== s) now.textContent = s; const op = s ? '1' : '0'; if (now.style.opacity !== op) now.style.opacity = op; const q = os.buf || '輸入號碼或暗號'; if (out.textContent !== q) out.textContent = q;
    const T = { all: [0, 2, 0, 44, 34], lcd: [0, TOP, 0, 19, 26], sw: [14, 22, 0, 24, 24], back: [0, 0, 0, 47, 34], bot: [0, -30 - cv * 6 - bv * 8, 0, 36, 32], in: [0, 4, 0, 62, small ? 46 : 54] }[cv > .01 && focus !== 'in' ? 'bot' : focus];
    this.at = this.at ? this.at.map((v, i) => near(v, T[i], k, .004)) : [...T]; world.position.set((buzz ? sin(t * .23) * .25 : 0) - this.at[0], -this.at[1], -this.at[2]); this.half = this.at[3]; this.wide = this.at[4]; first = false;
  },
  paint(C) { see = !!C.clear; mBody.color.setHex(C.body); mTrim.color.setHex(C.body); mPanel.color.setHex(C.body); print.material.color.setHex(C.ink || 0xffffff); L.seam.visible = !see; for (const q of [mBody, mPanel]) { q.transparent = see; q.opacity = C.clear || 1; q.depthWrite = !see; q.roughness = see ? .12 : .42; q.needsUpdate = true; } }, light() {},
});
