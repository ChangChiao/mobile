// Super Famicom：電源、卡匣、重設、手把與電視。沒有主機選單，開機直接進卡匣，和實機一樣
import * as A from './audio.js';
import { GW, GH, clamp, txt, box, fox, sky, drop, TITLE } from './sfcgames.js';
export const CARTS = [
  { id: 'fox', name: '小狐送信', kind: '橫向動作', make: fox, a: '#f8b050', b: '#d84830', help: ['← →　移動', 'B　跳，按久跳高', 'Y　按住快跑', '踩蟲蟲、收信、抵達郵筒'] },
  { id: 'sky', name: '雲海飛艇', kind: '競速', make: sky, a: '#80c0ff', b: '#2850c0', help: ['← →　轉向', 'B　油門　　Y　煞車', 'L / R　配合方向急轉彎', '衝過黃色箭頭會加速'] },
  { id: 'drop', name: '果子落落', kind: '方塊消除', make: drop, a: '#c890f0', b: '#603090', help: ['← →　移動　　↓　快落', 'A / B　旋轉', '同色四個相連就會消除', '落下後再消除會連鎖加倍'] },
];
const NAMES = new Set(['up', 'down', 'left', 'right', 'a', 'b', 'x', 'y', 'l', 'r', 'start', 'select']), SRAM = 'sfc.sram';

