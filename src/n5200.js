// Nokia 5200 機身（滑蓋機）。單位：mm，48.2 x 92.4 x 20.7，y 由各層上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, decal, key, addScreen, start } from './stage.js';

const BW = 48.2, BH = 92.4, Y = mm => BH / 2 - mm, ZT = 10.35, SLIDE = 38.8, R = 9.5;
const SANS = '"Avenir Next","Helvetica Neue","Segoe UI",Arial,sans-serif';
const COLORS = {
  red: { label: '紅色', swatch: '#c91f26', band: 0xc4141b }, blue: { label: '藍色', swatch: '#1f5fb4', band: 0x1450a8 }, black: { label: '黑色', swatch: '#1a1b1e', band: 0x111215 },
};
const mWhite = phys({ color: 0xe4e4e1, roughness: .34, clearcoat: .6, clearcoatRoughness: .2 }), mPanel = phys({ color: 0xe9ebec, roughness: .28, clearcoat: .8, clearcoatRoughness: .12 });
const mBand = phys({ roughness: .55, side: 2, clearcoat: .15, clearcoatRoughness: .5 }), mGlass = phys({ color: 0x040405, roughness: .05, clearcoat: 1, clearcoatRoughness: .03 });
const mDark = phys({ color: 0x0b0c0e, roughness: .5 }), mSeam = phys({ color: 0x63666b, roughness: .7 }), mGrey = phys({ color: 0x8d9094, metalness: .7, roughness: .35 }), mSilver = phys({ color: 0xc9cbce, metalness: .85, roughness: .3 });

const slider = new THREE.Group(), base = new THREE.Group(); phone.add(base, slider);
const back = new THREE.Group(), sback = new THREE.Group(); back.rotation.y = sback.rotation.y = Math.PI; base.add(back); slider.add(sback); // 群組內 +z 朝背面

// ---------- 兩層機身：外側大圓角、接縫側小圓角 ----------
const shell = (p, z0, z1) => { // z1 為外側面（群組內 +z）
  mesh(ext(rr(BW, BH, R), .2, 3, 14), mWhite, 0, 0, z1 - 3.2, p); mesh(ext(rr(BW, BH, R), z1 - 3.1 - z0 - .8, .4, 5), mWhite, 0, 0, z0 + .4, p);
};
shell(slider, 1.2, ZT); shell(back, -.4, ZT);
// 彩色腰帶：沿 y 擠出的截面，略高於白色外殼
const band = (p, z0, z1, y0, y1) => {
  const a = BW / 2 + .06, b = z1 + .05, r = 3.05, s = new THREE.Shape(); s.moveTo(-a, z0); s.lineTo(-a, b - r); s.absellipse(-a + r, b - r, r, r, Math.PI, Math.PI / 2, true); s.lineTo(a - r, b); s.absellipse(a - r, b - r, r, r, Math.PI / 2, 0, true); s.lineTo(a, z0);
  const g = ext(s, y1 - y0); g.rotateX(Math.PI / 2); mesh(g, mBand, 0, Y(y0), 0, p);
};
const B0 = 14.3, B1 = 62.6; band(slider, 1.65, ZT, B0, B1); band(back, .1, ZT, 12.5, 60.7);

