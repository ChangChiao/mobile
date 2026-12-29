// C510 機身。單位：mm，47 x 107 x 12.5，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, conic, mesh, rr, ext, uv, decal, LOGO, key, addScreen, makeGlow, start } from './stage.js';

const BW = 47, BH = 107, Y = mm => BH / 2 - mm, ZF = 6.25;

// ---------- 材質 ----------
const COLORS = {
  silver: { label: '輻射銀', swatch: '#c3c5c9', body: 0xb4b6ba, key: 0xb9bbbf, back: 0xb2b4b8, cover: 0xf2f3f5, side: 0x2b2c30, glass: 0x16181b, print: '#d5d8dc', legend: 0x33353a, lit: 0x15171c, plate: '#8d7148', coverInk: '#f7f7f8', backInk: '#4a4c52', ring: 0xc8a764, metal: .55 },
  black: { label: '未來黑', swatch: '#101116', body: 0x0b0c11, key: 0x101117, back: 0x0c0c10, cover: 0x565b6b, side: 0x0a0a0d, glass: 0x040406, print: '#8d9097', legend: 0xc3c6cc, lit: 0xffffff, plate: '#8b8e96', coverInk: '#e4e6ea', backInk: 'rgba(120,124,134,.55)', ring: 0xc9b8a4, metal: .25 },
};
const mBody = phys({ roughness: .32, clearcoat: .8, clearcoatRoughness: .15 }), mKeys = phys({ roughness: .36, clearcoat: .5, clearcoatRoughness: .2 }), mBack = phys({ roughness: .5, clearcoat: .25, clearcoatRoughness: .4 });
const mSide = phys({ roughness: .42, metalness: .2 }), mLine = phys({ color: 0xc9cacc, metalness: .9, roughness: .25 }), mGlass = phys({ roughness: .06, clearcoat: 1, clearcoatRoughness: .03 });
const mChrome = phys({ color: 0xd9dadc, metalness: 1, roughness: .13 }), mRing = phys({ metalness: 1, roughness: .2 }), mDark = phys({ color: 0x050506, roughness: .4 }), mGold = phys({ color: 0xd2a04a, metalness: 1, roughness: .3 });
// 直向髮絲紋金屬
const hair = tex(256, 256, 2, g => { g.fillStyle = '#d6d6d8'; g.fillRect(0, 0, 256, 256); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { const v = r() < .5 ? 255 : 70; g.fillStyle = `rgba(${v},${v},${v},${.05 + r() * .16})`; const h = 30 + r() * 160; g.fillRect(r() * 256, r() * 300 - 40, .35 + r() * .5, h); } });
const mCover = phys({ map: hair, metalness: .85, roughness: .34 });

// ---------- 機身 ----------
mesh(ext(rr(BW, BH, 5), 2.4, 1.7, 10), mBody, 0, 0, ZF - 4.1);                    // 前殼 z 0.45..6.25
mesh(ext(rr(BW - .3, BH - .3, 4.9), 2.6), mSide, 0, 0, -.2);
mesh(ext(rr(BW + .1, BH + .1, 5), .7, .15), mLine, 0, 0, -1.05);                  // 腰線
mesh(ext(rr(BW - .3, BH - .3, 4.9), 3), mSide, 0, 0, -4.1);

