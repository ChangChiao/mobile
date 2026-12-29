// iPhone 15 Pro 機身（觸控）。單位：mm，70.6 x 146.6 x 8.3，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, loft, decal, key, addScreen, makeGlow, magPuck, start } from './stage.js';
import { createTouch, TW } from './touch.js';

const BW = 70.6, BH = 146.6, TH = 694, Y = mm => BH / 2 - mm, ZF = 4.15, EDGE = BW / 2, R = 12, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const COLORS = {
  natural: { label: '原色鈦金屬', swatch: '#b7ada0', back: 0x9f968a, bump: 0x8a8177, metal: 0xb3a797, gap: 0x7c7367, ink: '#655d53', mark: 0x6f675c },
  blue: { label: '藍色鈦金屬', swatch: '#474e5f', back: 0x3e4656, bump: 0x2f3747, metal: 0x5a6680, gap: 0x2c3444, ink: '#1f2632', mark: 0x232b39 },
  white: { label: '白色鈦金屬', swatch: '#ebe9e4', back: 0xe3e1dc, bump: 0xd3d1cb, metal: 0xcfcbc3, gap: 0xa8a49c, ink: '#9b978f', mark: 0xb4b0a8 },
  black: { label: '黑色鈦金屬', swatch: '#424244', back: 0x353537, bump: 0x29292b, metal: 0x5f5d5a, gap: 0x2b2a29, ink: '#151516', mark: 0x151517 },
};
const mTi = phys({ metalness: .62, roughness: .36 }), mGlass = phys({ color: 0, roughness: .05, envMapIntensity: .8 }), mBack = phys({ roughness: .5, metalness: .12 }), mBump = phys({ roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }), mGap = phys({ roughness: .55 }), mMark = phys({ metalness: .35, roughness: .14, clearcoat: 1 });
const mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .04, clearcoat: 1 });

// ---------- 機身：圓弧收邊的鈦金屬中框 ----------
const inset = i => rr(BW - 2 * i, BH - 2 * i, R - i);
const HALF = [[3.86, .92], [3.8, .66], [3.62, .38], [3.34, .17], [2.95, .05], [2.4, 0]]; loft([...HALF, ...HALF.map(([z, i]) => [-z, i]).reverse()].map(([z, i]) => [z, inset(i)]), mTi);
const PANE = [[3.82, .86], [3.98, .9], [4.1, 1.02], [ZF, 1.25]]; loft(PANE.map(([z, i]) => [z, inset(i)]), mGlass); loft(PANE.map(([z, i]) => [-z, inset(i)]), mBack);
for (const s of [-1, 1]) for (const y of [15, 130.9]) mesh(new THREE.BoxGeometry(.05, 1, 5.6), mGap, s * EDGE, Y(y), 0); // 天線隔斷
mesh(new THREE.BoxGeometry(1, .05, 5.6), mGap, 20.6, BH / 2, 0); mesh(new THREE.BoxGeometry(1, .05, 5.6), mGap, -20.6, -BH / 2, 0);

// ---------- 正面：窄邊框、動態島裡的前鏡頭、頂緣聽筒 ----------
const SW = 65, SH = SW * TH / TW, lcd = addScreen(SW, SH, 0, ZF + .02, TH, SW, SH, phone, TW, 3, 9); key(lcd.glass, 'screen');
const IY = SH / 2 - 24 * SW / TW, top = ZF + .11; mesh(new THREE.CircleGeometry(1.35, 40), mLens, 7, IY, top); mesh(new THREE.CircleGeometry(.55, 32), phys({ color: 0x1a2f6e, roughness: .02, clearcoat: 1, iridescence: 1 }), 7, IY, top + .01); mesh(new THREE.ShapeGeometry(rr(13, .42, .2), 12), mGrey, 0, Y(1.75), ZF + .02); mesh(new THREE.ShapeGeometry(rr(12.7, .26, .12), 12), mDark, 0, Y(1.75), ZF + .03);

// ---------- 左側：動作按鈕、音量鍵、SIM 卡槽；右側：側邊按鈕 ----------
const bar = (x, y, l, id) => { const b = new THREE.Group(); b.position.set(x, Y(y), 0); phone.add(b); mesh(new RoundedBoxGeometry(.2, l + .4, 3.4, 5, .09), mDark, 0, 0, 0, b); key(mesh(new RoundedBoxGeometry(1, l, 3, 6, .48), mTi, 0, 0, 0, b), id, b); };
bar(-EDGE, 31.2, 5.6, 'action'); bar(-EDGE, 44.8, 10.6, 'v+'); bar(-EDGE, 58.9, 10.6, 'v-'); bar(EDGE, 55.8, 18, 'power');
mesh(new RoundedBoxGeometry(.1, 15.7, 3, 4, .04), mDark, -EDGE, Y(85.8), 0); mesh(new RoundedBoxGeometry(.15, 15.4, 2.7, 4, .06), mTi, -EDGE, Y(85.8), 0); mesh(new THREE.CylinderGeometry(.5, .5, .2, 24).rotateZ(Math.PI / 2), mDark, -EDGE, Y(92), 0);

