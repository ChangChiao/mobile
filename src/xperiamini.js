// Sony Ericsson XPERIA mini 機身（觸控）。單位：mm，52 x 88 x 16，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, decal, LOGO, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW, TH } from './touch.js';

const BW = 52, BH = 88, Y = mm => BH / 2 - mm, ZF = 8;
const DARK = { frame: 0x0c0d0f, face: 0x050506, print: '#c9ccd1', leg: 0x4d5157, lit: 0xf2f5f8 };
const COLORS = {
  white: { label: '白色', swatch: '#f1f2f1', frame: 0xe9ebea, face: 0xeceeed, back: 0xe6e7e4, print: '#80868b', leg: 0x9a9fa3, lit: 0x4a5056, ink: '#b3b6b8', rough: .5 },
  black: { label: '黑色', swatch: '#17181b', ...DARK, back: 0x131417, ink: '#7d8188', rough: .42 },
  pink: { label: '深粉紅', swatch: '#94173f', ...DARK, back: 0x74123c, ink: '#d3a9b6', rough: .2 },
  blue: { label: '藍色', swatch: '#1c4f9c', ...DARK, back: 0x123f8c, ink: '#a9bede', rough: .2 },
};
const mFrame = phys({ roughness: .25, clearcoat: .8, clearcoatRoughness: .12 }), mFace = phys({ roughness: .08, clearcoat: 1, clearcoatRoughness: .03 }), mBack = phys({ clearcoat: .5, clearcoatRoughness: .25 }), mKey = phys({ roughness: .22, clearcoat: .8, clearcoatRoughness: .1 });
const mLine = phys({ color: 0xe9eaec, metalness: .35, roughness: .3, clearcoat: .6 }), mChrome = phys({ color: 0xdcdde0, metalness: 1, roughness: .13 }), mSteel = phys({ color: 0x8d9095, metalness: .9, roughness: .3 }), mDark = phys({ color: 0x050506, roughness: .4 }), mGlass = phys({ color: 0x040405, roughness: .05, clearcoat: 1 });

// ---------- 桶形輪廓：上下緣外弧、左右平直 ----------
const SAG = 2.5;
function barrel(w, h, r = 4) {
  const s = new THREE.Shape(), x = w / 2, sag = v => SAG * (v / 26) ** 2, e = h / 2 - sag(x), i = x - r, q = h / 2 - sag(i), c = h / 2 + sag(i);
  s.moveTo(-x, -e + r); s.lineTo(-x, e - r); s.quadraticCurveTo(-x, e, -i, q); s.quadraticCurveTo(0, c, i, q); s.quadraticCurveTo(x, e, x, e - r); s.lineTo(x, -e + r); s.quadraticCurveTo(x, -e, i, -q); s.quadraticCurveTo(0, -c, -i, -q); s.quadraticCurveTo(-x, -e, -x, -e + r); return s;
}
// 沿 z 疊合多個輪廓成平滑外殼，並封住最後一圈。stations: [z, 寬, 高, 圓角]
function loft(st, m) {
  const P = [], I = []; let n; for (const [z, w, h, r] of st) { const a = barrel(w, h, r).getPoints(24); a.pop(); n = a.length; for (const p of a) P.push(p.x, p.y, z); }
  const back = st[1][0] < st[0][0]; for (let k = 0; k < st.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n, c = a + n, d = b + n; back ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); mesh(g, m);
  const [z, w, h, r] = st[st.length - 1], cap = mesh(new THREE.ShapeGeometry(barrel(w, h, r), 24), m, 0, 0, z); if (back) { cap.rotation.y = Math.PI; }
}
loft([[-1, 51.9, 87.8, 4.4], [1.5, 51.3, 87.4, 4.4], [4.5, 50.4, 86.8, 4.3], [6.6, 49.9, 86.3, 4.2], [7.3, 49.4, 85.8, 4.1], [7.7, 48.6, 85, 4]], mFrame);
loft([[-1, 51.9, 87.8, 4.4], [-1.3, 52, 88, 4.4], [-3, 51.9, 88, 4.4], [-4.2, 51, 87.8, 4.3], [-5.3, 48.8, 87.5, 4.2], [-6.2, 45.2, 87.2, 4], [-6.9, 40, 86.9, 3.6], [-7.4, 33.4, 86.6, 3], [-7.75, 25.6, 86.3, 2.2], [-7.94, 17, 86.1, 1.4], [-8, 8.4, 86, .6]], mBack);

