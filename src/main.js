// 單位：mm。機身 46 x 102 x 14，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createOS, W, H } from './os.js';
import * as A from './audio.js';

const $ = s => document.querySelector(s), canvas = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { $('#err').style.display = 'grid'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 10, 1500), phone = new THREE.Group(); scene.add(phone);
const Y = mm => 51 - mm, ZF = 7;

// ---------- 攝影棚環境光 ----------
{
  const s = new THREE.Scene(), add = (w, h, x, y, z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 1.02), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16), new THREE.MeshBasicMaterial({ color: 0x23262a, side: 1 })));
  add(30, 14, 0, 38, 8, 9); add(10, 46, -38, 6, 14, 6); add(8, 46, 40, 0, 6, 5); add(14, 30, -16, 26, 40, 2.2); add(40, 20, 0, -40, 10, .7); add(34, 16, 10, 20, -40, 4); add(8, 40, -34, 0, -22, 5);
  add(26, 30, 14, 12, 44, .42); add(16, 44, -16, -4, 42, .26); add(60, 14, 0, -26, 40, .3);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, .015).texture;
}
const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-50, 90, 130); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 20, far: 320 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .05; scene.add(sun);

// ---------- 材質 ----------
const COLORS = {
  black: { body: 0x07080c, back: 0x090a10, print: '#c9bfae', legend: 0xb9bec6, seam: 'rgba(150,155,165,.35)', key: 0xb9b6b0, rim: 0xb5aa98, rough: .16 },
  white: { body: 0xe6e6e8, back: 0xdfdfe3, print: '#54565c', legend: 0x4b5058, seam: 'rgba(70,75,85,.38)', key: 0x8d8b88, rim: 0x74767c, rough: .3 },
  plum: { body: 0x3a0719, back: 0x3f091d, print: '#d8bfc0', legend: 0xd2bcc2, seam: 'rgba(235,170,185,.3)', key: 0xb8b0b0, rim: 0xb59a98, rough: .18 },
};
const phys = o => new THREE.MeshPhysicalMaterial(o);
const mBody = phys({ clearcoat: 1, clearcoatRoughness: .04 }), mBack = phys({ clearcoat: 1, clearcoatRoughness: .1, side: 2 });
const mStrip = phys({ color: 0xc4c3c0, metalness: .9, roughness: .32 }), mKey = phys({ metalness: .9, roughness: .36 }), mRim = phys({ metalness: .9, roughness: .25 });
const mChrome = phys({ color: 0xd9dadc, metalness: 1, roughness: .13 }), mDark = phys({ color: 0x050506, roughness: .35 }), mBand = phys({ color: 0xbdbdbe, metalness: .85, roughness: .38, side: 2 });
const mGold = phys({ color: 0xd2a04a, metalness: 1, roughness: .3 });

function tex(w, h, k, draw) { const e = document.createElement('canvas'); e.width = w * k; e.height = h * k; const g = e.getContext('2d'); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const redraw = (...a) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.width, e.height); g.setTransform(k, 0, 0, k, 0, 0); draw(g, ...a); t.needsUpdate = true; }; redraw(); return Object.assign(t, { redraw }); }
const conic = (base, amp) => tex(256, 256, 2, g => { const q = g.createConicGradient(.4, 128, 128); for (let i = 0; i <= 48; i++) { const v = base + amp * (Math.cos(i / 48 * Math.PI * 4) * .7 + Math.cos(i / 48 * Math.PI * 10) * .3) | 0; q.addColorStop(i / 48, `rgb(${v},${v},${v + 3})`); } g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.lineWidth = .5; for (let r = 2; r < 180; r += 1.3) { g.strokeStyle = `rgba(${r * 7 % 2 > 1 ? 255 : 0},${r * 7 % 2 > 1 ? 255 : 0},${r * 7 % 2 > 1 ? 255 : 0},.06)`; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } });
const mNav = phys({ map: conic(205, 48), metalness: .85, roughness: .3 }), mCover = phys({ map: conic(200, 55), metalness: .85, roughness: .28, side: 2 });