// ---------- 正面玻璃與印刷 ----------
const WIN = 60.5, WY = Y(4.4 + WIN / 2);
mesh(new THREE.ShapeGeometry(rr(41, WIN + .8, 2.2), 24), mLine, 0, WY, ZF + .015);
mesh(new THREE.ShapeGeometry(rr(40.5, WIN + .2, 2), 24), mGlass, 0, WY, ZF + .03);
const lcd = addScreen(34, 34 / 176 * 235, Y(39.2), ZF + .06, 235, 34, 34 / 176 * 235);
mesh(ext(rr(18.6, 2.2, 1.1), .1, .08), mChrome, 0, Y(8.2), ZF - .02); mesh(ext(rr(17.8, 1.5, .75), .1), mDark, 0, Y(8.2), ZF + .08);
for (let x = -8; x <= 8; x += .5) mesh(new THREE.BoxGeometry(.12, 1.1, .06), phys({ color: 0x4a4e58, metalness: .7, roughness: .4 }), x, Y(8.2), ZF + .19).castShadow = false;
mesh(new THREE.CircleGeometry(1.15, 40), phys({ color: 0x2a2c31, metalness: .5, roughness: .4 }), -13, Y(8.5), ZF + .05); mesh(new THREE.CircleGeometry(.5, 32), phys({ color: 0x06061a, roughness: .03, clearcoat: 1 }), -13, Y(8.5), ZF + .07);
const face = tex(BW, BH, 32, (g, C = COLORS.black) => {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.print; g.font = `500 2.65px ${LOGO}`; g.fillText('Sony Ericsson', BW / 2, 12.3);
});
decal(face, BW, BH, ZF + .05);

// ---------- 按鍵 ----------
mesh(new THREE.ShapeGeometry(rr(41.4, 13.2, 1.8), 16), mDark, 0, Y(72.3), ZF + .02);
mesh(new THREE.ShapeGeometry(rr(42.2, 21.1, 1.6), 16), mDark, 0, Y(90.3), ZF + .02);
const tile = (w, h, x, y, id, z = 0) => key(mesh(new RoundedBoxGeometry(w, h, 1.3, 5, .42), mKeys, x, y, ZF + .05 + z), id);
for (const s of [-1, 1]) { tile(13.4, 6, s * 13.8, Y(69), s < 0 ? 's1' : 's2'); tile(13.4, 6.2, s * 13.8, Y(75.4), s < 0 ? 'act' : 'c'); }
// 搖桿兩側的弧形襯板
{ const w = new THREE.Shape(); w.absellipse(0, 0, 9.4, 6.7, 0, Math.PI * 2); mesh(ext(w, .3, .2), mKeys, 0, Y(72.2), ZF + .4); }
const nav = new THREE.Group(); nav.position.set(0, Y(72.2), ZF + .5); phone.add(nav);
{ const s = rr(15.2, 14.6, 3); s.holes.push(rr(13.9, 13.3, 2.4, THREE.Path)); key(mesh(ext(s, .7, .22, 5), mRing, 0, 0, .1, nav), 'nav', nav); }
const dish = tex(140, 140, 3, (g, C = COLORS.black) => {
  const lt = C === COLORS.silver; g.fillStyle = lt ? '#b9bbbf' : '#15161b'; g.fillRect(0, 0, 140, 140);
  for (let r = 34; r < 62; r += 2.4) { g.strokeStyle = lt ? 'rgba(60,62,70,.28)' : 'rgba(190,195,210,.2)'; g.lineWidth = .7; g.beginPath(); g.arc(70, 70, r, 0, 7); g.stroke(); }
});
const mDish = phys({ map: dish, roughness: .3, metalness: .3, clearcoat: .7, clearcoatRoughness: .1 });
key(mesh(uv(new THREE.ShapeGeometry(rr(14, 13.4, 2.4), 16), 0, 0, 14.2), mDish, 0, 0, .45, nav), 'nav', nav);
mesh(new THREE.CircleGeometry(3.6, 48), mDark, 0, 0, .47, nav);
const mGlow = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); mesh(new THREE.RingGeometry(3.12, 3.32, 64), mGlow, 0, 0, .49, nav);
{
  const stick = new THREE.Group(); nav.add(stick); const pts = [[0, 1.62], [2.3, 1.62], [2.8, 1.45], [3.02, 1.1], [3.05, .3]].map(p => new THREE.Vector2(...p));
  key(mesh(new THREE.LatheGeometry(pts, 64).rotateX(Math.PI / 2), mChrome, 0, 0, 0, stick), 'ok', stick);
  key(mesh(uv(new THREE.CircleGeometry(2.35, 48), 0, 0, 5), phys({ map: conic(205, 48), metalness: .85, roughness: .28 }), 0, 0, 1.63, stick), 'ok', stick);
}
// 通話／掛斷：外側切平的圓鍵
const chord = (r, cut) => { const s = new THREE.Shape(), a = Math.PI - Math.acos(cut / r); s.absarc(0, 0, r, -a, a, false); s.closePath(); return s; };
for (const s of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(s * 17.3, Y(72.2), ZF + .7); phone.add(g); const id = s < 0 ? 'call' : 'end', turn = o => { if (s > 0) o.rotation.z = Math.PI; return o; };
  turn(mesh(new THREE.ShapeGeometry(chord(4.6, 3.5), 48), mDark, 0, 0, .03, g)); key(turn(mesh(ext(chord(4.3, 3.3), .3, .12), mRing, 0, 0, 0, g)), id, g); key(turn(mesh(ext(chord(3.8, 2.9), .45, .2), mKeys, 0, 0, .12, g)), id, g);
}
const PAD = '123456789*0#', SUB = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', 'a/A', '+', ''];
const KX = i => (i % 3 - 1) * 14, KY = i => 82.5 + (i / 3 | 0) * 5.15;
[...PAD].forEach((k, i) => tile(13.6, 4.75, KX(i), Y(KY(i)), k));