// ---------- 滑蓋正面 ----------
const PW = 38.2, half = (top, y0, y1, r, o = 0) => { // 只有一側是大圓角的面板
  const w = PW / 2 + o, a = Y(y0) + (top ? o : 0), b = Y(y1) - (top ? 0 : o), q = r + o, s = new THREE.Shape();
  if (top) { s.moveTo(-w, b); s.lineTo(-w, a - q); s.absarc(-w + q, a - q, q, Math.PI, Math.PI / 2, true); s.lineTo(w - q, a); s.absarc(w - q, a - q, q, Math.PI / 2, 0, true); s.lineTo(w, b); }
  else { s.moveTo(-w, a); s.lineTo(w, a); s.lineTo(w, b + q); s.absarc(w - q, b + q, q, 0, -Math.PI / 2, true); s.lineTo(-w + q, b); s.absarc(-w + q, b + q, q, -Math.PI / 2, -Math.PI, true); s.lineTo(-w, a); }
  return s;
};
mesh(new THREE.ShapeGeometry(half(true, 4, B0, 8, .16), 32), mSeam, 0, 0, ZT + .02, slider); mesh(new THREE.ShapeGeometry(half(true, 4, B0, 8), 32), mPanel, 0, 0, ZT + .05, slider);
mesh(new THREE.ShapeGeometry(half(false, B1, 83.4, 8.6, .16), 32), mSeam, 0, 0, ZT + .02, slider); mesh(new THREE.ShapeGeometry(half(false, B1, 83.4, 8.6), 32), mPanel, 0, 0, ZT + .05, slider);
mesh(ext(rr(PW, B1 - B0, .5), .12, .08), mGlass, 0, Y((B0 + B1) / 2), ZT + .08, slider);
for (const s of [-1, 1]) mesh(ext(rr(3.2, 1, .45), .08, .05), mGrey, s * 6.2, Y(4.5), ZT + .02, slider);
const lcd = addScreen(30, 37.5, Y(38.3), ZT + .32, 220, 30, 37.5, slider);
mesh(ext(rr(34, .4, .2), .08, .05), mSilver, 0, Y(60), ZT + .28, slider);
mesh(new THREE.CircleGeometry(.45, 20), mDark, 20.2, Y(80), ZT + .03, slider).position.z = ZT - .05;

