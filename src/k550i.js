// K550i 機身。單位：mm，46 x 102 x 14，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, conic, mesh, rr, ext, uv, decal, LOGO, key, addScreen, makeGlow, start } from './stage.js';

const Y = mm => 51 - mm, ZF = 7;

// ---------- 材質 ----------
const COLORS = {
  black: { label: '黑色', swatch: '#0b0c10', body: 0x07080c, back: 0x090a10, print: '#c9bfae', legend: 0xb9bec6, seam: 'rgba(150,155,165,.35)', key: 0xb9b6b0, rim: 0xb5aa98, rough: .16 },
  white: { label: '珍珠白', swatch: '#eeeef0', body: 0xe6e6e8, back: 0xdfdfe3, print: '#54565c', legend: 0x4b5058, seam: 'rgba(70,75,85,.38)', key: 0x8d8b88, rim: 0x74767c, rough: .3 },
  plum: { label: '梅紅', swatch: '#4d0f26', body: 0x3a0719, back: 0x3f091d, print: '#d8bfc0', legend: 0xd2bcc2, seam: 'rgba(235,170,185,.3)', key: 0xb8b0b0, rim: 0xb59a98, rough: .18 },
};
const mBody = phys({ clearcoat: 1, clearcoatRoughness: .04 }), mBack = phys({ clearcoat: 1, clearcoatRoughness: .1, side: 2 });
const mStrip = phys({ color: 0xc4c3c0, metalness: .9, roughness: .32 }), mKey = phys({ metalness: .9, roughness: .36 }), mRim = phys({ metalness: .9, roughness: .25 });
const mChrome = phys({ color: 0xd9dadc, metalness: 1, roughness: .13 }), mDark = phys({ color: 0x050506, roughness: .35 }), mBand = phys({ color: 0xbdbdbe, metalness: .85, roughness: .38, side: 2 });
const mGold = phys({ color: 0xd2a04a, metalness: 1, roughness: .3 });

const mNav = phys({ map: conic(205, 48), metalness: .85, roughness: .3 }), mCover = phys({ map: conic(200, 55), metalness: .85, roughness: .28, side: 2 });

// ---------- 機身 ----------
mesh(ext(rr(46, 102, 7), 2.4, 2, 10), mBody, 0, 0, 2.6);
mesh(ext(rr(46, 102, 7), 1.6, 2.4, 10), mBack, 0, 0, -4.6);
mesh(ext(rr(46.3, 102.3, 7.1), 1, .3), mStrip, 0, 0, -.5);

// ---------- 正面印刷 ----------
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
const lcd = addScreen(SW, SH, SY, ZF + .05, 220);

// ---------- 按鍵 ----------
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
const glow = makeGlow(back, -15.2, CY, ZF + 3);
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

start({
  spec: {
    id: 'k550i', name: 'K550i', h: 220, mp: 2, games: ['dive'], wall: 'ribbon',
    about: 'K550i 網頁重現\n\n螢幕 1.9 吋 176 x 220\n相機 200 萬畫素、自動對焦\n尺寸 102 x 46 x 14 mm\n重量 85 g\n\n愛好者作品，與原廠無關。',
  },
  colors: COLORS, half: 51, lcd, led: mLed, glow, cover, moveCover: v => { cover.position.x = v * 7.3; },
  split: { softL: ['s1', 'back'], softR: ['s2', 'c'] }, keymap: { Escape: 'back' },
  paint(C) {
    mBody.color.set(C.body); mBack.color.set(C.back); mBody.roughness = C.rough; mBack.roughness = C.rough + .1; mKey.color.set(C.key); mRim.color.set(C.rim);
    face.redraw(C); embL.redraw(C); seL.redraw(C);
  },
  light(lit, C) {
    mBlue.color.set(lit ? 0x2a4bff : 0x20263a); legM.material.color.set(lit ? (C === COLORS.white ? 0x1a35f0 : 0x7f9dff) : C.legend); keyM.material.color.set(lit ? 0x1430e8 : 0x3b3d44);
  },
});
