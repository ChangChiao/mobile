// iPhone 5s 機身（觸控）。單位：mm，58.6 x 123.8 x 7.6，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, decal, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW } from './touch.js';
import { vol } from './audio.js';

const BW = 58.6, BH = 123.8, TH = 568, Y = mm => BH / 2 - mm, ZF = 3.8, EDGE = BW / 2, R = 8.9, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const COLORS = {
  gray: { label: '太空灰', swatch: '#6b6c71', alu: 0x64656a, edge: 0x8f9096, glass: 0x040405, gap: 0x0a0a0b, ring: 0x77787d, btn: 0x08080a, ink: '#2b2c30', mark: 0x2a2b2f },
  silver: { label: '銀色', swatch: '#dfe1e3', alu: 0xc9cbce, edge: 0xf0f1f3, glass: 0xf2f3f3, gap: 0xf4f4f4, ring: 0xc4c6c9, btn: 0xf0f0f0, ink: '#85888d', mark: 0xeceef0 },
  gold: { label: '金色', swatch: '#d8c2a0', alu: 0xc9ad88, edge: 0xecd5b2, glass: 0xf2f3f3, gap: 0xf4f4f4, ring: 0xcfb084, btn: 0xf0f0f0, ink: '#f4e8d4', mark: 0xfff1d6 },
};
const mAlu = phys({ metalness: .5, roughness: .5 }), mEdge = phys({ metalness: .75, roughness: .2 }), mGlass = phys({ roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), mGap = phys({ roughness: .45 }), mRing = phys({ metalness: .7, roughness: .22 }), mBtn = phys({ roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }), mMark = phys({ metalness: .2, roughness: .22, clearcoat: 1 });
const mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mSteel = phys({ color: 0xc9cbce, metalness: .7, roughness: .3 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .05, clearcoat: 1 });

// ---------- 機身：一體鋁殼、前後亮面倒角 ----------
mesh(ext(rr(BW, BH, R), 6.6), mAlu, 0, 0, -3.45);
mesh(ext(rr(BW, BH, R), .02, .38, 1), mEdge, 0, 0, 3.12); mesh(ext(rr(BW, BH, R), .02, .33, 1), mEdge, 0, 0, -3.46);
const slab = rr(BW - 1.7, BH - 1.7, R - .8), hole = new THREE.Path(); hole.absarc(0, Y(114.7), 5.5, 0, Math.PI * 2); slab.holes.push(hole);
mesh(ext(slab, .5, .16, 5), mGlass, 0, 0, ZF - .66);

// ---------- 正面 ----------
const SW = 49.9, SH = SW * 568 / 320, lcd = addScreen(SW, SH, 0, ZF + .03, TH, SW, SH, phone, TW, 3); key(lcd.glass, 'screen');
mesh(ext(rr(10.2, 1.8, .9), .02, .05), mGrey, 0, Y(9.9), ZF - .03); mesh(new THREE.ShapeGeometry(rr(9.6, 1.25, .62), 16), mDark, 0, Y(9.9), ZF + .05);
{ const t = tex(9.6, 1.25, 64, g => { g.fillStyle = 'rgba(150,154,160,.75)'; for (let i = 0; i < 30; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(.45 + i * .29 + (j % 2) * .14, .33 + j * .29, .085, 0, 7); g.fill(); } }); decal(t, 9.6, 1.25, ZF + .06).position.y = Y(9.9); }
mesh(new THREE.CircleGeometry(1.15, 40), mGrey, 0, Y(5.3), ZF + .02); mesh(new THREE.CircleGeometry(1, 40), mLens, 0, Y(5.3), ZF + .03); mesh(new THREE.CircleGeometry(.45, 32), phys({ color: 0x14204a, roughness: .02, clearcoat: 1, iridescence: 1 }), 0, Y(5.3), ZF + .04);
// Home 鍵：平面鏡面加金屬環，沒有方框圖案
const home = new THREE.Group(); home.position.set(0, Y(114.7), 0); phone.add(home);
key(mesh(new THREE.CircleGeometry(4.95, 64), mBtn, 0, 0, ZF - .1, home), 'home', home); mesh(new THREE.TorusGeometry(5.12, .26, 12, 72), mRing, 0, Y(114.7), ZF - .08); mesh(new THREE.CircleGeometry(5.5, 48), mDark, 0, Y(114.7), ZF - .55);

// ---------- 天線斷點、左側按鍵、右側 SIM 卡槽 ----------
for (const s of [-1, 1]) for (const y of [11.2, 113.3]) mesh(new THREE.BoxGeometry(.3, .75, 6.5), mGap, s * (EDGE - .13), Y(y), -.15);
const mute = new THREE.Group(); mute.position.set(-EDGE, Y(19.6), 0); phone.add(mute);
key(mesh(new RoundedBoxGeometry(.3, 6, 2.6, 4, .14), mDark, 0, 0, 0, mute), 'mute', mute); const flag = mesh(new THREE.BoxGeometry(.05, 4.9, .8), phys({ color: 0xe8531f, roughness: .5 }), -.16, 0, .72, mute); key(flag, 'mute', mute); const tab = mesh(new RoundedBoxGeometry(1.1, 5.1, 1.5, 5, .38), mEdge, -.28, 0, .4, mute); key(tab, 'mute', mute);
for (const [id, y] of [['v+', 30.6], ['v-', 41]]) {
  const b = new THREE.Group(); b.position.set(-EDGE, Y(y), 0); phone.add(b); key(mesh(new THREE.CylinderGeometry(2.2, 2.3, 1.2, 48).rotateZ(Math.PI / 2), mEdge, -.1, 0, 0, b), id, b); mesh(new THREE.TorusGeometry(2.4, .09, 8, 48).rotateY(Math.PI / 2), mDark, 0, 0, 0, b);
  mesh(new THREE.BoxGeometry(.06, .2, 1.8), mDark, -.7, 0, 0, b); if (id === 'v+') mesh(new THREE.BoxGeometry(.06, 1.8, .2), mDark, -.7, 0, 0, b);
}
mesh(new RoundedBoxGeometry(.12, 16.3, 2.7, 4, .05), mDark, EDGE - .02, Y(61), -.1); mesh(new RoundedBoxGeometry(.17, 16.05, 2.45, 4, .06), mAlu, EDGE - .02, Y(61), -.1); mesh(new THREE.CylinderGeometry(.5, .5, .2, 24).rotateZ(Math.PI / 2), mDark, EDGE, Y(67.4), -.1);

// ---------- 頂端與底端 ----------
key(mesh(new RoundedBoxGeometry(9.6, 1.4, 2.4, 5, .6), mEdge, 14.8, BH / 2 + .1, -.1), 'power');
{ const B = -BH / 2, hz = -.15, dot = (x, z, r, m = mDark, h = .1) => mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, B, z + hz);
  dot(-19.6, 0, 2.25, mEdge, .14); dot(-19.6, 0, 1.85, mDark, .2); // 耳機孔移到底端左側
  mesh(new RoundedBoxGeometry(9.4, .2, 3.2, 4, .09), mEdge, 0, B, hz); mesh(new RoundedBoxGeometry(8.4, .28, 2.3, 4, .12), mDark, 0, B, hz);
  for (const s of [-1, 1]) { dot(s * 6.9, 0, .8, mSteel, .16); mesh(new THREE.CylinderGeometry(.35, .35, .2, 5), mDark, s * 6.9, B, hz); }
  for (const z of [-.75, .75]) { for (let i = 0; i < 6; i++) dot(-15.4 + i * 1.35, z, .42); for (let i = 0; i < 8; i++) dot(9.4 + i * 1.35, z, .42); } }

