// iPhone 12 Pro 機身（觸控）。單位：mm，71.5 x 146.7 x 7.4，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, loft, decal, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW } from './touch.js';
import { vol } from './audio.js';

const BW = 71.5, BH = 146.7, TH = 692, Y = mm => BH / 2 - mm, ZF = 3.7, EDGE = BW / 2, R = 11.2, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const COLORS = {
  blue: { label: '太平洋藍', swatch: '#35566b', back: 0x2b4a5e, bump: 0x21404f, steel: 0x7d9db2, gap: 0x24384a, ink: '#16303f', mark: 0x12303f },
  graphite: { label: '石墨色', swatch: '#5b5954', back: 0x53514c, bump: 0x45433f, steel: 0x8f8a82, gap: 0x35332f, ink: '#2a2825', mark: 0x24221f },
  gold: { label: '金色', swatch: '#f3dfc4', back: 0xf0d6b6, bump: 0xe8caa5, steel: 0xe3bb80, gap: 0xc9a574, ink: '#b89468', mark: 0xc9a06c },
  silver: { label: '銀色', swatch: '#e6e8e4', back: 0xe4e6e2, bump: 0xd6d9d6, steel: 0xd3d5d8, gap: 0xa9acaf, ink: '#94989b', mark: 0xa6aaad },
};
const mSteel = phys({ metalness: .8, roughness: .14, clearcoat: .4 }), mGlass = phys({ color: 0, roughness: .05, envMapIntensity: .8 }), mBack = phys({ roughness: .42, metalness: .15 }), mBump = phys({ roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }), mGap = phys({ roughness: .55 }), mMark = phys({ metalness: .35, roughness: .12, clearcoat: 1 });
const mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .04, clearcoat: 1 }), mSensor = phys({ color: 0x120e10, roughness: .25 });

// ---------- 機身：平面不鏽鋼中框夾兩片平面玻璃 ----------
const inset = i => rr(BW - 2 * i, BH - 2 * i, R - i);
loft([[3.42, .34], [3.36, .2], [3.24, .07], [3.1, .01], [3, 0], [-3, 0], [-3.1, .01], [-3.24, .07], [-3.36, .2], [-3.42, .34]].map(([z, i]) => [z, inset(i)]), mSteel);
const PANE = [[3.38, .3], [3.55, .31], [3.65, .35], [ZF, .45]]; loft(PANE.map(([z, i]) => [z, inset(i)]), mGlass); loft(PANE.map(([z, i]) => [-z, inset(i)]), mBack);
for (const s of [-1, 1]) for (const y of [15.2, 131.5]) mesh(new THREE.BoxGeometry(.06, 1.1, 6.3), mGap, s * EDGE, Y(y), 0); // 天線隔斷：兩側四道、上下各一道
mesh(new THREE.BoxGeometry(1.1, .06, 6.3), mGap, 21.2, BH / 2, 0); mesh(new THREE.BoxGeometry(1.1, .06, 6.3), mGap, -20.9, -BH / 2, 0);

// ---------- 正面：瀏海、聽筒、前鏡頭與感測器 ----------
const SW = 64.6, SH = SW * TH / TW, lcd = addScreen(SW, SH, 0, ZF + .02, TH, SW, SH, phone, TW, 3); key(lcd.glass, 'screen');
const NY = Y(5.6), top = ZF + .11; mesh(new THREE.ShapeGeometry(rr(8, 1.3, .65), 16), mGrey, .4, NY, top); mesh(new THREE.ShapeGeometry(rr(7.7, 1, .5), 16), mDark, .4, NY, top + .01);
{ const t = tex(7.7, 1, 64, g => { g.fillStyle = 'rgba(160,164,170,.75)'; for (let i = 0; i < 27; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(.3 + i * .27 + (j % 2) * .13, .25 + j * .25, .075, 0, 7); g.fill(); } }); decal(t, 7.7, 1, top + .02).position.set(.4, NY, top + .02); }
mesh(new THREE.CircleGeometry(1.15, 40), mLens, 7.8, NY, top); mesh(new THREE.CircleGeometry(.5, 32), phys({ color: 0x1a2f6e, roughness: .02, clearcoat: 1, iridescence: 1 }), 7.8, NY, top + .01); for (const [x, r] of [[-13.6, 1.5], [-7.6, 1.5], [13.4, 1.3]]) mesh(new THREE.CircleGeometry(r, 40), mSensor, x, NY, top);