// ---------- 幾何工具 ----------
const mesh = (g, m, x = 0, y = 0, z = 0, p = phone) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
function rr(w, h, r, P = THREE.Shape) { const s = new P(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; }
const ext = (s, d, b = 0, seg = 4) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 32 });
const uv = (g, cx, cy, s) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - cx) / s + .5, (p.getY(i) - cy) / s + .5); return g; };
const decal = (t, w, h, z, m = {}) => { const o = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, ...m }), 0, 0, z); o.castShadow = o.receiveShadow = false; return o; };

// ---------- 機身 ----------
mesh(ext(rr(46, 102, 7), 2.4, 2, 10), mBody, 0, 0, 2.6);
mesh(ext(rr(46, 102, 7), 1.6, 2.4, 10), mBack, 0, 0, -4.6);
mesh(ext(rr(46.3, 102.3, 7.1), 1, .3), mStrip, 0, 0, -.5);

// ---------- 正面印刷 ----------
const LOGO = '"Eurostile","Avenir Next","Century Gothic","Segoe UI",sans-serif';
const face = tex(46, 102, 32, (g, C = COLORS.black) => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.print; g.font = `500 2.45px ${LOGO}`; g.fillText('Sony Ericsson', 23, 7);
  g.font = `500 3.3px ${LOGO}`; g.fillText('Cyber-shot', 23, 94.6);
  g.strokeStyle = C.seam; g.lineWidth = .16; g.beginPath(); g.roundRect(3.1, 2.3, 39.8, 96.6, 5); g.stroke();
  g.beginPath(); g.moveTo(3.1, 53.6); g.lineTo(42.9, 53.6); g.moveTo(3.1, 67.6); g.lineTo(42.9, 67.6); g.moveTo(3.1, 91.2); g.lineTo(42.9, 91.2); g.stroke();
  g.beginPath(); g.arc(23, 60.5, 8.3, 0, 7); g.stroke();
  g.fillStyle = '#000'; g.beginPath(); g.arc(28.6, 90.6, .45, 0, 7); g.fill();
});
decal(face, 46, 102, ZF + .02, { toneMapped: false });

// 聽筒
mesh(ext(rr(24, 2, 1), .1, .05), mBody, 0, Y(4), ZF - .05); mesh(ext(rr(15, 1.1, .5), .1, .05), mRim, 0, Y(4), ZF + .06); mesh(ext(rr(14.2, .55, .27), .1), mDark, 0, Y(4), ZF + .13);

// ---------- 螢幕 ----------
const SW = 31, SH = 38.75, SY = Y(29.8);
{ const s = rr(34, 41.6, 1.5); s.holes.push(rr(32.6, 40.2, .9, THREE.Path)); mesh(ext(s, .18, .1), mRim, 0, SY, ZF - .02); }
mesh(new THREE.PlaneGeometry(32.8, 40.4), new THREE.MeshBasicMaterial({ color: 0x020203 }), 0, SY, ZF + .03);
const K = 4, lcd = document.createElement('canvas'); lcd.width = W * K; lcd.height = H * K; const lg = lcd.getContext('2d');
const lt = new THREE.CanvasTexture(lcd); lt.colorSpace = THREE.SRGBColorSpace; lt.anisotropy = 16;
const screen = mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: lt, toneMapped: false }), 0, SY, ZF + .05); screen.receiveShadow = false;
{ const o = mesh(new THREE.PlaneGeometry(32.6, 40.2), phys({ color: 0, roughness: .05, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: .8 }), 0, SY, ZF + .12); o.castShadow = o.receiveShadow = false; }

