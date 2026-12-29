// iPhone 6s 機身（觸控）。單位：mm，67.1 x 138.3 x 7.1，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, loft, decal, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW } from './touch.js';
import { vol } from './audio.js';

const BW = 67.1, BH = 138.3, TH = 568, Y = mm => BH / 2 - mm, ZF = 3.55, EDGE = BW / 2, R = 9.9, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const WHITE = { glass: 0xf3f4f4, btn: 0xf1f1f1, sensor: 0x55585d };
const COLORS = {
  rose: { label: '玫瑰金', swatch: '#e3b5ab', alu: 0xd09c92, edge: 0xe6b9af, gap: 0xf3ebe9, ring: 0xdba79c, ink: '#9a625a', mark: 0xf0cdc5, ...WHITE },
  gray: { label: '太空灰', swatch: '#8a8b90', alu: 0x7b7c81, edge: 0x9a9ba0, gap: 0x55565b, ring: 0x808186, ink: '#3c3d41', mark: 0x3a3b3f, glass: 0x040405, btn: 0x08080a, sensor: 0x17181b },
  silver: { label: '銀色', swatch: '#dfe1e3', alu: 0xc6c8cb, edge: 0xe4e5e8, gap: 0xf2f3f3, ring: 0xc4c6c9, ink: '#85888d', mark: 0xeceef0, ...WHITE },
  gold: { label: '金色', swatch: '#dcc6a4', alu: 0xc8ac86, edge: 0xe2caa5, gap: 0xf4f1ea, ring: 0xcfb084, ink: '#8c7350', mark: 0xf5e6c9, ...WHITE },
};
const mAlu = phys({ metalness: .5, roughness: .46 }), mEdge = phys({ metalness: .6, roughness: .3 }), mGlass = phys({ roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), mGap = phys({ roughness: .5, side: 2 }), mRing = phys({ metalness: .7, roughness: .22 }), mBtn = phys({ roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }), mMark = phys({ metalness: .2, roughness: .22, clearcoat: 1 }), mSensor = phys({ roughness: .3 });
const mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mSteel = phys({ color: 0xc9cbce, metalness: .7, roughness: .3 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .05, clearcoat: 1 });

// ---------- 機身：圓弧側邊的鋁殼與 2.5D 玻璃 ----------
const inset = i => rr(BW - 2 * i, BH - 2 * i, R - i);
const SIDE = [[2.95, .85], [2.7, .5], [2.1, .18], [1.1, 0], [-.2, 0], [-1.2, .16], [-2, .55], [-2.6, 1.1], [-3.05, 1.85], [-3.35, 2.8], [-3.5, 3.9], [-3.55, 5.2]]; // [z, 內縮]
loft(SIDE.map(([z, i]) => [z, inset(i)]), mAlu);
const top = inset(2.2), hole = new THREE.Path(); hole.absarc(0, Y(129.2), 5.55, 0, Math.PI * 2); top.holes.push(hole);
loft([[2.9, inset(.95)], [3.15, inset(1)], [3.35, inset(1.2)], [3.5, inset(1.6)], [ZF, top]], mGlass);

// ---------- 天線條：橫貫背面、包到側邊，並沿上下圓角繞一圈 ----------
const zAt = i => { for (let k = 5; k < SIDE.length; k++) if (SIDE[k][1] >= i) { const [z0, a] = SIDE[k - 1], [z1, b] = SIDE[k]; return z0 + (z1 - z0) * (i - a) / (b - a); } return -3.55; };
const strip = (A, B) => { const P = [], I = []; A.forEach((p, i) => { P.push(...p, ...B[i]); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return mesh(g, mGap); };
for (const [y, s] of [[11.6, 1], [126.7, -1]]) {
  const prof = [...SIDE.map(([z, i]) => [EDGE - i + .015, z - (z < -2 ? .015 : 0)]), ...SIDE.map(([z, i]) => [-(EDGE - i + .015), z - (z < -2 ? .015 : 0)]).reverse()], at = yy => prof.map(([x, z]) => [x, Y(yy), z]); strip(at(y - .85), at(y + .85));
  const loop = i => { const x = EDGE - i, r = R - i, t = BH / 2 - i, z = zAt(i) - .02, o = [[-x, s * Y(11.6), z]]; for (let k = 0; k <= 20; k++) { const a = Math.PI - k / 20 * Math.PI / 2; o.push([-x + r + Math.cos(a) * r, s * (t - r + Math.sin(a) * r), z]); } for (let k = 0; k <= 20; k++) { const a = Math.PI / 2 - k / 20 * Math.PI / 2; o.push([x - r + Math.cos(a) * r, s * (t - r + Math.sin(a) * r), z]); } o.push([x, s * Y(11.6), z]); return o; };
  const L = [1.75, 2.1, 2.5, 2.9, 3.2].map(loop); for (let k = 1; k < L.length; k++) strip(L[k - 1], L[k]);
}

// ---------- 正面 ----------
const SW = 58.5, SH = SW * TH / TW, lcd = addScreen(SW, SH, 0, ZF + .03, TH, SW, SH, phone, TW, 3); key(lcd.glass, 'screen');
mesh(ext(rr(11, 1.6, .8), .02, .05), mGrey, 0, Y(9), ZF - .03); mesh(new THREE.ShapeGeometry(rr(10.4, 1.05, .52), 16), mDark, 0, Y(9), ZF + .05);
{ const t = tex(10.4, 1.05, 64, g => { g.fillStyle = 'rgba(150,154,160,.7)'; for (let i = 0; i < 33; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(.45 + i * .29 + (j % 2) * .14, .37 + j * .3, .085, 0, 7); g.fill(); } }); decal(t, 10.4, 1.05, ZF + .06).position.y = Y(9); }
mesh(new THREE.CircleGeometry(1.2, 40), mGrey, -10.7, Y(9), ZF + .02); mesh(new THREE.CircleGeometry(1.05, 40), mLens, -10.7, Y(9), ZF + .03); mesh(new THREE.CircleGeometry(.45, 32), phys({ color: 0x14204a, roughness: .02, clearcoat: 1, iridescence: 1 }), -10.7, Y(9), ZF + .04); mesh(new THREE.CircleGeometry(.75, 32), mSensor, 0, Y(4.6), ZF + .02);
const home = new THREE.Group(); home.position.set(0, Y(129.2), 0); phone.add(home);
key(mesh(new THREE.CircleGeometry(5, 64), mBtn, 0, 0, ZF - .1, home), 'home', home); mesh(new THREE.TorusGeometry(5.17, .26, 12, 72), mRing, 0, Y(129.2), ZF - .08); mesh(new THREE.CircleGeometry(5.55, 48), mDark, 0, Y(129.2), ZF - .5);

// ---------- 左側：靜音開關、長條音量鍵；右側：電源鍵、SIM 卡槽 ----------
const mute = new THREE.Group(); mute.position.set(-EDGE, Y(18.9), .3); phone.add(mute);
key(mesh(new RoundedBoxGeometry(.3, 6.4, 2.5, 4, .14), mDark, 0, 0, 0, mute), 'mute', mute); const flag = mesh(new THREE.BoxGeometry(.05, 5.3, .8), phys({ color: 0xe8531f, roughness: .5 }), -.16, 0, .68, mute); key(flag, 'mute', mute); const tab = mesh(new RoundedBoxGeometry(1.1, 5.5, 1.45, 5, .38), mEdge, -.28, 0, .38, mute); key(tab, 'mute', mute);
const pill = (x, y, id) => { const b = new THREE.Group(); b.position.set(x, Y(y), .3); phone.add(b); mesh(new RoundedBoxGeometry(.24, 11.2, 2.5, 5, .11), mDark, 0, 0, 0, b); key(mesh(new RoundedBoxGeometry(1.3, 10.9, 2.2, 6, .6), mEdge, 0, 0, 0, b), id, b); };
pill(-EDGE, 33.4, 'v+'); pill(-EDGE, 46.6, 'v-'); pill(EDGE, 33.3, 'power');
mesh(new RoundedBoxGeometry(.12, 16.3, 2.5, 4, .05), mDark, EDGE - .02, Y(60.3), .3); mesh(new RoundedBoxGeometry(.17, 16.05, 2.25, 4, .06), mAlu, EDGE - .02, Y(60.3), .3); mesh(new THREE.CylinderGeometry(.5, .5, .2, 24).rotateZ(Math.PI / 2), mDark, EDGE, Y(67.2), .3);

// ---------- 底端：耳機孔、麥克風、Lightning、單排喇叭孔 ----------
{ const B = -BH / 2, hz = .3, dot = (x, r, m = mDark, h = .1) => mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, B, hz);
  dot(-21.4, 2.15, mEdge, .14); dot(-21.4, 1.8, mDark, .2); dot(-16.5, .75);
  mesh(new RoundedBoxGeometry(9.2, .2, 3, 4, .09), mEdge, 0, B, hz); mesh(new RoundedBoxGeometry(8.3, .28, 2.2, 4, .12), mDark, 0, B, hz);
  for (const s of [-1, 1]) { dot(s * 6.75, .75, mSteel, .16); mesh(new THREE.CylinderGeometry(.33, .33, .2, 5), mDark, s * 6.75, B, hz); } for (let i = 0; i < 6; i++) dot(12.4 + i * 2.38, .78); }

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
const CX = -EDGE + 13.2, CY = Y(6.9);
mesh(new THREE.CylinderGeometry(3.65, 3.75, .8, 64).rotateX(Math.PI / 2), mEdge, CX, CY, ZF + .35, back); mesh(new THREE.TorusGeometry(3.45, .2, 16, 64), mEdge, CX, CY, ZF + .72, back); mesh(new THREE.CircleGeometry(3.35, 48), mLens, CX, CY, ZF + .77, back); mesh(new THREE.TorusGeometry(1.8, .1, 12, 48), mGrey, CX, CY, ZF + .78, back);
mesh(new THREE.SphereGeometry(1.25, 32, 16), phys({ color: 0x10204e, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), CX, CY, ZF + .76, back).scale.z = .22; mesh(new THREE.CircleGeometry(.6, 24), mDark, CX + 5.8, CY, ZF + .02, back);
const mLed = new THREE.MeshStandardMaterial({ color: 0xf1efd8, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LX = CX + 10.1; mesh(new THREE.CircleGeometry(2.05, 40), mGrey, LX, CY, ZF + .02, back); // 雙色溫閃光燈：上半白、下半琥珀
mesh(new THREE.CircleGeometry(1.8, 32, 0, Math.PI), mLed, LX, CY, ZF + .03, back); mesh(new THREE.CircleGeometry(1.8, 32, Math.PI, Math.PI), phys({ color: 0xe0a54e, roughness: .3 }), LX, CY, ZF + .03, back); const glow = makeGlow(back, LX, CY, ZF + 3);
mesh(new THREE.CircleGeometry(6.2, 96), mMark, 0, Y(38.4), ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(44, 20, 40, (g, C = COLORS.rose) => { g.fillStyle = g.strokeStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 4.6px ${SANS}`; g.fillText('iPhone', 22, 3.6); g.lineWidth = .22; g.beginPath(); g.roundRect(20.3, 7.1, 3.4, 3.4, .8); g.stroke(); g.font = `500 2.2px ${SANS}`; g.fillText('S', 22, 8.95); g.font = `500 1.2px ${SANS}`; g.fillText('Fan-made web replica. Not an Apple product.', 22, 14.4); g.fillText('138.3 x 67.1 x 7.1 mm   143 g', 22, 16.2); });
{ const o = decal(ink, 44, 20, 0); back.add(o); o.position.set(0, Y(107.5), ZF + .02); }

start({
  spec: { id: 'iphone6s', name: 'iPhone 6s', mp: 12, h: TH, skin: 'garden', softBack: true, touchId: true, press: true, about: 'iPhone 6s 網頁重現\n\n螢幕 4.7 吋 750 x 1334\n相機 1200 萬畫素、雙色溫閃光燈\n尺寸 138.3 x 67.1 x 7.1 mm\n重量 143 g\n\n系統「溫室」為原創設計。\n長按桌面 App 可叫出捷徑，\n模擬重壓螢幕的操作。\n按住 Home 鍵解鎖只是模擬，\n不會讀取指紋。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: SW, h: SH, W: TW, H: TH }, colors: COLORS, half: BH / 2, wide: EDGE, lcd, led: mLed, glow, travel: .2,
  keymap: { Escape: 'back', h: 'home', p: 'power', s: 'mute' },
  paint(C) { mAlu.color.set(C.alu); mEdge.color.set(C.edge); mGlass.color.set(C.glass); mGap.color.set(C.gap); mRing.color.set(C.ring); mBtn.color.set(C.btn); mMark.color.set(C.mark); mSensor.color.set(C.sensor); ink.redraw(C); },
  light() { tab.position.z = vol.v ? .38 : -.38; flag.visible = !vol.v; }, // 開關位置跟著靜音狀態
});
