// 無品牌夾式 MicroSD MP3 隨身聽、記憶卡、耳機與 USB 線。單位 mm，平放在桌面（桌面是 z = DZ 的平面）
// 機身 40 x 27.5 由商品照中 MicroSD 插槽與 mini USB 口的標準尺寸推算；左側面配置參考同類機種拆機照，背面與夾子細節為估計（未查證）
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { phone, phys, tex, mesh, rr, ext, key, start } from './stage.js';
import { cylZ, label, word, lathe, SANS } from './slrkit.js';
import { group, pile, face, led, tube } from './conkit.js';
import * as A from './audio.js';

const COLORS = {
  silver: { label: '銀色', swatch: '#b9bcc0', body: 0xa9acb0, ink: 'rgba(40,44,48,.55)' }, red: { label: '桃紅', swatch: '#d2174c', body: 0xc20c3c, ink: 'rgba(60,0,16,.6)' }, black: { label: '黑色', swatch: '#1d1e21', body: 0x111214, ink: 'rgba(190,194,200,.6)' }, blue: { label: '藍色', swatch: '#1767cf', body: 0x1463d6, ink: 'rgba(0,14,60,.6)' }, green: { label: '綠色', swatch: '#a4c926', body: 0x86ac10, ink: 'rgba(34,48,0,.6)' },
};
const TC = '"PingFang TC","Noto Sans TC",sans-serif', W = 27.5, H = 40, T = 7.4, RY = 5.6, DZ = -9.6, INK = '#17191b', X1 = W / 2, B = -T / 2;

