// HTC Wildfire S 機身（觸控）。單位：mm，59.4 x 101.3 x 12.4，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, decal, key, addScreen, makeGlow, start } from './stage.js';
import { createTouch, TW, TH } from './touch.js';

const BW = 59.4, BH = 101.3, Y = mm => BH / 2 - mm, ZF = 6.2, SANS = '"Avenir Next","Century Gothic","Segoe UI",sans-serif';
const COLORS = {
  black: { label: '黑色', swatch: '#1d1f21', frame: 0x222527, back: 0x101113, plate: 0x17181b, metal: .55 }, silver: { label: '銀色', swatch: '#c9cccf', frame: 0xbabdc1, back: 0xc4c5c8, plate: 0xd2d3d6, metal: .7 },
  lilac: { label: '紫丁香', swatch: '#8d7ba3', frame: 0x85729c, back: 0x43344f, plate: 0x8a7a9c, metal: .6 }, brown: { label: '棕色', swatch: '#5d4f48', frame: 0x54484a, back: 0x3a2d25, plate: 0x5b4a40, metal: .6 },
};
const mFrame = phys({ roughness: .36, clearcoat: .35, clearcoatRoughness: .3 }), mBack = phys({ roughness: .55, clearcoat: .12, clearcoatRoughness: .6 }), mPlate = phys({ roughness: .45, clearcoat: .3, clearcoatRoughness: .4 });
const mGlass = phys({ color: 0x030304, roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), mChrome = phys({ color: 0xd4d5d8, metalness: 1, roughness: .14 }), mDark = phys({ color: 0x050506, roughness: .45 }), mGrille = phys({ color: 0x9a9da2, metalness: .9, roughness: .35 });
const R = 11;

// ---------- 機身：前框弧面、背蓋大圓弧 ----------
mesh(ext(rr(BW, BH, R), .1, 2.9, 14), mFrame, 0, 0, ZF - 3);
mesh(ext(rr(BW, BH, R), 2.6, .5, 5), mFrame, 0, 0, .4);
mesh(ext(rr(BW - .5, BH - .5, R - .2), .1, 5.2, 20), mBack, 0, 0, -.95);
mesh(ext(rr(BW - .5, BH - .5, R - .2), .8, .2), mBack, 0, 0, -.7);

// ---------- 正面玻璃 ----------
const GY = Y(4.9 + 83.2 / 2);
mesh(ext(rr(54.4, 83.8, 6.4), .1, .12), mChrome, 0, GY, ZF - .12); mesh(ext(rr(53.8, 83.2, 6.1), .16, .14, 5), mGlass, 0, GY, ZF - .02);
const lcd = addScreen(45, 67.5, Y(47), ZF + .3, TH, 45, 67.5, phone, TW, 2.6); key(lcd.glass, 'screen');
// 聽筒：兩格金屬網罩
mesh(ext(rr(29, 2.7, 1.3), .2, .2), mChrome, 0, Y(2.75), ZF - .25); for (const s of [-1, 1]) mesh(ext(rr(13.6, 1.7, .8), .1), mGrille, s * 7, Y(2.75), ZF + .12);
{ const t = tex(29, 2, 48, g => { g.fillStyle = 'rgba(12,13,15,.9)'; for (const s of [0, 1]) for (let i = 0; i < 30; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(.95 + s * 14 + i * .44 + (j % 2) * .22, .56 + j * .44, .15, 0, 7); g.fill(); } }); const o = decal(t, 29, 2, ZF + .24); o.position.y = Y(2.75); }
// 字樣與觸控鍵
const wordmark = (g, x, y, s) => { g.font = `500 ${s}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = s * .06 + 'px'; g.fillText('htc', x, y); };
decal(tex(BW, BH, 28, g => { g.fillStyle = '#c4c8cd'; wordmark(g, BW / 2, 9.2, 4.1); for (const [x, r] of [[41, .55], [43.4, .55]]) { g.fillStyle = 'rgba(40,36,70,.9)'; g.beginPath(); g.arc(x, 8.2, r, 0, 7); g.fill(); } }), BW, BH, ZF + .31);
const legM = decal(tex(BW, BH, 32, g => {
  g.strokeStyle = '#fff'; g.lineWidth = .32; g.lineCap = g.lineJoin = 'round'; const y = 84.6, M = BW / 2;
  g.beginPath(); g.moveTo(M - 19.9, y + .1); g.lineTo(M - 18.4, y - 1.4); g.lineTo(M - 16.9, y + .1); g.lineTo(M - 16.9, y + 1.5); g.lineTo(M - 19.9, y + 1.5); g.closePath(); g.stroke(); for (const d of [-1, 0, 1]) { g.beginPath(); g.moveTo(M - 7.9, y + d); g.lineTo(M - 5.3, y + d); g.stroke(); }
  g.beginPath(); g.moveTo(M + 5.1, y - .3); g.quadraticCurveTo(M + 8.3, y - .7, M + 8.5, y + 1.3); g.moveTo(M + 6.3, y - 1.5); g.lineTo(M + 5, y - .3); g.lineTo(M + 6.3, y + .8); g.stroke(); g.beginPath(); g.arc(M + 18.3, y - .3, 1.15, 0, 7); g.moveTo(M + 19.2, y + .6); g.lineTo(M + 20.2, y + 1.6); g.stroke();
}), BW, BH, ZF + .31);
const none = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
for (const [id, x] of [['home', -18.4], ['menu', -6.6], ['back', 6.7], ['search', 18.6]]) { const h = mesh(new THREE.PlaneGeometry(11.6, 6.4), none, x, Y(84.6), ZF + .34); h.castShadow = h.receiveShadow = false; key(h, id); }

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; phone.add(back); // 群組內 +z 朝背面
mesh(ext(rr(44.3, 20.6, 10.2), .1, .12), mDark, -3, Y(13.8), ZF - .28, back); mesh(ext(rr(43.8, 20.1, 10), .2, .25, 6), mPlate, -3, Y(13.8), ZF - .35, back);
const CX = -4.7, CY = Y(12.6);
mesh(new THREE.CylinderGeometry(4.5, 5.6, 1, 64).rotateX(Math.PI / 2), mPlate, CX, CY, ZF + .6, back); mesh(new THREE.TorusGeometry(4.25, .42, 16, 64), mChrome, CX, CY, ZF + 1.1, back); mesh(new THREE.CircleGeometry(4, 64), mGlass, CX, CY, ZF + 1.13, back); mesh(new THREE.TorusGeometry(2.3, .14, 12, 48), mGrille, CX, CY, ZF + 1.14, back);
mesh(new THREE.SphereGeometry(1.7, 32, 16), phys({ color: 0x0c1030, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 }), CX, CY, ZF + 1.1, back).scale.z = .22;
const mLed = new THREE.MeshStandardMaterial({ color: 0xe5dc6c, emissive: 0xffffff, emissiveIntensity: 0, roughness: .25 }); mesh(new THREE.TorusGeometry(1.65, .22, 12, 40), mChrome, -15.2, CY, ZF + .12, back); mesh(new THREE.SphereGeometry(1.55, 24, 12), mLed, -15.2, CY, ZF + .05, back).scale.z = .3;
const glow = makeGlow(back, -15.2, CY, ZF + 3);
mesh(ext(rr(8.2, 1.5, .7), .04), mDark, 11, CY, ZF + .1, back); { const t = tex(8.2, 1.5, 60, g => { g.fillStyle = 'rgba(150,154,160,.9)'; for (let i = 0; i < 17; i++) for (const j of [0, 1]) { g.beginPath(); g.arc(.6 + i * .43 + j * .2, .52 + j * .45, .13, 0, 7); g.fill(); } }); const o = decal(t, 8.2, 1.5, 0); back.add(o); o.position.set(11, CY, ZF + .16); }
// 鍍鉻字樣：暗邊加亮面
{ const t = tex(24, 11, 48, g => { for (const [d, f] of [[.14, 'rgba(0,0,0,.75)'], [-.1, '#fafbfc']]) { g.fillStyle = f; wordmark(g, 12 + d, 5.4 + d, 10); } const q = g.createLinearGradient(0, 2, 0, 9); q.addColorStop(0, '#f1f2f4'); q.addColorStop(.45, '#74787f'); q.addColorStop(.55, '#d9dbdf'); q.addColorStop(1, '#5c6067'); g.fillStyle = q; wordmark(g, 12, 5.4, 10); }); const o = decal(t, 24, 11, 0); back.add(o); o.position.set(0, Y(40.5), ZF + .02); }

// ---------- 側邊與頂端 ----------
{
  const v = new THREE.Group(); v.position.set(-BW / 2 + .05, Y(30), .8); phone.add(v); key(mesh(new RoundedBoxGeometry(1, 26, 1.5, 4, .4), mChrome, 0, 0, 0, v), 'vol', v);
  mesh(new RoundedBoxGeometry(.6, 8.6, 3, 4, .25), mGrille, -BW / 2 + .15, Y(70), -.6); mesh(new RoundedBoxGeometry(.6, 7.2, 1.9, 4, .25), mDark, -BW / 2 + .02, Y(70), -.6);
  key(mesh(new RoundedBoxGeometry(11, 1, 2.1, 4, .4), mChrome, 12, BH / 2, .3), 'power');
  mesh(new THREE.CylinderGeometry(2.9, 3.6, 1, 40), mFrame, -11, BH / 2 - .1, -1.6); mesh(new THREE.TorusGeometry(2, .22, 12, 40).rotateX(Math.PI / 2), mChrome, -11, BH / 2 + .42, -1.6); mesh(new THREE.CircleGeometry(1.9, 32).rotateX(-Math.PI / 2), mDark, -11, BH / 2 + .43, -1.6);
}

start({
  spec: { id: 'wildfires', name: 'Wildfire S', mp: 5, about: 'Wildfire S 網頁重現\n\n螢幕 3.2 吋 320 x 480\n相機 500 萬畫素、自動對焦\n尺寸 101.3 x 59.4 x 12.4 mm\n重量 105 g\n\n系統「拾光桌面」為原創設計。\n愛好者作品，與原廠無關。' },
  createOS: createTouch, touch: { w: 45, h: 67.5, W: TW, H: TH }, colors: COLORS, half: BH / 2, lcd, led: mLed, glow, travel: .001,
  keymap: { Escape: 'back', h: 'home', m: 'menu', s: 'search', p: 'power' },
  paint(C) { mFrame.color.set(C.frame); mBack.color.set(C.back); mPlate.color.set(C.plate); mFrame.metalness = C.metal; mBack.metalness = mPlate.metalness = C.metal * .5; },
  light(lit) { legM.material.color.set(lit ? 0xe8edf2 : 0x5a5e64); },
});
