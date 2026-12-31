// Game Boy Color：電源、卡匣、電池、變壓器、反射式螢幕。沒有主機選單，開機動畫後直接進卡匣，和實機一樣
import * as A from './audio.js';
import { GW, GH, R, T, quest, sub, brick, frog, music, musicTick, mute, PALS, ART } from './gbcgames.js';
export const CARTS = [
  { id: 'quest', name: '小狐與三顆種子', big: ['小狐與', '三顆種子'], kind: '俯視冒險', make: quest, c: '#ffe080', best: v => `最快 ${v / 60 | 0}:${String(v % 60).padStart(2, '0')}`, help: ['十字鍵　走路', 'A　揮木棒、割草', 'B　說話、調查', '慢慢推得動圓石'] },
  { id: 'sub', name: '泡泡潛艇', big: ['泡泡潛艇'], kind: '橫向射擊', make: sub, c: '#ffffff', best: v => `最高 ${v}`, help: ['十字鍵　移動', '按住 A　連射', '吃 P　火力加強', '最後有章魚大王'] },
  { id: 'brick', name: '企鵝敲冰磚', big: ['企鵝敲冰磚'], kind: '打磚塊', make: brick, c: '#182848', best: v => `最高 ${v}`, help: ['← →　移動', 'A　發球', '按住 B　加速', '四關，吃道具變強'] },
  { id: 'frog', name: '跳跳蛙', big: ['跳跳蛙'], kind: '黑白卡匣', make: frog, mono: true, c: '#000000', best: v => `最佳 ${v} 步`, help: ['十字鍵　跳一格', 'A　往前跳', '開機時按住方向鍵', '和 A、B 可換配色'] },
];
const PAD = new Set(['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select']), SRAM = 'gbc.sram', cl = (v, a, b) => Math.max(a, Math.min(b, v)), HOURS = 10;
export const LIGHT = [['明亮', 1, 0], ['室內', .8, .06], ['昏暗', .34, .2]];

