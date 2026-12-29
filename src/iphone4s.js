// iPhone 4S 機身（觸控）。單位：mm，58.6 x 115.2 x 9.3，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, decal, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW, TH } from './touch.js';
import { vol } from './audio.js';

const BW = 58.6, BH = 115.2, Y = mm => BH / 2 - mm, ZF = 4.65, EDGE = BW / 2, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const COLORS = {
  black: { label: '黑色', swatch: '#0d0e10', glass: 0x040405, rim: 0x0a0a0b, icon: '#a9adb3', dish: ['#1d1f22', '#08080a'], ink: '#a4a8ad', sensor: 'rgba(30,30,40,.5)' },
  white: { label: '白色', swatch: '#f4f5f5', glass: 0xf1f2f2, rim: 0xd9dbdc, icon: '#a3a7ab', dish: ['#dfe1e2', '#fbfbfb'], ink: '#9a9ea3', sensor: '#6d7176' },
};
const mGlass = phys({ roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), mRim = phys({ roughness: .4 });
const mSteel = phys({ color: 0xc6c8cb, metalness: .72, roughness: .36 }), mChrome = phys({ color: 0xe2e3e6, metalness: .6, roughness: .24, clearcoat: .6 }), mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .05, clearcoat: 1 });

// ---------- 機身：不鏽鋼中框夾兩片玻璃 ----------
mesh(ext(rr(BW, BH, 8.8), 5.5, .2, 4), mSteel, 0, 0, -2.75);
for (const s of [-1, 1]) mesh(ext(rr(BW - 1.1, BH - 1.1, 8.3), .3), mRim, 0, 0, s > 0 ? 2.9 : -3.2);
const slab = rr(BW - 1.6, BH - 1.6, 8); const hole = new THREE.Path(); hole.absarc(0, Y(104.4), 5.35, 0, Math.PI * 2); slab.holes.push(hole);
mesh(ext(slab, 1.05, .22, 6), mGlass, 0, 0, ZF - 1.27); mesh(ext(rr(BW - 1.6, BH - 1.6, 8), 1.05, .22, 6), mGlass, 0, 0, -ZF + .22);
// 四道天線斷點
for (const s of [-1, 1]) for (const y of [8.9, 100.9]) mesh(new THREE.BoxGeometry(.3, .55, 5.92), mDark, s * (EDGE - .13), Y(y), 0);

// ---------- 正面 ----------
const lcd = addScreen(49.3, 73.95, Y(57.4), ZF + .03, TH, 49.3, 73.95, phone, TW, 3); key(lcd.glass, 'screen');
mesh(ext(rr(10.4, 1.7, .85), .02, .05), mGrey, 0, Y(10.3), ZF - .03); mesh(new THREE.ShapeGeometry(rr(9.8, 1.15, .57), 16), mDark, 0, Y(10.3), ZF + .05);
{ const t = tex(9.8, 1.15, 64, g => { g.fillStyle = 'rgba(150,154,160,.75)'; for (let i = 0; i < 31; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(.42 + i * .29 + (j % 2) * .14, .3 + j * .28, .085, 0, 7); g.fill(); } }); decal(t, 9.8, 1.15, ZF + .06).position.y = Y(10.3); }
mesh(new THREE.CircleGeometry(1.25, 40), mGrey, -10, Y(10.3), ZF + .02); mesh(new THREE.CircleGeometry(1.1, 40), mLens, -10, Y(10.3), ZF + .03); mesh(new THREE.CircleGeometry(.5, 32), phys({ color: 0x14204a, roughness: .02, clearcoat: 1, iridescence: 1 }), -10, Y(10.3), ZF + .04);
const face = tex(BW, BH, 24, (g, C = COLORS.black) => { g.fillStyle = C.sensor; g.beginPath(); g.roundRect(BW / 2 - 2.9, 4.6, 5.8, 1.15, .57); g.fill(); }); decal(face, BW, BH, ZF + .02);
// Home 鍵：微凹圓盤，沉在玻璃開孔裡
const home = new THREE.Group(); home.position.set(0, Y(104.4), 0); phone.add(home);
const dish = tex(64, 64, 4, (g, C = COLORS.black) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, C.dish[0]); q.addColorStop(1, C.dish[1]); g.fillStyle = q; g.fillRect(0, 0, 64, 64); g.strokeStyle = C.icon; g.lineWidth = 1.9; g.beginPath(); g.roundRect(22, 22, 20, 20, 5.2); g.stroke(); });
key(mesh(new THREE.CircleGeometry(5.22, 64), phys({ map: dish, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 }), 0, 0, ZF - .12, home), 'home', home); mesh(new THREE.CircleGeometry(5.5, 48), mDark, 0, Y(104.4), ZF - .95);