// ---------- 背面：鋁殼、上下兩段玻璃 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
mesh(new THREE.ShapeGeometry(rr(BW - .7, BH - .7, R - .35), 32), mAlu, 0, 0, ZF - .005, back);
const cap = (h, up) => { const x = (BW - 1.5) / 2, r = R - .75, q = new THREE.Shape(); q.moveTo(-x, 0); q.lineTo(x, 0); q.lineTo(x, h - r); q.absarc(x - r, h - r, r, 0, Math.PI / 2); q.lineTo(-x + r, h); q.absarc(-x + r, h - r, r, Math.PI / 2, Math.PI); q.lineTo(-x, 0); const g = new THREE.ShapeGeometry(q, 32); if (!up) g.rotateZ(Math.PI); return g; };
mesh(cap(10.5, true), mGlass, 0, Y(11.2), ZF + .015, back); mesh(cap(9.8, false), mGlass, 0, Y(113.3), ZF + .015, back);
const CX = -EDGE + 8.6, CY = Y(7);
mesh(new THREE.CylinderGeometry(3, 3.1, .2, 64).rotateX(Math.PI / 2), mGrey, CX, CY, ZF + .02, back); mesh(new THREE.TorusGeometry(2.85, .16, 16, 64), mEdge, CX, CY, ZF + .1, back); mesh(new THREE.CircleGeometry(2.76, 48), mLens, CX, CY, ZF + .13, back); mesh(new THREE.TorusGeometry(1.6, .1, 12, 48), mGrey, CX, CY, ZF + .14, back);
mesh(new THREE.SphereGeometry(1.15, 32, 16), phys({ color: 0x10204e, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), CX, CY, ZF + .12, back).scale.z = .22; mesh(new THREE.CircleGeometry(.45, 24), mDark, CX + 5.6, CY, ZF + .03, back);
// 雙色溫閃光燈：上白下琥珀
const mLed = new THREE.MeshStandardMaterial({ color: 0xf1efd8, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LX = CX + 9; mesh(new THREE.ShapeGeometry(rr(2.7, 5, 1.35), 24), mGrey, LX, CY, ZF + .03, back); mesh(new THREE.CircleGeometry(1.05, 32), mLed, LX, CY + 1.15, ZF + .04, back); mesh(new THREE.CircleGeometry(1.05, 32), phys({ color: 0xe0a54e, roughness: .3 }), LX, CY - 1.15, ZF + .04, back); const glow = makeGlow(back, LX, CY, ZF + 3);
mesh(new THREE.CircleGeometry(5.6, 96), mMark, 0, Y(32), ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(40, 16, 40, (g, C = COLORS.gray) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 4.4px ${SANS}`; g.fillText('iPhone', 20, 3.6); g.font = `500 1.15px ${SANS}`; g.fillText('Fan-made web replica. Not an Apple product.', 20, 9); g.fillText('123.8 x 58.6 x 7.6 mm   112 g', 20, 10.8); });
{ const o = decal(ink, 40, 16, 0); back.add(o); o.position.set(0, Y(91), ZF + .02); }

start({
  spec: { id: 'iphone5s', name: 'iPhone 5s', mp: 8, h: TH, skin: 'rain', softBack: true, touchId: true, about: 'iPhone 5s 網頁重現\n\n螢幕 4.0 吋 640 x 1136\n相機 800 萬畫素、雙色溫閃光燈\n尺寸 123.8 x 58.6 x 7.6 mm\n重量 112 g\n\n系統「雨窗」為原創設計。\n按住 Home 鍵解鎖只是模擬，\n不會讀取指紋。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: SW, h: SH, W: TW, H: TH }, colors: COLORS, half: BH / 2, lcd, led: mLed, glow, travel: .2,
  keymap: { Escape: 'back', h: 'home', p: 'power', s: 'mute' },
  paint(C) { mAlu.color.set(C.alu); mEdge.color.set(C.edge); mGlass.color.set(C.glass); mGap.color.set(C.gap); mRing.color.set(C.ring); mBtn.color.set(C.btn); mMark.color.set(C.mark); ink.redraw(C); },
  light() { tab.position.z = vol.v ? .4 : -.4; flag.visible = !vol.v; }, // 開關位置跟著靜音狀態
});
