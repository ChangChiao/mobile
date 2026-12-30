// iPad mini 4 機身（觸控平板，Wi-Fi 版）。單位：mm，134.8 x 203.2 x 6.1，y 由上緣量起，比例取自實機照片。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, loft, decal, key, addScreen, start } from './stage.js';
import { createPad, PW, PH } from './ipados.js';

const BW = 134.8, BH = 203.2, Y = mm => BH / 2 - mm, ZF = 3.05, EDGE = BW / 2, R = 10.2, SANS = '"Myriad Pro","Avenir Next","Segoe UI",sans-serif';
const WHITE = { glass: 0xf3f4f4, btn: 0xf1f1f1 };
const COLORS = {
  gold: { label: '金色', swatch: '#dcc6a4', alu: 0xc6aa80, edge: 0xe6cfa8, ring: 0xcfb084, ink: '#7d6440', mark: 0xe9d5ae, cover: 0x6b4a3a, ...WHITE },
  gray: { label: '太空灰', swatch: '#8a8b90', alu: 0x7a7c82, edge: 0xa2a4aa, ring: 0x808186, ink: '#38393d', mark: 0x3a3b3f, cover: 0x33363c, glass: 0x040405, btn: 0x08080a },
  silver: { label: '銀色', swatch: '#dfe1e3', alu: 0xc6c8cb, edge: 0xe8e9ec, ring: 0xc4c6c9, ink: '#7b7e83', mark: 0xeceef0, cover: 0x2f5d78, ...WHITE },
};
const mAlu = phys({ metalness: .5, roughness: .46 }), mEdge = phys({ metalness: .7, roughness: .2 }), mKey = phys({ metalness: .6, roughness: .3 }), mGlass = phys({ roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }), mRing = phys({ metalness: .7, roughness: .22 }), mBtn = phys({ roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }), mMark = phys({ metalness: .3, roughness: .2, clearcoat: 1 });
const mGrey = phys({ color: 0x74777c, metalness: .8, roughness: .35 }), mSteel = phys({ color: 0xc9cbce, metalness: .7, roughness: .3 }), mDark = phys({ color: 0x050506, roughness: .5 }), mLens = phys({ color: 0x040405, roughness: .05, clearcoat: 1 }), mIris = phys({ color: 0x10304e, roughness: .02, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 });
const body = new THREE.Group(); phone.add(body); // 橫放時整台繞 z 軸轉

// ---------- 機身：背面微收的鋁殼、鑽石切邊與平面玻璃。輪廓固定 100 點，各層才對得齊 ----------
const oval = (w, h, r) => new THREE.Shape([[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], q) => Array.from({ length: 25 }, (_, i) => { const t = (q - 1 + i / 24) * Math.PI / 2; return new THREE.Vector2(a * (w / 2 - r) + Math.cos(t) * r, b * (h / 2 - r) + Math.sin(t) * r); })));
const inset = i => oval(BW - 2 * i, BH - 2 * i, R - i);
const SIDE = [[2.5, 0], [1.6, 0], [.7, .06], [-.2, .28], [-1, .78], [-1.7, 1.6], [-2.25, 2.7], [-2.65, 4.1], [-2.92, 5.8], [-3.03, 7.4], [-3.05, 8.6]]; // [z, 內縮]
loft(SIDE.map(([z, i]) => [z, inset(i)]), mAlu, body);
loft([[2.5, inset(0)], [2.86, inset(.42)], [2.87, inset(.6)]], mEdge, body);
const HY = Y(193.3), top = inset(.85), hole = new THREE.Path(); hole.absarc(0, HY, 5.55, 0, Math.PI * 2); top.holes.push(hole);
loft([[2.8, inset(.5)], [2.98, inset(.55)], [ZF, top]], mGlass, body);