// ========== 播放邏輯 ==========
// 記憶卡裡的八首歌：四首沿用共用旋律，四首為這台新寫的原創曲
const song = (name, ms, root, type, m, v) => { const a = [m, v, m, v.slice(0, 24).concat(m.slice(-8))].flat().map(n => n === '.' ? null : n); A.TUNES.push({ name, ms, root, type, notes: a, len: a.length * ms / 1000 }); }, _ = '.';
song('海岸公路', 165, 370, 'triangle', [0, _, 4, 7, _, 9, 7, 4, 2, _, 4, 2, _, 0, _, _, 0, _, 4, 7, _, 12, 9, 7, 9, _, 7, 4, _, 2, _, _], [12, _, 9, 7, _, 9, 7, 4, 7, _, 4, 2, _, 4, _, _, 0, 2, 4, _, 7, _, 9, _, 7, _, 4, 2, 0, _, _, _]);
song('星期五放學', 135, 440, 'square', [0, 0, 7, _, 4, 4, 9, _, 7, _, 4, 2, 0, _, 2, 4, 0, 0, 7, _, 12, 12, 9, _, 7, 4, 2, 4, 0, _, _, _], [9, 9, 7, _, 4, _, 7, _, 9, 12, 9, 7, 4, _, 2, _, 4, 4, 2, _, 7, _, 4, _, 2, 0, 2, 4, 7, _, _, _]);
song('雨後的操場', 210, 494, 'sine', [7, _, _, 4, _, _, 2, _, 4, _, _, 0, _, _, _, _, 9, _, _, 7, _, _, 4, _, 2, _, _, 4, _, _, _, _], [12, _, _, 9, _, _, 7, _, 9, _, _, 4, _, _, 7, _, 4, _, 2, _, 0, _, 2, _, 4, _, _, 0, _, _, _, _]);
song('末班公車', 180, 330, 'sawtooth', [0, _, 0, 4, _, 2, 0, _, 7, _, 4, _, 2, _, _, _, 0, _, 0, 4, _, 7, 9, _, 7, _, 4, _, 0, _, _, _], [9, _, 9, 12, _, 9, 7, _, 4, _, 7, _, 9, _, _, _, 7, _, 4, 2, _, 4, 2, _, 0, _, 2, _, 0, _, _, _]);
const LOOPS = 5, LEN = i => A.TUNES[i].len * LOOPS, N = A.TUNES.length, ms = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function createPlayer() {
  const st = { power: false, card: false, plug: true, usb: false, play: false, track: 0, t: 0, open: false }; let prev = performance.now(), held = null, at = 0, long = false, rep = 0, seek = 0, blink = 0, note = '', noteAt = -9e9;
  const say = s => { note = s; noteAt = performance.now(); }, sound = () => { if (st.power && st.card && st.plug && st.play && !seek) A.play(st.track, { from: st.t % A.TUNES[st.track].len, g: .55 }); else A.stop(); };
  const load = () => { st.track = 0; st.t = 0; st.play = st.power && st.card; blink = 0; sound(); }, go = d => { st.track = (st.track + d + N) % N; st.t = 0; st.play = true; sound(); }, vol = d => { const v = Math.max(0, Math.min(8, A.vol.v + d)); if (v !== A.vol.v) { A.vol.v = v; if (A.playing() >= 0) A.ctx(); } };
  const os = {
    st, get sig() { return note; }, busy: () => st.power || st.usb || held !== null, lit: () => st.power, coverOpened() { st.open = true; }, coverClosed() { st.open = false; }, touch() {},
    incoming() { os.key('power'); os.release(); }, charge(v) { if (st.usb === v) return; st.usb = v; A.click(); say(v ? 'USB 充電中' : '已拔下 USB 線'); },
    key(id) {
      if (/^(up|down|left|right|play)$/.test(id)) { if (held !== null) return; held = id; at = rep = performance.now(); long = false; A.click(); if (st.power && st.card) { if (id === 'down') vol(1); else if (id === 'up') vol(-1); else if (id === 'play') { st.play = !st.play; sound(); } } return; }
      if (id === 'power') { st.power = !st.power; A.click(); load(); say(!st.power ? '電源關閉' : st.card ? '開機，從第一首開始播放' : '沒有記憶卡，點記憶卡插入'); } else if (id === 'card') { st.card = !st.card; A.slide(); load(); say(st.card ? st.power ? '讀到記憶卡，自動播放' : '記憶卡已插入，打開電源就會播放' : '記憶卡已取出'); } else if (id === 'plug') { st.plug = !st.plug; A.click(); sound(); say(st.plug ? '耳機已插上' : '耳機已拔下，沒有聲音'); } else if (id === 'usb') document.querySelector('#dock').click();
    },
    longKey(id) { if (held !== id || !st.power || !st.card) return; if (id === 'left' || id === 'right') { long = true; seek = id === 'right' ? 1 : -1; A.stop(); } },
    release() { const h = held; held = null; if (seek) { seek = 0; sound(); } else if (h && !long && st.power && st.card) { if (h === 'right') go(1); if (h === 'left') st.t > 3 ? (st.t = 0, sound()) : go(-1); } long = false; },
    // 燈號：播放時閃爍，暫停恆亮；關機充電時慢慢明滅
    led: () => st.power ? !st.card ? +(blink % .3 < .15) : st.play ? +(blink % 1 < .5) : 1 : st.usb ? .5 + .5 * Math.sin(blink * 2) : 0,
    text() { if (performance.now() - noteAt < 2600) return note; if (!st.power) return st.usb ? 'USB 充電中' : '電源關閉'; if (!st.card) return '沒有記憶卡'; return `${seek ? seek > 0 ? '快轉' : '倒轉' : st.play ? '播放' : '暫停'}　${st.track + 1}／${N}　${A.TUNES[st.track].name}　${ms(st.t)}　音量 ${A.vol.v}${st.plug ? '' : '（耳機未插）'}`; },
    frame() {
      const now = performance.now(), dt = (now - prev) / 1000; prev = now; blink += dt; if (held === 'up' || held === 'down') { if (now - at > 500 && now - rep > 160 && st.power && st.card) { rep = now; vol(held === 'down' ? 1 : -1); } }
      if (!st.power || !st.card) return; if (seek) st.t = Math.max(0, Math.min(LEN(st.track) - .5, st.t + seek * dt * 10)); else if (st.play) { st.t += dt; if (st.t >= LEN(st.track)) go(1); }
    },
  }; return os;
}