// ---------- 按鍵 ----------
const hits = [], movers = {};
const key = (o, id, group) => { o.userData.key = id; o.userData.mover = group || o; hits.push(o); return o; };
const mBlue = new THREE.MeshBasicMaterial({ color: 0x1a34ff, toneMapped: false });
const nav = new THREE.Group(); nav.position.set(0, Y(60.5), ZF); phone.add(nav);
mesh(new THREE.CircleGeometry(7.7, 64), mDark, 0, Y(60.5), ZF + .03);
{ const s = new THREE.Shape().absarc(0, 0, 7.2, 0, Math.PI * 2), h = new THREE.Path().absarc(0, 0, 3.7, 0, Math.PI * 2, true); s.holes.push(h); key(mesh(uv(ext(s, .45, .2), 0, 0, 14.6), mNav, 0, 0, .1, nav), 'nav', nav); }
mesh(new THREE.RingGeometry(2.3, 3.75, 48), mBlue, 0, 0, .35, nav);
key(mesh(ext(rr(3.9, 3.5, 1.1), .5, .25), mChrome, 0, 0, .2, nav), 'ok');
for (const s of [1, -1]) mesh(new THREE.ShapeGeometry(rr(3.6, .7, .3)), mBlue, 0, s * 6.3, .77, nav);
for (const s of [1, -1]) mesh(new THREE.CircleGeometry(.28, 16), mBlue, s * 5.4, 0, .77, nav);