// 字符（白色繪製，用材質顏色切換背光）
const legend = tex(BW, BH, 32, g => {
  const M = BW / 2; g.fillStyle = g.strokeStyle = '#fff'; g.textBaseline = 'middle'; g.lineWidth = .24; g.lineCap = g.lineJoin = 'round';
  [...PAD].forEach((k, i) => {
    const x = M + KX(i), y = KY(i) + .1, d = i % 3 === 2 ? -3.6 : -2.3; g.textAlign = 'center';
    if (k === '*') { g.font = `500 4.8px ${LOGO}`; g.fillText('*', x - 2.6, y + 1.1); } else { g.font = `500 3.1px ${LOGO}`; g.fillText(k, x + d, y); }
    g.textAlign = 'left'; g.font = `600 1.75px "Avenir Next Condensed","Arial Narrow",${LOGO}`; g.fillText(SUB[i], x + (k === '*' ? -.7 : d + 1.7), y + .15);
    if (k === '1') { g.strokeRect(x - .4, y - .6, 2, 1.4); g.beginPath(); g.moveTo(x - .4, y - .6); g.lineTo(x + .6, y + .2); g.lineTo(x + 1.6, y - .6); g.stroke(); for (const q of [2.6, 4]) { g.beginPath(); g.arc(x + q, y + .15, .5, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(x + 2.6, y + .65); g.lineTo(x + 4, y + .65); g.stroke(); }
    if (k === '*') { g.beginPath(); g.arc(x + 2.6, y + .2, .42, 0, 7); g.moveTo(x + 3.02, y + .2); g.lineTo(x + 4.4, y + .2); g.lineTo(x + 4.4, y + .75); g.stroke(); }
    if (k === '#') { g.beginPath(); g.moveTo(x - 1.6, y); g.lineTo(x - 1.6, y + .6); g.lineTo(x, y + .6); g.lineTo(x, y); g.moveTo(x + 1.4, y + .6); g.lineTo(x + 1.4, y - .9); g.lineTo(x + 2.6, y - .9); g.lineTo(x + 2.6, y + .6); g.stroke(); for (const q of [1.1, 2.3]) { g.beginPath(); g.arc(x + q, y + .6, .32, 0, 7); g.fill(); } }
    // 相機快捷小符號：場景、連拍、對焦框、閃光
    g.save(); g.translate(x + 5.1, y - .1); g.lineWidth = .2;
    if (k === '3') { g.fillRect(-.7, -.8, 1.2, 1.6); g.strokeRect(-.3, -.5, 1.2, 1.6); } if (k === '6') for (const a of [-.7, .15]) for (const b of [-.7, .15]) g.fillRect(a, b, .6, .6);
    if (k === '9') { g.setLineDash([.5, .5]); g.strokeRect(-.7, -.7, 1.4, 1.4); g.setLineDash([]); } if (k === '#') { g.beginPath(); g.moveTo(.4, -.9); g.lineTo(-.4, .1); g.lineTo(.2, .1); g.lineTo(-.3, 1); g.stroke(); }
    g.restore();
  });
  for (const x of [M - 10.7, M + 10.7]) g.fillRect(x - 1.6, 68, 3.2, .38);
  { const x = M - 10.6, y = 76; g.strokeRect(x - 1.3, y - .3, 1.7, 1.4); g.strokeRect(x - .3, y - 1.2, 1.7, 1.4); }
  g.font = `500 2.7px ${LOGO}`; g.textAlign = 'center'; g.fillText('C', M + 10.7, 76);
});
const legM = decal(legend, BW, BH, ZF + .72);
const phoneLegend = tex(BW, BH, 32, g => {
  g.strokeStyle = '#fff'; g.lineCap = 'round'; const hs = (x, y, rot, k) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.lineWidth = .34; g.beginPath(); g.arc(0, 1.5, 1.7, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); g.lineWidth = .75; g.beginPath(); g.moveTo(-1.45, .75); g.lineTo(-1.25, 1.05); g.moveTo(1.45, .75); g.lineTo(1.25, 1.05); g.stroke(); g.restore(); };
  hs(BW / 2 - 17.1, 72.6, -Math.PI / 3.4, 1); hs(BW / 2 + 17.1, 70.6, 0, 1); g.lineWidth = .2; g.beginPath(); g.arc(BW / 2 + 17.1, 74.3, .85, 0, 7); g.moveTo(BW / 2 + 17.1, 73.9); g.lineTo(BW / 2 + 17.1, 74.7); g.stroke();
});
const callM = decal(phoneLegend, BW, BH, ZF + 1.5);

// 下方銘牌與麥克風孔
mesh(new THREE.ShapeGeometry(rr(21.6, 6.2, 1), 12), mDark, 0, Y(103.75), ZF - .1); mesh(ext(rr(21, 5.4, .9), .25, .2), mBody, 0, Y(103.55), ZF - .1);
const plate = tex(21, 5.4, 48, (g, C = COLORS.black) => { g.fillStyle = C.plate; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 3px ${LOGO}`; g.fillText('Cyber-shot', 10.5, 2.75); });
{ const o = decal(plate, 21, 5.4, ZF + .4); o.position.y = Y(103.55); }
mesh(new THREE.ShapeGeometry(rr(1.7, .75, .37)), mDark, 14.4, Y(102.6), ZF + .03);

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面，x 為從背面看的方向
const EDGE = 39.6, OPEN = 11.2;
// 圓角外框、以微彎弧線切開的上下兩片。top=true 為鏡頭蓋
function panel(top, inset, gap) {
  const w = BW / 2 - inset, r = 4.8 - inset, y1 = Y(inset), y0 = Y(BH - inset), e = Y(EDGE + (top ? -gap : gap)), s = new THREE.Shape();
  if (top) { s.moveTo(-w, e); s.lineTo(-w, y1 - r); s.absarc(-w + r, y1 - r, r, Math.PI, Math.PI / 2, true); s.lineTo(w - r, y1); s.absarc(w - r, y1 - r, r, Math.PI / 2, 0, true); s.lineTo(w, e); s.quadraticCurveTo(0, e - 2.6, -w, e); }
  else { s.moveTo(-w, e); s.quadraticCurveTo(0, e - 2.6, w, e); s.lineTo(w, y0 + r); s.absarc(w - r, y0 + r, r, 0, -Math.PI / 2, true); s.lineTo(-w + r, y0); s.absarc(-w + r, y0 + r, r, -Math.PI / 2, -Math.PI, true); s.lineTo(-w, e); }
  return s;
}
mesh(ext(panel(false, 0, .12), .5, .9, 8), mBack, 0, 0, 4.1, back);               // 電池蓋 z ..5.5
// 滑蓋底下的相機艙
mesh(ext(rr(BW - .6, 50, 4.6), .3), phys({ color: 0x24262a, roughness: .5, metalness: .3 }), 0, Y(25.3), 4.1, back);
const LX = -6.4, LY = Y(6.3), Z1 = 4.42;
mesh(new THREE.CylinderGeometry(4.9, 5.2, .6, 64).rotateX(Math.PI / 2), mChrome, LX, LY, Z1 + .1, back); mesh(new THREE.CircleGeometry(4.2, 64), phys({ color: 0x0a1633, roughness: .05, clearcoat: 1 }), LX, LY, Z1 + .42, back);
{ const s = rr(4.7, 6.6, 1.6); s.holes.push(rr(4.2, 6.1, 1.4, THREE.Path)); mesh(new THREE.ShapeGeometry(s, 16), mGold, LX, LY, Z1 + .44, back); mesh(new THREE.ShapeGeometry(rr(4.2, 6.1, 1.4), 16), mDark, LX, LY, Z1 + .43, back); }
mesh(new THREE.SphereGeometry(1.5, 32, 16), phys({ color: 0x140b34, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), LX, LY, Z1 + .4, back).scale.z = .22;
const mLed = new THREE.MeshStandardMaterial({ color: 0xe0d667, emissive: 0xffffff, emissiveIntensity: 0, roughness: .3 });
mesh(new RoundedBoxGeometry(4.4, 7, .3, 4, .14), phys({ color: 0x8b8f94, metalness: .4, roughness: .15 }), 9.6, LY, Z1 + .08, back);
for (const s of [1, -1]) { mesh(new THREE.RingGeometry(1.15, 1.5, 40), mChrome, 9.6, LY + s * 1.65, Z1 + .25, back); mesh(new RoundedBoxGeometry(1.5, 1.5, .3, 3, .12), mLed, 9.6, LY + s * 1.65, Z1 + .2, back); }
const glow = makeGlow(back, 9.6, LY, Z1 + 3);
for (const s of [1, -1]) { // 螺絲與滑軌
  mesh(new THREE.CylinderGeometry(1, 1, .3, 32).rotateX(Math.PI / 2), mLine, s * 19.4, Y(4.2), Z1 + .1, back); for (const q of [0, Math.PI / 2]) mesh(new THREE.BoxGeometry(1.2, .22, .06), mDark, s * 19.4, Y(4.2), Z1 + .26, back).rotation.z = q + .4;
  mesh(new THREE.BoxGeometry(1.1, 30, .16), mLine, s * 19.4, Y(22), Z1 + .02, back);
}
// 整片髮絲紋金屬滑蓋，往下滑開
const cover = new THREE.Group(); back.add(cover);
key(mesh(uv(ext(panel(true, .15, .05), .35, .6, 8), 0, Y(20), 48), mCover, 0, 0, 5.3, cover), 'cover', cover); // z 4.7..6.25 外緣
const ink = tex(46, 40, 40, (g, C = COLORS.black) => {
  g.fillStyle = C.coverInk; g.textAlign = 'center'; g.textBaseline = 'middle'; if (C === COLORS.silver) { g.shadowColor = 'rgba(40,42,48,.8)'; g.shadowBlur = 14; g.shadowOffsetX = 5; g.shadowOffsetY = 5; }
  g.beginPath(); g.moveTo(21.6, 1.9); g.lineTo(24.4, 1.9); g.lineTo(23, 4.2); g.fill();
  g.save(); g.translate(22, 19.6); g.rotate(-Math.PI / 2); g.font = `500 5.1px ${LOGO}`; g.fillText('Cyber-shot', 0, 0); g.shadowColor = 'transparent';
  g.textAlign = 'left'; g.font = `500 2.9px ${LOGO}`; g.fillStyle = C === COLORS.silver ? '#7d5f30' : '#6a8cff'; g.fillText('3.2', -12, 4.5); g.font = `500 1.75px ${LOGO}`; g.fillStyle = C === COLORS.silver ? '#2f3136' : C.coverInk; g.fillText('megapixel  auto focus', -7, 4.7); g.restore();
});
{ const o = decal(ink, 46, 40, 0); cover.add(o); o.position.set(0, Y(20), 6.28); }
// 喇叭孔、字樣、素面綠珠
for (let i = 0; i < 4; i++) { const x = -13.4 + i * 2.3; mesh(ext(rr(1.35, 7.4, .67), .08, .1), mBack, x, Y(93.5), 5.45, back); mesh(new THREE.ShapeGeometry(rr(.95, 6.9, .47)), mDark, x, Y(93.5), 5.66, back); mesh(new THREE.BoxGeometry(.5, 3.2, .05), phys({ color: 0x27406e, metalness: .5, roughness: .5 }), x, Y(95), 5.67, back).castShadow = false; }
const seL = tex(28, 4, 48, (g, C = COLORS.black) => { g.fillStyle = C.backInk; g.font = `500 3.3px ${LOGO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Sony Ericsson', 14, 2); });
{ const o = decal(seL, 28, 4, 0); back.add(o); o.position.set(12.6, Y(77), 5.53); o.rotation.z = Math.PI / 2; }
mesh(new THREE.TorusGeometry(2.6, .4, 16, 48), mChrome, 12.6, Y(95), 5.5, back); mesh(new THREE.SphereGeometry(2.55, 32, 16), phys({ color: 0x0b7a45, roughness: .08, clearcoat: 1, metalness: .3 }), 12.6, Y(95), 5.45, back).scale.z = .3;

// ---------- 側邊 ----------
{ // 右側：快門鍵、音量鍵
  key(mesh(new RoundedBoxGeometry(1.1, 9.5, 3, 5, .5), mLine, 23.4, Y(78.5), -.6), 'cam');
  const v = new THREE.Group(); v.position.set(23.4, Y(27), -.7); phone.add(v); key(mesh(new RoundedBoxGeometry(1, 16, 1.8, 4, .45), mLine, 0, 0, 0, v), 'vol', v); for (const s of [1, -1]) mesh(new RoundedBoxGeometry(.2, 1.4, .28, 2, .08), mDark, .46, s * 6, 0, v);
  // 左側：系統接頭、記憶卡槽
  mesh(new THREE.BoxGeometry(.5, 18, 3.6), mDark, -23.45, Y(26), -1); for (let i = 0; i < 11; i++) mesh(new THREE.BoxGeometry(.3, .5, 2), mGold, -23.62, Y(26) + (i - 5) * .9, -1);
  mesh(new RoundedBoxGeometry(.4, 19, 2, 3, .15), mSide, -23.3, Y(83), .9); mesh(new RoundedBoxGeometry(.5, 5, 1.2, 3, .2), mLine, -23.4, Y(89), .9);
}

start({
  spec: {
    id: 'c510', name: 'C510', h: 235, mp: 3.2, a200: true, games: ['orbit', 'dive'], wall: 'iris',
    about: 'C510 網頁重現\n\n螢幕 2.2 吋 240 x 320\n相機 320 萬畫素、自動對焦\n尺寸 107 x 47 x 12.5 mm\n重量 92 g\n\n愛好者作品，與原廠無關。',
  },
  colors: COLORS, half: BH / 2, lcd, led: mLed, glow, cover, travel: .32, moveCover: v => { cover.position.y = -v * OPEN; },
  keymap: { Escape: 'end', a: 'call', e: 'act' },
  paint(C) {
    mBody.color.set(C.body); mKeys.color.set(C.key); mBack.color.set(C.back); mCover.color.set(C.cover); mSide.color.set(C.side); mGlass.color.set(C.glass); mRing.color.set(C.ring);
    mBody.metalness = mKeys.metalness = mBack.metalness = C.metal; for (const t of [face, plate, ink, seL, dish]) t.redraw(C);
  },
  light(lit, C) { legM.material.color.set(lit ? C.lit : C.legend); callM.material.color.set(lit ? C.lit : C.legend); mGlow.color.set(lit ? 0xdfe8ff : 0x2a2c33); },
});
