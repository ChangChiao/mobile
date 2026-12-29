// 遊戲主機系統：電源、光碟、記憶卡、手把輸入、開機畫面與選單。畫面為原創設計，邏輯解析度 400 x 300
import * as A from './audio.js';
import { GW, GH, clamp, clock, txt, race, star } from './ps2games.js';
const AMBER = '#ffc46a', DIM = 'rgba(255,255,255,.6)', CARD = 'ps2.card';
export const DISCS = [{ id: 'race', name: '霧港飛車', kind: '競速', make: race, a: '#e2513f', b: '#ffc27a' }, { id: 'star', name: '星塵航線', kind: '射擊', make: star, a: '#2f6f8a', b: '#8a4a9a' }];
export const NAMES = { up: '↑', down: '↓', left: '←', right: '→', tri: '△', cir: '○', crs: '✕', sqr: '□', l1: 'L1', l2: 'L2', r1: 'R1', r2: 'R2', ls: 'L3', rs: 'R3', start: 'START', select: 'SELECT' };

export function createPs2(spec, hw) {
  let now = performance.now(), prev = now, scr = null, at = now, held = new Set(), menu = 0, sub = 0, game = null, paused = false, pick = 0, tvAt = now, resetAt = 0, toast = '', toastAt = -9e9, wipe = -1, edge = 0, aim = null, tapped = null, focus = null, lines = null;
  const ax = { ls: [0, 0], rs: [0, 0] }, key2 = { ls: [0, 0], rs: [0, 0] }, zones = [];
  let mem = {}; try { mem = JSON.parse(localStorage.getItem(CARD)) || {}; } catch { /* 忽略 */ } const store = () => { try { localStorage.setItem(CARD, JSON.stringify(mem)); } catch { /* 忽略 */ } };
  const st = { mains: true, power: 'standby', tv: true, disc: 0, tray: false, card: true, analog: true, rumble: 0, vib: true, scan: true, spin: 0 };
  const say = s => { toast = s; toastAt = now; }, go = (s, i = 0) => { scr = s; at = now; sub = i; wipe = -1; };
  const quit = () => { game = null; paused = false; aim = null; A.stop(); };
  const boot = () => { quit(); st.power = 'on'; menu = 0; go('boot'); [220, 330, 440, 554, 660].forEach((f, i) => A.tone(f, 2.6 - i * .3, { type: 'triangle', g: .05, at: .5 + i * .32 })); };
  const off = () => { quit(); st.power = st.mains ? 'standby' : 'off'; scr = null; A.tone(300, .12, { g: .05 }); };
  const io = { load: id => st.card ? mem[id] : null, save(id, v) { if (st.card) { mem[id] = v; store(); } }, card: () => st.card, rumble: v => { if (st.vib) st.rumble = Math.max(st.rumble, v); } };
  const run = () => { if (st.tray) return say('請先關上光碟托盤'), 0; if (st.disc < 0) return say('沒有光碟。打開托盤，再按光碟位置放入'), 0; go('load'); };
  const begin = () => { game = DISCS[st.disc].make(io); paused = false; go('game'); A.play(game.music, { g: .45 }); };
  const beep = (f = 740) => A.tone(f, .06, { type: 'triangle', g: .07 });
  const vec = side => { const k = key2[side], a = ax[side]; return st.analog ? [clamp(a[0] + k[0], -1, 1), clamp(a[1] + k[1], -1, 1)] : [0, 0]; };
  const pad = { on: id => held.has(id), get x() { return clamp(vec('ls')[0] + held.has('right') - held.has('left'), -1, 1); }, get y() { return clamp(vec('ls')[1] + held.has('down') - held.has('up'), -1, 1); }, get rx() { return { x: vec('rs')[0], y: vec('rs')[1] }; }, get aim() { return aim && [clamp((aim[0] - 200) / 2, -118, 118), clamp((aim[1] - 150) / 2, -78, 70)]; } };
  const MENU = [['開始光碟', run], ['記憶卡', () => go('card')], ['手把測試', () => go('test')], ['系統設定', () => go('set')], ['操作說明', () => go('help')]];
  const SET = [['手把震動', () => st.vib ? '開' : '關', () => { st.vib = !st.vib; io.rumble(1); }], ['掃描線', () => st.scan ? '開' : '關', () => { st.scan = !st.scan; }], ['音量', () => '▮'.repeat(A.vol.v) + '▯'.repeat(8 - A.vol.v), d => { A.vol.v = d ? clamp(A.vol.v + d, 0, 8) : (A.vol.v + 1) % 9; }]];
  const PAUSE = [['繼續', () => { paused = false; }], ['重新開始', begin], ['回主選單', () => { quit(); go('menu'); }]];
  const TKEYS = { w: ['ls', 1, -1], s: ['ls', 1, 1], a: ['ls', 0, -1], d: ['ls', 0, 1], t: ['rs', 1, -1], g: ['rs', 1, 1], f: ['rs', 0, -1], h: ['rs', 0, 1] };
  const swap = () => { st.disc = st.disc + 1 >= DISCS.length ? -1 : st.disc + 1; A.click(); say(st.disc < 0 ? '已取出光碟' : '放入《' + DISCS[st.disc].name + '》'); };
  const eject = () => { if (!st.mains || st.power === 'off') return; const v = !st.tray; hw.cover(v); v ? os.coverOpened() : os.coverClosed(); };
  function nav(id) { // 選單操作
    const d = id === 'down' ? 1 : id === 'up' ? -1 : 0, ok = id === 'crs' || id === 'start' || id === 'cir', back = id === 'tri';
    if (scr === 'menu') { if (d) { menu = (menu + d + MENU.length) % MENU.length; beep(); } else if (ok) { beep(990); MENU[menu][1](); } }
    else if (scr === 'set') { if (d) { sub = (sub + d + SET.length) % SET.length; beep(); } else if (id === 'left' || id === 'right') { SET[sub][2](id === 'right' ? 1 : -1); beep(); } else if (id === 'crs' || id === 'cir') { SET[sub][2](); beep(); } else if (back) go('menu'); }
    else if (scr === 'card') { const L = DISCS.filter(q => mem[q.id]); if (d && L.length) { sub = (sub + d + L.length) % L.length; wipe = -1; beep(); } else if (id === 'sqr' && st.card && L[sub]) { if (wipe === sub) { delete mem[L[sub].id]; store(); sub = 0; wipe = -1; say('已刪除'); } else { wipe = sub; beep(500); } } else if (back || id === 'cir') go('menu'); }
    else if (scr === 'help') { if (back || ok) go('menu'); }
    else if (scr === 'result') { if (now - at > 500) { if (id === 'crs' || id === 'start') begin(); else if (back || id === 'cir') { quit(); go('menu'); } } }
    else if (scr === 'game') { if (id === 'start') { paused = !paused; pick = 0; beep(); paused ? A.stop() : A.play(game.music, { g: .45 }); } else if (paused) { if (d) { pick = (pick + d + 3) % 3; beep(); } else if (id === 'crs' || id === 'cir') { const p = pick; PAUSE[p][1](); if (!p) A.play(game.music, { g: .45 }); } else if (back) { paused = false; A.play(game.music, { g: .45 }); } } }
  }
  const os = {
    st, get held() { return held; }, vec, get scr() { return scr; }, get game() { return game; }, get menu() { return menu; }, get paused() { return paused; }, mem,
    busy: () => st.power === 'on' && (scr === 'game' && !paused || scr === 'boot' || scr === 'test' && held.size > 0), lit: () => st.power === 'on',
    key(id) {
      now = performance.now(); if (id[0] === 'k' && TKEYS[id[1]] && id.length === 2) { const [s, a, v] = TKEYS[id[1]]; key2[s][a] = v; return; }
      if (held.has(id)) return; held.add(id);
      if (id === 'reset') { if (!st.mains) return say('背面的主電源沒有開'); A.click(); if (st.power === 'on') resetAt = now; else boot(); return; }
      if (id === 'eject') { A.click(); return eject(); } if (id === 'mains') { st.mains = !st.mains; A.click(); st.mains ? (st.power = 'standby', say('主電源已開，按前面的電源鍵開機')) : off(); return; }
      if (id === 'disc') { if (st.tray) { if (scr === 'game') { quit(); go('menu'); } swap(); } return; } if (id === 'swap') { if (scr === 'game' || scr === 'load') return say('請先回主選單再換片'); if (!st.tray) { eject(); } swap(); setTimeout(() => { if (st.tray) eject(); }, 1500); return; }
      if (id === 'card') { st.card = !st.card; A.click(); wipe = -1; say(st.card ? '已插入記憶卡' : '已拔出記憶卡'); return; } if (id === 'tv') { st.tv = !st.tv; tvAt = now; A.click(); return; }
      if (id === 'analog') { st.analog = !st.analog; A.click(); say(st.analog ? '類比模式：開' : '類比模式：關，搖桿停用'); return; } if (id === 'v+' || id === 'v-') { A.vol.v = clamp(A.vol.v + (id === 'v+' ? 1 : -1), 0, 8); beep(); say('音量 ' + A.vol.v); return; }
      if (id === 'focus') return focus && focus(); if (NAMES[id]) { A.click(); if (st.power === 'on') nav(id); }
    },
    up(id) { if (id[0] === 'k' && TKEYS[id[1]] && id.length === 2) { const [s, a, v] = TKEYS[id[1]]; if (key2[s][a] === v) key2[s][a] = 0; return; } if (!held.delete(id)) return; if (id === 'reset' && resetAt) { resetAt = 0; if (st.power === 'on') boot(); } },
    stick(id, x, y) { ax[id] = [x, y]; }, onFocus(f) { focus = f; },
    release() { held.clear(); }, longKey() {}, charge() {}, slideOpened() {}, slideClosed() {},
    incoming() { if (!st.mains) return say('背面的主電源沒有開'); A.click(); st.power === 'on' ? off() : boot(); },
    coverOpened() { st.tray = true; if (scr === 'game' || scr === 'load') { quit(); go('menu'); say('光碟已退出'); } }, coverClosed() { st.tray = false; if (scr === 'menu' && st.disc >= 0) say('讀到《' + DISCS[st.disc].name + '》'); },
    touch(kind, x, y) { // 直接點電視：選單可點，遊戲中按住就能操控
      if (!st.tv || st.power !== 'on') { if (kind === 'down' && !st.tv) { st.tv = true; tvAt = now; } return; }
      if (scr === 'game' && !paused) { if (kind === 'down' && y < 60 && x > 160 && x < 240) return nav('start'); aim = kind === 'up' ? null : [x, y]; if (kind === 'down') { held.add('t'); } if (kind === 'up') held.delete('t'); return; }
      if (kind === 'down') { const z = zones.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); tapped = z; if (z) z[4](); }
    },
    frame(g, t) {
      now = performance.now(); const dt = Math.min(.05, (now - prev) / 1000); prev = now; pads(); st.rumble = Math.max(0, st.rumble - dt * 3); if (held.has('reset') && resetAt && now - resetAt > 900) { resetAt = 0; off(); say(''); }
      st.spin = st.power === 'on' && !st.tray && st.disc >= 0 ? Math.min(1, st.spin + dt * .5) : Math.max(0, st.spin - dt * .7); zones.length = 0;
      const v = vec('ls'), e = Math.abs(v[1]) > .6 ? Math.sign(v[1]) : 0; if (e !== edge) { edge = e; if (e && st.power === 'on' && (scr !== 'game' || paused)) nav(e > 0 ? 'down' : 'up'); }
      g.save(); g.fillStyle = '#050608'; g.fillRect(0, 0, GW, GH);
      if (st.tv) { if (st.power === 'on') draw(g, dt, now - at); else { txt(g, 'AV 1', 380, 24, { size: 17, align: 'right', color: '#7be38a', bold: 1 }); txt(g, st.mains ? '沒有訊號，請開啟主機電源' : '沒有訊號，主機背面的主電源關著', 200, 150, { align: 'center', color: DIM }); } }
      const a = now - toastAt; if (st.tv && toast && a < 2600) { g.globalAlpha = clamp((2600 - a) / 400, 0, 1); g.font = '500 14px ' + '"Avenir Next","PingFang TC",sans-serif'; const w = g.measureText(toast).width + 28; g.fillStyle = 'rgba(8,8,16,.82)'; g.beginPath(); g.roundRect(200 - w / 2, 244, w, 28, 6); g.fill(); txt(g, toast, 200, 258, { align: 'center' }); g.globalAlpha = 1; }
      if (st.tv && st.scan) { if (!lines) { lines = document.createElement('canvas'); lines.width = 4; lines.height = 900; const q = lines.getContext('2d'); q.fillStyle = 'rgba(0,0,0,.17)'; for (let y = 0; y < 900; y += 3) q.fillRect(0, y, 4, 1); } g.drawImage(lines, 0, 0, 4, 900, 0, 0, GW, GH); }
      const p = (now - tvAt) / 380; if (p < 1) { const h = st.tv ? GH / 2 * (1 - p * p) : GH / 2 * Math.min(1, p * 1.4); g.fillStyle = '#050608'; if (st.tv) { g.fillRect(0, 0, GW, h); g.fillRect(0, GH - h, GW, h); } else { g.fillRect(0, 0, GW, GH); } g.fillStyle = `rgba(230,240,255,${1 - p})`; const w = st.tv ? GW : GW * (1 - p); g.fillRect(200 - w / 2, 149, w, 2); }
      g.restore();
    },
  };
  // 實體手把（標準對應）
  const PADMAP = ['crs', 'cir', 'sqr', 'tri', 'l1', 'r1', 'l2', 'r2', 'select', 'start', 'ls', 'rs', 'up', 'down', 'left', 'right'], was = []; let had = false;
  function pads() { const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'); if (!p) { if (had) { had = false; ax.ls = [0, 0]; ax.rs = [0, 0]; PADMAP.forEach((id, i) => { if (was[i]) os.up(id); was[i] = false; }); } return; } if (!had) { had = true; say('已接上實體手把'); } PADMAP.forEach((id, i) => { const v = !!(p.buttons[i] && p.buttons[i].pressed); if (v !== !!was[i]) { was[i] = v; v ? os.key(id) : os.up(id); } }); const z = v => Math.abs(v) < .14 ? 0 : v; ax.ls = [z(p.axes[0]), z(p.axes[1])]; ax.rs = [z(p.axes[2]), z(p.axes[3])]; }

  function sea(g, t, lift = 1) { // 夜海：一格格起伏的光點
    let q = g.createLinearGradient(0, 0, 0, GH); q.addColorStop(0, '#0d0a18'); q.addColorStop(.52, '#2a1a38'); q.addColorStop(.56, '#5a2f45'); q.addColorStop(.6, '#1a1226'); q.addColorStop(1, '#07060d'); g.fillStyle = q; g.fillRect(0, 0, GW, GH);
    for (let r = 0; r < 15; r++) { const z = 1.05 + r * .42, k = 1 / z; for (let i = -13; i <= 13; i++) { const h = (Math.sin(i * .6 + t * .0009 + r * .5) + Math.sin(i * .27 - t * .0006 + r)) * .5, x = 200 + i * 38 * k, y = 168 + (125 - h * 26 * lift) * k * lift; if (x < 0 || x > GW || y > GH) continue; const s = 2.6 * k + .5; g.fillStyle = `rgba(255,${190 + h * 40 | 0},${120 + h * 60 | 0},${clamp((.25 + h * .5 + .3) * Math.min(1, k * 2), .05, 1)})`; g.fillRect(x - s / 2, y - s / 2, s, s); } }
  }
  const head = (g, s, foot) => { txt(g, s, 28, 32, { size: 21, bold: 1 }); g.fillStyle = 'rgba(255,196,106,.6)'; g.fillRect(28, 49, 344, 1); txt(g, foot, 372, 284, { size: 12, align: 'right', color: DIM }); };
  const rowOf = (g, i, n, y, w, fn) => { zones.push([28, y - 14, w, 28, fn]); if (i === n) { g.fillStyle = 'rgba(255,196,106,.2)'; g.fillRect(28, y - 14, w, 28); g.fillStyle = AMBER; g.fillRect(28, y - 14, 3, 28); } };
  const backZone = () => zones.push([250, 270, 140, 28, () => nav('tri')]);
  function draw(g, dt, a) {
    if (scr === 'boot') { const p = clamp(a / 3000, 0, 1), e = 1 - (1 - p) ** 3; sea(g, now, e); g.fillStyle = `rgba(5,5,10,${1 - clamp(a / 1400, 0, 1)})`; g.fillRect(0, 0, GW, GH); g.fillStyle = `rgba(255,214,150,${Math.sin(p * Math.PI)})`; const w = 340 * e; g.fillRect(200 - w / 2, 150, w, 1.4); g.globalAlpha = clamp((a - 1100) / 800, 0, 1); txt(g, 'PlayStation 2', 200, 116, { size: 30, align: 'center' }); txt(g, '愛好者網頁重現', 200, 182, { size: 12, align: 'center', color: DIM }); g.globalAlpha = 1; if (a > 3900) { go('menu'); if (st.disc >= 0 && !st.tray) say('讀到《' + DISCS[st.disc].name + '》'); } return; }
    if (scr === 'load') { const d = DISCS[st.disc]; g.fillStyle = '#08070e'; g.fillRect(0, 0, GW, GH); g.save(); g.translate(200, 120); g.rotate(a * .006); for (let i = 0; i < 24; i++) { g.fillStyle = `hsl(${i * 15},55%,${58 + i % 3 * 8}%)`; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46, i * .2618, i * .2618 + .27); g.fill(); } g.fillStyle = '#08070e'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.restore(); txt(g, d.name, 200, 200, { size: 26, align: 'center', bold: 1 }); txt(g, '讀取中' + '．'.repeat(1 + (a / 350 | 0) % 3), 200, 230, { align: 'center', color: DIM }); if (a > 1900) begin(); return; }
    if (scr === 'game') {
      if (!paused) { const touch = { ...pad, on: id => held.has(id) || held.has('t') && id === 'crs', x: game.id === 'race' && aim ? clamp((aim[0] - 200) / 110, -1, 1) : pad.x, y: pad.y, rx: pad.rx, aim: game.id === 'star' ? pad.aim : null }; game.step(dt, touch); } game.draw(g);
      if (paused) { g.fillStyle = 'rgba(6,6,14,.72)'; g.fillRect(0, 0, GW, GH); txt(g, '暫停', 28, 72, { size: 24, bold: 1 }); PAUSE.forEach(([n], i) => { const y = 120 + i * 34; rowOf(g, i, pick, y, 200, () => { pick = i; nav('crs'); }); txt(g, n, 42, y, { size: 16 }); }); } else if (game.over) { A.stop(); go('result'); } return;
    }
    if (scr === 'result') { game.draw(g); g.fillStyle = 'rgba(6,6,14,.72)'; g.fillRect(0, 0, GW, GH); const [x, y] = game.result(); txt(g, x, 200, 112, { size: 24, align: 'center', bold: 1 }); txt(g, y, 200, 146, { size: 15, align: 'center', color: AMBER }); txt(g, '✕ 再玩一次', 120, 210, { align: 'center' }); txt(g, '△ 回主選單', 280, 210, { align: 'center' }); zones.push([60, 194, 120, 32, () => nav('crs')], [220, 194, 120, 32, () => nav('tri')]); return; }
    sea(g, now);
    if (scr === 'menu') {
      txt(g, 'PS2 主選單', 28, 32, { size: 21, bold: 1 }); const d = new Date(); txt(g, `${d.getMonth() + 1}/${d.getDate()}　${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 372, 32, { align: 'right', color: DIM });
      MENU.forEach(([n], i) => { const y = 78 + i * 31; rowOf(g, i, menu, y, 190, () => { if (menu === i) nav('crs'); else { menu = i; beep(); } }); txt(g, n, 42, y, { size: 16, color: i === menu ? '#fff' : 'rgba(255,255,255,.78)' }); });
      const q = st.tray ? null : DISCS[st.disc]; if (q) { const gr = g.createLinearGradient(248, 64, 372, 200); gr.addColorStop(0, q.a); gr.addColorStop(1, q.b); g.fillStyle = gr; g.fillRect(248, 64, 124, 138); g.fillStyle = 'rgba(255,255,255,.16)'; if (q.id === 'race') { g.beginPath(); g.moveTo(262, 202); g.lineTo(304, 120); g.lineTo(316, 120); g.lineTo(358, 202); g.fill(); } else for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(330, 120, 50 - i * 14, 0, 7); g.fill(); } txt(g, q.name, 310, 88, { size: 20, align: 'center', bold: 1 }); txt(g, q.kind, 310, 187, { size: 13, align: 'center' }); const m = st.card && mem[q.id]; if (m) txt(g, '最佳 ' + (m.time ? clock(m.time) : m.score + ' 分'), 310, 216, { size: 12, align: 'center', color: AMBER }); zones.push([248, 64, 124, 138, run]); } else { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.strokeRect(248.5, 64.5, 124, 138); txt(g, st.tray ? '托盤開著' : '沒有光碟', 310, 126, { align: 'center', color: DIM }); txt(g, '點托盤換片', 310, 146, { size: 12, align: 'center', color: DIM }); }
      txt(g, '✕ 確定　↑↓ 選擇', 372, 284, { size: 12, align: 'right', color: DIM });
    } else if (scr === 'card') {
      head(g, '記憶卡', st.card ? '□ 刪除　△ 返回' : '△ 返回'); backZone(); if (!st.card) return void txt(g, '插槽 1 沒有記憶卡，點主機前面的插槽插入', 200, 140, { align: 'center', color: DIM }); const L = DISCS.filter(q => mem[q.id]), used = L.length * 96; txt(g, `插槽 1　剩餘 ${(8000 - used).toLocaleString()} KB`, 372, 34, { size: 12, align: 'right', color: DIM }); if (!L.length) txt(g, '還沒有存檔，玩完一局會自動儲存最佳成績', 200, 140, { align: 'center', color: DIM });
      L.forEach((q, i) => { const y = 82 + i * 42; rowOf(g, i, sub, y, 344, () => { sub = i; wipe = -1; }); g.fillStyle = q.a; g.fillRect(40, y - 9, 18, 18); txt(g, q.name, 68, y, { size: 16 }); const m = mem[q.id]; txt(g, wipe === i ? '再按一次 □ 刪除' : (m.time ? clock(m.time) + `　第 ${m.place} 名` : m.score + ' 分') + '　96 KB', 362, y, { size: 13, align: 'right', color: wipe === i ? '#ff8a7a' : AMBER }); });
    } else if (scr === 'set') { head(g, '系統設定', '←→ 調整　△ 返回'); backZone(); SET.forEach(([n, v, f], i) => { const y = 82 + i * 36; rowOf(g, i, sub, y, 344, () => { sub = i; f(); }); txt(g, n, 42, y, { size: 16 }); txt(g, v(), 362, y, { size: 15, align: 'right', color: AMBER }); });
    } else if (scr === 'help') { head(g, '操作說明', '△ 返回'); backZone(); ['點手把上的按鍵，或用鍵盤、實體手把', '搖桿用拖的，放開會自己回正', '也能直接點電視選單，遊戲中按住畫面操控', '電源鍵：短按重新開機，按住 1 秒關機', '退片鍵打開托盤，點托盤換另一張光碟', '點主機前面的插槽可插拔記憶卡', '主電源開關在主機背面'].forEach((s, i) => txt(g, s, 28, 76 + i * 27, { size: 14 }));
    } else if (scr === 'test') {
      head(g, '手把測試', '按住 START + SELECT 離開'); zones.push([200, 270, 190, 28, () => go('menu')]); if (held.has('start') && held.has('select')) { held.clear(); return go('menu'); }
      const B = [['up', 74, 104], ['left', 48, 130], ['right', 100, 130], ['down', 74, 156], ['tri', 326, 104], ['sqr', 300, 130], ['cir', 352, 130], ['crs', 326, 156], ['l2', 74, 68], ['l1', 118, 68], ['r1', 282, 68], ['r2', 326, 68], ['select', 168, 104], ['start', 232, 104]]; for (const [id, x, y] of B) { const on = held.has(id), w = id.length > 5 || id === 'start' ? 56 : 24; g.fillStyle = on ? AMBER : 'rgba(255,255,255,.13)'; g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 24, 5); g.fill(); g.font = '600 12px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#1a1020' : '#fff'; g.fillText(NAMES[id], x, y + 1); }
      for (const [id, x] of [['ls', 150], ['rs', 250]]) { const v = vec(id), on = held.has(id); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, 195, 34, 0, 7); g.stroke(); g.fillStyle = on ? AMBER : '#fff'; g.beginPath(); g.arc(x + v[0] * 28, 195 + v[1] * 28, on ? 9 : 6, 0, 7); g.fill(); txt(g, `${v[0].toFixed(2)}  ${v[1].toFixed(2)}`, x, 242, { size: 12, align: 'center', color: DIM }); } txt(g, st.analog ? '類比：開' : '類比：關', 200, 132, { size: 12, align: 'center', color: st.analog ? '#ff7a6a' : DIM }); if (held.has('r2') || held.has('l2')) io.rumble(.7);
    }
  }
  return os;
}