export function createGbc() {
  let now = performance.now(), prev = now, at = now, scr = 'off', game = null, paused = false, pick = 0, toast = '', toastAt = -9e9, focus = null, acc = 0, seq = '', crash = null, ghost = false; const held = new Set(), hits = new Set(), zones = [];
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(SRAM)) || {}; } catch { /* 忽略 */ }
  const st = { power: false, cart: 0, bat: 1, batIn: true, dc: false, phones: false, light: 0, pal: 'right+a' }, say = s => { toast = s; toastAt = now; }, go = s => { scr = s; at = now; }, beep = (f = 740, d = .05) => A.tone(f, d, { type: 'square', g: .04 });
  const juice = () => st.dc || st.batIn && st.bat > 0, fb = document.createElement('canvas'); fb.width = GW; fb.height = GH; const g = fb.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
  const io = { load: id => mem[id], save(id, v) { mem[id] = v; try { localStorage.setItem(SRAM, JSON.stringify(mem)); } catch { /* 忽略 */ } } };
  const cut = () => { game = null; paused = false; crash = null; mute(); go('off'); }, boot = () => { game = null; paused = false; crash = null; mute(); st.pal = 'right+a'; seq = ''; go('logo'); [523, 659, 784, 1047, 1319].forEach((f, i) => A.tone(f, .09, { type: 'square', g: .03, at: .35 + i * .14 })); A.tone(2093, .6, { type: 'square', g: .03, at: 1.25 }); };
  const power = v => { A.click(); if (v === st.power) return; st.power = v; if (!v) return cut(); if (!juice()) { say(st.batIn ? '電池沒電了，換電池或接變壓器' : '沒有電池，裝回電池或接變壓器'); return; } boot(); };
  const lost = why => { if (st.power && !juice()) { cut(); say(why); } else if (st.power && scr === 'off') boot(); };
  const begin = () => { game = CARTS[st.cart].make(io); paused = false; pick = 0; go('game'); music(game.music); }, pause = v => { paused = v; pick = 0; beep(v ? 520 : 780); music(v ? null : game.music); }, title = () => { game = null; paused = false; mute(); go('title'); };
  const PAUSE = [['繼續', () => pause(false)], ['重新開始', begin], ['回標題', title]];
  const pull = () => { if (st.cart < 0) return say('卡槽是空的，點一張卡匣插入'); st.cart = -1; A.slide(); if (st.power && scr !== 'off') { crash = document.createElement('canvas'); crash.width = GW; crash.height = GH; crash.getContext('2d').drawImage(fb, 0, 0); game = null; mute(); go('crash'); beep(131, 1.2); say('開著電源拔卡匣，遊戲當掉了；關掉再開'); } else say('卡匣已拔出'); };
  const insert = i => { if (st.cart === i) return pull(); if (st.cart >= 0 || st.power) { const on = st.power; if (on) { st.power = false; cut(); } st.cart = i; A.slide(); say(`插入《${CARTS[i].name}》${on ? '，已先關機' : ''}`); return; } st.cart = i; A.slide(); say(`插入《${CARTS[i].name}》，推電源開關開機`); };
  function nav(id) {
    const d = id === 'down' ? 1 : id === 'up' ? -1 : 0, ok = id === 'start' || id === 'a';
    if (scr === 'title') { if (now - at < 250) return; if (ok) { beep(990); begin(); } else if (id === 'select' || id === 'b') { beep(); go('help'); } } else if (scr === 'help') { if (now - at > 200) { beep(); go('title'); } } else if (scr === 'result') { if (now - at > 600) { if (ok) { beep(990); begin(); } else if (id === 'b' || id === 'select') title(); } }
    else if (scr === 'game') { if (id === 'start') { pause(!paused); hits.clear(); } else if (paused) { if (d) { pick = (pick + d + 3) % 3; beep(); } else if (ok) { PAUSE[pick][1](); hits.clear(); } else if (id === 'b') { pause(false); hits.clear(); } } }
  }
  const pad = { on: id => held.has(id), hit: id => hits.has(id) }, combo = () => { const d = ['up', 'down', 'left', 'right'].find(k => held.has(k)); if (d) { const k = d + (held.has('a') ? '+a' : held.has('b') ? '+b' : ''); if (k !== seq) { seq = k; st.pal = k; beep(1175, .04); } } };
  const os = {
    st, mem, held, fb, get scr() { return scr; }, get game() { return game; }, get paused() { return paused; }, get toast() { return now - toastAt < 3200 ? toast : ''; }, busy: () => st.power && !paused && !['off', 'help', 'crash'].includes(scr), lit: () => st.power, onFocus(f) { focus = f; }, say,
    led: () => !st.power || scr === 'off' ? 0 : st.dc ? 1 : st.bat > .12 ? 1 : .15 + st.bat * 4, // 電池快沒電時，紅燈會先變暗
    key(id) {
      now = performance.now(); if (held.has(id)) return; held.add(id); if (id === 'power') return power(!st.power); if (id === 'slot') return st.cart < 0 ? insert(0) : pull(); if (/^cart\d$/.test(id)) return insert(+id[4]); if (id === 'swap') { const on = st.power; insert((st.cart + 1) % CARTS.length); if (on) { st.power = true; if (juice()) boot(); say(`換成《${CARTS[st.cart].name}》，重新開機`); } return; }
      if (id === 'v+' || id === 'v-') { A.vol.v = cl(A.vol.v + (id === 'v+' ? 1 : -1), 0, 8); A.click(); return say('音量 ' + A.vol.v); } if (id === 'focus') return focus && focus(); if (id === 'lamp') { st.light = (st.light + 1) % 3; A.click(); return say(`房間光線：${LIGHT[st.light][0]}${st.light === 2 ? '。螢幕沒有背光，會看不清楚' : ''}`); }
      if (id === 'phones') { st.phones = !st.phones; A.click(); return say(st.phones ? '插入耳機，喇叭靜音' : '拔掉耳機'); }
      if (id === 'bat') { st.batIn = !st.batIn; A.click(); if (st.batIn) st.bat = 1; say(st.batIn ? '裝入兩顆新的 3 號電池' : '取出電池'); return lost('電池拿掉，電源斷了'); } if (id === 'drain') { st.bat = st.bat > .3 ? .1 : st.bat > .05 ? 0 : 1; return say(st.bat === 1 ? '換成兩顆新電池' : st.bat > .05 ? '快轉：電池快沒電，紅燈變暗了' : '快轉：電池用完了'); }
      if (PAD.has(id)) { hits.add(id); if (st.power && scr !== 'off' && scr !== 'crash') nav(id); }
    },
    up(id) { held.delete(id); }, release() { held.clear(); }, stick() {}, longKey() {}, charge(v) { st.dc = v; A.click(); say(v ? '接上 3V 變壓器，不耗電池' : '拔掉變壓器'); lost('變壓器拔掉，電源斷了'); }, coverOpened() { say('電池蓋打開，點電池可以取出'); }, coverClosed() { if (!st.batIn) say('蓋上了，但裡面沒有電池'); }, incoming() { power(!st.power); },
    touch(kind, x, y) { if (kind !== 'down') return; now = performance.now(); if (!st.power) return say('推右側的電源開關開機'); if (scr === 'game' && !paused) return pause(true); const z = zones.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); if (z) z[4](); },
    frame(G) {
      now = performance.now(); const el = Math.min(1, (now - prev) / 1000); prev = now; pads(); if (st.power && scr !== 'off' && !st.dc) { st.bat = Math.max(0, st.bat - el / (HOURS * 3600)); if (!juice()) lost('電池用完了，畫面消失'); }
      zones.length = 0; const n = now / 16.67 | 0;
      if (scr === 'game' && !paused) { acc = Math.min(acc + el * 60, 45); while (acc >= 1 && !game.over) { acc--; game.tick(pad); hits.clear(); } musicTick(el); if (game.over) { mute(); go('result'); } } else { acc = 0; hits.clear(); }
      if (scr !== 'off' && scr !== 'crash') { draw(n, (now - at) / 1000); if (CARTS[st.cart] && CARTS[st.cart].mono && scr !== 'logo') tint(); }
      lcd(G);
    },
  };
  // 黑白卡匣：四階灰換成主機的配色，背景與角色用不同色盤
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  function tint() { const [, bg, ob] = PALS[st.pal], B = bg.map(hex), O = (ob || bg).map(hex), d = g.getImageData(0, 0, GW, GH), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = p[i], k = v > 212 ? 0 : v > 128 ? 1 : v > 42 ? 2 : 3, c = v % 85 ? O[k] : B[k]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; } g.putImageData(d, 0, 0); }
  // 反射式彩色液晶：沒有背光，偏灰、對比低，有殘影和看得見的像素格
  let mask = null; const old = document.createElement('canvas'); old.width = GW; old.height = GH; const og = old.getContext('2d');
  function lcd(G) {
    const S = 6, [, lum, blk] = LIGHT[st.light]; G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.imageSmoothingEnabled = false; const W = GW * S, H = GH * S;
    if (scr === 'off') { ghost = false; G.fillStyle = '#8d9188'; G.fillRect(0, 0, W, H); } else { if (!ghost) { og.globalAlpha = 1; og.drawImage(fb, 0, 0); ghost = true; } og.globalAlpha = .62; og.drawImage(fb, 0, 0); G.fillStyle = '#c9ccbf'; G.fillRect(0, 0, W, H); G.globalAlpha = .9; G.drawImage(old, 0, 0, W, H); G.globalAlpha = 1; if (scr === 'crash') { G.globalAlpha = 1; } }
    if (!mask) { mask = document.createElement('canvas'); mask.width = W; mask.height = H; const m = mask.getContext('2d'); for (let x = 0; x < GW; x++) { m.fillStyle = 'rgba(40,46,40,.2)'; m.fillRect(x * S + S - 1, 0, 1, H); ['rgba(255,60,60,.05)', 'rgba(60,220,80,.05)', 'rgba(70,90,255,.06)'].forEach((c, i) => { m.fillStyle = c; m.fillRect(x * S + i * 2, 0, 2, H); }); } m.fillStyle = 'rgba(40,46,40,.2)'; for (let y = 0; y < GH; y++) m.fillRect(0, y * S + S - 1, W, 1); const q = m.createLinearGradient(0, 0, W * .5, H); q.addColorStop(0, 'rgba(255,255,255,.1)'); q.addColorStop(.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(0,0,0,.12)'); m.fillStyle = q; m.fillRect(0, 0, W, H); }
    G.drawImage(mask, 0, 0); G.fillStyle = `rgba(14,17,16,${1 - lum})`; G.fillRect(0, 0, W, H); if (blk) { G.fillStyle = `rgba(90,100,92,${blk * lum})`; G.fillRect(0, 0, W, H); } { const s = G.createLinearGradient(0, 0, 0, S * 5); s.addColorStop(0, 'rgba(0,0,0,.42)'); s.addColorStop(1, 'rgba(0,0,0,0)'); G.fillStyle = s; G.fillRect(0, 0, W, S * 5); const l = G.createLinearGradient(0, 0, S * 3, 0); l.addColorStop(0, 'rgba(0,0,0,.3)'); l.addColorStop(1, 'rgba(0,0,0,0)'); G.fillStyle = l; G.fillRect(0, 0, S * 3, H); } G.restore();
  }
  const PM = ['b', 'a', '', 'b', '', '', '', '', 'select', 'start', '', '', 'up', 'down', 'left', 'right'], was = {}; // 實體手把（標準對應）
  function pads() { const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'); if (!p) return; const ax = { left: p.axes[0] < -.5, right: p.axes[0] > .5, up: p.axes[1] < -.5, down: p.axes[1] > .5 }, v = {}; PM.forEach((id, i) => { if (id) v[id] = v[id] || !!(p.buttons[i] && p.buttons[i].pressed) || !!ax[id]; }); for (const id in v) if (v[id] !== !!was[id]) { was[id] = v[id]; v[id] ? os.key(id) : os.up(id); } }
  const COL = ['#e02858', '#f08020', '#e8c020', '#38a848', '#2870d8'], C2 = (s, x, y, c, z) => T(g, s, x, y, c, { a: 'center', z, b: 700 }), box = (y, h) => { R(g, 8, y, 144, h, '#f8f0d8'); R(g, 10, y + 2, 140, h - 4, '#182038'); };
  function draw(n, a) {
    const C = CARTS[st.cart];
    if (scr === 'logo') { // 原創開機動畫：五顆彩球彈進來排好，再浮出字樣
      combo(); R(g, 0, 0, GW, GH, '#f8f8f8'); COL.forEach((c, i) => { const t = cl((a - .25 - i * .14) / .5, 0, 1), y = 62 - (1 - t) * 90 - Math.abs(Math.sin(t * Math.PI * 1.5)) * 18 * (1 - t), x = 44 + i * 18, r = 7; if (t <= 0) return; for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j) | 0; R(g, x - w, y + j, w * 2 + 1, 1, c); } R(g, x - 3, y - 4, 3, 2, '#ffffff'); });
      if (a > 1.2) { C2('掌上彩色遊戲機', 80, 86, '#303850', 13); T(g, '原創開機畫面 · 愛好者重現', 80, 128, '#8890a0', { a: 'center', z: 9 }); } if (C && C.mono && seq) C2(`配色：${PALS[st.pal][0]}`, 80, 108, '#d02848', 11); if (!C && a > 2.4) { R(g, 0, 40, GW, 60, '#f8f8f8'); C2('沒有卡匣', 80, 62, '#303850', 14); T(g, '關機後插入卡匣', 80, 84, '#303850', { a: 'center' }); } if (C && a > 2.7) go('title'); return;
    }
    if (!C) return;
    if (scr === 'title' || scr === 'help') { ART[C.id](g, n); if (scr === 'help') { box(14, 116); C2('操作說明', 80, 27, '#ffe080', 12); C.help.forEach((s, i) => T(g, s, 18, 48 + i * 18, '#ffffff')); C2('按任意鍵返回', 80, 121, '#90a0c8', 9); zones.push([0, 0, GW, GH, () => nav('b')]); return; }
      const dark = C.c === '#182848' || C.mono, e = dark ? '#ffffff' : '#182038'; C.big.forEach((s, i) => { const y = C.big.length > 1 ? 41 + i * 26 : C.mono ? 36 : C.id === 'brick' ? 42 : 42, z = C.big.length > 1 ? 23 : s.length > 4 ? 26 : 32; for (const [x, k] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [0, 2]]) C2(s, 80 + x, y + k, e, z); C2(s, 80, y, C.c, z); }); const lb = (s, y, z) => { for (const [x, k] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) T(g, s, 80 + x, y + k, e, { a: 'center', z, b: 700 }); T(g, s, 80, y, C.mono ? '#000000' : dark ? '#182848' : '#ffffff', { a: 'center', z, b: 700 }); };
      if (C.id !== 'quest') lb(C.kind, C.mono ? 58 : 66, 10); if (n % 60 < 38) lb('按 START 開始', 123, 11); lb(mem[C.id] ? C.best(mem[C.id]) : 'SELECT 看說明', 137, 9); zones.push([0, 129, GW, 15, () => nav('select')], [0, 0, GW, 129, () => nav('start')]); return; }
    if (scr === 'game') { game.draw(g, n); if (paused) { box(26, 92); C2('暫停', 80, 40, '#ffe080', 14); PAUSE.forEach(([s], i) => { const y = 62 + i * 18; if (i === pick) R(g, 34, y - 8, 92, 16, '#d02848'); C2(s, 80, y, '#ffffff', 12); zones.push([30, y - 9, 100, 18, () => PAUSE[i][1]()]); }); } return; }
    if (scr === 'result') { game.draw(g, n); const [x, y] = game.result(); box(34, 78); C2(x, 80, 50, '#ffe080', 15); C2(y, 80, 70, '#ffffff', 12); C2('A 再玩　B 回標題', 80, 96, '#a8c0f0', 11); zones.push([8, 84, 72, 26, () => nav('a')], [80, 84, 72, 26, () => nav('b')]); }
  }
  return os;
}
