// iPhone 8 機身（觸控）。單位：mm，67.3 x 138.4 x 7.3，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, loft, decal, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW } from './touch.js';
import { vol } from './audio.js';

const BW = 67.3, BH = 138.4, TH = 568, Y = mm => BH / 2 - mm, ZF = 3.65, EDGE = BW / 2, R = 10, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const WHITE = { glass: 0xf3f4f4, btn: 0xf1f1f1, sensor: 0x55585d }, BLACK = { glass: 0x040405, btn: 0x08080a, sensor: 0x1b1718 };
const COLORS = {
  gold: { label: '金色', swatch: '#efd2bf', back: 0xf3c8ad, alu: 0xd09a7c, edge: 0xe0b196, gap: 0xe8cdbd, ring: 0xd9a98c, ink: '#b8866a', mark: 0xc98f70, ...WHITE },
  gray: { label: '太空灰', swatch: '#3a393b', back: 0x3b3837, alu: 0x3d3d41, edge: 0x55555a, gap: 0x1f1f22, ring: 0x6a6b70, ink: '#060606', mark: 0x020202, ...BLACK },
  silver: { label: '銀色', swatch: '#eceeed', back: 0xe9ebea, alu: 0xbfc2c5, edge: 0xdadcdf, gap: 0xe9ebec, ring: 0xc4c6c9, ink: '#8f9397', mark: 0xa9adb1, ...WHITE },
  red: { label: '紅色', swatch: '#b3141f', back: 0xa30611, alu: 0x9c0813, edge: 0xb81a26, gap: 0x7d0a12, ring: 0x6a6b70, ink: '#e3b9b9', mark: 0xd9c9c9, ...BLACK },
};
const mAlu = phys({ metalness: .5, roughness: .44 }), mEdge = phys({ metalness: .6, roughness: .3 }), mGlass = phys({ roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), mBack = phys({ roughness: .12, clearcoat: 1, clearcoatRoughness: .02 }), mGap = phys({ roughness: .5, side: 2 }), mRing = phys({ metalness: .7, roughness: .22 }), mBtn = phys({ roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }), mMark = phys({ metalness: .35, roughness: .12, clearcoat: 1 }), mSensor = phys({ roughness: .3 });
const mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mSteel = phys({ color: 0xc9cbce, metalness: .7, roughness: .3 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .05, clearcoat: 1 });

// ---------- 機身：鋁框夾在兩片彎邊玻璃之間 ----------
const inset = i => rr(BW - 2 * i, BH - 2 * i, R - i);
const SIDE = [[2.85, .72], [2.5, .4], [1.9, .13], [1.1, 0], [-1.1, 0], [-1.9, .13], [-2.5, .4], [-2.85, .72]], CURVE = [[2.8, .74], [3.05, .95], [3.3, 1.35], [3.5, 1.95], [ZF, 3]]; // [z, 內縮]
loft(SIDE.map(([z, i]) => [z, inset(i)]), mAlu);
loft(CURVE.map(([z, i]) => { const s = inset(i); if (z === ZF) { const h = new THREE.Path(); h.absarc(0, Y(129.3), 5.55, 0, Math.PI * 2); s.holes.push(h); } return [z, s]; }), mGlass);
loft(CURVE.map(([z, i]) => [-z, inset(i)]), mBack);

// 天線隔斷：只出現在鋁框兩側的四個角落
for (const y of [11.6, 126.8]) for (const s of [-1, 1]) {
  const P = [], I = []; SIDE.forEach(([z, i], k) => { const x = s * (EDGE - i + .015); P.push(x, Y(y - .8), z, x, Y(y + .8), z); if (k) { const a = k * 2; I.push(a - 2, a - 1, a, a - 1, a + 1, a); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); mesh(g, mGap);
}

// ---------- 正面 ----------
const SW = 58.5, SH = SW * TH / TW, lcd = addScreen(SW, SH, 0, ZF + .03, TH, SW, SH, phone, TW, 3); key(lcd.glass, 'screen');
mesh(ext(rr(12, 1.6, .8), .02, .05), mGrey, 0, Y(9.1), ZF - .03); mesh(new THREE.ShapeGeometry(rr(11.4, 1.05, .52), 16), mDark, 0, Y(9.1), ZF + .05);
{ const t = tex(11.4, 1.05, 64, g => { g.fillStyle = 'rgba(150,154,160,.7)'; for (let i = 0; i < 37; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(.42 + i * .29 + (j % 2) * .14, .37 + j * .3, .085, 0, 7); g.fill(); } }); decal(t, 11.4, 1.05, ZF + .06).position.y = Y(9.1); }
mesh(new THREE.CircleGeometry(1.2, 40), mGrey, -10.7, Y(9.1), ZF + .02); mesh(new THREE.CircleGeometry(1.05, 40), mLens, -10.7, Y(9.1), ZF + .03); mesh(new THREE.CircleGeometry(.45, 32), phys({ color: 0x14204a, roughness: .02, clearcoat: 1, iridescence: 1 }), -10.7, Y(9.1), ZF + .04);
for (const x of [.3, 4]) mesh(new THREE.CircleGeometry(.72, 32), mSensor, x, Y(5), ZF + .02); // 環境光與距離感測器
const home = new THREE.Group(); home.position.set(0, Y(129.3), 0); home.userData.fixed = true; phone.add(home); // 固態鍵：不會下沉
key(mesh(new THREE.CircleGeometry(5, 64), mBtn, 0, 0, ZF - .1, home), 'home', home); mesh(new THREE.TorusGeometry(5.17, .26, 12, 72), mRing, 0, Y(129.3), ZF - .08); mesh(new THREE.CircleGeometry(5.55, 48), mDark, 0, Y(129.3), ZF - .5);

// ---------- 左側：靜音開關、音量鍵；右側：電源鍵、SIM 卡槽 ----------
const mute = new THREE.Group(); mute.position.set(-EDGE, Y(19), 0); phone.add(mute);
key(mesh(new RoundedBoxGeometry(.3, 6.4, 2.5, 4, .14), mDark, 0, 0, 0, mute), 'mute', mute); const flag = mesh(new THREE.BoxGeometry(.05, 5.3, .8), phys({ color: 0xe8531f, roughness: .5 }), -.16, 0, .68, mute); key(flag, 'mute', mute); const tab = mesh(new RoundedBoxGeometry(1.1, 5.5, 1.45, 5, .38), mEdge, -.28, 0, .38, mute); key(tab, 'mute', mute);
const pill = (x, y, id) => { const b = new THREE.Group(); b.position.set(x, Y(y), 0); phone.add(b); mesh(new RoundedBoxGeometry(.24, 11.2, 2.5, 5, .11), mDark, 0, 0, 0, b); key(mesh(new RoundedBoxGeometry(1.3, 10.9, 2.2, 6, .6), mEdge, 0, 0, 0, b), id, b); };
pill(-EDGE, 33.3, 'v+'); pill(-EDGE, 46.4, 'v-'); pill(EDGE, 33.3, 'power');
mesh(new RoundedBoxGeometry(.12, 16.3, 2.5, 4, .05), mDark, EDGE - .02, Y(60.3), 0); mesh(new RoundedBoxGeometry(.17, 16.05, 2.25, 4, .06), mAlu, EDGE - .02, Y(60.3), 0); mesh(new THREE.CylinderGeometry(.5, .5, .2, 24).rotateZ(Math.PI / 2), mDark, EDGE, Y(67.2), 0);

// ---------- 底端：Lightning 與左右各六孔，沒有耳機孔 ----------
{ const B = -BH / 2, dot = (x, r, m = mDark, h = .1) => mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, B, 0);
  mesh(new RoundedBoxGeometry(9.2, .2, 3, 4, .09), mEdge, 0, B, 0); mesh(new RoundedBoxGeometry(8.3, .28, 2.2, 4, .12), mDark, 0, B, 0);
  for (const s of [-1, 1]) { dot(s * 6.75, .8, mSteel, .16); mesh(new THREE.CylinderGeometry(.33, .33, .2, 5), mDark, s * 6.75, B, 0); for (let i = 0; i < 6; i++) dot(s * (12 + i * 2.42), .72); } }

// ---------- 背面玻璃 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
const CX = -EDGE + 11.2, CY = Y(8.6);
mesh(new THREE.CylinderGeometry(5.7, 5.95, 1.1, 72).rotateX(Math.PI / 2), mEdge, CX, CY, ZF + .4, back); mesh(new THREE.TorusGeometry(5.35, .35, 16, 72), mEdge, CX, CY, ZF + .9, back); mesh(new THREE.CircleGeometry(5.1, 64), mLens, CX, CY, ZF + 1, back); mesh(new THREE.TorusGeometry(2.7, .1, 12, 48), mGrey, CX, CY, ZF + 1.01, back);
mesh(new THREE.SphereGeometry(1.7, 32, 16), phys({ color: 0x10204e, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), CX, CY, ZF + .98, back).scale.z = .22; mesh(new THREE.CircleGeometry(.6, 24), mDark, CX + 7.9, CY, ZF + .02, back);
const mLed = new THREE.MeshStandardMaterial({ color: 0xf6e3c4, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LX = CX + 12.4; mesh(new THREE.CircleGeometry(2.1, 40), mGrey, LX, CY, ZF + .02, back); // 四燈閃光燈
mesh(new THREE.CircleGeometry(1.85, 40), mLed, LX, CY, ZF + .03, back); for (const [i, c] of [0xf3c795, 0xfbf3e2, 0xf3c795, 0xfbf3e2].entries()) mesh(new THREE.CircleGeometry(1.5, 16, i * Math.PI / 2 + .12, Math.PI / 2 - .24), phys({ color: c, roughness: .3 }), LX, CY, ZF + .04, back); const glow = makeGlow(back, LX, CY, ZF + 3);
mesh(new THREE.CircleGeometry(6.3, 96), mMark, 0, Y(37), ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(44, 14, 40, (g, C = COLORS.gold) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 4.7px ${SANS}`; g.fillText('iPhone', 22, 3.6); g.font = `500 1.2px ${SANS}`; g.fillText('Fan-made web replica. Not an Apple product.', 22, 9); g.fillText('138.4 x 67.3 x 7.3 mm   148 g', 22, 10.8); });
{ const o = decal(ink, 44, 14, 0); back.add(o); o.position.set(0, Y(103.4), ZF + .02); }

// ---------- 無線充電板（通用造型） ----------
const pad = new THREE.Group(); phone.add(pad); const PR = 47, white = phys({ color: 0xe9eaec, roughness: .42, clearcoat: .3 });
mesh(new THREE.LatheGeometry([[0, 0], [PR - 3, 0], [PR - .8, -.5], [PR, -2], [PR, -5.5], [PR - 1.2, -7.4], [PR - 4, -8], [0, -8]].reverse().map(p => new THREE.Vector2(...p)), 96).rotateX(Math.PI / 2), white, 0, 0, 0, pad);
mesh(new THREE.TorusGeometry(PR - 7, .35, 10, 96), phys({ color: 0xb9bcc1, roughness: .7 }), 0, 0, 0, pad); mesh(new RoundedBoxGeometry(6, 40, 3.4, 4, 1.5), white, 0, -PR - 17, -4.5, pad);
const lamp = mesh(new RoundedBoxGeometry(5, .4, 1.1, 4, .18), new THREE.MeshStandardMaterial({ color: 0x2c4a3d, emissive: 0x4dffab, emissiveIntensity: 0 }), 0, -PR, -2.9, pad); lamp.rotation.z = 0; lamp.position.set(-PR * Math.sin(.75), -PR * Math.cos(.75), -3); lamp.rotation.z = -.75;

start({
  spec: { id: 'iphone8', name: 'iPhone 8', mp: 12, h: TH, skin: 'tank', softBack: true, touchId: true, press: true, qi: true, haptic: true, about: 'iPhone 8 網頁重現\n\n螢幕 4.7 吋 750 x 1334\n相機 1200 萬畫素、光學防手震\n尺寸 138.4 x 67.3 x 7.3 mm\n重量 148 g，支援無線充電\n\n系統「水族箱」為原創設計。\n長按桌面 App 可叫出捷徑，\n按住 Home 鍵解鎖只是模擬，\n不會讀取指紋。\n電量是示範用的假數字。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: SW, h: SH, W: TW, H: TH }, colors: COLORS, half: BH / 2, wide: EDGE, dockGrow: 9, lcd, led: mLed, glow, travel: .2,
  keymap: { Escape: 'back', h: 'home', p: 'power', s: 'mute' },
  moveDock(v) { pad.visible = v > .01; pad.position.set(0, -(1 - v) * 40, -ZF - 1.2 - (1 - v) * 70); pad.scale.setScalar(.4 + .6 * v); lamp.material.emissiveIntensity = v > .95 ? 1.6 + Math.sin(performance.now() * .003) * .8 : 0; },
  paint(C) { mAlu.color.set(C.alu); mEdge.color.set(C.edge); mGlass.color.set(C.glass); mBack.color.set(C.back); mGap.color.set(C.gap); mRing.color.set(C.ring); mBtn.color.set(C.btn); mMark.color.set(C.mark); mSensor.color.set(C.sensor); ink.redraw(C); },
  light() { tab.position.z = vol.v ? .38 : -.38; flag.visible = !vol.v; }, // 開關位置跟著靜音狀態
});