// ========== 材質 ==========
const grain = tex(128, 128, 2, g => { for (let i = 0; i < 9000; i++) { const v = 90 + Math.random() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1.1, 1.1); } }); grain.colorSpace = THREE.NoColorSpace; grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(.45, .45);
const mAl = phys({ color: 0xffffff, metalness: .62, roughness: .4, bumpMap: grain, bumpScale: .1 }), mAl2 = phys({ color: 0xffffff, metalness: .62, roughness: .42 }), mWh = phys({ color: 0xe9eaea, roughness: .32, clearcoat: .4 }), mBlk = phys({ color: 0x0d0e10, roughness: .55 }), mSteel = phys({ color: 0xc4c7ca, metalness: .95, roughness: .22 }), mGold = phys({ color: 0xd8b25a, metalness: .95, roughness: .25 }), mHole = new THREE.MeshBasicMaterial({ color: 0x050506 }), mCord = phys({ color: 0xe4e5e6, roughness: .5 }), mGrill = phys({ color: 0x5c6166, metalness: .5, roughness: .5 }), mLed = led(0xff2a18);
const world = group(phone), body = group(world), side = g => g.rotateY(Math.PI / 2); // 側面輪廓（x 為 -z、y 為 y）沿 x 方向拉伸

// ========== 機身 ==========
let ink = '#000'; {
  const s = rr(T, H, T / 2 - .05); mesh(side(ext(s, W - .5, .25, 4)).translate(-X1 + .25, 0, 0), mAl, 0, 0, 0, body).geometry.computeBoundingBox();
  const cap = (hump) => { const c = new THREE.Shape(), a = T / 2 - .5, y = H / 2 - .5, r = a - .05; c.moveTo(-a, -y + r); c.absarc(-a + r, -y + r, r, Math.PI, Math.PI * 1.5); c.lineTo(a - r, -y); c.absarc(a - r, -y + r, r, -Math.PI / 2, 0); if (hump) { c.lineTo(a, -15.4); c.bezierCurveTo(a + .1, -14.4, a + 1.7, -13.6, a + 1.7, -10.2); c.bezierCurveTo(a + 1.7, -6.8, a + .1, -6, a, -5); } c.lineTo(a, y - r); c.absarc(a - r, y - r, r, 0, Math.PI / 2); c.lineTo(-a + r, y); c.absarc(-a + r, y - r, r, Math.PI / 2, Math.PI); c.closePath(); return c; };
  const screw = (p, y) => { const o = group(p, 0, y); cylZ(1.15, 1.05, .3, mSteel, .22, o, 32); label(2.2, 2.2, g => { g.strokeStyle = '#33363a'; g.lineWidth = .34; g.beginPath(); g.moveTo(-.66, 0); g.lineTo(.66, 0); g.moveTo(0, -.66); g.lineTo(0, .66); g.stroke(); }, o, 0, 0, .39, 60).rotation.z = y; };
  // 右側：MicroSD 插槽與 mini USB
  const R = face(body, [0, 0, -1], [0, 1, 0], X1, 0, 0); mesh(ext(cap(true), .9, .12), mWh, 0, 0, -.9, R); screw(R, 18); screw(R, -17.6);
  label(3, 4, g => { g.strokeStyle = INK; g.lineWidth = .2; g.beginPath(); [[-.95, -1.4], [.95, -1.4], [.95, 1.35], [.1, 1.35], [-.1, 1.05], [-.45, 1.05], [-.6, 1.35], [-.95, 1.35]].forEach(p => g.lineTo(...p)); g.closePath(); g.stroke(); }, R, -.1, 14.7, .16, 60);
  mesh(new THREE.ShapeGeometry(rr(1.5, 12.4, .3)), mHole, -1, 6, .15, R).castShadow = false; label(12, 2.4, word('MicroSD', 1.75, 700, INK), R, 1.25, 6, .16, 60).rotation.z = -Math.PI / 2; label(6, 2.4, word('USB', 1.85, 700, INK), R, .1, -3, .16, 60).rotation.z = -Math.PI / 2;
  const usb = new THREE.Shape(); [[-1.5, -3.9], [.7, -3.9], [1.55, -3.1], [1.55, 3.1], [.7, 3.9], [-1.5, 3.9]].forEach((p, i) => i ? usb.lineTo(...p) : usb.moveTo(...p)); usb.closePath(); const u = group(R, .5, -10.2); const rim = usb.clone(); rim.holes.push(new THREE.Path(usb.getPoints().map(p => p.clone().multiplyScalar(.88)))); mesh(new THREE.ShapeGeometry(usb), mHole, 0, 0, .14, u).castShadow = false; mesh(ext(rim, .14, 0), mSteel, 0, 0, .1, u); mesh(new THREE.PlaneGeometry(.7, 5.4), phys({ color: 0x2a2c2f, roughness: .5 }), .1, 0, .16, u); for (let i = 0; i < 5; i++) mesh(new THREE.PlaneGeometry(.2, .42), mGold, -.2, -1.6 + i * .8, .18, u).castShadow = false;
  // 左側：耳機孔、指示燈、電源開關
  const L = face(body, [0, 0, 1], [0, 1, 0], -X1, 0, 0); mesh(ext(cap(false), .9, .12), mWh, 0, 0, -.9, L); screw(L, 18); screw(L, -17.6);
  lathe([[1.8, .1], [2.7, .1], [2.7, .5], [2.45, .7], [1.95, .7], [1.8, .5]], mSteel, group(L, 0, 11), 64); mesh(new THREE.CircleGeometry(1.85, 40), mHole, 0, 11, .16, L).castShadow = false; label(4, 3, g => { g.strokeStyle = g.fillStyle = INK; g.lineWidth = .26; g.beginPath(); g.arc(0, .1, .85, Math.PI, 0); g.stroke(); g.fillRect(-1.1, 0, .5, .9); g.fillRect(.6, 0, .5, .9); }, L, 0, 6.7, .16, 60);
  mesh(new THREE.SphereGeometry(.75, 24, 12), mLed, 0, 3, -.05, L); mesh(new THREE.ShapeGeometry(rr(2.1, 6.4, .35)), mHole, 0, -5, .15, L).castShadow = false; label(5, 2, word('ON', 1.5, 700, INK), L, 0, -.6, .16, 60); label(5, 2, word('OFF', 1.5, 700, INK), L, 0, -9.6, .16, 60);
  const k = group(L, 0, -6.4), rib = [new THREE.BoxGeometry(1.7, 3, 1).toNonIndexed().translate(0, 0, .5)]; for (let i = -1; i < 2; i++) rib.push(new THREE.BoxGeometry(1.7, .35, .25).toNonIndexed().translate(0, i * .85, 1.1)); key(pile(rib, mBlk, k), 'power', k); k.userData.fixed = 1; body.userData.sw = k; const pad = mesh(new THREE.PlaneGeometry(5.4, 13), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, -5, 1.3, L); pad.castShadow = false; key(pad, 'power', k); // 開關很小，點附近也算
}
// 正面：白色按鍵環與同色中央鍵
const F = group(body, 0, RY, T / 2); let play; {
  cylZ(11.45, 11.45, .1, mBlk, .0, F, 96); const nav = group(F); key(lathe([[7.3, 0], [11.25, 0], [11.25, .28], [11.12, .42], [10.8, .46], [7.7, .36], [7.4, .28], [7.3, .1]], mWh, nav), 'nav', nav);
  label(23, 23, g => { g.fillStyle = INK; const c = 9.2, sk = d => { for (const k of [0, 1]) { g.beginPath(); g.moveTo(d * (c - .95 + k * .85), -.62); g.lineTo(d * (c - .1 + k * .85), 0); g.lineTo(d * (c - .95 + k * .85), .62); g.fill(); } g.fillRect(d > 0 ? c + .75 : -c - 1.03, -.64, .28, 1.28); }; sk(1); sk(-1); g.fillRect(-.7, -c - .16, 1.4, .32); g.fillRect(-.7, c - .16, 1.4, .32); g.fillRect(-.16, c - .7, .32, 1.4); }, nav, 0, 0, .48, 40);
  const c = group(F); key(lathe([[7.05, 0], [7.05, .2], [6.95, .34], [6.6, .4], [4, .32], [0, .3]], mAl2, c), 'play', c); play = label(8, 4, g => { g.fillStyle = ink; g.fillRect(-2.35, -.95, .5, 1.9); g.fillRect(-1.5, -.95, .5, 1.9); g.beginPath(); g.moveTo(1.9, -1.02); g.lineTo(.3, 0); g.lineTo(1.9, 1.02); g.fill(); }, c, 0, 0, .44, 50);
}
// ========== 背夾 ==========
const clip = group(body, 0, 6, -6.2); {
  const cv = new THREE.CurvePath(), v = (a, b) => new THREE.Vector2(a, b); cv.add(new THREE.QuadraticBezierCurve(v(6.5, 18.6), v(8.8, 18.6), v(8.8, 16.4))); cv.add(new THREE.LineCurve(v(8.8, 16.4), v(8.8, -16.2))); cv.add(new THREE.CubicBezierCurve(v(8.8, -16.2), v(8.8, -18.6), v(7, -19.2), v(4.7, -18.9)));
  const c = []; for (const q of cv.curves) c.push(...q.getPoints(q.isLineCurve ? 1 : 14)); const p = c.filter((q, i) => !i || q.distanceTo(c[i - 1]) > 1e-4), o = [], n = []; p.forEach((q, i) => { const d = p[Math.min(i + 1, p.length - 1)].clone().sub(p[Math.max(i - 1, 0)]).normalize(); o.push(v(q.x + d.y * .5, q.y - d.x * .5)); n.push(v(q.x - d.y * .5, q.y + d.x * .5)); });
  key(mesh(side(ext(new THREE.Shape([...o, ...n.reverse()]), W - 1.6, .18, 3)).translate(-X1 + .98, 0, 0), mAl, 0, -6, 6.2, clip), 'cover', clip); key(mesh(new THREE.CylinderGeometry(1, 1, W - 4, 24).rotateZ(Math.PI / 2), mSteel, 0, 0, 0, clip), 'cover', clip); for (const s of [-1, 1]) key(mesh(new RoundedBoxGeometry(1.4, 8, 2.6, 3, .4), mSteel, s * 9.6, 0, -1.2, clip), 'cover', clip);
  key(mesh(new RoundedBoxGeometry(W - 2.6, 17, 3.6, 3, .5), mBlk, 0, 2, B - 1.4, body), 'cover', clip);
  const bk = face(clip, [-1, 0, 0], [0, 1, 0], 0, -6, 6.2 - 9.34); label(22, 24, g => { g.fillStyle = ink; g.font = `800 3.4px ${SANS}`; g.fillText('MP3 PLAYER', 0, -6.4); g.font = `600 1.5px ${SANS}`; g.fillText('MicroSD up to 32 GB', 0, -2.6); g.fillText('DC 5V  mini USB', 0, -.3); g.font = `600 1.5px ${TC}`; g.fillText('愛好者網頁重現，非原廠產品', 0, 6.4); g.fillText('Fan-made web replica', 0, 8.6); }, bk, 0, 0, .04, 40); body.userData.bk = bk.children[0];
}
// ========== 記憶卡：15 x 11 x 1 ==========
const card = group(world), CIN = [X1 - 6.9, 6, 1], COUT = [X1 + 13, 6, 1], CDESK = [27, 12, DZ + .75]; {
  const s = new THREE.Shape(), P = [[-7.5, -4.9], [-6.9, -5.5], [6.8, -5.5], [7.5, -4.8], [7.5, 4.8], [6.8, 5.5], [-.6, 5.5], [-1.4, 4.75], [-2.3, 4.75], [-2.3, 5.2], [-2.9, 5.2], [-3.4, 4.7], [-6.9, 4.7], [-7.5, 4.1]]; P.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); key(mesh(ext(s, .6, .06, 2), phys({ color: 0x0f1012, roughness: .42 }), 0, 0, -.36, card), 'card', card); key(mesh(new THREE.BoxGeometry(1.1, 10, .3), phys({ color: 0x0f1012, roughness: .42 }), 6.8, 0, .46, card), 'card', card);
  label(15, 11, g => { g.fillStyle = '#f2f3f4'; g.font = `500 3.6px ${SANS}`; g.textAlign = 'right'; g.fillText('32', 5.8, -2.4); g.font = `500 1.5px ${SANS}`; g.fillText('GB', 5.8, 2.2); g.fillRect(-.6, -.35, 6.4, .1); g.textAlign = 'left'; g.font = `800 1.55px ${SANS}`; g.fillText('micro SD', -5.4, 1.1); g.font = `800 1.4px ${SANS}`; g.fillText('HC', -5.4, 2.9); g.lineWidth = .16; g.strokeStyle = '#f2f3f4'; g.beginPath(); g.arc(2.3, 2.1, .85, .5, 5.8); g.stroke(); g.textAlign = 'center'; g.font = `700 1px ${SANS}`; g.fillText('10', 2.35, 2.16); }, card, 0, 0, .34, 60);
  const bk = face(card, [-1, 0, 0], [0, 1, 0], 0, 0, -.44); for (let i = 0; i < 8; i++) mesh(new THREE.PlaneGeometry(2.9, .78), mGold, 5.2, -3.85 + i * 1.08, .02, bk).castShadow = false; label(9, 6, g => { g.fillStyle = '#8d9196'; g.font = `600 1px ${TC}`; g.fillText('原創曲目 8 首', 0, -.8); g.font = `500 .8px ${SANS}`; g.fillText('FAN-MADE', 0, .8); }, bk, -2, 0, .03, 60); card.userData.fixed = 1; card.position.set(...CDESK);
}
// ========== 耳機 ==========
const ear = group(world), plug = group(ear), PZ = 0; { // 3.5 mm 插頭，朝 +x 插入
  const x = g => g.rotateZ(-Math.PI / 2), add = (r0, r1, h, m, cx) => key(mesh(x(new THREE.CylinderGeometry(r1, r0, h, 32)), m, cx, 0, 0, plug), 'plug', plug); add(1.75, 1.75, 9.5, mGold, 4.75); add(1.78, 1.78, .5, mBlk, 5); add(1.78, 1.78, .5, mBlk, 8); add(1.75, .9, 2, mGold, 10.4); add(1.1, .5, 1.6, mGold, 12); add(3.1, 3.3, 9, mWh, -4.6); add(2.1, 3.1, 2.4, mWh, -10.2); add(1, 1.5, 5, mCord, -13.4); plug.userData.fixed = 1;
}
const BUD = [[-41, 3, -.12, 'L'], [-32, -23, .2, 'R']], buds = BUD.map(([x, y, a, s]) => { const o = group(ear, x, y, DZ + 6.6); o.rotation.set(.1, .3, a); const add = m => key(m, 'plug', plug); add(lathe([[6.2, 3.1], [0, 3.4]], mGrill, o, 64)); add(lathe([[7, -1.6], [7.9, -.5], [8.1, .5], [7.9, 1.8], [7.2, 2.9], [6.1, 3.2]], mBlk, o, 64)); add(lathe([[0, -6.2], [2.8, -5.8], [5, -4.6], [6.6, -2.6], [7, -1.5]], mWh, o, 64)); label(11, 11, g => { g.fillStyle = '#14171a'; for (let r = 0; r < 5; r++) for (let i = 0; i < Math.max(1, r * 6); i++) { const q = i / Math.max(1, r * 6) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(q) * r * 1.05, Math.sin(q) * r * 1.05, .3, 0, 7); g.fill(); } }, o, 0, 0, 3.5, 30); const st = mesh(new THREE.CylinderGeometry(2.3, 1.9, 16, 32), mWh, 0, -9.5, -3.4, o); add(st); add(mesh(new THREE.CylinderGeometry(1.5, .9, 5, 24), mCord, 0, -19.6, -3.4, o)); label(3, 3, word(s, 2, 700, '#6a7076'), o, 0, -7, -.98, 40); return o; });
{ // 分線器與兩側耳線
  key(mesh(new RoundedBoxGeometry(3.4, 8, 3, 3, 1), mWh, -17, -39, DZ + 1.6, ear), 'plug', plug); phone.updateMatrixWorld(true); buds.forEach((o, i) => { const p = o.localToWorld(new THREE.Vector3(0, -22, -3.4)), d = o.localToWorld(new THREE.Vector3(0, -29, -3.4)); p.z = Math.max(p.z, DZ + .8); d.z = DZ + .8; const e = i ? [[-24, -54, DZ + .8], [-17.6, -49, DZ + .8]] : [[-45, -36, DZ + .8], [-40, -50, DZ + .8], [-29, -59, DZ + .8], [-18.5, -55, DZ + .8]]; tube([p, d, ...e, [-17 + (i - .5) * 1.6, -42.5, DZ + 1.4]], .75, mCord, ear, 120); });
}
const cord = mesh(new THREE.BufferGeometry(), mCord, 0, 0, 0, ear), wire = x => { const q = DZ + .9; cord.geometry.dispose(); cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x - 15, 11, PZ], [x - 20, 11.4, PZ - 1.6], [x - 27, 14, q + 1], [-44, 23, q], [-37, 31, q], [-26, 28, q], [-21, 16, q], [-20.5, -2, q], [-21, -18, q], [-18.4, -29, q], [-17, -36, DZ + 1.5]].map(p => new THREE.Vector3(...p))), 200, .9, 10); };
// ========== mini USB 線 ==========
const usb = group(world); { const add = m => key(m, 'usb', usb); usb.userData.fixed = 1; add(mesh(new THREE.BoxGeometry(6, 6.8, 2.9), mSteel, X1 - 1.4, -10.2, -.5, usb)); add(mesh(new RoundedBoxGeometry(15, 10, 6.4, 4, 1.6), mBlk, X1 + 9.4, -10.2, -.5, usb)); for (let i = 0; i < 4; i++) add(mesh(new RoundedBoxGeometry(.9, 5 - i * .4, 4.2 - i * .3, 2, .4), mBlk, X1 + 17.8 + i * 1.5, -10.2, -.5, usb)); tube([[X1 + 16, -10.2, -.5], [X1 + 23, -10.6, -1.8], [X1 + 28.5, -16, DZ + 2.6], [X1 + 29, -28, DZ + 1.6], [X1 + 25, -40, DZ + 1.6], [X1 + 17, -45.5, DZ + 2.6], [X1 + 10, -45.6, DZ + 4]], 1.6, mBlk, usb, 160);
  const p = group(usb, X1 + 1, -46, DZ + 4.2); p.rotation.z = .06; add(mesh(new RoundedBoxGeometry(20, 15, 7.4, 4, 1.8), mBlk, 0, 0, 0, p)); add(mesh(new THREE.BoxGeometry(18.5, 12, 4.5), mSteel, -18.5, 0, 0, p)); for (const y of [-2.8, 2.8]) mesh(new THREE.PlaneGeometry(2.4, 2.2), mHole, -21, y, 2.27, p).castShadow = false; }