const ink = (w, h, draw, x, y, z, rot, p) => { const o = decal(tex(w, h, 40, draw), w, h, 0); p.add(o); o.position.set(x, y, z); o.rotation.z = rot; return o; };
const word = (size, ls) => g => { g.fillStyle = '#fff'; g.font = `700 ${size}px ${SANS}`; g.letterSpacing = ls + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NOKIA', 14, 2.6); };
ink(28, 5, word(3.3, .55), 20.75, Y(37.4), ZT + .09, -Math.PI / 2, slider);
ink(5, 6, g => { g.fillStyle = g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(2.1, 4.4, 1, .72, -.3, 0, 7); g.fill(); g.lineWidth = .4; g.lineCap = 'round'; g.beginPath(); g.moveTo(2.95, 4.2); g.lineTo(2.55, 1.2); g.quadraticCurveTo(3, 2.1, 4, 2.2); g.stroke(); }, -20.7, Y(38.4), ZT + .09, 0, slider);

// 導覽鍵：外圈方圓、中央確認鍵
const nav = new THREE.Group(); nav.position.set(0, Y(72.9), ZT); slider.add(nav);
mesh(new THREE.ShapeGeometry(rr(17, 16.2, 6.6), 32), mDark, 0, 0, .08, nav);
{ const s = rr(16.1, 15.3, 6.2); s.holes.push(rr(7.2, 7, 2.6, THREE.Path)); key(mesh(ext(s, .3, .45, 8), mPanel, 0, 0, .1, nav), 'nav', nav); }
mesh(new THREE.ShapeGeometry(rr(8, 7.8, 2.8), 24), mDark, 0, 0, .12, nav);
{ const g = new THREE.Group(); nav.add(g); key(mesh(ext(rr(6.5, 6.3, 2.3), .3, .35, 6), mPanel, 0, 0, .2, g), 'ok', g); }
// 軟鍵與通話鍵：色條嵌在微凸的白鍵上，整個角落都可按
const mBlue = new THREE.MeshBasicMaterial({ toneMapped: false }), mCall = new THREE.MeshBasicMaterial({ toneMapped: false }), mEnd = new THREE.MeshBasicMaterial({ toneMapped: false });
const none = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
for (const [id, x, y, m] of [['s1', -13.4, 67.6, mBlue], ['s2', 13.4, 67.6, mBlue], ['call', -13.2, 77.8, mCall], ['end', 13.2, 77.8, mEnd]]) {
  const g = new THREE.Group(); g.position.set(x, Y(y), ZT); slider.add(g); mesh(ext(rr(6.9, 2.7, 1.3), .15, .3, 6), mPanel, 0, 0, .06, g); mesh(ext(rr(5.4, 1.3, .5), .06), m, 0, 0, .74, g);
  if (id === 'end') mesh(new THREE.PlaneGeometry(1.2, .8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 1.7, 0, .83, g);
  const h = mesh(new THREE.PlaneGeometry(9.6, 8.8), none, 0, 0, .9, g); h.castShadow = h.receiveShadow = false; key(h, id, g);
}
for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(8, .14), mSeam, s * 13, Y(72.7), ZT + .07, slider).castShadow = false;
{ const h = mesh(new THREE.PlaneGeometry(40, 8), none, 0, Y(88.2), ZT + .3, slider); h.castShadow = h.receiveShadow = false; key(h, 'cover', slider); } // 按下唇推開

// ---------- 滑蓋下的數字鍵盤 ----------
const ZB = .4, PAD = '123456789*0#', SUB = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '+', '', ''], KX = i => (i % 3 - 1) * 13.3, KY = i => 57.4 + (i / 3 | 0) * 7.3;
mesh(new THREE.ShapeGeometry(rr(40.4, 29.7, 4.2), 24), mSeam, 0, Y(68.35), ZB + .02, base);
[...PAD].forEach((k, i) => {
  const cx = i % 3 - 1, cy = i < 3 ? 1 : i > 8 ? -1 : 0, w = 6.5, h = 3.5, r = cx && cy ? 3.8 : .5, s = new THREE.Shape(), q = (sx, sy) => sx === cx && sy === cy ? r : .5; // 四個角落鍵帶大圓角
  s.moveTo(-w + q(-1, -1), -h); s.lineTo(w - q(1, -1), -h); s.quadraticCurveTo(w, -h, w, -h + q(1, -1)); s.lineTo(w, h - q(1, 1)); s.quadraticCurveTo(w, h, w - q(1, 1), h); s.lineTo(-w + q(-1, 1), h); s.quadraticCurveTo(-w, h, -w, h - q(-1, 1)); s.lineTo(-w, -h + q(-1, -1)); s.quadraticCurveTo(-w, -h, -w + q(-1, -1), -h);
  const g = new THREE.Group(); g.position.set(KX(i), Y(KY(i)), ZB); base.add(g); key(mesh(ext(s, .08, .12, 4), mPanel, 0, 0, .13, g), k, g); key(mesh(ext(rr(10.6, 4.6, 2.2), .02, .16, 5), mPanel, 0, 0, .3, g), k, g);
});
const legend = tex(BW, BH, 32, g => {
  g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.lineWidth = .2; g.lineCap = g.lineJoin = 'round';
  [...PAD].forEach((k, i) => {
    const x = BW / 2 + KX(i), y = KY(i) + .1, right = i % 3 === 2, big = () => { g.font = `600 3px ${SANS}`; }, small = () => { g.font = `500 1.6px ${SANS}`; };
    big(); g.textAlign = right ? 'right' : 'left'; if (k === '*') { g.font = `600 4.4px ${SANS}`; g.fillText('*', x - 3.4, y + 1); } else g.fillText(k, x + (right ? 3.6 : -3.4), y);
    small(); g.textAlign = right ? 'right' : 'left'; if (k !== '#') g.fillText(SUB[i], x + (right ? 1.2 : k === '*' ? .8 : -1.2), y + .25);
    if (k === '1') { for (const q of [0, 1.5]) { g.beginPath(); g.arc(x - .4 + q, y + .2, .5, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x - .4, y + .7); g.lineTo(x + 1.1, y + .7); g.stroke(); }
    if (k === '0') { g.beginPath(); g.moveTo(x - .4, y + .2); g.lineTo(x - .4, y + .8); g.lineTo(x + 1.6, y + .8); g.lineTo(x + 1.6, y + .2); g.stroke(); }
    if (k === '#') { g.beginPath(); g.moveTo(x - .9, y - .7); g.lineTo(x + .1, y + .2); g.lineTo(x - .4, y + .2); g.lineTo(x - .4, y + .8); g.lineTo(x - 1.4, y + .8); g.lineTo(x - 1.4, y + .2); g.lineTo(x - 1.9, y + .2); g.closePath(); g.stroke(); }
  });
});
const legM = decal(legend, BW, BH, 0); base.add(legM); legM.position.z = ZB + .66;

// ---------- 背面：相機、自拍鏡、直排字樣、喇叭 ----------
mesh(ext(rr(9.6, 9, 2.6), .3, .2), mDark, -12, Y(7), ZT - .1, back); mesh(new THREE.ShapeGeometry(rr(8.8, 8.2, 2.3), 16), mGlass, -12, Y(7), ZT + .42, back);
mesh(new THREE.TorusGeometry(1.9, .22, 12, 40), mGrey, -12, Y(7), ZT + .44, back); mesh(new THREE.SphereGeometry(1.5, 32, 16), phys({ color: 0x0b0d2c, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), -12, Y(7), ZT + .4, back).scale.z = .2;
mesh(new THREE.TorusGeometry(3.3, .2, 12, 48), mGrey, -2.2, Y(7), ZT + .02, back); mesh(new THREE.SphereGeometry(3.25, 40, 20), phys({ color: 0xe8eaec, metalness: 1, roughness: .03 }), -2.2, Y(7), ZT - .05, back).scale.z = .14;
ink(28, 5, word(4.6, .7), 0, Y(35.5), ZT + .09, Math.PI / 2, back);
mesh(new THREE.TorusGeometry(1.5, .12, 10, 40), mBand, 0, Y(52.5), ZT + .06, back); mesh(new THREE.CircleGeometry(1.4, 32), mBand, 0, Y(52.5), ZT + .07, back);
for (const x of [-1, 1]) for (const y of [14.6, 58.4]) mesh(new THREE.CircleGeometry(.4, 16), mDark, x * 19.5, Y(y), ZT + .07, back).castShadow = false;
for (let i = 0; i < 8; i++) mesh(new THREE.ShapeGeometry(rr(.95, 4, .4)), mDark, (i - 3.5) * 2.1, Y(65.6), ZT + .02, back).castShadow = false;
// 推開後才看得到的滑蓋背面：標籤與滑軌
const ZS = -1.2;
mesh(ext(rr(27, 34, 4), .02), mSilver, 0, Y(20), ZS + .01, sback);
ink(28, 6, g => { g.fillStyle = 'rgba(70,72,78,.8)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 2.6px ${SANS}`; g.fillText('Model 5200', 14, 3); }, 0, Y(12), ZS + .06, 0, sback);
for (const s of [-1, 1]) { mesh(new THREE.ShapeGeometry(rr(1.7, 34, .8)), mDark, s * 18.6, Y(22), ZS + .02, sback); mesh(new THREE.PlaneGeometry(.5, 32.5), mSilver, s * 18.6, Y(22), ZS + .04, sback); }

// ---------- 側邊與頂端 ----------
key(mesh(new RoundedBoxGeometry(1.2, 6, 3, 5, .5), mBand, -24.05, Y(38.4), 5.4, slider), 'music');
{ const v = new THREE.Group(); v.position.set(24, Y(30), -5); base.add(v); key(mesh(new RoundedBoxGeometry(1.1, 15, 2.6, 5, .5), mBand, 0, 0, 0, v), 'vol', v); for (const s of [1, -1]) mesh(new RoundedBoxGeometry(.2, 1.5, .3, 2, .08), mWhite, .5, s * 5.2, 0, v); }
{ const t = BH / 2; mesh(new THREE.CylinderGeometry(1.7, 1.7, .4, 32), mDark, 8, t - .12, -5.2, base); mesh(new THREE.TorusGeometry(1.75, .2, 10, 32).rotateX(Math.PI / 2), mGrey, 8, t + .05, -5.2, base); mesh(new RoundedBoxGeometry(7, .4, 2.4, 3, .15), mDark, -5, t - .12, -5.2, base); }

start({
  spec: {
    id: 'n5200', name: '5200', h: 220, mp: 0.3, a200: true, slider: true, noC: true, noLed: true, theme: 1, games: ['umbrella', 'orbit', 'dive'], wall: 'hills',
    about: '5200 網頁重現\n\n螢幕 128 x 160，2.0 吋\n相機 VGA（30 萬畫素）\n尺寸 92.4 x 48.2 x 20.7 mm\n重量 104 g\n滑蓋設計\n\n愛好者作品，與原廠無關。',
  },
  colors: COLORS, half: BH / 2, grow: SLIDE / 2, lcd, cover: slider, slider: true, travel: .2,
  moveCover: v => { slider.position.y = v * SLIDE / 2; base.position.y = -v * SLIDE / 2; },
  keymap: { Escape: 'end', a: 'call', m: 'music' },
  paint(C) { mBand.color.set(C.band); },
  light(lit) { mBlue.color.set(lit ? 0x3f8fe0 : 0x4a7cae); mCall.color.set(lit ? 0x1b9a58 : 0x1d7a4a); mEnd.color.set(lit ? 0xc8232e : 0x9c2630); legM.material.color.set(lit ? 0x2547a8 : 0x3a3d44); },
});