// ---------- 底端：左三孔、USB-C、右五孔 ----------
{ const B = -BH / 2, dot = (x, r, m = mDark, h = .1) => mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, B, 0);
  mesh(new RoundedBoxGeometry(9.7, .16, 3.4, 6, .07), mGrey, 0, B, 0); { const c = mesh(ext(rr(9, 2.7, 1.35), .24), mDark, 0, B + .12, 0); c.rotation.x = Math.PI / 2; const t = mesh(ext(rr(6.6, .72, .2), .1), mGrey, 0, B - .03, 0); t.rotation.x = Math.PI / 2; }
  for (const s of [-1, 1]) { dot(s * 7.15, .8, mGrey, .16); mesh(new THREE.CylinderGeometry(.33, .33, .2, 5), mDark, s * 7.15, B, 0); for (let i = 0; i < (s < 0 ? 3 : 5); i++) dot(s * (11.7 + i * 2.34), .74); } }

// ---------- 背面：霧面玻璃、加大的鏡頭座 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
const X = mm => -EDGE + mm, ZB = ZF + 1.85; mesh(ext(rr(37.2, 38.2, 10.6), .9, .95, 10), mBump, X(23.5), Y(23.8), ZF - .02, back);
for (const [x, y] of [[14.2, 13.7], [14.2, 32.9], [32.5, 23.3]]) {
  mesh(new THREE.CylinderGeometry(7.7, 7.95, 1.8, 80).rotateX(Math.PI / 2), mTi, X(x), Y(y), ZB + .85, back); mesh(new THREE.TorusGeometry(7.3, .42, 16, 80), mTi, X(x), Y(y), ZB + 1.7, back); mesh(new THREE.CircleGeometry(6.95, 72), mLens, X(x), Y(y), ZB + 1.82, back); mesh(new THREE.TorusGeometry(4.3, .1, 12, 64), mGrey, X(x), Y(y), ZB + 1.83, back);
  mesh(new THREE.SphereGeometry(2.3, 32, 16), phys({ color: 0x14265c, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), X(x), Y(y), ZB + 1.79, back).scale.z = .2;
}
const mLed = new THREE.MeshStandardMaterial({ color: 0xf7f0e2, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LX = X(32.3), LY = Y(10); mesh(new THREE.CylinderGeometry(3.25, 3.25, .3, 48).rotateX(Math.PI / 2), mTi, LX, LY, ZB, back); mesh(new THREE.CircleGeometry(2.9, 48), mLed, LX, LY, ZB + .17, back);
for (let i = 0; i < 9; i++) mesh(new THREE.CircleGeometry(.48, 20), phys({ color: i % 2 ? 0xf5d9ae : 0xfffaf0, roughness: .25 }), LX + (i % 3 - 1) * 1.25, LY + ((i / 3 | 0) - 1) * 1.25, ZB + .18, back); const glow = makeGlow(back, LX, LY, ZB + 3);
mesh(new THREE.CircleGeometry(3.2, 48), phys({ color: 0x171214, roughness: .08, clearcoat: 1 }), X(32.3), Y(37), ZB + .02, back); mesh(new THREE.CircleGeometry(.45, 20), mDark, X(38.2), Y(33.4), ZB + .02, back); // 光學雷達、麥克風
mesh(new THREE.CircleGeometry(7.8, 96), mMark, 0, Y(74.8), ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(44, 6, 40, (g, C = COLORS.natural) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 1.25px ${SANS}`; g.fillText('Fan-made web replica. Not an Apple product.', 22, 1.8); g.fillText('146.6 x 70.6 x 8.3 mm   187 g', 22, 3.7); });
{ const o = decal(ink, 44, 6, 0); back.add(o); o.position.set(0, Y(130), ZF + .02); }

start({
  spec: { id: 'iphone15pro', name: 'iPhone 15 Pro', mp: 48, h: TH, corner: 45, skin: 'station', softBack: true, inset: true, island: true, aod: true, action: true, faceId: true, press: true, qi: true, mag: true, haptic: true, about: 'iPhone 15 Pro 網頁重現\n\n螢幕 6.1 吋 1179 x 2556\n相機 4800 萬畫素三鏡頭、光學雷達\n尺寸 146.6 x 70.6 x 8.3 mm\n重量 187 g，鈦金屬、USB-C\n\n系統「小站」為原創設計。\n按住動作按鈕執行指定功能，\n可在設定裡更換。\n計時和音樂會留在動態島上，\n點一下可以回到 App。\n臉部解鎖只是動畫，\n不會開相機，也不會辨識臉。\n電量是示範用的假數字。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: SW, h: SH, W: TW, H: TH }, colors: COLORS, half: BH / 2, wide: EDGE, dockView: 'back', lcd, led: mLed, glow, travel: .2,
  keymap: { Escape: 'back', h: 'home', p: 'power', a: 'action', s: 'mute' }, moveDock: magPuck(back, ZF),
  paint(C) { mTi.color.set(C.metal); mBack.color.set(C.back); mBump.color.set(C.bump); mGap.color.set(C.gap); mMark.color.set(C.mark); ink.redraw(C); },
  light() {},
});