// ---------- 正面 ----------
mesh(ext(barrel(48.3, 84.7, 4), .1, .25, 5), mFace, 0, 0, ZF - .35);
const lcd = addScreen(42.3, 63.45, Y(41.4), ZF + .05, TH, 42.3, 63.45, phone, TW, 2.6); key(lcd.glass, 'screen');
const dome = (w, y0, y1) => { const s = new THREE.Shape(); s.moveTo(-w, y0); s.quadraticCurveTo(0, y0 + 2 * (y1 - y0), w, y0); s.quadraticCurveTo(0, y0 - .6, -w, y0); return s; };
const face = tex(BW, BH, 32, (g, C = COLORS.white) => {
  const M = BW / 2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.print; g.font = `500 2.45px ${LOGO}`; g.fillText('Sony Ericsson', M, 7.9); g.font = `500 2.5px ${LOGO}`; g.letterSpacing = '.28px'; g.fillText('XPERIA', M + .14, 76.1); g.letterSpacing = '0px';
  g.strokeStyle = C.print; g.globalAlpha = .45; g.lineWidth = .16; g.beginPath(); g.moveTo(M - 8, 2.1); g.quadraticCurveTo(M, 10.3, M + 8, 2.1); g.stroke(); g.globalAlpha = 1;
  for (const [x, r, f] of [[7.6, 1, '#0b0c18'], [12, 1, '#0b0c18'], [15.6, 1, C.print]]) { g.globalAlpha = f === C.print ? .4 : 1; g.fillStyle = f; g.beginPath(); g.arc(M + x, 5 + x * x * .0025, r, 0, 7); g.fill(); } g.globalAlpha = 1;
});
decal(face, BW, BH, ZF + .03);
mesh(ext(rr(4.4, 1, .5), .02, .04), mSteel, 0, Y(4.75), ZF - .02); mesh(new THREE.ShapeGeometry(rr(3.9, .62, .3)), mDark, 0, Y(4.75), ZF + .06);
// 實體 Home 鍵：半圓形、鍍鉻上緣
mesh(ext(dome(9.3, -42, -35.7), .05, .1), mChrome, 0, 0, ZF - .06);
const home = new THREE.Group(); phone.add(home); key(mesh(ext(dome(8.7, -41.9, -36.3), .3, .25, 5), mKey, 0, 0, ZF - .1, home), 'home', home);
const line = (w, h, draw) => decal(tex(w, h, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = .24; g.lineCap = g.lineJoin = 'round'; draw(g); }), w, h, 0);
const icH = line(4, 4, g => { g.beginPath(); g.moveTo(.7, 2); g.lineTo(2, .8); g.lineTo(3.3, 2); g.moveTo(1.05, 1.9); g.lineTo(1.05, 3.1); g.lineTo(1.7, 3.1); g.lineTo(1.7, 2.3); g.lineTo(2.3, 2.3); g.lineTo(2.3, 3.1); g.lineTo(2.95, 3.1); g.lineTo(2.95, 1.9); g.stroke(); }); home.add(icH); icH.position.set(0, Y(82.9), ZF + .47);
const icB = line(4, 4, g => { g.beginPath(); g.moveTo(1.5, .8); g.lineTo(.8, 1.5); g.lineTo(1.5, 2.2); g.moveTo(.8, 1.5); g.lineTo(2.5, 1.5); g.quadraticCurveTo(3.3, 1.6, 3.2, 2.4); g.quadraticCurveTo(3.1, 3, 2.3, 3); g.lineTo(1.7, 3); g.stroke(); }); icB.position.set(-16.2, Y(78.9), ZF + .05);
const icM = line(4, 4, g => { for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(1, 1 + i * .6); g.lineTo(3, 1 + i * .6); g.stroke(); } }); icM.position.set(16.2, Y(78.9), ZF + .05);
const none = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
for (const [id, x] of [['back', -16.2], ['menu', 16.2]]) { const h = mesh(new THREE.PlaneGeometry(12, 7.4), none, x, Y(78.4), ZF + .08); h.castShadow = h.receiveShadow = false; key(h, id); }

// ---------- 側邊：兩端收尖的銀線 ----------
for (const s of [-1, 1]) { // 形狀畫在 (z, y) 平面，前緣平直、後緣外凸
  const q = new THREE.Shape(); q.moveTo(.3, -37.5); q.lineTo(.3, 37.5); q.bezierCurveTo(-3.6, 31, -3.4, 26, -3.4, 20); q.lineTo(-3.4, -20); q.bezierCurveTo(-3.4, -26, -3.6, -31, .3, -37.5);
  const g = ext(q, .3, .18, 4); g.rotateY(-Math.PI / 2); mesh(g, mLine, s > 0 ? 26.1 : -25.8);
  if (s < 0) mesh(new RoundedBoxGeometry(.5, 8, .8, 3, .2), mDark, -25.95, Y(45), -3.9);
}
const vol = new THREE.Group(); vol.position.set(26.25, Y(23.5), -1.4); phone.add(vol); key(mesh(new RoundedBoxGeometry(1.1, 14, 2.2, 5, .5), mLine, 0, 0, 0, vol), 'vol', vol); for (const s of [-1, 1]) mesh(new RoundedBoxGeometry(.5, 1.1, 1.2, 3, .2), mSteel, .5, s * 5, 0, vol);
key(mesh(new RoundedBoxGeometry(1.3, 9.4, 2.4, 5, .55), mLine, 26.25, Y(70.5), -1.4), 'cam');

