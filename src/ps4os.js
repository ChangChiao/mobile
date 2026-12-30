// PS4 Slim 系統：電源、休息模式、光碟插槽、硬碟、手把輸入、主畫面與獎盃。畫面為原創設計，邏輯解析度 480 x 270
import * as A from './audio.js';
import { GW, GH, clamp, clock, txt, box, art, sym, GAMES } from './ps4games.js';
const DATA = 'ps4.data', DIM = 'rgba(255,255,255,.66)', DISCS = GAMES.filter(g => g.kind === '光碟');
export { DISCS };
export const NAMES = { up: '↑', down: '↓', left: '←', right: '→', tri: '△', cir: '○', crs: '✕', sqr: '□', l1: 'L1', l2: 'L2', r1: 'R1', r2: 'R2', ls: 'L3', rs: 'R3', share: 'SHARE', options: 'OPTIONS', tp: '觸控板', ps: 'PS' };
const THEMES = [['經典藍', '#0b3f9c', '#1668d8', '#07255e'], ['暮紫', '#3a1f6e', '#7a3fa8', '#1c0e3a'], ['松綠', '#0c4a44', '#1f8a72', '#062824'], ['炭灰', '#2a2d33', '#565b66', '#131518']];
const TILES = [...GAMES, { id: 'caps', name: '擷取藝廊' }, { id: 'trophy', name: '獎盃' }, { id: 'test', name: '手把測試' }, { id: 'help', name: '操作說明' }];