// ---------- 左側：靜音開關、音量鍵、SIM 卡槽；右側：側邊按鈕 ----------
const mute = new THREE.Group(); mute.position.set(-EDGE, Y(26), 0); phone.add(mute);
key(mesh(new RoundedBoxGeometry(.3, 6, 3, 4, .14), mDark, 0, 0, 0, mute), 'mute', mute); const flag = mesh(new THREE.BoxGeometry(.05, 5, .9), phys({ color: 0xe8531f, roughness: .5 }), -.16, 0, .82, mute); key(flag, 'mute', mute); const tab = mesh(new RoundedBoxGeometry(1.1, 5.1, 1.8, 5, .4), mSteel, -.25, 0, .45, mute); key(tab, 'mute', mute);
const bar = (x, y, l, id) => { const b = new THREE.Group(); b.position.set(x, Y(y), 0); phone.add(b); mesh(new RoundedBoxGeometry(.2, l + .4, 3.3, 5, .09), mDark, 0, 0, 0, b); key(mesh(new RoundedBoxGeometry(1.1, l, 2.9, 6, .5), mSteel, 0, 0, 0, b), id, b); };
bar(-EDGE, 39.3, 10.7, 'v+'); bar(-EDGE, 53.3, 10.7, 'v-'); bar(EDGE, 46.5, 17, 'power');
mesh(new RoundedBoxGeometry(.1, 15.4, 3, 4, .04), mDark, -EDGE, Y(91), 0); mesh(new RoundedBoxGeometry(.15, 15.1, 2.7, 4, .06), mSteel, -EDGE, Y(91), 0); mesh(new THREE.CylinderGeometry(.5, .5, .2, 24).rotateZ(Math.PI / 2), mDark, -EDGE, Y(97), 0);

// ---------- 底端：左三孔、Lightning、右五孔 ----------
{ const B = -BH / 2, dot = (x, r, m = mDark, h = .1) => mesh(new THREE.CylinderGeometry(r, r, h, 24), m, x, B, 0);
  mesh(new RoundedBoxGeometry(9.1, .16, 3.1, 4, .07), mGrey, 0, B, 0); mesh(new RoundedBoxGeometry(8.3, .24, 2.3, 4, .1), mDark, 0, B, 0);
  for (const s of [-1, 1]) { dot(s * 6.85, .85, mGrey, .16); mesh(new THREE.CylinderGeometry(.35, .35, .2, 5), mDark, s * 6.85, B, 0); for (let i = 0; i < (s < 0 ? 3 : 5); i++) dot(s * (12.1 + i * 2.42), .76); } }