// ---------- 頂端與底端 ----------
{
  mesh(new THREE.CylinderGeometry(2.5, 2.5, .5, 40), mSteel, -16, 42.65, 0); const p = new THREE.Group(); p.position.set(-16, 42.9, 0); phone.add(p); key(mesh(new THREE.CylinderGeometry(2, 2.15, .9, 40), mKey, 0, 0, 0, p), 'power', p); mesh(new THREE.TorusGeometry(.8, .1, 8, 32).rotateX(Math.PI / 2), mSteel, 0, .46, 0, p);
  mesh(new THREE.CylinderGeometry(.45, .45, .5, 20), mDark, -10.6, 43.15, .2); mesh(new THREE.CylinderGeometry(.6, .6, .5, 20), mDark, 13, 42.9, -.4);
  mesh(new THREE.TorusGeometry(2, .3, 12, 40).rotateX(Math.PI / 2), mSteel, 0, -43.8, .2); mesh(new THREE.CylinderGeometry(1.95, 1.95, .6, 40), mDark, 0, -43.6, .2);
  mesh(new RoundedBoxGeometry(10.4, .8, 4, 5, .38), mFrame, -13.4, -43.05, .2).rotation.z = -.05; mesh(new RoundedBoxGeometry(2.6, .5, 1.1, 4, .2), mDark, -13.4, -42.6, 4.6); for (const x of [-6.6, -5]) mesh(new THREE.CylinderGeometry(.4, .4, .5, 16), mDark, x, -43.55, -.4);
}

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
const CX = -9.6, CY = Y(18.6), S = 7.86; // S：該處背蓋弧面高度
mesh(new THREE.CylinderGeometry(3.3, 3.5, .7, 64).rotateX(Math.PI / 2), mDark, CX, CY, S, back); mesh(new THREE.TorusGeometry(3.05, .22, 16, 64), mSteel, CX, CY, S + .35, back); mesh(new THREE.CircleGeometry(2.9, 48), mGlass, CX, CY, S + .37, back); mesh(new THREE.TorusGeometry(1.75, .12, 12, 48), mSteel, CX, CY, S + .38, back);
mesh(new THREE.SphereGeometry(1.3, 32, 16), phys({ color: 0x0c1030, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), CX, CY, S + .36, back).scale.z = .22;
const mLed = new THREE.MeshStandardMaterial({ color: 0xd9cf72, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LY = Y(10.4);
mesh(new THREE.CylinderGeometry(2, 2.1, .5, 48).rotateX(Math.PI / 2), mDark, CX, LY, S, back); mesh(new THREE.TorusGeometry(1.8, .16, 12, 40), mSteel, CX, LY, S + .26, back); mesh(new THREE.SphereGeometry(1.35, 24, 12), mLed, CX, LY, S + .22, back).scale.z = .3; const glow = makeGlow(back, CX, LY, S + 3);
mesh(ext(rr(1.5, 5.4, .75), .06, .06), mSteel, -3.4, CY, ZF - .1, back); mesh(new THREE.ShapeGeometry(rr(1, 4.8, .5)), mDark, -3.4, CY, ZF + .04, back);
const ink = tex(24, 44, 40, (g, C = COLORS.white) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; const put = (s, x, y, k, l) => { g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = `500 ${k}px ${LOGO}`; g.letterSpacing = l + 'px'; g.fillText(s, 0, 0); g.restore(); }; put('HD', 4.4, 6, 2.6, .2); put('XPERIA', 12.4, 24, 3, .42); });
{ const o = decal(ink, 24, 44, 0); back.add(o); o.position.set(-2, Y(43), ZF + .05); }
mesh(new THREE.TorusGeometry(2.25, .3, 16, 48), mChrome, -1.6, Y(65.6), ZF - .02, back); mesh(new THREE.SphereGeometry(2.2, 32, 16), phys({ color: 0x0b7a45, roughness: .08, clearcoat: 1, metalness: .3 }), -1.6, Y(65.6), ZF - .05, back).scale.z = .3;

start({
  spec: { id: 'xperiamini', name: 'XPERIA mini', mp: 5, skin: 'aurora', about: 'XPERIA mini 網頁重現\n\n螢幕 3.0 吋 320 x 480\n相機 500 萬畫素、自動對焦\n尺寸 88 x 52 x 16 mm\n重量 99 g\n\n系統「極光口袋」為原創設計。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: 42.3, h: 63.45, W: TW, H: TH }, colors: COLORS, half: BH / 2, lcd, led: mLed, glow, travel: .25,
  keymap: { Escape: 'back', h: 'home', m: 'menu', p: 'power' },
  paint(C) { mFrame.color.set(C.frame); mFace.color.set(C.face); mKey.color.set(C.frame); mBack.color.set(C.back); mBack.roughness = C.rough; face.redraw(C); ink.redraw(C); },
  light(lit, C) { for (const o of [icH, icB, icM]) o.material.color.set(lit ? C.lit : C.leg); },
});