export function createPs4(spec, hw) {
  let now = performance.now(), prev = now, scr = null, at = now, menu = 0, row = 1, sub = 0, game = null, paused = false, pick = 0, powerAt = 0, psAt = 0, toast = '', toastAt = -9e9, pop = null, popAt = -9e9, edge = [0, 0], aim = null, focus = null, scroll = 0, snap = null, shotAt = -9e9, crash = false, wipe = -1;
  const held = new Set(), fresh = new Set(), ax = { ls: [0, 0], rs: [0, 0] }, key2 = { ls: [0, 0], rs: [0, 0] }, zones = [], caps = [], pops = [];
  let D = {}; try { D = JSON.parse(localStorage.getItem(DATA)) || {}; } catch { /* 忽略 */ } D = { best: {}, tr: {}, inst: { ruins: 1, beat: 1 }, theme: 0, vib: true, bar: 2, ...D };
  const store = () => { try { localStorage.setItem(DATA, JSON.stringify(D)); } catch { /* 忽略 */ } };
  const st = { power: 'off', tv: true, disc: 0, out: false, hdd: true, rumble: 0, slot: 0 };
  const say = s => { toast = s; toastAt = now; }, go = (s, i = 0) => { scr = s; at = now; sub = i; wipe = -1; }, beep = (f = 740) => A.tone(f, .06, { type: 'triangle', g: .06 });
  const quit = () => { game = null; paused = false; aim = null; A.stop(); }, has = id => !!D.tr[id], total = GAMES.reduce((n, q) => n + q.tr.length, 0), count = () => Object.keys(D.tr).length;
  const trophy = id => { if (has(id)) return; for (const q of GAMES) for (const r of q.tr) if (r[0] === id) { D.tr[id] = 1; store(); pops.push(r[1]); } };
  const io = { load: id => D.best[id], save(id, v) { D.best[id] = v; store(); }, rumble: v => { if (D.vib) st.rumble = Math.max(st.rumble, v); }, trophy, say };
  const boot = () => { quit(); st.power = 'on'; menu = 0; row = 1; A.tone(880, .12, { g: .08 }); go(st.hdd ? 'boot' : 'nohdd'); if (st.hdd) [196, 294, 392, 494, 587].forEach((f, i) => A.tone(f, 2.4 - i * .3, { type: 'sine', g: .06, at: .7 + i * .22 })); };
  const off = () => { quit(); st.power = 'off'; scr = null; held.clear(); [0, .2].forEach(a => A.tone(620, .1, { g: .06, at: a })); };
  const sleep = () => { A.stop(); paused = !!game; st.power = 'rest'; scr = null; A.tone(520, .14, { g: .06 }); };
  const wake = () => { st.power = 'on'; A.tone(880, .1, { g: .07 }); go('home'); if (game) say('遊戲停在剛才的地方'); };
  const music = () => { if (game && game.music >= 0) A.play(game.music, { g: .4 }); }, disc = () => st.disc < 0 || st.out ? null : DISCS[st.disc];
  const why = q => q.kind !== '光碟' ? '' : !D.inst[q.id] ? '請插入《' + q.name + '》光碟安裝' : disc() !== q ? '請插入《' + q.name + '》光碟' : (D.inst[q.id] < 1 ? `安裝中 ${D.inst[q.id] * 100 | 0}%` : '');
  const begin = q => { game = Object.assign(q.make(io), { info: q }); paused = false; go('game'); music(); };
  const resume = () => { paused = false; go('game'); music(); };
  const launch = q => { if (game && game.info === q) return resume(); const w = why(q); if (w) { beep(300); return say(w); } quit(); snap = q; go('load'); beep(990); };
  const home = () => { if (scr === 'game') { paused = true; A.stop(); menu = GAMES.indexOf(game.info); row = 1; } go('home'); beep(620); };
  const open = i => { const q = TILES[i]; q.make ? launch(q) : (go(q.id === 'help' ? 'help' : q.id), beep(990)); };
  const vec = s => [clamp(ax[s][0] + key2[s][0], -1, 1), clamp(ax[s][1] + key2[s][1], -1, 1)];
  const pad = { on: id => held.has(id), hit: id => fresh.has(id), get x() { return clamp(vec('ls')[0] + held.has('right') - held.has('left'), -1, 1); }, get y() { return clamp(vec('ls')[1] + held.has('down') - held.has('up'), -1, 1); }, get rx() { const [x, y] = vec('rs'); return { x, y }; } };
  const FUNC = [['設定', () => go('set')], ['手把測試', () => go('test')], ['電源', () => go('power')]];
  const POWER = [['進入休息模式', sleep], ['關閉主機', off], ['重新啟動', () => boot()], ['取消', () => go('home')]];
  const SET = [['主題', () => THEMES[D.theme][0], d => { D.theme = (D.theme + d + THEMES.length) % THEMES.length; }], ['手把震動', () => D.vib ? '開' : '關', () => { D.vib = !D.vib; io.rumble(1); }], ['燈條亮度', () => ['暗', '中', '亮'][D.bar], d => { D.bar = (D.bar + d + 3) % 3; }], ['音量', () => '▮'.repeat(A.vol.v) + '▯'.repeat(8 - A.vol.v), d => { A.vol.v = clamp(A.vol.v + d, 0, 8); }], ['儲存空間', () => `${(500 - 38 - Object.keys(D.inst).length * 24)} GB 可用`, () => say('硬碟在主機背面，可以拆下來看')], ['刪除存檔與獎盃', () => wipe === 5 ? '再按一次 ✕' : '', () => { if (wipe === 5) { D.best = {}; D.tr = {}; wipe = -1; say('已清除'); } else wipe = 5; }]];
  const PAUSE = [['繼續', () => resume()], ['重新開始', () => begin(game.info)], ['回主畫面', () => home()], ['關閉遊戲', () => { quit(); go('home'); }]];
  const TKEYS = { w: ['ls', 1, -1], s: ['ls', 1, 1], a: ['ls', 0, -1], d: ['ls', 0, 1], t: ['rs', 1, -1], g: ['rs', 1, 1], f: ['rs', 0, -1], h: ['rs', 0, 1] };
  const eject = () => { if (st.power === 'off') return say('先開機才能退片'); A.slide(); if (st.disc < 0) { st.disc = 0; st.out = true; return say('放上《' + DISCS[0].name + '》，再按一次送入'); } st.out = !st.out; if (st.out) { if (game && game.info.kind === '光碟') { quit(); if (scr === 'game' || scr === 'load') go('home'); say('光碟已退出，遊戲已關閉'); } } else { const q = DISCS[st.disc]; if (!D.inst[q.id]) D.inst[q.id] = .01; say('讀到《' + q.name + '》'); store(); } };
  const swap = () => { st.disc = st.disc + 1 >= DISCS.length ? -1 : st.disc + 1; A.click(); if (st.disc < 0) { st.out = false; say('已取出光碟'); } else say('換成《' + DISCS[st.disc].name + '》，按退片鍵送入'); };
  const shoot = g => { shotAt = now; try { const c = document.createElement('canvas'); c.width = 320; c.height = 180; c.getContext('2d').drawImage(g.canvas, 0, 0, 320, 180); caps.unshift({ c, n: game ? game.info.name : '主畫面' }); caps.length = Math.min(caps.length, 8); } catch { /* 忽略 */ } A.shutter(); };
  let want = false;
  function nav(id) { // 選單操作
    const d = id === 'down' ? 1 : id === 'up' ? -1 : 0, e = id === 'right' ? 1 : id === 'left' ? -1 : 0, ok = id === 'crs', back = id === 'cir';
    if (scr === 'user') { if (ok || id === 'options') { go('home'); beep(990); } }
    else if (scr === 'home') {
      if (d) { row = clamp(row + d, 0, 1); beep(); if (!row) sub = 0; } else if (e) { if (row) menu = clamp(menu + e, 0, TILES.length - 1); else sub = clamp(sub + e, 0, FUNC.length - 1); beep(); } else if (ok) { if (row) open(menu); else { beep(990); FUNC[sub][1](); } } else if (back && !row) row = 1; else if (id === 'options' && game && TILES[menu] === game.info) { quit(); say('已關閉遊戲'); }
    } else if (scr === 'power') { if (d) { sub = (sub + d + POWER.length) % POWER.length; beep(); } else if (ok) POWER[sub][1](); else if (back) go('home'); }
    else if (scr === 'set') { if (d) { sub = (sub + d + SET.length) % SET.length; wipe = -1; beep(); } else if (e || ok) { SET[sub][2](e || 1); store(); beep(); } else if (back) go('home'); }
    else if (scr === 'caps') { if (e || d) { sub = clamp(sub + (e || d * 4), 0, Math.max(0, caps.length - 1)); beep(); } else if (id === 'sqr' && caps.length) { caps.splice(sub, 1); sub = clamp(sub, 0, Math.max(0, caps.length - 1)); say('已刪除'); } else if (back) go('home'); }
    else if (scr === 'trophy' || scr === 'help') { if (back || ok) go('home'); }
    else if (scr === 'result') { if (now - at > 500) { if (ok) begin(game.info); else if (back) { quit(); go('home'); } } }
    else if (scr === 'game') { if (id === 'options') { paused = !paused; pick = 0; beep(); paused ? A.stop() : music(); } else if (paused) { if (d) { pick = (pick + d + PAUSE.length) % PAUSE.length; beep(); } else if (ok) PAUSE[pick][1](); else if (back) resume(); } }
  }
  const os = {
    st, D, held, vec, caps, get scr() { return scr; }, get game() { return game; }, get menu() { return menu; }, get row() { return row; }, get paused() { return paused; }, count, trophy,
    get light() { const k = [.25, .6, 1][D.bar], c = st.power === 'rest' ? [255, 110, 0].map(v => v * (.25 + .25 * Math.sin(now / 700))) : st.power !== 'on' ? [0, 0, 0] : scr === 'boot' ? [255, 255, 255].map(v => v * clamp((now - at) / 1500, 0, 1)) : (scr === 'game' || scr === 'result') && game.light ? game.light() : [20, 60, 255]; return c.map(v => v / 255 * k); },
    get led() { return st.power === 'rest' ? [1, .35, 0] : st.power !== 'on' ? [0, 0, 0] : scr === 'boot' ? [.1, .3 + .3 * Math.sin(now / 200), 1] : scr === 'nohdd' ? [1, 0, 0] : [1, 1, 1]; },
    busy: () => st.power === 'rest' || st.power === 'on' && (scr === 'game' && !paused || scr === 'boot' || scr === 'load' || scr === 'test' && held.size > 0 || pops.length > 0 || !!pop), lit: () => st.power === 'on',
    key(id) {
      now = performance.now(); if (id[0] === 'k' && id.length === 2 && TKEYS[id[1]]) { const [s, a, v] = TKEYS[id[1]]; key2[s][a] = v; return; } if (held.has(id)) return; held.add(id);
      if (id === 'power') { A.click(); if (st.power === 'off') boot(); else if (st.power === 'rest') wake(); else powerAt = now; return; } if (id === 'eject') { A.click(); return eject(); }
      if (id === 'disc') { if (st.out) swap(); return; } if (id === 'swap') { if (st.power === 'off') return say('先開機才能換片'); if (!st.out && st.disc >= 0) eject(); else if (st.disc < 0) { eject(); eject(); return; } swap(); if (st.disc >= 0) setTimeout(() => { if (st.out && st.power !== 'off') eject(); }, 1500); return; }
      if (id === 'tv') { st.tv = !st.tv; A.click(); return; } if (id === 'v+' || id === 'v-') { A.vol.v = clamp(A.vol.v + (id === 'v+' ? 1 : -1), 0, 8); beep(); say('音量 ' + A.vol.v); return; } if (id === 'focus') return focus && focus();
      if (!NAMES[id]) return; A.click(); if (id === 'ps') { if (st.power === 'rest') wake(); else if (st.power === 'off') boot(); else psAt = now; return; } if (st.power !== 'on') return; if (id === 'share') { want = true; return; } fresh.add(id); nav(id);
    },
    up(id) {
      if (id[0] === 'k' && id.length === 2 && TKEYS[id[1]]) { const [s, a, v] = TKEYS[id[1]]; if (key2[s][a] === v) key2[s][a] = 0; return; } if (!held.delete(id)) return;
      if (id === 'power' && powerAt) { powerAt = 0; if (st.power === 'on') sleep(); } if (id === 'ps' && psAt) { psAt = 0; if (st.power !== 'on') return; if (scr === 'user') go('home'); else if (scr === 'home') { if (game) resume(); } else if (!['boot', 'nohdd'].includes(scr)) home(); }
    },
    stick(id, x, y) { ax[id] = [x, y]; }, onFocus(f) { focus = f; }, release() { held.clear(); }, longKey() {}, charge() {}, slideOpened() {}, slideClosed() {},
    incoming() { A.click(); st.power === 'on' ? off() : st.power === 'rest' ? wake() : boot(); },
    coverOpened() { st.hdd = false; if (st.power !== 'off') { crash = true; off(); say('運作中拆下硬碟，主機已斷電'); } }, coverClosed() { st.hdd = true; if (st.power === 'on' && scr === 'nohdd') boot(); },
    touch(kind, x, y) { // 直接點電視：選單可點，遊戲中按住就能操控
      if (!st.tv) { if (kind === 'down') st.tv = true; return; } if (st.power !== 'on') return;
      if (scr === 'game' && !paused) { if (kind === 'down' && y < 28 && x > 180 && x < 300) return nav('options'); aim = kind === 'up' ? null : [x, y]; if (kind === 'down') { if (game.id === 'beat') game.press(clamp(Math.floor((x - 240) / 64 + 2), 0, 3)); else if (game.id === 'ruins' && y < 150) { fresh.add('crs'); held.add('crs'); } } if (kind === 'up' && game.id === 'ruins') held.delete('crs'); return; }
      if (kind === 'down') { const z = zones.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); if (z) z[4](); }
    },
    frame(g) {
      now = performance.now(); const dt = Math.min(.05, (now - prev) / 1000); prev = now; pads(); st.rumble = Math.max(0, st.rumble - dt * 3); if (powerAt && now - powerAt > 900) { powerAt = 0; off(); } if (psAt && now - psAt > 700) { psAt = 0; if (scr !== 'boot' && scr !== 'nohdd') { if (scr === 'game') { paused = true; A.stop(); } go('power'); } }
      const q = disc(); if (st.power !== 'off' && q && D.inst[q.id] < 1) { D.inst[q.id] = Math.min(1, D.inst[q.id] + dt / 9); if (D.inst[q.id] >= 1) { store(); if (st.power === 'on') say('《' + q.name + '》安裝完成'); } } zones.length = 0;
      if (st.power === 'on' && (scr !== 'game' || paused)) ['x', 'y'].forEach((k, i) => { const v = vec('ls')[i], e = Math.abs(v) > .6 ? Math.sign(v) : 0; if (e !== edge[i]) { edge[i] = e; if (e) nav(i ? (e > 0 ? 'down' : 'up') : e > 0 ? 'right' : 'left'); } });
      g.save(); box(g, 0, 0, GW, GH, '#040507'); if (st.tv) { if (st.power === 'on') draw(g, dt, now - at); else { txt(g, 'HDMI 1', 464, 20, { size: 14, align: 'right', color: '#cfe3ff' }); txt(g, st.power === 'rest' ? '主機在休息模式，按 PS 鍵喚醒' : '沒有訊號，請按主機的電源鍵', 240, 135, { align: 'center', color: DIM, size: 15 }); } }
      fresh.clear(); if (want) { want = false; shoot(g); } if (st.tv) over(g); g.restore();
    },
  };
  function over(g) { // 通知、獎盃與截圖閃光
    if (now - shotAt < 1800) { if (now - shotAt < 160) { g.fillStyle = `rgba(255,255,255,${.7 - (now - shotAt) / 230})`; g.fillRect(0, 0, GW, GH); } else if (caps[0]) { box(g, 13, 189, 100, 57.5, '#fff'); g.drawImage(caps[0].c, 15, 191, 96, 53.5); txt(g, '已存到擷取藝廊', 122, 238, { size: 12 }); } }
    if (!pop && pops.length) { pop = pops.shift(); popAt = now; [784, 988, 1175].forEach((f, i) => A.tone(f, .35, { type: 'triangle', g: .07, at: i * .1 })); } if (pop) { const a = now - popAt, k = clamp(Math.min(a, 3600 - a) / 260, 0, 1); if (a > 3600) pop = null; else { const x = 480 - 190 * k; g.fillStyle = 'rgba(12,18,34,.92)'; g.beginPath(); g.roundRect(x, 34, 200, 40, 5); g.fill(); art(g, 'trophy', x + 6, 40, 28); txt(g, '獲得獎盃', x + 42, 46, { size: 11, color: '#ffd98a' }); txt(g, pop, x + 42, 62, { size: 14, bold: 1 }); } }
    const a = now - toastAt; if (toast && a < 2600) { g.globalAlpha = clamp((2600 - a) / 400, 0, 1); g.font = '500 13px "Avenir Next","PingFang TC",sans-serif'; const w = g.measureText(toast).width + 28; g.fillStyle = 'rgba(8,12,24,.86)'; g.beginPath(); g.roundRect(240 - w / 2, 82, w, 27, 5); g.fill(); txt(g, toast, 240, 96, { align: 'center', size: 13 }); g.globalAlpha = 1; }
  }
  // 實體手把（標準對應）
  const PADMAP = ['crs', 'cir', 'sqr', 'tri', 'l1', 'r1', 'l2', 'r2', 'share', 'options', 'ls', 'rs', 'up', 'down', 'left', 'right', 'ps', 'tp'], wasOn = []; let had = false;
  function pads() { const p = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.mapping === 'standard'); if (!p) { if (had) { had = false; ax.ls = [0, 0]; ax.rs = [0, 0]; PADMAP.forEach((id, i) => { if (wasOn[i]) os.up(id); wasOn[i] = false; }); } return; } if (!had) { had = true; say('已接上實體手把'); } PADMAP.forEach((id, i) => { const v = !!(p.buttons[i] && p.buttons[i].pressed); if (v !== !!wasOn[i]) { wasOn[i] = v; v ? os.key(id) : os.up(id); } }); const z = v => Math.abs(v) < .14 ? 0 : v; ax.ls = [z(p.axes[0]), z(p.axes[1])]; ax.rs = [z(p.axes[2]), z(p.axes[3])]; }

  function back(g, dim = 0) { // 緩慢起伏的絲帶背景
    const T = THEMES[D.theme], q = g.createLinearGradient(0, 0, GW, GH); q.addColorStop(0, T[1]); q.addColorStop(.55, T[2]); q.addColorStop(1, T[3]); g.fillStyle = q; g.fillRect(0, 0, GW, GH);
    for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = 0; x <= GW; x += 16) g.lineTo(x, 158 + k * 12 + Math.sin(x * .008 + now * .00022 + k * .8) * 30 + Math.sin(x * .017 - now * .00016 + k) * 11); for (let x = GW; x >= 0; x -= 16) g.lineTo(x, 188 + k * 15 + Math.sin(x * .009 + now * .0002 + k * .6) * 26); g.closePath(); g.fillStyle = `rgba(255,255,255,${.05 + k * .012})`; g.fill(); } if (dim) { g.fillStyle = `rgba(4,8,20,${dim})`; g.fillRect(0, 0, GW, GH); }
  }
  const head = (g, s, foot) => { txt(g, s, 26, 28, { size: 19, bold: 1 }); box(g, 26, 44, 428, 1, 'rgba(255,255,255,.35)'); txt(g, foot, 454, 256, { size: 12, align: 'right', color: DIM }); zones.push([330, 244, 140, 24, () => nav('cir')]); };
  const line = (g, i, n, x, y, w, fn, h = 25) => { zones.push([x, y - h / 2, w, h, fn]); if (i === n) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x, y - h / 2, w, h); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.strokeRect(x, y - h / 2, w, h); } };
  const bestOf = q => { const b = D.best[q.id]; return !b ? '還沒有紀錄' : q.id === 'ruins' ? `最佳 ${clock(b.time)}　碎片 ${b.n}` : `最高 ${b.score} 分`; };
  function draw(g, dt, a) {
    if (scr === 'boot') { back(g, clamp(1 - a / 1800, 0, 1)); g.globalAlpha = clamp((a - 500) / 700, 0, 1) * clamp((3400 - a) / 400, 0, 1); ['tri', 'cir', 'crs', 'sqr'].forEach((k, i) => sym(g, k, 180 + i * 40, 112, 10, '#fff', 2)); txt(g, 'PlayStation 4', 240, 152, { size: 24, align: 'center' }); txt(g, '愛好者網頁重現', 240, 178, { size: 12, align: 'center', color: DIM }); g.globalAlpha = 1; if (a > 3500) { go('user'); if (crash) { crash = false; say('上次沒有正常關機，已檢查儲存空間'); } } return; }
    if (scr === 'nohdd') { box(g, 0, 0, GW, GH, '#0a1c4a'); txt(g, '無法啟動 PS4', 240, 104, { size: 20, align: 'center', bold: 1 }); txt(g, '找不到硬碟。請把硬碟裝回主機背面。', 240, 140, { align: 'center' }); return; }
    if (scr === 'load') { const q = snap; art(g, q.id, 0, -105, 480); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, GW, GH); txt(g, q.name, 240, 124, { size: 30, align: 'center', bold: 1 }); box(g, 180, 156, 120, 3, 'rgba(255,255,255,.25)'); box(g, 180, 156, 120 * clamp(a / 1700, 0, 1), 3, '#fff'); if (a > 1800) begin(q); return; }
    if (scr === 'game') {
      if (!paused) { let p = pad; if (aim) { const me = game.me; p = { ...pad, on: id => held.has(id) || id === 'r2' && game.id === 'steel', hit: pad.hit, rx: pad.rx, x: game.id === 'beat' ? 0 : game.id === 'ruins' ? (aim[0] < 240 ? -1 : 1) : clamp((aim[0] - me.x) / 26, -1, 1), y: game.id === 'steel' ? clamp((aim[1] - me.y) / 26, -1, 1) : 0 }; } game.step(dt, p); } game.draw(g);
      if (paused) { g.fillStyle = 'rgba(4,8,20,.74)'; g.fillRect(0, 0, GW, GH); txt(g, '暫停', 40, 62, { size: 22, bold: 1 }); PAUSE.forEach(([n], i) => { const y = 102 + i * 31; line(g, i, pick, 34, y, 170, () => { pick = i; nav('crs'); }, 27); txt(g, n, 46, y, { size: 15 }); }); } else if (game.over) { A.stop(); go('result'); } return;
    }
    if (scr === 'result') { game.draw(g); g.fillStyle = 'rgba(4,8,20,.74)'; g.fillRect(0, 0, GW, GH); const [x, y] = game.result(); txt(g, x, 240, 98, { size: 25, align: 'center', bold: 1 }); txt(g, y, 240, 134, { size: 14, align: 'center', color: '#ffd98a', max: 440 }); txt(g, '✕ 再玩一次', 170, 196, { align: 'center' }); txt(g, '○ 回主畫面', 310, 196, { align: 'center' }); zones.push([110, 180, 120, 32, () => nav('crs')], [250, 180, 120, 32, () => nav('cir')]); return; }
    if (scr === 'user') { back(g); txt(g, '誰要使用這支手把？', 240, 66, { size: 20, align: 'center' }); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(196, 98, 88, 88); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(196, 98, 88, 88); sym(g, 'cir', 240, 130, 13, '#fff', 3); g.beginPath(); g.arc(240, 172, 24, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); txt(g, '玩家 1', 240, 204, { align: 'center', size: 15 }); txt(g, '✕ 選擇', 240, 238, { align: 'center', size: 13, color: DIM }); zones.push([170, 80, 140, 176, () => nav('crs')]); return; }
    if (scr === 'home') {
      back(g); const d = new Date(); txt(g, '玩家 1', 26, 20, { size: 13 }); txt(g, `獎盃 ${count()} / ${total}`, 84, 20, { size: 13, color: DIM }); txt(g, `${d.getMonth() + 1}/${d.getDate()}　${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, 454, 20, { size: 13, align: 'right' });
      FUNC.forEach(([n, f], i) => { const x = 26 + i * 84; line(g, row ? -1 : i, sub, x, 48, 78, () => { row = 0; sub = i; f(); }, 23); txt(g, n, x + 39, 48, { size: 13, align: 'center', color: row ? DIM : '#fff' }); });
      scroll += (Math.max(0, menu - 3) * 68 - scroll) * Math.min(1, dt * 12); let x = 26 - scroll; TILES.forEach((q, i) => { const on = i === menu, s = on ? 98 : 62; art(g, q.id, x, 74, s); if (on && row) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - 1, 73, s + 2, s + 2); } if (q.make && D.inst[q.id] < 1) { box(g, x, 74 + s - 6, s, 6, 'rgba(0,0,0,.6)'); box(g, x, 74 + s - 6, s * D.inst[q.id], 6, '#5ac8ff'); } zones.push([x, 74, s, s, () => { row = 1; if (menu === i) nav('crs'); else { menu = i; beep(); } }]); if (on) q.x = x; x += s + 6; });
      const q = TILES[menu], w = q.make && why(q), run = game && game.info === q; txt(g, q.name, 26, 196, { size: 19, bold: 1 }); if (q.make) txt(g, `${q.kind}　${bestOf(q)}　獎盃 ${q.tr.filter(r => has(r[0])).length} / ${q.tr.length}`, 26, 219, { size: 13, color: DIM }); txt(g, run ? '✕ 繼續　OPTIONS 關閉遊戲' : w || '✕ 開始', 26, 244, { size: 13, color: w && !run ? '#ffd98a' : '#fff' }); if (!disc()) txt(g, '光碟插槽是空的', 454, 244, { size: 12, align: 'right', color: DIM }); return;
    }
    back(g, .35);
    if (scr === 'power') { txt(g, '電源選項', 240, 54, { size: 20, align: 'center', bold: 1 }); POWER.forEach(([n, f], i) => { const y = 96 + i * 34; line(g, i, sub, 150, y, 180, () => { sub = i; f(); }, 28); txt(g, n, 240, y, { size: 15, align: 'center' }); }); }
    else if (scr === 'set') { head(g, '設定', '←→ 調整　○ 返回'); SET.forEach(([n, v, f], i) => { const y = 68 + i * 29; line(g, i, sub, 26, y, 428, () => { if (sub !== i) wipe = -1; sub = i; f(1); store(); }, 26); txt(g, n, 38, y, { size: 15 }); txt(g, v(), 444, y, { size: 14, align: 'right', color: '#cfe3ff' }); }); }
    else if (scr === 'caps') { head(g, '擷取藝廊', caps.length ? '□ 刪除　○ 返回' : '○ 返回'); if (!caps.length) txt(g, '還沒有相片。隨時按 SHARE 就能擷取畫面', 240, 140, { align: 'center', color: DIM }); caps.forEach((c, i) => { const x = 28 + i % 4 * 108, y = 60 + (i / 4 | 0) * 84; g.drawImage(c.c, x, y, 100, 56); if (i === sub) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x - 1, y - 1, 102, 58); } txt(g, c.n, x, y + 67, { size: 11, color: DIM }); zones.push([x, y, 100, 72, () => { sub = i; beep(); }]); }); }
    else if (scr === 'trophy') { head(g, `獎盃　${count()} / ${total}`, '○ 返回'); let i = 0; for (const q of GAMES) for (const [id, n, how] of q.tr) { const x = 26 + i % 2 * 218, y = 58 + (i / 2 | 0) * 46, on = has(id); g.fillStyle = on ? 'rgba(255,217,138,.16)' : 'rgba(0,0,0,.22)'; g.fillRect(x, y, 210, 40); g.globalAlpha = on ? 1 : .35; art(g, q.id, x + 4, y + 4, 32); g.globalAlpha = 1; txt(g, n, x + 44, y + 13, { size: 14, bold: 1, color: on ? '#ffd98a' : '#fff' }); txt(g, how, x + 44, y + 29, { size: 12, color: DIM }); i++; } }
    else if (scr === 'help') { head(g, '操作說明', '○ 返回'); ['點手把按鍵、用鍵盤，或接上實體手把', '搖桿用拖的，放開會自己回正', '也能直接點電視，遊戲中按住畫面操控', 'PS 鍵：回主畫面，再按一次回到遊戲', 'SHARE 擷取畫面，OPTIONS 暫停', '電源鍵：短按休息，按住 1 秒關機', '退片鍵推出光碟，點光碟換另一張', '第一次放入的光碟要先安裝'].forEach((s, i) => txt(g, s, 26, 63 + i * 23, { size: 14 })); }
    else if (scr === 'test') {
      head(g, '手把測試', '按住 SHARE + OPTIONS 離開'); zones[zones.length - 1][4] = () => go('home'); if (held.has('share') && held.has('options')) { want = false; held.clear(); return go('home'); }
      for (const [id, x, y] of [['up', 90, 96], ['left', 64, 122], ['right', 116, 122], ['down', 90, 148], ['tri', 390, 96], ['sqr', 364, 122], ['cir', 416, 122], ['crs', 390, 148], ['l2', 70, 64], ['l1', 112, 64], ['r1', 368, 64], ['r2', 410, 64], ['share', 158, 88], ['options', 322, 88], ['tp', 240, 88], ['ps', 240, 170]]) { const on = held.has(id), w = { share: 48, options: 64, tp: 84 }[id] || 24; g.fillStyle = on ? '#fff' : 'rgba(255,255,255,.15)'; g.beginPath(); g.roundRect(x - w / 2, y - 12, w, 24, 5); g.fill(); g.font = '600 12px "PingFang TC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = on ? '#123' : '#fff'; g.fillText(NAMES[id], x, y + 1); }
      for (const [id, x] of [['ls', 176], ['rs', 304]]) { const v = vec(id), on = held.has(id); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, 178, 32, 0, 7); g.stroke(); g.fillStyle = on ? '#ffd98a' : '#fff'; g.beginPath(); g.arc(x + v[0] * 26, 178 + v[1] * 26, on ? 9 : 6, 0, 7); g.fill(); txt(g, `${v[0].toFixed(2)}  ${v[1].toFixed(2)}`, x, 222, { size: 12, align: 'center', color: DIM }); } if (held.has('r2') || held.has('l2')) io.rumble(.7);
    }
  }
  return os;
}