// ---------- 背面：霧面玻璃、方形鏡頭座 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
const X = mm => -EDGE + mm, ZB = ZF + 1.35; { const p = mesh(ext(rr(28.1, 30.4, 8.2), .7, .65, 8), mBump, X(18.75), Y(19.75), ZF - .02, back); p.castShadow = true; }
for (const [x, y] of [[12, 12.3], [12, 27.3], [25.6, 19.8]]) {
  mesh(new THREE.CylinderGeometry(5.95, 6.15, 1.5, 72).rotateX(Math.PI / 2), mSteel, X(x), Y(y), ZB + .7, back); mesh(new THREE.TorusGeometry(5.6, .36, 16, 72), mSteel, X(x), Y(y), ZB + 1.4, back); mesh(new THREE.CircleGeometry(5.35, 64), mLens, X(x), Y(y), ZB + 1.5, back); mesh(new THREE.TorusGeometry(3.3, .09, 12, 56), mGrey, X(x), Y(y), ZB + 1.51, back);
  mesh(new THREE.SphereGeometry(1.9, 32, 16), phys({ color: 0x14265c, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), X(x), Y(y), ZB + 1.47, back).scale.z = .2;
}
const mLed = new THREE.MeshStandardMaterial({ color: 0xf7ead2, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }), LX = X(25.4), LY = Y(9.1); mesh(new THREE.CylinderGeometry(3.05, 3.05, .3, 48).rotateX(Math.PI / 2), mSteel, LX, LY, ZB, back); mesh(new THREE.CircleGeometry(2.7, 48), mLed, LX, LY, ZB + .17, back);
for (const [i, c] of [0xf5cf9c, 0xfdf6e8, 0xf5cf9c, 0xfdf6e8].entries()) mesh(new THREE.CircleGeometry(.8, 24), phys({ color: c, roughness: .25 }), LX + Math.cos(i * Math.PI / 2 + .78) * 1.2, LY + Math.sin(i * Math.PI / 2 + .78) * 1.2, ZB + .18, back); const glow = makeGlow(back, LX, LY, ZB + 3);
mesh(new THREE.CircleGeometry(3, 48), phys({ color: 0x171214, roughness: .08, clearcoat: 1 }), X(25.4), Y(30.5), ZB + .02, back); mesh(new THREE.CircleGeometry(.45, 20), mDark, X(30), Y(27.2), ZB + .02, back); // 光學雷達、麥克風
mesh(new THREE.CircleGeometry(7.4, 96), mMark, 0, Y(72.7), ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(44, 6, 40, (g, C = COLORS.blue) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 1.25px ${SANS}`; g.fillText('Fan-made web replica. Not an Apple product.', 22, 1.8); g.fillText('146.7 x 71.5 x 7.4 mm   189 g', 22, 3.7); });
{ const o = decal(ink, 44, 6, 0); back.add(o); o.position.set(0, Y(130), ZF + .02); }

// ---------- 磁吸充電器（通用造型） ----------
const puck = new THREE.Group(); back.add(puck); const PR = 27.9, mAl = phys({ color: 0xc9ccd0, metalness: .55, roughness: .36 }), white = phys({ color: 0xeeeff1, roughness: .45 });
mesh(new THREE.CylinderGeometry(PR - .6, PR - .6, .6, 96).rotateX(Math.PI / 2), white, 0, 0, .3, puck); mesh(new THREE.LatheGeometry([[0, 4.9], [PR - 1.1, 4.9], [PR - .35, 4.7], [PR, 4.1], [PR, 1], [PR - .3, .6], [0, .6]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 96).rotateX(Math.PI / 2), mAl, 0, 0, 0, puck);
mesh(new RoundedBoxGeometry(4.6, 7, 3.4, 5, 1.5), white, 0, -PR - 3, 2.7, puck); mesh(new THREE.CylinderGeometry(1.35, 1.35, 75, 20), white, 0, -PR - 43, 2.7, puck);

start({
  spec: { id: 'iphone12pro', name: 'iPhone 12 Pro', mp: 12, h: TH, skin: 'market', softBack: true, inset: true, faceId: true, press: true, qi: true, mag: true, haptic: true, about: 'iPhone 12 Pro 網頁重現\n\n螢幕 6.1 吋 1170 x 2532\n相機 1200 萬畫素三鏡頭、光學雷達\n尺寸 146.7 x 71.5 x 7.4 mm\n重量 189 g\n\n系統「夜市」為原創設計。\n長按桌面 App 可叫出捷徑，\n從螢幕底部上滑回主畫面。\n臉部解鎖只是動畫，\n不會開相機，也不會辨識臉。\n電量是示範用的假數字。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: SW, h: SH, W: TW, H: TH }, colors: COLORS, half: BH / 2, wide: EDGE, dockView: 'back', lcd, led: mLed, glow, travel: .2,
  keymap: { Escape: 'back', h: 'home', p: 'power', s: 'mute' },
  moveDock(v) { puck.visible = v > .01; puck.position.set(0, -(1 - v) * 30, ZF + .05 + (1 - v) * 60); },
  paint(C) { mSteel.color.set(C.steel); mBack.color.set(C.back); mBump.color.set(C.bump); mGap.color.set(C.gap); mMark.color.set(C.mark); ink.redraw(C); },
  light() { tab.position.z = vol.v ? .45 : -.45; flag.visible = !vol.v; }, // 開關位置跟著靜音狀態
});