const glass = (w, t) => { const s = new THREE.Shape(), a = 4.1, b = 6.1; s.moveTo(-a, b); s.lineTo(a, b); s.quadraticCurveTo(a - 2.6, 0, a, -b); s.lineTo(-a, -b); s.quadraticCurveTo(-a + 2.6, 0, -a, b); return s; };
for (const s of [-1, 1]) {
  const o = mesh(ext(glass(), .3, .18), mKey, s * 11.8, Y(60.5), ZF + .02), sh = mesh(new THREE.ShapeGeometry(glass()), mDark, s * 11.8, Y(60.5), ZF + .025); sh.scale.set(1.09, 1.05, 1); key(o, s < 0 ? 'softL' : 'softR');
  // D 形側鍵，沿側邊包覆
  const d = new THREE.Shape(); d.moveTo(0, 6.2); d.lineTo(-1.2, 6.2); d.bezierCurveTo(-7.6, 5.4, -7.6, -5.4, -1.2, -6.2); d.lineTo(0, -6.2);
  const g = new THREE.Group(); g.position.set(s * 21.5, Y(60.5), 0); if (s < 0) g.rotation.z = Math.PI; phone.add(g);
  const q = mesh(ext(d, .3, .15), mKey, 0, 0, ZF + .02, g), qs = mesh(new THREE.ShapeGeometry(d), mDark, .1, 0, ZF + .025, g); qs.scale.set(1.09, 1.05, 1);
  const p = new THREE.Shape(); p.moveTo(-1, ZF + .32); p.lineTo(0, ZF + .32); p.bezierCurveTo(.9, ZF + .2, 1.68, ZF - .8, 1.68, ZF - 2.2); p.lineTo(1.68, .9); p.lineTo(-1, .9);
  const wg = ext(p, 12.4); wg.rotateX(Math.PI / 2); wg.translate(0, 6.2, 0); const w2 = mesh(wg, mKey, 0, 0, 0, g);
  key(q, s < 0 ? 'web' : 'act', g); key(w2, s < 0 ? 'web' : 'act', g);
}
const PAD = '123456789*0#', SUB = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', 'a/A', '+', ''];
const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
[...PAD].forEach((k, i) => {
  const x = (i % 3 - 1) * 11.8, y = Y(72.8 + (i / 3 | 0) * 5.05);
  const s = mesh(new THREE.ShapeGeometry(rr(8.9, 2, .9)), mDark, x, y, ZF + .025); s.castShadow = false;
  const bar = mesh(new RoundedBoxGeometry(8.2, 1.4, 1.3, 4, .5), mKey, x, y, ZF + .3);
  const h = mesh(new THREE.PlaneGeometry(11.4, 5), hitMat, x, y + 1.3, ZF + 1); h.castShadow = h.receiveShadow = false; key(h, k, bar);
});
// 按鍵字符（白色繪製，用材質顏色切換背光）
const legend = tex(46, 102, 32, g => {
  g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.lineWidth = .2; g.lineCap = 'round';
  [...PAD].forEach((k, i) => {
    const x = 23 + (i % 3 - 1) * 11.8, y = 70.55 + (i / 3 | 0) * 5.05; g.textAlign = 'center'; g.font = `400 2.6px ${LOGO}`; const dx = SUB[i].length > 3 ? -2.9 : -2.1; if (k === '*') { g.font = `400 4.4px ${LOGO}`; g.fillText('*', x + dx, y + .95); } else g.fillText(k, x + dx, y);
    g.textAlign = 'left'; g.font = `500 1.55px "Avenir Next Condensed","Arial Narrow",${LOGO}`; g.fillText(SUB[i], x + dx + 1.6, y + .2);
    if (k === '1') { g.strokeRect(x - .4, y - .5, 1.9, 1.3); g.beginPath(); g.moveTo(x - .4, y - .5); g.lineTo(x + .55, y + .25); g.lineTo(x + 1.5, y - .5); g.stroke(); for (const q of [2.4, 3.8]) { g.beginPath(); g.arc(x + q, y + .15, .5, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x + 2.4, y + .65); g.lineTo(x + 3.8, y + .65); g.stroke(); }
    if (k === '#') { g.beginPath(); g.moveTo(x - .3, y); g.lineTo(x - .3, y + .6); g.lineTo(x + 1.2, y + .6); g.lineTo(x + 1.2, y); g.moveTo(x + 2.5, y + .6); g.lineTo(x + 2.5, y - .9); g.lineTo(x + 3.7, y - .9); g.lineTo(x + 3.7, y + .6); g.stroke(); for (const q of [2.2, 3.4]) { g.beginPath(); g.arc(x + q, y + .6, .32, 0, 7); g.fill(); } }
    if (k === '*') { g.beginPath(); g.arc(x + 2.5, y + .2, .42, 0, 7); g.moveTo(x + 2.92, y + .2); g.lineTo(x + 4.3, y + .2); g.lineTo(x + 4.3, y + .7); g.stroke(); }
  });
});
const keyLegend = tex(46, 102, 32, g => {
  g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = .24; g.lineCap = g.lineJoin = 'round'; const L = 11.2, R = 34.8;
  for (const x of [L, R]) { g.fillRect(x - 1.4, 55.6, 2.8, .4); }
  g.beginPath(); g.moveTo(L + 1.3, 63.8); g.lineTo(L + 1.3, 65); g.lineTo(L - 1.2, 65); g.moveTo(L - .5, 64.3); g.lineTo(L - 1.3, 65); g.lineTo(L - .5, 65.7); g.stroke();
  g.font = `400 2.2px ${LOGO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('C', R, 64.6);
  g.beginPath(); g.arc(5, 60.5, 1.1, 0, 7); g.moveTo(3.9, 60.5); g.lineTo(6.1, 60.5); g.moveTo(5.5, 60.5); g.ellipse(5, 60.5, .5, 1.1, 0, 0, 7); g.stroke();
  g.strokeRect(39.7, 60.3, 1.7, 1.3); g.strokeRect(40.6, 59.4, 1.7, 1.3);
});
const legM = decal(legend, 46, 102, ZF + .04, { toneMapped: false }), keyM = decal(keyLegend, 46, 102, ZF + .53, { toneMapped: false });

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 在此群組內 +z 朝背面，x 為從背面看的方向
{
  const o = .1, a = 23 + o, b = ZF + o, r = 2.4, p = new THREE.Shape(); p.moveTo(-a, .6); p.lineTo(-a, b - r); p.absellipse(-a + r, b - r, r, r, Math.PI, Math.PI / 2, true); p.lineTo(a - r, b); p.absellipse(a - r, b - r, r, r, Math.PI / 2, 0, true); p.lineTo(a, .6);
  const g = ext(p, 19); g.rotateX(Math.PI / 2); mesh(g, mBand, 0, Y(12.2), 0, back);
}
const CY = Y(21.7), CX = -4, clipD = (cx, r, x0, x1, hh, P = THREE.Shape) => { // 圓與水平帶的交集
  const s = new P(), xr = Math.min(x1, cx + r), n = 28, pts = []; const h = x => Math.min(hh, Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)));
  for (let i = 0; i <= n; i++) { const x = x0 + (xr - x0) * Math.sin(i / n * Math.PI / 2); pts.push([x, h(x)]); }
  s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(q => s.lineTo(...q)); pts.reverse().forEach(q => s.lineTo(q[0], -q[1])); s.closePath(); return s;
};
// 圓環飾邊與滑軌
mesh(new THREE.TorusGeometry(15.5, .22, 12, 96), mBack, CX, CY, ZF + .06, back);
mesh(new THREE.ShapeGeometry(clipD(2.6, 15.5, -9.7, 18.1, 9.3)), mDark, 0, CY, ZF + .14, back);
{ const rib = new THREE.BoxGeometry(.14, 1, .1); for (let x = 9; x < 17.6; x += .42) { const h = Math.min(9.1, Math.sqrt(15.2 ** 2 - (x - 2.6) ** 2)); mesh(rib, phys({ color: 0x2a2b2e, metalness: .6, roughness: .4 }), x, CY, ZF + .17, back).scale.y = 2 * h; } }
{ const s = new THREE.Shape(), h = 9.3, xs = -9.8; s.moveTo(xs, h); const a0 = Math.PI - Math.asin(h / 15.2); s.lineTo(CX + 15.2 * Math.cos(a0), h); s.absarc(CX, 0, 15.2, a0, 2 * Math.PI - a0, false); s.lineTo(xs, -h); mesh(new THREE.ShapeGeometry(s, 40), phys({ color: 0x08080a, roughness: .06, clearcoat: 1 }), 0, CY, ZF + .15, back); }
// 閃光燈（透鏡形透明罩）
{ const s = new THREE.Shape(); s.moveTo(-1.6, 7.6); s.quadraticCurveTo(-5.6, 0, -1.6, -7.6); s.quadraticCurveTo(3.4, 0, -1.6, 7.6); mesh(new THREE.ShapeGeometry(s, 32), phys({ color: 0x4a4f57, metalness: .5, roughness: .25 }), -15.1, CY, ZF + .17, back); }
const mLed = new THREE.MeshStandardMaterial({ color: 0xd8d060, emissive: 0xffffff, emissiveIntensity: 0, roughness: .3 });
for (const s of [1, -1]) { mesh(new THREE.CylinderGeometry(1.75, 1.75, .12, 40).rotateX(Math.PI / 2), mChrome, -15.2, CY + s * 2.7, ZF + .2, back); mesh(new THREE.SphereGeometry(1.25, 24, 12), mLed, -15.2, CY + s * 2.7, ZF + .15, back).scale.z = .35; }
const glow = (() => { const t = tex(64, 64, 2, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.2, 'rgba(235,244,255,.6)'); q.addColorStop(1, 'rgba(220,235,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.position.set(-15.2, CY, ZF + 3); s.scale.set(48, 48, 1); s.visible = false; back.add(s); return s; })();
// 鏡頭
const LX = -5.9; mesh(new THREE.TorusGeometry(2.9, .3, 16, 48), mChrome, LX, CY, ZF + .2, back); mesh(new THREE.CircleGeometry(2.8, 48), mDark, LX, CY, ZF + .17, back);
mesh(new THREE.TorusGeometry(1.8, .16, 12, 48), mRim, LX, CY, ZF + .19, back); mesh(new THREE.SphereGeometry(1.7, 32, 16), phys({ color: 0x0b0d2c, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), LX, CY, ZF + .1, back).scale.z = .22;
// 金屬滑蓋
const cover = new THREE.Group(); back.add(cover);
{
  const s = clipD(CX, 15.2, -9.7, 99, 9.3); key(mesh(uv(ext(s, .42, .1), 0, 0, 34), mCover, 0, CY, ZF + .5, cover), 'cover', cover);
  for (const d of [-3, 0, 3]) mesh(new THREE.SphereGeometry(.55, 20, 10), mChrome, 6.6, CY + d, ZF + 1, cover).scale.z = .4;
  const t = tex(18, 6, 48, g => { g.fillStyle = 'rgba(40,42,48,.85)'; g.textBaseline = 'middle'; g.font = `300 5px ${LOGO}`; g.fillText('2.0', .4, 3.2); g.font = `500 1.5px ${LOGO}`; g.fillText('MegaPixels', 8.6, 2.2); g.fillText('Auto Focus', 8.6, 4.1); });
  const o = decal(t, 18, 6, 0); cover.add(o); o.position.set(-6, CY, ZF + 1.04); o.rotation.z = Math.PI / 2;
}
// 背面字樣、綠色飾珠、喇叭
const embL = tex(34, 7, 40, (g, C = COLORS.black) => { g.font = `400 6.1px ${LOGO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; const lt = C === COLORS.white; g.lineWidth = .22; g.strokeStyle = lt ? 'rgba(255,255,255,.95)' : 'rgba(170,175,190,.6)'; g.strokeText('Cyber-shot', 17.08, 3.58); g.strokeStyle = lt ? 'rgba(90,92,100,.65)' : 'rgba(0,0,0,.8)'; g.strokeText('Cyber-shot', 17, 3.46); });
const seL = tex(26, 4, 48, (g, C = COLORS.black) => { g.fillStyle = C === COLORS.white ? '#6d7078' : '#d3d4d8'; g.font = `500 3.3px ${LOGO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Sony Ericsson', 13, 2); });
for (const [t, w, h, x, y] of [[embL, 34, 7, -6, 63], [seL, 26, 4, 12.6, 60]]) { const o = decal(t, w, h, 0); back.add(o); o.position.set(x, Y(y), ZF + .03); o.rotation.z = Math.PI / 2; }
mesh(new THREE.TorusGeometry(2.45, .35, 16, 48), mChrome, 12.6, Y(76.4), ZF + .05, back); mesh(new THREE.SphereGeometry(2.4, 32, 16), phys({ color: 0x0b7a45, roughness: .08, clearcoat: 1, metalness: .3 }), 12.6, Y(76.4), ZF - .05, back).scale.z = .3;
{ const s = rr(32, 3, 1.5); s.holes.push(rr(30.6, 1.8, .9, THREE.Path)); mesh(ext(s, .2, .12), mChrome, 0, Y(87), ZF - .05, back); mesh(new THREE.ShapeGeometry(rr(31, 2.2, 1)), mDark, 0, Y(87), ZF + .02, back); for (let x = -14; x <= 14; x += 1) mesh(new THREE.BoxGeometry(.25, 1.7, .1), mRim, x, Y(87), ZF + .02, back).castShadow = false; }

// ---------- 側邊 ----------
{ // 右側：快門鍵、音量鍵
  const b = mesh(new THREE.CylinderGeometry(3.6, 3.8, 1, 48).rotateZ(-Math.PI / 2), mStrip, 23.1, Y(75.5), -.2); key(b, 'cam'); const ring = mesh(new THREE.TorusGeometry(3.7, .22, 12, 48).rotateY(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x24418c, metalness: .8, roughness: .3 }), 23.2, Y(75.5), -.2); ring.castShadow = false;
  const v = new THREE.Group(); v.position.set(23.3, Y(22), -1); phone.add(v); key(mesh(new RoundedBoxGeometry(.9, 17, 2, 4, .4), mStrip, 0, 0, 0, v), 'vol', v); for (const s of [1, -1]) mesh(new RoundedBoxGeometry(.2, 1.6, .3, 2, .08), mDark, .42, s * 6.5, 0, v);
  // 左側：系統接頭、記憶卡槽
  mesh(new THREE.BoxGeometry(.5, 18, 3.4), mDark, -23, Y(83.5), -.3); for (let i = 0; i < 11; i++) mesh(new THREE.BoxGeometry(.3, .5, 1.9), mGold, -23.2, Y(83.5) + (i - 5) * .85, -.3);
  mesh(new RoundedBoxGeometry(.5, 13, 1.7, 3, .2), mBack, -23, Y(61), -2.4);
  // 頂端：電源鍵
  key(mesh(new RoundedBoxGeometry(7, .9, 2.2, 4, .4), mStrip, 9, 51.2, -.2), 'power');
}

// ---------- 背景柔影 ----------
const shadow = (() => { const t = tex(128, 192, 2, g => { g.filter = 'blur(14px)'; g.fillStyle = 'rgba(15,20,26,.75)'; g.beginPath(); g.roundRect(36, 40, 56, 112, 12); g.fill(); }); const o = new THREE.Mesh(new THREE.PlaneGeometry(105, 175), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); o.position.set(5, -9, -70); o.renderOrder = -1; scene.add(o); return o; })();

// ---------- 狀態與系統 ----------
let coverT = 0, coverV = 0;
const os = createOS({ cover: v => setCover(v), light: v => { mLed.emissiveIntensity = v ? 6 : 0; glow.visible = v; } });
function setCover(v) { if (!!coverT === !!v) return; coverT = v ? 1 : 0; A.slide(); }
const toggleCover = () => { const v = !coverT; setCover(v); v ? os.coverOpened() : os.coverClosed(); };
function setColor(n) {
  const C = COLORS[n] || COLORS.black; mBody.color.set(C.body); mBack.color.set(C.back); mBody.roughness = C.rough; mBack.roughness = C.rough + .1; mKey.color.set(C.key); mRim.color.set(C.rim);
  face.redraw(C); embL.redraw(C); seL.redraw(C); legM.userData.off = C.legend; try { localStorage.setItem('k550i.color', n); } catch { /* 忽略 */ }
  document.querySelectorAll('#colors button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === n));
}
let saved; try { saved = localStorage.getItem('k550i.color'); } catch { /* 忽略 */ }
setColor(COLORS[saved] ? saved : 'black');

// ---------- 視角 ----------
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIEWS = { front: [-.2, .05], back: [Math.PI - .28, .05], left: [1.3, .12], right: [-1.3, .12] };
let ry = calm ? -.2 : -2.4, rx = .05, ty = VIEWS.front[0], tx = .05, zoom = 1, tz = 1;
const setView = v => { const [a, b] = VIEWS[v]; ty = a + Math.round((ry - a) / (2 * Math.PI)) * 2 * Math.PI; tx = b; };

// ---------- 輸入 ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(e) {
  ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, cam);
  // 只接受最靠近鏡頭的實體面，避免隔著機身按到另一側；印刷貼圖與發光條（MeshBasic）不擋點擊
  const h = ray.intersectObject(phone, true).find(i => i.object.isMesh && (i.object.userData.key || !i.object.material.isMeshBasicMaterial)); if (!h || !h.object.userData.key) return null;
  const o = h.object, p = o.worldToLocal(h.point.clone()); let id = o.userData.key;
  if (id === 'nav') id = Math.abs(p.x) > Math.abs(p.y) ? (p.x > 0 ? 'right' : 'left') : p.y > 0 ? 'up' : 'down'; else if (id === 'softL') id = p.y > 0 ? 's1' : 'back'; else if (id === 'softR') id = p.y > 0 ? 's2' : 'c'; else if (id === 'vol') id = p.y > 0 ? 'v+' : 'v-';
  return { id, m: o.userData.mover };
}
const KEYOBJ = {}; for (const o of hits) KEYOBJ[o.userData.key] = o.userData.mover;
const objFor = id => KEYOBJ[{ s1: 'softL', back: 'softL', s2: 'softR', c: 'softR', up: 'nav', down: 'nav', left: 'nav', right: 'nav', 'v+': 'vol', 'v-': 'vol' }[id] || id];
let long;
function press(id, m = objFor(id)) {
  if (id === 'cover') return toggleCover();
  if (m && m !== cover) { m.userData.p = 1; m.userData.id = id; } os.key(id); clearTimeout(long); long = setTimeout(() => os.longKey(id), 900);
}
const release = () => { clearTimeout(long); for (const o of hits) o.userData.mover.userData.p = 0; };
const pts = new Map(); let drag = false, pinch = 0;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); release(); return; }
  const h = pick(e); if (h) press(h.id, h.m); else drag = true;
});
canvas.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : 'grab'; return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) setZoom(tz * d / pinch); pinch = d; return; }
  if (drag) { ty += dx * .009; tx = Math.max(-1, Math.min(1, tx + dy * .007)); canvas.style.cursor = 'grabbing'; }
});
const up = e => { pts.delete(e.pointerId); drag = false; pinch = 0; release(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
const setZoom = v => { tz = Math.max(.7, Math.min(2.6, v)); };
canvas.addEventListener('wheel', e => { e.preventDefault(); setZoom(tz * Math.exp(-e.deltaY * .0012)); }, { passive: false });
const MAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'back', Backspace: 'c', q: 's1', w: 's2', '+': 'v+', '=': 'v+', '-': 'v-', ' ': 'cam', l: 'cover' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
  const k = MAP[e.key] || MAP[e.key.toLowerCase()] || (/^[0-9*#]$/.test(e.key) ? e.key : null); if (!k) return; e.preventDefault(); if (e.repeat && !/up|down|left|right|^c$/.test(k)) return; press(k);
});
addEventListener('keyup', release); addEventListener('blur', release);
document.querySelectorAll('#colors button').forEach(b => b.onclick = () => setColor(b.dataset.c));
document.querySelectorAll('#views button').forEach(b => b.onclick = () => setView(b.dataset.v));
$('#cover').onclick = () => { setView('back'); toggleCover(); }; $('#ring').onclick = () => { setView('front'); os.incoming(); };

// ---------- 迴圈 ----------
function resize() {
  const w = innerWidth, h = innerHeight, m = w <= 900; renderer.setSize(w, h, false); cam.aspect = w / h;
  if (m) cam.setViewOffset(w, h, 0, 65, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
let prev = 0;
renderer.setAnimationLoop(t => {
  const dt = Math.min(.05, (t - prev) / 1000); prev = t; const e = 1 - Math.exp(-dt * (calm ? 60 : drag ? 22 : 6));
  ry += (ty - ry) * e; rx += (tx - rx) * e; zoom += (tz - zoom) * (1 - Math.exp(-dt * 10)); phone.rotation.set(rx, ry, 0);
  const fit = innerWidth <= 900 ? 1.32 : 1.13, half = Math.tan(cam.fov * Math.PI / 360); cam.position.z = Math.max(51 * fit / half, 26 * 1.15 / half / cam.aspect) / zoom + 7;
  shadow.scale.x = .35 + .65 * Math.abs(Math.cos(ry));
  coverV += (coverT - coverV) * (1 - Math.exp(-dt * 14)); cover.position.x = coverV * 7.3;
  for (const id in KEYOBJ) { const o = KEYOBJ[id], u = o.userData; if (o === cover) continue; if (!u.home) u.home = o.position.clone(); u.v = (u.v || 0) + ((u.p || 0) - (u.v || 0)) * (1 - Math.exp(-dt * 40)); o.position.copy(u.home); if (id === 'cam' || id === 'vol') o.position.x -= u.v * .35; else if (id === 'power') o.position.y -= u.v * .3; else o.position.z -= u.v * .28; if (id === 'nav') { const d = u.id; o.rotation.set(u.v * .05 * ((d === 'down') - (d === 'up')), u.v * .05 * ((d === 'right') - (d === 'left')), 0); } }
  const lit = os.lit(), blue = lit ? 0x2a4bff : 0x20263a; mBlue.color.set(blue); legM.material.color.set(lit ? (legM.userData.off === COLORS.white.legend ? 0x1a35f0 : 0x7f9dff) : legM.userData.off); keyM.material.color.set(lit ? 0x1430e8 : 0x3b3d44);
  lg.setTransform(K, 0, 0, K, 0, 0); os.frame(lg, t); lt.needsUpdate = true; renderer.render(scene, cam);
});
window.__k550i = { os, press, release, setView, setColor };