const ground = mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: .3 }), 0, 0, DZ, world); ground.castShadow = false;

// ========== 舞台 ==========
const now = document.createElement('div'); now.id = 'now'; now.title = '實機沒有螢幕，這行是網頁上的提示'; now.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:7px;background:rgba(255,255,255,.42);font-size:14px;white-space:nowrap;pointer-events:none;font-variant-numeric:tabular-nums'; document.body.append(now); const place = () => { const m = innerWidth <= 900; now.style.top = m ? '44px' : 'auto'; now.style.bottom = m ? 'auto' : '26px'; }; addEventListener('resize', place); place();
let os, focus = 'all', first = true, inn = 0, eo = 1, pin = 1, sw = 0, wired = NaN, gOp = 1; const views = {}, dummy = document.createElement('canvas'); dummy.width = dummy.height = 4;
const VIEW = { all: { front: [-.22, .12], back: [Math.PI - .28, .08], left: [1.1, .16], right: [-1.1, .16], top: [-.1, .95] }, mp3: { front: [-.42, .1], back: [Math.PI - .45, .08], left: [1.35, .1], right: [-1.35, .1], top: [-.2, 1.1] }, card: { front: [-.5, .1], back: [Math.PI - .3, .05], left: [1.1, .1], right: [-1.25, .1], top: [-.2, .95] }, ear: { front: [.1, .1], back: [Math.PI - .2, .1], left: [1.1, .15], right: [-1.1, .15], top: [0, .95] } }; Object.assign(views, VIEW.all);
const near = (a, b, k, m) => Math.abs(b - a) < m ? b : a + (b - a) * k, ease = v => v * v * (3 - 2 * v), V = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
start({
  spec: { id: 'clipmp3', name: '夾式 MP3' }, createOS: () => os = createPlayer(), touch: { w: 1, h: 1, W: 1, H: 1 }, colors: COLORS, half: 40, wide: 58, fov: 20, far: 3000, from: 1.2, tilt: 1.4, views, cover: clip, coverView: 'left', dockGrow: 0, lcd: { g: dummy.getContext('2d'), t: new THREE.CanvasTexture(dummy), k: 1, glass: play }, sun: 105, shade: [.001, .001],
  keymap: { ' ': 'play', Enter: 'play', ArrowUp: 'down', ArrowDown: 'up', '+': 'down', '=': 'down', '-': 'up', p: 'power', m: 'card', e: 'plug', u: 'usb', c: 'cover', l: 'cover', Backspace: null, q: null, w: null }, // 實機的「+」在下方
  focus(f) { focus = f; Object.assign(views, VIEW[f]); }, moveCover(v) { clip.rotation.x = v * .2; }, moveDock(v) { usb.visible = v > .01; usb.position.set((1 - v) * 34, 0, 0); usb.scale.setScalar(Math.max(.001, Math.min(1, v * 4))); },
  step(dt) {
    const st = os.st, k = first ? 1 : 1 - Math.exp(-dt * 7), lin = (a, b, s) => a < b ? Math.min(b, a + dt * s) : Math.max(b, a - dt * s); inn = lin(inn, st.card ? 1 : 0, 1.5); const a = ease(Math.min(1, inn * 2)), b = ease(Math.max(0, inn * 2 - 1)); card.position.set(...(inn < .5 ? V(CDESK, COUT, a) : V(COUT, CIN, b))); card.position.z += Math.sin(Math.min(1, inn * 2) * Math.PI) * 6; card.rotation.z = -.22 * (1 - a);
    pin = lin(pin, st.plug ? 1 : 0, 3); const x = -X1 - .8 - (1 - ease(pin)) * 17; plug.position.set(x, 11, PZ); if (x !== wired) { wired = x; wire(x); } sw = near(sw, st.power ? 1 : 0, 1 - Math.exp(-dt * 24), .01); body.userData.sw.position.y = -6.4 + sw * 2.8; mLed.emissiveIntensity = Math.round(os.led() * 12) / 12 * 5; gOp = near(gOp, st.open ? 0 : 1, k, .01); ground.material.opacity = .3 * gOp;
    eo = near(eo, focus === 'mp3' ? 0 : 1, k, .01); ear.visible = eo > .02; ear.scale.setScalar(Math.max(.001, eo)); ear.position.x = (1 - eo) * -14; const M = { all: [-4, -11, 0, 44, 46, 1], mp3: [0, 0, -2, 25, 27, 1.15], card: inn > .5 ? [X1 - 2, 2, 0, 26, 26, 1.5] : [CDESK[0] - 1, CDESK[1], CDESK[2], 26, 26, 2.3], ear: [-28, -14, -4, 46, 30, 1] }[focus]; this.at = this.at ? this.at.map((q, i) => near(q, M[i], k, .005)) : [...M]; const z = this.at[5]; world.scale.setScalar(z); world.position.set(-this.at[0] * z, -this.at[1] * z, -this.at[2] * z); /* 舞台最少顯示半寬 26 mm，小零件靠放大場景拉近 */ this.half = this.at[3]; this.wide = this.at[4]; first = false; const s = os.text(); if (now.textContent !== s) now.textContent = s;
  },
  paint(C) { mAl.color.setHex(C.body); mAl2.color.setHex(C.body); ink = C.ink; play.material.map.redraw(); body.userData.bk.material.map.redraw(); }, light() {},
});
setTimeout(() => { if (!os.st.card) { os.key('card'); } }, 1500); // 進場後把記憶卡插好