// ---------- 左側：靜音開關與兩顆圓形音量鍵；右側：SIM 卡槽 ----------
const mute = new THREE.Group(); mute.position.set(-EDGE, Y(15.7), 0); phone.add(mute); const mOrange = phys({ color: 0xe8531f, roughness: .5 });
key(mesh(new RoundedBoxGeometry(.3, 6.8, 3, 4, .14), mDark, -.0, 0, 0, mute), 'mute', mute); const flag = mesh(new THREE.BoxGeometry(.05, 5.6, .9), mOrange, -.16, 0, .85, mute); key(flag, 'mute', mute);
const tab = mesh(new RoundedBoxGeometry(1.2, 5.8, 1.7, 5, .4), mChrome, -.3, 0, .45, mute); key(tab, 'mute', mute);
for (const [id, y] of [['v+', 25.4], ['v-', 35.8]]) {
  const b = new THREE.Group(); b.position.set(-EDGE, Y(y), 0); phone.add(b); key(mesh(new THREE.CylinderGeometry(2.25, 2.35, 1.3, 48).rotateZ(Math.PI / 2), mChrome, -.1, 0, 0, b), id, b); mesh(new THREE.TorusGeometry(2.45, .1, 8, 48).rotateY(Math.PI / 2), mDark, -.0, 0, 0, b);
  mesh(new THREE.BoxGeometry(.06, .22, 2), mDark, -.75, 0, 0, b); if (id === 'v+') mesh(new THREE.BoxGeometry(.06, 2, .22), mDark, -.75, 0, 0, b);
}
mesh(new RoundedBoxGeometry(.12, 15.6, 2.7, 4, .05), mDark, EDGE - .02, Y(57.6), 0); mesh(new RoundedBoxGeometry(.16, 15.3, 2.4, 4, .06), mSteel, EDGE - .02, Y(57.6), 0); mesh(new THREE.CylinderGeometry(.5, .5, .2, 24).rotateZ(Math.PI / 2), mDark, EDGE, Y(63.6), 0);

// ---------- 頂端與底端 ----------
key(mesh(new RoundedBoxGeometry(9.6, 1.5, 2.6, 5, .6), mChrome, 14.8, BH / 2 + .1, 0), 'power');
mesh(new THREE.TorusGeometry(2.1, .22, 12, 40).rotateX(Math.PI / 2), mDark, -18.6, BH / 2, 0); mesh(new THREE.CylinderGeometry(1.95, 1.95, .1, 40), mDark, -18.6, BH / 2, 0); mesh(new THREE.CylinderGeometry(.45, .45, .1, 20), mDark, -13.4, BH / 2, 0);
mesh(new RoundedBoxGeometry(22.6, .3, 3.3, 4, .14), mGrey, 0, -BH / 2, 0); mesh(new RoundedBoxGeometry(21.8, .34, 2.5, 4, .14), mDark, 0, -BH / 2, 0); mesh(new THREE.BoxGeometry(17.4, .36, .7), mGrey, 0, -BH / 2, 0);
for (const s of [-1, 1]) { mesh(new RoundedBoxGeometry(6, .2, 2.1, 4, .09), mDark, s * 17.6, -BH / 2, 0); for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(.18, .24, 1.9), mGrey, s * 17.6 - 2.4 + i * .6, -BH / 2, 0); mesh(new THREE.CylinderGeometry(.75, .75, .16, 24), mGrey, s * 13, -BH / 2, 0); mesh(new THREE.CylinderGeometry(.35, .35, .2, 5), mDark, s * 13, -BH / 2, 0); }

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
const CX = -EDGE + 8.2, CY = Y(8.9);
mesh(new THREE.CylinderGeometry(3.25, 3.35, .3, 64).rotateX(Math.PI / 2), mGrey, CX, CY, ZF, back); mesh(new THREE.TorusGeometry(3.05, .2, 16, 64), mChrome, CX, CY, ZF + .14, back); mesh(new THREE.CircleGeometry(2.95, 48), mLens, CX, CY, ZF + .17, back); mesh(new THREE.TorusGeometry(1.75, .12, 12, 48), mGrey, CX, CY, ZF + .18, back);
mesh(new THREE.SphereGeometry(1.2, 32, 16), phys({ color: 0x10204e, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), CX, CY, ZF + .16, back).scale.z = .22;
const mLed = new THREE.MeshStandardMaterial({ color: 0xe9e2b0, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LX = CX + 6.2; mesh(new THREE.TorusGeometry(1.25, .16, 12, 40), mGrey, LX, CY, ZF + .03, back); mesh(new THREE.SphereGeometry(1.2, 24, 12), mLed, LX, CY, ZF, back).scale.z = .15; const glow = makeGlow(back, LX, CY, ZF + 3);
mesh(new THREE.CircleGeometry(5.6, 96), phys({ color: 0xdfe1e4, metalness: .5, roughness: .24, clearcoat: 1 }), 0, Y(28.6), ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(40, 16, 40, (g, C = COLORS.black) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 4.5px ${SANS}`; g.fillText('iPhone', 20, 3.6); g.globalAlpha = .7; g.font = `400 1.15px ${SANS}`; g.fillText('Fan-made web replica. Not an Apple product.', 20, 9); g.fillText('115.2 x 58.6 x 9.3 mm   140 g', 20, 10.8); });
{ const o = decal(ink, 40, 16, 0); back.add(o); o.position.set(0, Y(88), ZF + .02); }

start({
  spec: { id: 'iphone4s', name: 'iPhone 4S', mp: 8, skin: 'paper', softBack: true, about: 'iPhone 4S 網頁重現\n\n螢幕 3.5 吋 640 x 960\n相機 800 萬畫素、自動對焦\n尺寸 115.2 x 58.6 x 9.3 mm\n重量 140 g\n\n系統「摺紙日和」為原創設計。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: 49.3, h: 73.95, W: TW, H: TH }, colors: COLORS, half: BH / 2, lcd, led: mLed, glow, travel: .2,
  keymap: { Escape: 'back', h: 'home', p: 'power', s: 'mute' },
  paint(C) { mGlass.color.set(C.glass); mRim.color.set(C.rim); face.redraw(C); dish.redraw(C); ink.redraw(C); },
  light() { tab.position.z = vol.v ? .45 : -.45; flag.visible = !vol.v; }, // 開關位置跟著靜音狀態
});