// ---------- 正面 ----------
const SW = 119.7, SH = 159.6, lcd = addScreen(SW, SH, 0, ZF + .1, PH, SW, SH, body, PW, 1.5); key(lcd.glass, 'screen');
{ const y = Y(12.1), ring = (r, m, z) => mesh(new THREE.CircleGeometry(r, 40), m, 0, y, ZF + z, body); ring(1.35, mGrey, .02); ring(1.2, mLens, .03); ring(.5, mIris, .04); }
const home = new THREE.Group(); home.position.set(0, HY, 0); body.add(home);
key(mesh(new THREE.CircleGeometry(5, 64), mBtn, 0, 0, ZF - .1, home), 'home', home); mesh(new THREE.TorusGeometry(5.17, .26, 12, 72), mRing, 0, HY, ZF - .08, body); mesh(new THREE.CircleGeometry(5.55, 48), mDark, 0, HY, ZF - .3, body);

// ---------- 右側：麥克風孔、兩顆音量鍵（中間以凹槽相連）；頂端：電源鍵。按鍵順著側邊的弧度微微朝背面傾斜 ----------
const BZ = .55, KZ = -.2, TILT = .36, mSlot = phys({ metalness: .5, roughness: .6 }), at = (x, y, rx, ry) => { const g = new THREE.Group(); g.position.set(x, y, KZ); g.rotation.set(rx, ry, 0); body.add(g); return g; };
const vs = at(EDGE - .27, Y(33.8), 0, TILT); mesh(new RoundedBoxGeometry(.3, 24.2, 2.3, 5, .14), mSlot, -.09, 0, 0, vs); mesh(new RoundedBoxGeometry(.3, 3.4, 1.3, 4, .14), mAlu, -.04, 0, 0, vs); mesh(new THREE.CylinderGeometry(.42, .42, .2, 24).rotateZ(Math.PI / 2), mDark, -.05, 22.1, 0, vs);
for (const [y, id] of [[27.2, 'v+'], [40.4, 'v-']]) { const b = at(EDGE - .27, Y(y), 0, TILT); key(mesh(new RoundedBoxGeometry(.9, 10.6, 1.95, 6, .44), mKey, 0, 0, 0, b), id, b); }
const pw = at(EDGE - 14.2, BH / 2 - .27, -TILT, 0); pw.userData.fixed = 1; // 離中線太遠，共用舞台會當成側邊鍵，下沉由 step 自己算
mesh(new RoundedBoxGeometry(11, .3, 2.3, 5, .14), mSlot, 0, -.09, 0, at(EDGE - 14.2, BH / 2 - .27, -TILT, 0)); key(mesh(new RoundedBoxGeometry(10.6, .9, 1.95, 6, .44), mKey, 0, 0, 0, pw), 'power', pw);

// ---------- 頂端：耳機孔；底端：Lightning、左右各十個喇叭孔 ----------
const dot = (x, y, r, m = mDark, h = .2, n = 24) => mesh(new THREE.CylinderGeometry(r, r, h, n), m, x, y, BZ - .2, body);
dot(-EDGE + 13.6, BH / 2 - .05, 2.15, mEdge, .16); dot(-EDGE + 13.6, BH / 2 - .05, 1.8, mDark, .24);
mesh(new RoundedBoxGeometry(9.1, .3, 3, 4, .14), mEdge, 0, -BH / 2 + .06, BZ - .2, body); mesh(new RoundedBoxGeometry(8.3, .4, 2.2, 4, .18), mDark, 0, -BH / 2 + .06, BZ - .2, body);
for (const s of [-1, 1]) for (let i = 0; i < 10; i++) dot(s * (9.7 + i * 2.33), -BH / 2 + .1, .7, mDark, .3);

// ---------- 背面 ----------
const back = new THREE.Group(); back.rotation.y = Math.PI; body.add(back); // 群組內 +z 朝背面
{ const x = -EDGE + 10.2, y = Y(9.8), at = (r, m, z) => mesh(new THREE.CircleGeometry(r, 48), m, x, y, ZF + z, back);
  mesh(new THREE.TorusGeometry(3.6, .16, 12, 64), mEdge, x, y, ZF - .02, back); at(3.55, mLens, .02); mesh(new THREE.TorusGeometry(1.75, .1, 12, 48), mGrey, x, y, ZF + .03, back); mesh(new THREE.SphereGeometry(1.25, 32, 16), mIris, x, y, ZF + .02, back).scale.z = .15;
  mesh(new THREE.CircleGeometry(.42, 20), mDark, x + 6.8, y + .4, ZF + .02, back); }