export function createSfc() {
  let now = performance.now(), prev = now, at = now, scr = 'off', game = null, paused = false, pick = 0, focus = null, toast = '', toastAt = -9e9, tvAt = now, mus = -1, lines = null; const held = new Set(), hits = new Set(), zones = [];
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(SRAM)) || {}; } catch { /* 忽略 */ }
  const st = { power: false, cart: 0, tv: true, scan: true, lock: 0 }, say = s => { toast = s; toastAt = now; }, go = s => { scr = s; at = now; }, beep = (f = 740) => A.tone(f, .06, { type: 'square', g: .05 });
  const fb = document.createElement('canvas'); fb.width = GW * 2; fb.height = GH * 2; const fg = fb.getContext('2d');
  const tune = i => { mus = i; if (i < 0) A.stop(); else A.play(i, { g: .4 }); }, io = { load: id => mem[id], save(id, v) { mem[id] = v; try { localStorage.setItem(SRAM, JSON.stringify(mem)); } catch { /* 忽略 */ } }, tune: () => tune(game.music) };
  const boot = () => { game = null; paused = false; tune(-1); if (st.cart < 0) return go('none'); go('logo'); A.tone(1047, .1, { type: 'square', g: .04, at: .3 }); A.tone(1568, .5, { type: 'square', g: .04, at: .4 }); };
  const power = v => { st.power = v; A.click(); if (v) boot(); else { game = null; tune(-1); go('off'); } }, begin = () => { game = CARTS[st.cart].make(io); paused = false; pick = 0; go('game'); tune(game.music); };
  const pause = v => { paused = v; pick = 0; beep(v ? 520 : 780); v ? A.stop() : tune(game.music); };
  const PAUSE = [['繼續', () => pause(false)], ['重新開始', begin], ['回標題', () => { game = null; tune(-1); go('title'); }]];
  const eject = () => { if (st.cart < 0) return say('卡槽是空的，點一張卡匣插入'); if (st.power) { st.lock = 1; A.tone(140, .08, { type: 'square', g: .08 }); return say('電源開著時卡匣會鎖住，請先關電源'); } st.cart = -1; A.slide(); say('卡匣已退出'); };
  const insert = i => { if (st.cart === i) return eject(); if (st.power) { st.lock = 1; A.tone(140, .08, { type: 'square', g: .08 }); return say('請先關電源再換卡匣'); } st.cart = i; A.slide(); say(`插入《${CARTS[i].name}》，推電源開關開機`); };
  function nav(id) {
    const d = id === 'down' ? 1 : id === 'up' ? -1 : 0, ok = id === 'start' || id === 'a' || id === 'b';
    if (scr === 'title') { if (now - at > 250 && ok) { beep(990); begin(); } else if (id === 'select') { beep(); go('help'); } } else if (scr === 'help') { if (now - at > 200) { beep(); go('title'); } } else if (scr === 'result') { if (now - at > 600) { if (ok) begin(); else if (id === 'select' || id === 'y') { game = null; go('title'); } } }
    else if (scr === 'game') { if (id === 'start') pause(!paused); else if (paused) { if (d) { pick = (pick + d + 3) % 3; beep(); } else if (ok) PAUSE[pick][1](); } }
  }
  let aim = null; const tp = id => { // 直接碰電視：左右三分之一是方向，上半部是跳／旋轉，中間是動作
    if (!aim) return false; const [x, y] = aim, s = game.id; if (id === 'left') return x < 86; if (id === 'right') return x > 170; if (id === 'b') return s === 'sky' ? true : s === 'fox' && (y < 112 || x >= 86 && x <= 170); if (id === 'y') return s === 'fox'; if (id === 'down') return s === 'drop' && y > 170; return false; };
  const pad = { on: id => held.has(id) || tp(id), hit: id => hits.has(id), get x() { return this.on('right') - this.on('left'); } };
  const os = {
    st, mem, held, get scr() { return scr; }, get game() { return game; }, get paused() { return paused; }, get toast() { return now - toastAt < 2600 ? toast : ''; }, busy: () => st.power && st.tv && !paused && scr !== 'none' && scr !== 'help', lit: () => st.power, onFocus(f) { focus = f; },
    key(id) {
      now = performance.now(); if (held.has(id)) return; held.add(id); if (id === 'power') return power(!st.power); if (id === 'reset') { A.click(); if (st.power) boot(); return; } if (id === 'eject') { A.click(); return eject(); } if (id === 'slot') return st.cart < 0 ? insert(0) : eject();
      if (/^cart\d$/.test(id)) return insert(+id[4]); if (id === 'swap') { if (st.power) power(false); const n = (st.cart + 1) % CARTS.length; st.cart = -1; insert(n); return; } if (id === 'tv') { st.tv = !st.tv; tvAt = now; A.click(); return; } if (id === 'v+' || id === 'v-') { A.vol.v = clamp(A.vol.v + (id === 'v+' ? 1 : -1), 0, 8); beep(); return say('音量 ' + A.vol.v); } if (id === 'focus') return focus && focus(); if (id === 'scan') { st.scan = !st.scan; return say(st.scan ? '掃描線：開' : '掃描線：關'); }
      if (NAMES.has(id)) { hits.add(id); if (!(scr === 'game' && !paused)) A.click(); if (st.power) nav(id); }
    },
    up(id) { held.delete(id); }, release() { held.clear(); }, stick() {}, longKey() {}, charge() {}, coverOpened() {}, coverClosed() {}, incoming() { power(!st.power); },
    touch(kind, x, y) { x = x * GW / 256; if (!st.tv) { if (kind === 'down') { st.tv = true; tvAt = now; } return; } if (!st.power) { if (kind === 'down') say('推主機的電源開關開機'); return; } if (scr === 'game' && !paused) { if (kind === 'down' && y < 26) return pause(true); if (kind === 'down') { if (game.id === 'fox' && (y < 112 || x >= 86 && x <= 170)) hits.add('b'); if (game.id === 'drop' && x >= 86 && x <= 170 && y <= 170) hits.add('a'); } aim = kind === 'up' ? null : [x, y]; return; } aim = null; if (kind === 'down') { const z = zones.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); if (z) z[4](); } },
    frame(G) {
      now = performance.now(); const dt = Math.min(.05, (now - prev) / 1000); prev = now; pads(); st.lock = Math.max(0, st.lock - dt * 4); zones.length = 0; const g = fg; g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; box(g, 0, 0, GW, GH, '#000'); if (st.tv) { if (st.power) draw(g, dt, (now - at) / 1000); else { txt(g, 'ビデオ 1', 244, 18, { align: 'right', size: 14, color: '#58e070', edge: 0 }); } } hits.clear();
      const a = now - toastAt; if (st.tv && toast && a < 2600) { g.globalAlpha = clamp((2600 - a) / 400, 0, 1); g.font = '700 11px "Avenir Next","PingFang TC",sans-serif'; const w = g.measureText(toast).width + 18; box(g, 128 - w / 2, 190, w, 20, '#101420'); txt(g, toast, 128, 200.5, { align: 'center', size: 11, edge: 0 }); g.globalAlpha = 1; }
      G.save(); G.imageSmoothingEnabled = false; G.drawImage(fb, 0, 0, GW, GH); if (st.tv && st.scan) { if (!lines) { lines = document.createElement('canvas'); lines.width = 4; lines.height = GH * 4; const q = lines.getContext('2d'); q.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 3; y < GH * 4; y += 4) q.fillRect(0, y, 4, 1); } G.drawImage(lines, 0, 0, GW, GH); }
      const p = (now - tvAt) / 380; if (p < 1) { G.fillStyle = '#050608'; const h = st.tv ? GH / 2 * (1 - p * p) : GH / 2; G.fillRect(0, 0, GW, h); G.fillRect(0, GH - h, GW, h); G.fillStyle = `rgba(230,240,255,${1 - p})`; const w = st.tv ? GW : GW * (1 - p); G.fillRect(128 - w / 2, 111, w, 2); } G.restore();
    },
  };
  const PM = ['b', 'a', 'y', 'x', 'l', 'r', '', '', 'select', 'start', '', '', 'up', 'down', 'left', 'right'], was = {}; // 實體手把（標準對應）
  function pads() { const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'); if (!p) return; const ax = { left: p.axes[0] < -.5, right: p.axes[0] > .5, up: p.axes[1] < -.5, down: p.axes[1] > .5 }; PM.forEach((id, i) => { if (!id) return; const v = !!(p.buttons[i] && p.buttons[i].pressed) || !!ax[id]; if (v !== !!was[id]) { was[id] = v; v ? os.key(id) : os.up(id); } }); }
  function draw(g, dt, a) {
    if (scr === 'none') return; const C = CARTS[st.cart]; if (!C) return;
    if (scr === 'logo') { g.globalAlpha = clamp(a < 1.5 ? a * 3 : (2 - a) * 2, 0, 1); txt(g, '原創卡匣遊戲', 128, 104, { align: 'center', size: 18 }); txt(g, 'Fan-made, not a Nintendo product', 128, 126, { align: 'center', size: 9, color: '#a8b0c0', edge: 0 }); g.globalAlpha = 1; if (a > 2) go('title'); return; }
    if (scr === 'title' || scr === 'help') { TITLE[C.id](g, now / 1000); if (scr === 'help') { box(g, 16, 40, 224, 144, 'rgba(12,16,36,.88)'); txt(g, '操作說明', 128, 58, { align: 'center', size: 15, color: '#ffe080' }); C.help.forEach((s, i) => txt(g, s, 34, 84 + i * 21, { size: 13, edge: 0 })); txt(g, '按任意鍵返回', 128, 172, { align: 'center', size: 10, edge: 0, color: '#a8b0c0' }); zones.push([0, 0, 256, 224, () => nav('b')]); return; }
      txt(g, C.name, 128, 62, { align: 'center', size: 42, edge: '#182048', color: '#fff' }); txt(g, C.kind, 128, 96, { align: 'center', size: 12, color: '#ffe080' }); if (a * 1.6 % 1 < .65) txt(g, 'PRESS START', 128, 194, { align: 'center', size: 14 }); txt(g, 'SELECT 操作說明', 128, 211, { align: 'center', size: 10 }); const m = mem[C.id]; if (m) txt(g, '最佳 ' + (C.id === 'sky' ? m.toFixed(2) + ' 秒' : m + (C.id === 'fox' ? ' 封' : ' 分')), 248, 12, { align: 'right', size: 10 }); zones.push([0, 203, 256, 21, () => nav('select')], [0, 0, 256, 203, () => nav('start')]); return; }
    if (scr === 'game') { if (!paused) { game.step(dt, pad); if (mus !== game.music) tune(game.music); } game.draw(g); if (paused) { box(g, 0, 0, 256, 224, 'rgba(8,10,24,.6)'); txt(g, '暫停', 128, 70, { align: 'center', size: 20 }); PAUSE.forEach(([n], i) => { const y = 104 + i * 24; if (i === pick) box(g, 78, y - 11, 100, 22, '#d84838'); txt(g, n, 128, y + .5, { align: 'center', size: 14, edge: 0 }); zones.push([78, y - 12, 100, 24, () => PAUSE[i][1]()]); }); } else if (game.over) { tune(-1); go('result'); } return; }
    if (scr === 'result') { game.draw(g); box(g, 0, 0, 256, 224, 'rgba(8,10,24,.66)'); const [x, y] = game.result(); txt(g, x, 128, 84, { align: 'center', size: 24, color: '#ffe080' }); txt(g, y, 128, 114, { align: 'center', size: 12 }); txt(g, 'START 再玩一次', 128, 154, { align: 'center', size: 13 }); txt(g, 'SELECT 回標題', 128, 176, { align: 'center', size: 13 }); zones.push([40, 142, 176, 22, () => nav('start')], [40, 166, 176, 22, () => nav('select')]); }
  }
  return os;
}