mesh(new THREE.CircleGeometry(11, 96), mMark, 0, 0, ZF + .02, back); // 素面圓片，不使用商標圖案
const ink = tex(80, 26, 24, (g, C = COLORS.gold) => { g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 6.8px ${SANS}`; g.fillText('iPad', 40, 5); g.font = `500 1.7px ${SANS}`; g.globalAlpha = .8; g.fillText('Fan-made web replica. Not an Apple product.', 40, 12.4); g.fillText('Model A1538   203.2 x 134.8 x 6.1 mm   298.8 g', 40, 15.2); });
{ const o = decal(ink, 80, 26, 0); back.add(o); o.position.set(0, Y(175), ZF + .02); }

// ---------- 磁吸保護蓋：左緣金屬轉軸，四片面板由轉軸往外逐片貼合 ----------
const cover = new THREE.Group(), mCover = phys({ roughness: .62, sheen: .4 }), mLining = phys({ roughness: .95 }), folds = [], PN = 4, CW = (BW - 1.4) / PN; cover.position.set(-EDGE - .5, 0, ZF + .35); body.add(cover);
mesh(new THREE.CylinderGeometry(1.5, 1.5, 172, 24), mKey, 0, 0, -.2, cover); mesh(new RoundedBoxGeometry(1, 172, 4, 4, .4), mKey, -.5, 0, -2, cover);
for (let i = 0, p = cover; i < PN; i++) { const f = new THREE.Group(); f.position.x = i ? CW : .9; p.add(f); folds.push(f); key(mesh(new RoundedBoxGeometry(CW - .5, BH - 2, 1.4, 4, .5), mCover, CW / 2, 0, 1, f), 'cover', cover); key(mesh(new RoundedBoxGeometry(CW + .3, BH - 2.6, .5, 3, .2), mLining, CW / 2, 0, .3, f), 'cover', cover); p = f; }
let cv = 0, ct = 0, pv = 0; // cv：0 收走、.3 攤平貼上左緣、1 完全蓋好
function pose() {
  cover.visible = cv > .005; const a = Math.min(1, cv / .3), s = Math.max(0, (cv - .3) / .7), k = s * s * (3 - 2 * s);
  cover.position.x = -EDGE - .5 - (1 - a) * 90; folds[0].rotation.y = -Math.PI * .97 * (1 - k); for (let i = 1; i < PN; i++) folds[i].rotation.y = -.5 * Math.sin(Math.PI * k) * (i / PN + .4);
}

const cfg = {
  spec: { id: 'ipadmini4' }, createOS: createPad, touch: { w: SW, h: SH, W: PW, H: PH }, colors: COLORS, half: BH / 2, wide: EDGE, lcd, travel: .2, deep: 125, near: 60, sun: 120, shade: [2.05, 1.5],
  views: { front: [-.2, .05], back: [Math.PI - .28, .05], left: [1.3, .12], right: [-1.3, .12], top: [Math.PI - .3, .98] },
  keymap: { Escape: 'back', h: 'home', p: 'power', s: 'split', ' ': 'cam' }, cover, coverView: 'front', moveCover: v => { ct = v > .5 ? 1 : 0; },
  moveDock(v) { body.rotation.z = v * Math.PI / 2; cfg.half = BH / 2 + (EDGE - BH / 2) * v; cfg.wide = EDGE + (BH / 2 - EDGE) * v; cfg.shade = [2.05 + .95 * v, 1.5 - .5 * v]; }, // 直放、橫放
  step(dt) { cv += Math.sign(ct - cv) * Math.min(Math.abs(ct - cv), dt * 1.5); pose(); pv += ((pw.userData.p || 0) - pv) * (1 - Math.exp(-dt * 40)); pw.position.y = BH / 2 - .27 - pv * .3; },
  paint(C) { mAlu.color.set(C.alu); mEdge.color.set(C.edge); mSlot.color.set(C.alu).multiplyScalar(.35); mKey.color.set(C.edge); mGlass.color.set(C.glass); mRing.color.set(C.ring); mBtn.color.set(C.btn); mMark.color.set(C.mark); mCover.color.set(C.cover); mLining.color.set(C.cover).multiplyScalar(.7); ink.redraw(C); },
  light() {},
};
start(cfg);
