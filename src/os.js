// 手機系統：邏輯寬 176，高度依機型（spec.h）。圖示、桌布、遊戲皆為原創繪製。
import * as A from './audio.js';

export const W = 176;
const FONT = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';
const THEMES = [
  { name: '深海', a: '#02040c', b: '#0a3fd0', hi: '#39a0ff', sel: '#1d5fd8' },
  { name: '暮光', a: '#1a0610', b: '#c23a1e', hi: '#ffb44a', sel: '#c4481f' },
  { name: '苔原', a: '#03110c', b: '#0d7a52', hi: '#8fe38a', sel: '#12805a' },
];
const pad = n => String(n).padStart(2, '0');
const hm = d => pad(d.getHours()) + ':' + pad(d.getMinutes());
const ms = s => pad(s / 60 | 0) + ':' + pad(s % 60 | 0);
export function createOS(spec, hw) {
  const H = spec.h, dH = H - 220, RH = (H - 62.5) / 7;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(spec.id + '.' + k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(spec.id + '.' + k, JSON.stringify(v)); } catch { /* 私密模式 */ } };
  let c, now = 0, power = 'boot', bootAt = 0, lastKey = 0, locked = false, toast = null, torch = false, alarmFired = '';
  let stack = [];
  const st = { theme: load('theme', spec.theme || 0), ring: load('ring', 0), alarm: load('alarm', null), best: load('best', 0), best2: load('best2', 0), best3: load('best3', 0), wall: null };
  const photos = [];
  const contacts = [['小安', '0900-000-123'], ['老家', '02-5550-0147'], ['阿哲', '0900-000-456'], ['美術社', '02-5550-0188'], ['語音信箱', '123']];
  const inbox = [
    { from: '小安', text: '我到車站了，在大鐘下面等你。記得帶傘！', t: '08:12' },
    { from: '阿哲', text: '新手機拍照好清楚，週末去河堤試拍？', t: '昨天' },
    { from: '老家', text: '冬瓜湯冰在冰箱第二層，回來自己熱。', t: '週一' },
  ];
  const sent = [], log = [];
  const T = () => THEMES[st.theme];

  // ---------- 繪圖工具 ----------
  const txt = (s, x, y, { size = 12, color = '#fff', align = 'left', bold, max } = {}) => {
    c.font = `${bold ? 600 : 400} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
    s = String(s);
    if (max && c.measureText(s).width > max) { while (s && c.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; }
    c.fillText(s, x, y);
  };
  const wrap = (s, w, size = 12) => {
    c.font = `400 ${size}px ${FONT}`; const o = []; let l = '';
    for (const ch of s) { if (ch === '\n' || c.measureText(l + ch).width > w) { o.push(l); l = ch === '\n' ? '' : ch; } else l += ch; }
    o.push(l); return o;
  };
  const rect = (x, y, w, h, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const grad = (y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };

  function hills(t) { // 原創桌布：層層起伏的彩色緞帶與光斑
    rect(0, 0, W, H, grad(0, H, t.hi, t.b, t.a)); c.save();
    for (let i = 0; i < 5; i++) { c.globalAlpha = .1; c.fillStyle = '#fff'; c.beginPath(); c.arc(30 + i * 34 + 6 * Math.sin(now * .0003 + i), 60 + 26 * Math.sin(i * 2.1 + now * .0002), 10 + i * 5 % 17, 0, 7); c.fill(); }
    for (let i = 0; i < 4; i++) { c.globalAlpha = .5; c.fillStyle = i % 2 ? t.sel : t.a; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, 112 + i * 24 + Math.sin(x * .026 + i * 1.7 + now * .00025 * (i + 1)) * (17 - i * 2)); c.lineTo(W, H); c.fill(); }
    c.restore();
  }
  function iris(t) { // 原創桌布：緩慢旋轉的半透明葉片
    rect(0, 0, W, H, grad(0, H, t.b, t.a)); c.save(); c.translate(92, 112); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      c.save(); c.rotate(i * Math.PI * 2 / 9 + now * .00006); const g = c.createLinearGradient(0, 0, 120, 60); g.addColorStop(0, t.hi); g.addColorStop(.5, t.b); g.addColorStop(1, 'transparent');
      c.globalAlpha = .1 + .06 * Math.sin(now * .0006 + i * 1.4); c.fillStyle = g; c.beginPath(); c.moveTo(16, 0); c.quadraticCurveTo(70, -60, 170, -10); c.quadraticCurveTo(80, 30, 16, 0); c.fill(); c.restore();
    }
    c.restore();
  }
  function wallpaper() {
    if (st.wall) { c.drawImage(st.wall, 0, 0, W, H); return; }
    const t = T(); rect(0, 0, W, H, t.a); if (spec.wall === 'iris') return iris(t); if (spec.wall === 'hills') return hills(t);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const p = i * .55 + now * .00012, g = c.createLinearGradient(30 + i * 22, 0, 120 + i * 14, 0);
      g.addColorStop(0, 'transparent'); g.addColorStop(.5, i % 2 ? t.hi : t.b); g.addColorStop(1, 'transparent');
      c.globalAlpha = i % 2 ? .22 : .6; c.fillStyle = g; c.beginPath(); c.moveTo(60 + 30 * Math.sin(p), 0);
      c.bezierCurveTo(170 + 20 * Math.sin(p * 1.3), 70, 40 + 40 * Math.cos(p), 140, 90 + 20 * Math.sin(p), H);
      c.lineTo(140 + 20 * Math.cos(p), H); c.bezierCurveTo(100, 140, 200, 80, 130 + 20 * Math.cos(p), 0); c.fill();
    }
    c.restore();
  }
  function status() {
    for (let i = 0; i < 5; i++) rect(4 + i * 4, 12 - i * 2, 3, 2 + i * 2, i < 4 ? '#fff' : 'rgba(255,255,255,.35)');
    let x = 30;
    if (st.alarm) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.arc(x + 3, 9, 4, 0, 7); c.moveTo(x + 3, 6); c.lineTo(x + 3, 9); c.lineTo(x + 5, 10); c.stroke(); x += 14; }
    if (A.vol.v === 0) { txt('靜音', x, 9, { size: 9 }); x += 24; }
    if (locked) { rect(x, 8, 8, 6, '#fff', 1); c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.beginPath(); c.arc(x + 4, 8, 2.6, Math.PI, 0); c.stroke(); }
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(150.5, 4.5, 19, 9); rect(170, 7, 2, 4, '#fff');
    for (let i = 0; i < 4; i++) rect(152 + i * 4.3, 6, 3.4, 6, '#d8f0c0');
  }
  function softbar(s) {
    if (!s) return;
    const y = H - 9; rect(0, H - 19, W, 19, 'rgba(0,0,0,.45)');
    s[0] && txt(s[0], 5, y, { bold: 1 }); s[1] && txt(s[1], 88, y, { align: 'center', bold: 1 }); s[2] && txt(s[2], 171, y, { align: 'right', bold: 1 });
  }
  function frame(title) {
    rect(0, 0, W, H, grad(0, H, T().b, T().a)); rect(0, 0, W, 18, 'rgba(0,0,0,.35)'); status();
    txt(title, 6, 28, { size: 13, bold: 1, max: 164 }); rect(0, 38, W, 1, 'rgba(255,255,255,.3)');
  }

  // 原創選單圖示：以單色光線條繪製
  const ICON = [
    () => { c.arc(-3, 6, 4, 0, 7); c.moveTo(1, 6); c.lineTo(1, -9); c.quadraticCurveTo(3, -4, 9, -3); },
    () => { c.arc(0, 0, 10, 0, 7); c.moveTo(-10, 0); c.lineTo(10, 0); c.moveTo(4, 0); c.ellipse(0, 0, 4, 10, 0, 0, 7); },
    () => { c.roundRect(-11, -6, 22, 13, 6); c.moveTo(-7, 0); c.lineTo(-2, 0); c.moveTo(-4.5, -2.5); c.lineTo(-4.5, 2.5); c.moveTo(7, 0); c.arc(5.5, 0, 1.5, 0, 7); },
    () => { c.roundRect(-11, -6, 22, 14, 2); c.moveTo(4.5, 1); c.arc(0, 1, 4.5, 0, 7); c.moveTo(-6, -6); c.lineTo(-4, -9); c.lineTo(2, -9); c.lineTo(4, -6); },
    () => { c.roundRect(-11, -8, 22, 16, 1); c.moveTo(-11, -8); c.lineTo(0, 2); c.lineTo(11, -8); },
    () => { c.moveTo(-11, 8); c.lineTo(-11, -8); c.lineTo(-3, -8); c.lineTo(-1, -5); c.lineTo(11, -5); c.lineTo(11, 8); c.closePath(); c.moveTo(-7, 5); c.lineTo(-2, -1); c.lineTo(2, 3); c.lineTo(5, 0); c.lineTo(8, 5); },
    () => { c.arc(0, -4, 4.5, 0, 7); c.moveTo(-9, 10); c.quadraticCurveTo(-8, 3, 0, 3); c.quadraticCurveTo(8, 3, 9, 10); },
    () => { c.moveTo(-6, -8); c.lineTo(8, 0); c.lineTo(-6, 8); c.closePath(); },
    () => { c.roundRect(-10, -4, 20, 13, 2); c.moveTo(-7, -4); c.lineTo(6, -11); c.moveTo(-2, 3); c.arc(-4.5, 3, 2.5, 0, 7); c.moveTo(2, 1); c.lineTo(7, 1); c.moveTo(2, 5); c.lineTo(7, 5); },
    () => { c.moveTo(-9, -5); c.lineTo(5, -5); c.lineTo(1, -9); c.moveTo(9, 5); c.lineTo(-5, 5); c.lineTo(-1, 9); },
    () => { c.roundRect(-9, -8, 18, 17, 2); c.moveTo(-9, -3); c.lineTo(9, -3); c.moveTo(-4, -11); c.lineTo(-4, -6); c.moveTo(4, -11); c.lineTo(4, -6); c.moveTo(-4, 2); c.lineTo(-1, 5); c.lineTo(5, 0); },
    () => { for (const [y, x] of [[-6, 3], [0, -4], [6, 5]]) { c.moveTo(-10, y); c.lineTo(x - 2.5, y); c.moveTo(x + 2.5, y); c.arc(x, y, 2.5, 0, 7); c.moveTo(x + 2.5, y); c.lineTo(10, y); } },
  ];
  const icon = (i, x, y, on) => {
    c.save(); c.translate(x, y); if (on) c.scale(1.22, 1.22); c.beginPath(); ICON[i]();
    c.lineWidth = 1.7; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.72)';
    if (on) { c.shadowColor = T().hi; c.shadowBlur = 18; } c.stroke(); c.restore();
  };

  // ---------- 畫面堆疊 ----------
  const top = () => stack[stack.length - 1];
  const push = s => { stack.push(s); s.enter && s.enter(); };
  const pop = () => { if (stack.length > 1) { const s = stack.pop(); s.leave && s.leave(); } };
  const remove = s => { const i = stack.indexOf(s); if (i > 0) { stack.splice(i, 1); s.leave && s.leave(); } };
  const home = () => { while (stack.length > 1) pop(); };
  const say = s => { toast = { s, until: now + 1700 }; };

  function list(title, items, o = {}) {
    let i = 0, off = 0; const get = () => typeof items === 'function' ? items() : items;
    return {
      callable: !!o.call,
      get soft() { return get().length ? [o.left || '選擇', '', o.right ? o.right[0] : ''] : ['', '', o.right ? o.right[0] : '']; },
      draw() {
        frame(title); const L = get(); i = Math.max(0, Math.min(i, L.length - 1));
        if (i < off) off = i; if (i > off + 6) off = i - 6;
        if (!L.length) txt(o.empty || '沒有項目', 88, 110, { align: 'center', color: 'rgba(255,255,255,.75)' });
        L.slice(off, off + 7).forEach((e, n) => {
          const y = 41 + n * RH, on = n + off === i;
          if (on) rect(2, y, 168, 21, grad(y, y + 21, T().hi, T().sel), 3);
          const v = typeof e.value === 'function' ? e.value() : e.value;
          txt(e.label, 8, y + 11, { bold: on, max: v ? 100 : 156 }); v && txt(v, 165, y + 11, { size: 10, align: 'right', max: 60 });
        });
        if (L.length > 7) { rect(173, 41, 2, RH * 7, 'rgba(255,255,255,.2)'); rect(173, 41 + RH * 7 * off / L.length, 2, RH * 49 / L.length, '#fff'); }
      },
      key(k) {
        const L = get(), n = L.length;
        if (k === 'up' && n) i = (i + n - 1) % n; else if (k === 'down' && n) i = (i + 1) % n;
        else if ((k === 'ok' || k === 's1') && n) L[i].go && L[i].go(i);
        else if (k === 'call' && o.call && n) o.call(i); else if (k === 's2' && o.right) o.right[1](i); else if (k === 'c' && o.del && n) o.del(i);
        else if (/[1-9]/.test(k) && L[k - 1]) { i = k - 1; L[i].go && L[i].go(i); }
      },
    };
  }
  const page = (title, body, soft, key) => {
    let s = 0;
    return {
      soft: soft || ['', '', ''],
      draw() {
        frame(title); const L = wrap(typeof body === 'function' ? body() : body, 160); s = Math.max(0, Math.min(s, L.length - 9));
        L.slice(s, s + 9).forEach((l, i) => txt(l, 8, 51 + i * 17));
      },
      key(k) { if (k === 'up') s--; else if (k === 'down') s++; else key && key(k); },
    };
  };

  // ---------- 待機與主選單 ----------
  const standby = {
    soft: spec.slider ? ['捷徑', '功能表', '通訊錄'] : spec.a200 ? ['媒體', '功能表', '通話'] : ['通話記錄', '', '功能表'],
    draw() {
      wallpaper(); status(); const d = new Date();
      txt('Retro 電信', 88, 34, { size: 15, align: 'center', bold: 1 });
      txt(hm(d), 170, 164 + dH, { size: 17, align: 'right' }); txt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, 170, 184 + dH, { size: 13, align: 'right' });
      if (locked) txt('鍵盤已鎖定', 88, 100, { align: 'center' });
    },
    key(k) {
      if (/^[0-9*#]$/.test(k)) push(dialer(k)); else if (k === 'ok') push(menu()); else if (k === 's1') push(spec.slider ? quick() : spec.a200 ? media() : callLog()); else if (k === 's2') push(spec.slider ? phonebook() : spec.a200 ? callLog() : menu());
      else if (k === 'up') push(calendar()); else if (k === 'down') push(phonebook()); else if (k === 'left') push(messages()); else if (k === 'right') push(player());
    },
  };
  const media = () => list('媒體', [{ label: '相片', value: () => String(photos.length), go: () => push(gallery()) }, { label: '音樂', go: () => push(player()) }, { label: '收音機', go: () => push(radio()) }]);
  const NAMES = ['鈴聲下載', '網際網路', '娛樂', '相機', '訊息', '檔案管理', '通訊錄', '播放器', '收音機', '通話記錄', '管理工具', '設定'];
  function menu() {
    let i = 4; const open = n => push([ringtones, web, fun, camera, messages, gallery, phonebook, player, radio, callLog, tools, settings][n]());
    return {
      soft: ['選擇', '', ''],
      draw() {
        rect(0, 0, W, H, grad(0, H, T().a, T().b, T().a)); rect(0, 0, W, 18, 'rgba(0,0,0,.35)'); status(); txt(NAMES[i], 88, 29, { size: 14, align: 'center', bold: 1 });
        for (let n = 0; n < 12; n++) {
          const x = 32 + n % 3 * 56, y = 60 + (n / 3 | 0) * (39 + dH / 4), on = n === i;
          if (on) { const g = c.createRadialGradient(x, y, 0, x, y, 28); g.addColorStop(0, T().hi); g.addColorStop(1, 'transparent'); c.globalAlpha = .6; rect(x - 28, y - 22, 56, 44, g); c.globalAlpha = 1; }
          icon(n, x, y, on);
        }
      },
      key(k) {
        if (k === 'left') i = (i + 11) % 12; else if (k === 'right') i = (i + 1) % 12; else if (k === 'up') i = (i + 9) % 12; else if (k === 'down') i = (i + 3) % 12;
        else if (k === 'ok' || k === 's1') open(i); else { const n = '123456789*0#'.indexOf(k); if (n >= 0 && k.length === 1) { i = n; open(n); } }
      },
    };
  }

  // ---------- 通話 ----------
  function dialer(n) {
    return {
      typing: true, clear: true, soft: ['撥號', '', '儲存'],
      draw() { frame('撥號'); const L = n.length > 11 ? [n.slice(0, -11).slice(-11), n.slice(-11)] : [n]; L.forEach((l, i) => txt(l, 168, 90 + i * 28, { size: 24, align: 'right' })); },
      key(k) {
        if (/^[0-9*#]$/.test(k)) { if (n.length < 22) n += k; } else if (k === 'c') { n = n.slice(0, -1); if (!n) pop(); }
        else if (k === 's1' || k === 'ok') { pop(); call(n); } else if (k === 's2') { contacts.push(['新聯絡人 ' + (contacts.length - 4), n]); say('已儲存到通訊錄'); }
      },
    };
  }
  const nameOf = n => (contacts.find(e => e[1].replace(/-/g, '') === n.replace(/-/g, '')) || [n])[0];
  function call(num, incoming) {
    const who = nameOf(num); let state = incoming ? 'in' : 'out', t0 = now, next = 0, answered = 0, ended = 0;
    log.unshift({ who, num, dir: incoming ? '來電' : '撥出', t: hm(new Date()) });
    const hang = () => { if (state === 'end') return; A.stop(); if (state === 'in') log[0].dir = '未接'; state = 'end'; ended = now; A.tone(420, .18); };
    const self = {
      get ringing() { return state === 'in'; },
      get soft() { return state === 'in' ? ['接聽', '', '拒接'] : state === 'end' ? null : ['', '結束通話', '']; },
      enter() { if (incoming) A.play(st.ring); }, leave() { A.stop(); },
      draw() {
        if (state === 'out') { if (now > next) { A.tone(425, 1, { g: .06 }); next = now + 3000; } if (now - t0 > 5500) { state = 'on'; answered = now; } }
        if (state === 'in' && now - t0 > 25000) hang();
        if (state === 'end' && now - ended > 1400) { remove(self); return; }
        wallpaper(); rect(0, 0, W, H, 'rgba(0,0,0,.35)'); status();
        const p = state === 'in' || state === 'out' ? now / 900 % 1 : 0;
        c.strokeStyle = T().hi; c.lineWidth = 2; for (const q of [p, (p + .5) % 1]) { c.globalAlpha = p ? 1 - q : 0; c.beginPath(); c.arc(88, 84, 24 + q * 26, 0, 7); c.stroke(); } c.globalAlpha = 1;
        c.fillStyle = T().sel; c.beginPath(); c.arc(88, 84, 24, 0, 7); c.fill(); icon(6, 88, 83, true);
        txt(who, 88, 142, { size: 17, align: 'center', bold: 1, max: 160 }); if (who !== num) txt(num, 88, 161, { align: 'center' });
        txt(state === 'in' ? '來電' : state === 'out' ? '連線中…' : state === 'on' ? ms((now - answered) / 1000) : '通話結束', 88, 182, { align: 'center' });
      },
      key(k) {
        if (state === 'in') { if (k === 's1' || k === 'ok' || k === 'call') { A.stop(); state = 'on'; answered = now; } else if (k === 's2' || k === 'back' || k === 'c') hang(); else if (k[0] === 'v') A.stop(); }
        else if (k === 'ok' || k === 's1' || k === 's2' || k === 'back') hang();
      }, modal: true,
    };
    push(self);
  }
  const callLog = () => list('通話記錄', () => log.map(e => ({ label: e.who, value: e.dir + ' ' + e.t, go: () => call(e.num) })), { left: '撥號', call: i => call(log[i].num), empty: '還沒有通話', del: i => log.splice(i, 1) });
  const phonebook = () => list('通訊錄', () => contacts.map(([a, b]) => ({
    label: a, go: () => push(list(a, [{ label: b, go: () => call(b) }, { label: '撥號', go: () => call(b) }, { label: '傳送訊息', go: () => push(compose(a)) }])),
  })), { call: i => call(contacts[i][1]), empty: '通訊錄是空的', del: i => { contacts.splice(i, 1); say('已刪除'); } });

  // ---------- 訊息（多次按鍵輸入） ----------
  const MT = { 1: ".,?!'1", 2: 'abc2', 3: 'def3', 4: 'ghi4', 5: 'jkl5', 6: 'mno6', 7: 'pqrs7', 8: 'tuv8', 9: 'wxyz9', 0: '0+' };
  function compose(to) {
    let s = '', up = true, lk = '', li = 0, lt = 0;
    const send = who => { sent.unshift({ from: who, text: s, t: hm(new Date()) }); pop(); if (!to) pop(); say('訊息已傳送'); A.tone(880, .1); setTimeout(() => receive(who), 7000); };
    return {
      get clear() { return !!s; }, soft: ['傳送', '', ''],
      draw() {
        frame(to ? '給 ' + to : '撰寫訊息'); rect(5, 43, 166, 136, 'rgba(255,255,255,.93)', 2); const L = wrap(s + (now % 900 < 500 ? '|' : ' '), 154, 13);
        L.slice(-7).forEach((l, i) => txt(l, 10, 55 + i * 18, { size: 13, color: '#111' })); txt(up ? 'Abc' : 'abc', 8, 190, { size: 10 }); txt(160 - s.length, 168, 190, { size: 10, align: 'right' });
      },
      key(k) {
        if (MT[k]) {
          const again = k === lk && now - lt < 900; if (!again && s.length >= 160) return;
          li = again ? (li + 1) % MT[k].length : 0; if (again) s = s.slice(0, -1); else if (s) up = up && lk === '*';
          const ch = MT[k][li]; s += up ? ch.toUpperCase() : ch; lk = k; lt = now; return;
        }
        if (k === '*') up = !up; else if (k === '#') { if (s.length < 160) s += ' '; } else if (k === 'c') s = s.slice(0, -1);
        else if ((k === 's1' || k === 'ok') && s.trim()) { if (to) send(to); else push(list('選擇收件人', () => contacts.map(([a]) => ({ label: a, go: () => send(a) })))); }
        lk = k;
      },
    };
  }
  function receive(who) {
    if (power !== 'on') return;
    inbox.unshift({ from: who, text: '收到！我晚點打給你。', t: hm(new Date()), n: 1 }); lastKey = now; say('新訊息：' + who); [660, 880, 1175].forEach((f, i) => A.tone(f, .16, { at: i * .13, type: 'triangle' }));
  }
  const box = (title, arr) => list(title, () => arr.map(m => ({ label: (m.n ? '● ' : '') + m.from, value: m.t, go: () => { m.n = 0; push(page(m.from, m.text + '\n\n' + m.t, ['回覆', '', ''], k => k === 's1' && push(compose(m.from)))); } })), { left: '讀取', empty: '沒有訊息', del: i => arr.splice(i, 1) });
  const messages = () => list('訊息', [{ label: '撰寫新訊息', go: () => push(compose()) }, { label: '收件匣', value: () => String(inbox.length), go: () => push(box('收件匣', inbox)) }, { label: '寄件備份', value: () => String(sent.length), go: () => push(box('寄件備份', sent)) }]);

  // ---------- 相機 ----------
  let video, stream;
  const stopCam = () => { stream && stream.getTracks().forEach(t => t.stop()); stream = video = null; };
  function scene(g, t, z) {
    g.save(); g.scale(1, H / 220); g.translate(88, 110); g.scale(z, z); g.translate(-88, -110);
    let q = g.createLinearGradient(0, 0, 0, 150); q.addColorStop(0, '#3d6ea8'); q.addColorStop(.7, '#f0b98a'); q.addColorStop(1, '#ffe0a8'); g.fillStyle = q; g.fillRect(0, 0, W, 220);
    g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(118, 112, 13, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { const x = (i * 63 + t * .006) % 260 - 50; g.beginPath(); g.ellipse(x, 34 + i * 17, 28, 4, 0, 0, 7); g.ellipse(x + 10, 31 + i * 17, 15, 5, 0, 0, 7); g.fill(); }
    [['#7c7f9c', 128, 12, .035], ['#4d5a72', 145, 9, .05], ['#27384a', 162, 6, .08]].forEach(([k, y, a, f]) => { g.fillStyle = k; g.beginPath(); g.moveTo(0, 220); for (let x = 0; x <= W; x += 4) g.lineTo(x, y + Math.sin(x * f + y) * a); g.lineTo(W, 220); g.fill(); });
    g.fillStyle = '#54708a'; g.fillRect(0, 174, W, 46); g.fillStyle = 'rgba(255,226,170,.6)'; for (let i = 0; i < 9; i++) { const w = 8 + 10 * Math.abs(Math.sin(t * .002 + i * 2)); g.fillRect(118 - w / 2, 177 + i * 4.6, w, 1.4); }
    g.restore();
  }
  const view = (g, z) => {
    if (video && video.videoWidth) {
      const vw = video.videoWidth, vh = video.videoHeight, k = Math.min(vw / W, vh / H) / z, sw = W * k, sh = H * k; g.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, W, H);
    } else scene(g, now, z);
  };
  function camera() {
    let z = 1, flash = false, shot = 0, focus = -1e4, taking = false, open = true;
    const self = {
      cam: true, get soft() { return [video ? '示範景' : '真實鏡頭', '', spec.noLed ? '' : flash ? '燈：開' : '燈：關']; },
      enter() { hw.cover(true); }, leave() { open = false; stopCam(); hw.cover(false); hw.light(torch); },
      draw() {
        view(c, z); const f = now - focus, r = f < 350 ? 26 - f / 35 : 16; c.strokeStyle = f > 350 && f < 1200 ? '#7dff7a' : '#fff'; c.lineWidth = 1.4;
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(88 + a * r, 104 + b * (r - 7)); c.lineTo(88 + a * r, 104 + b * r); c.lineTo(88 + a * (r - 7), 104 + b * r); c.stroke(); }
        rect(0, 0, W, 17, 'rgba(0,0,0,.4)'); txt(spec.mp + ' MP', 5, 9, { size: 10 }); txt(z.toFixed(1) + 'x', 88, 9, { size: 10, align: 'center' }); txt('剩 ' + (124 - photos.length), 171, 9, { size: 10, align: 'right' });
        if (now - shot < 160) rect(0, 0, W, H, '#000');
      },
      key(k) {
        if (k === 'up' || k === 'v+') z = Math.min(2.5, z + .25); else if (k === 'down' || k === 'v-') z = Math.max(1, z - .25);
        else if (k === 's2' && !spec.noLed) { flash = !flash; hw.light(flash || torch); }
        else if (k === 's1') {
          if (video) return stopCam(); if (!navigator.mediaDevices) return say('無法使用真實鏡頭');
          navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(s => {
            if (!open) return s.getTracks().forEach(t => t.stop()); stream = s; video = document.createElement('video'); video.muted = video.playsInline = true; video.srcObject = s; video.play();
          }).catch(() => say('未取得鏡頭權限'));
        } else if ((k === 'ok' || k === 'cam') && !taking) {
          taking = true; focus = now; A.tone(1900, .05, { at: .3 });
          setTimeout(() => {
            taking = false; if (!open) return; A.shutter(); shot = now; const p = document.createElement('canvas'); p.width = W * 3; p.height = H * 3; const g = p.getContext('2d'); g.scale(3, 3); view(g, z); photos.unshift(p); say('照片已儲存');
          }, 480);
        }
      },
    };
    return self;
  }
  const gallery = () => list('檔案管理', () => photos.map((p, i) => ({
    label: `DSC${String(photos.length - i).padStart(5, '0')}`, value: '相片', go: n => {
      push({ soft: ['設為桌布', '', '刪除'], draw() { photos[n] ? c.drawImage(photos[n], 0, 0, W, H) : rect(0, 0, W, H, '#000'); }, key(k) { if (k === 'right' || k === 'down') n = (n + 1) % photos.length; else if (k === 'left' || k === 'up') n = (n + photos.length - 1) % photos.length; else if (k === 's1') { st.wall = photos[n]; say('已設為桌布'); } else if (k === 's2') { photos.splice(n, 1); pop(); } } });
    },
  })), { left: '檢視', empty: '用相機拍的照片會在這裡' });

  // ---------- 影音 ----------
  function player() {
    let i = 0, paused = 0; const go = (from = 0) => A.play(i, { from, loop: false, end: () => { i = (i + 1) % A.TUNES.length; go(); } });
    return {
      isPlayer: true, get soft() { return ['', A.playing() < 0 ? '播放' : '暫停', '']; }, leave: () => A.stop(),
      draw() {
        frame('播放器'); const t = A.TUNES[i], on = A.playing() >= 0, p = on ? A.position() : paused;
        for (let n = 0; n < 22; n++) { const h = on ? 6 + 46 * Math.abs(Math.sin(now * .004 + n * 1.7) * Math.sin(now * .0023 + n)) : 3; rect(12 + n * 7, 118 - h, 5, h, grad(60, 118, T().hi, T().sel), 1); }
        txt(t.name, 88, 138, { size: 15, align: 'center', bold: 1 }); rect(12, 160, 152, 4, 'rgba(255,255,255,.25)', 2); rect(12, 160, Math.max(4, 152 * p / t.len), 4, '#fff', 2); txt(ms(p), 12, 176, { size: 10 }); txt(ms(t.len), 164, 176, { size: 10, align: 'right' });
      },
      key(k) {
        if (k === 'ok') { if (A.playing() >= 0) { paused = A.position(); A.stop(); } else go(paused); }
        else if (k === 'left' || k === 'right') { i = (i + (k === 'right' ? 1 : A.TUNES.length - 1)) % A.TUNES.length; paused = 0; go(); }
      },
    };
  }
  function radio() {
    let f = 90.5; const ST = [[90.5, '晨光台'], [95.1, '雨聲台'], [99.7, '夜行台'], [104.3, '霓虹台']];
    const tune = () => { const i = ST.findIndex(s => Math.abs(s[0] - f) < .15); if (i < 0) { A.stop(); A.setNoise(.05); } else { A.setNoise(.003); if (A.playing() !== i) A.play(i); } };
    return {
      soft: ['', '下一台', ''], enter: tune, leave() { A.stop(); A.setNoise(0); },
      draw() {
        frame('收音機'); const s = ST.find(e => Math.abs(e[0] - f) < .15); txt(f.toFixed(1), 88, 88, { size: 38, align: 'center' }); txt('MHz', 88, 114, { align: 'center' }); txt(s ? s[1] : '搜尋訊號…', 88, 138, { size: 14, align: 'center', bold: 1 });
        for (let i = 0; i <= 41; i++) rect(8 + i * 3.9, 170, 1, i % 5 ? 6 : 11, 'rgba(255,255,255,.6)'); rect(8 + (f - 87.5) / 20.5 * 160, 164, 2, 22, T().hi);
      },
      key(k) {
        if (k === 'left') f -= .1; else if (k === 'right') f += .1; else if (k === 'ok' || k === 'up') f = (ST.find(s => s[0] > f + .05) || ST[0])[0]; else if (k === 'down') f = ([...ST].reverse().find(s => s[0] < f - .05) || ST[3])[0];
        f = Math.round(Math.max(87.5, Math.min(108, f)) * 10) / 10; tune();
      },
    };
  }
  const ringtones = () => ({ ...list('鈴聲', A.TUNES.map((t, i) => ({ label: t.name, value: () => st.ring === i ? '使用中' : '', go: () => { st.ring = i; save('ring', i); A.play(i, { loop: false }); say('已設為鈴聲'); } }))), leave: () => A.stop() });
  const web = () => page('網際網路', '歡迎來到口袋入口網\n\n今日天氣：多雲，適合拍照\n小提醒：滑開背面鏡頭蓋會直接啟動相機。\n\n連線方式：EDGE\n本頁為離線示範內容。');

  // ---------- 原創小遊戲：潛海拾光 ----------
  const fun = () => list('娛樂', [{ id: 'umbrella', label: '三色雨傘', value: () => '最佳 ' + st.best3, go: () => push(umbrella()) }, { id: 'orbit', label: '雙軌流星', value: () => '最佳 ' + st.best2, go: () => push(orbit()) }, { id: 'dive', label: '潛海拾光', value: () => '最佳 ' + st.best, go: () => push(game()) }].filter(g => spec.games.includes(g.id)));
  function game() {
    let p, orbs, jelly, air, score, over, last, dx = 0, dy = 0; const R = (a, b) => a + Math.random() * (b - a), orb = () => ({ x: R(12, 164), y: R(80, 190) });
    const init = () => { p = { x: 88, y: 50, vx: 0, vy: 0, f: 1 }; orbs = [orb(), orb(), orb()]; jelly = [0, 1].map(() => ({ x: R(0, W), y: R(90, 180), v: R(12, 22), s: R(0, 6) })); air = 100; score = 0; over = false; last = now; dx = dy = 0; };
    return {
      enter: init, get soft() { return over ? ['再玩', '', ''] : null; },
      draw() {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (!over) {
          p.vx += (dx * 70 - p.vx) * dt * 4; p.vy += (dy * 70 - 5 - p.vy) * dt * 4; p.x = Math.max(8, Math.min(168, p.x + p.vx * dt)); p.y = Math.max(34, Math.min(200, p.y + p.vy * dt)); if (dx) p.f = dx;
          air = p.y < 40 ? Math.min(100, air + 70 * dt) : air - (6 + score * .12) * dt;
          orbs.forEach((o, i) => { if (Math.hypot(o.x - p.x, o.y - p.y) < 11) { orbs[i] = orb(); score++; A.tone(700 + score % 8 * 90, .09, { type: 'triangle' }); if (score % 6 === 0 && jelly.length < 7) jelly.push({ x: -10, y: R(80, 185), v: R(16, 30), s: 0 }); } });
          for (const j of jelly) { j.x = (j.x + j.v * dt + 12) % 200 - 12 + 0; if (Math.hypot(j.x - p.x, j.y + Math.sin(now * .002 + j.s) * 12 - p.y) < 12) air -= 45 * dt; }
          if (air <= 0) { over = true; A.tone(180, .5, { type: 'triangle' }); if (score > st.best) { st.best = score; save('best', score); } }
        }
        rect(0, 0, W, H, grad(30, H, '#2ba3b5', '#0b4a72', '#041a33')); rect(0, 0, W, 34, '#f3c79b'); c.fillStyle = '#2ba3b5'; c.beginPath(); c.moveTo(0, 40); for (let x = 0; x <= W; x += 4) c.lineTo(x, 34 + Math.sin(x * .09 + now * .003) * 2); c.lineTo(W, 40); c.fill();
        for (const o of orbs) { const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, 9); g.addColorStop(0, '#fffbd0'); g.addColorStop(.3, '#ffe066'); g.addColorStop(1, 'transparent'); rect(o.x - 9, o.y - 9, 18, 18, g); }
        for (const j of jelly) { const y = j.y + Math.sin(now * .002 + j.s) * 12; c.fillStyle = 'rgba(255,130,190,.85)'; c.beginPath(); c.arc(j.x, y, 7, Math.PI, 0); c.fill(); c.strokeStyle = 'rgba(255,170,210,.8)'; c.lineWidth = 1; for (let n = -2; n < 3; n++) { c.beginPath(); c.moveTo(j.x + n * 2.6, y); c.lineTo(j.x + n * 2.6 + Math.sin(now * .006 + n) * 2, y + 9); c.stroke(); } }
        c.save(); c.translate(p.x, p.y); c.scale(p.f, 1); c.rotate(p.vy * .006); rect(-10, -3, 13, 6, '#19212e', 3); rect(-7, -6, 7, 3, '#f08a24', 1); c.fillStyle = '#f2c9a0'; c.beginPath(); c.arc(5, -1, 4, 0, 7); c.fill(); rect(5, -3, 4, 3, '#bdeaff', 1); c.strokeStyle = '#19212e'; c.lineWidth = 2; const k = Math.sin(now * .012) * 3; c.beginPath(); c.moveTo(-9, 0); c.lineTo(-16, k); c.moveTo(-9, 1); c.lineTo(-16, -k); c.stroke(); c.restore();
        txt('光點 ' + score, 5, 11, { color: '#3a2413', bold: 1 }); txt('氧氣', 88, 11, { size: 10, color: '#3a2413' }); rect(112, 7, 58, 8, 'rgba(0,0,0,.25)', 3); rect(112, 7, .58 * Math.max(0, air), 8, air < 30 ? '#d3341f' : '#1d7fa8', 3);
        if (over) { rect(14, 78, 148, 64, 'rgba(0,0,0,.72)', 5); txt('氧氣用完了', 88, 98, { size: 15, align: 'center', bold: 1 }); txt(`收集 ${score}　最佳 ${st.best}`, 88, 122, { align: 'center' }); } else if (now - bootAt < 0 || (score === 0 && air > 70)) txt('收集光點，回水面換氣', 88, 24, { size: 10, align: 'center', color: '#3a2413' });
      },
      key(k) { if (over) { if (k === 's1' || k === 'ok') init(); return; } const d = { left: [-1, 0], 4: [-1, 0], right: [1, 0], 6: [1, 0], up: [0, -1], 2: [0, -1], down: [0, 1], 8: [0, 1], ok: [0, 0], 5: [0, 0] }[k]; if (d) [dx, dy] = d; },
    };
  }

  // ---------- 原創小遊戲：雙軌流星 ----------
  function orbit() {
    let a, ring, r, score, over, last, rocks, star, hp, flash; const R0 = 34, R1 = 60, cy = 120, pos = (g, d) => [88 + Math.cos(g) * d, cy + Math.sin(g) * d];
    const put = () => { star = { a: a + 1.4 + Math.random() * 3, n: Math.random() * 2 | 0 }; };
    const init = () => { a = 0; ring = 1; r = R1; score = 0; hp = 3; over = false; last = now; rocks = []; flash = -1e4; put(); };
    return {
      enter: init, get soft() { return over ? ['再玩', '', ''] : ['', '換軌', '']; },
      draw() {
        const dt = Math.min(.05, (now - last) / 1000); last = now; const D = [R0, R1];
        if (!over) {
          a += dt * (1.5 + score * .025) * (ring ? 1 : 1.35); r += (D[ring] - r) * Math.min(1, dt * 14); const [x, y] = pos(a, r), [sx, sy] = pos(star.a, D[star.n]);
          if (Math.hypot(x - sx, y - sy) < 9) { score++; A.tone(620 + score % 10 * 70, .09, { type: 'triangle' }); put(); if (score % 3 === 0 && rocks.length < 6) rocks.push({ a: a + 3.1, n: Math.random() * 2 | 0, v: -(.25 + Math.random() * .4) }); }
          for (const k of rocks) { k.a += k.v * dt; const [u, v] = pos(k.a, D[k.n]); if (now - flash > 1200 && Math.hypot(x - u, y - v) < 9) { flash = now; A.tone(150, .3, { type: 'triangle' }); if (--hp <= 0) { over = true; if (score > st.best2) { st.best2 = score; save('best2', score); } } } }
        }
        rect(0, 0, W, H, grad(0, H, '#1b1038', '#3a1650', '#0b0a1e')); for (let i = 0; i < 40; i++) rect(i * 53 % W, i * 97 % H, 1, 1, `rgba(255,255,255,${.3 + .3 * Math.sin(now * .002 + i)})`);
        c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.28)'; c.setLineDash([3, 4]); for (const d of D) { c.beginPath(); c.arc(88, cy, d, 0, 7); c.stroke(); } c.setLineDash([]);
        const g = c.createRadialGradient(82, cy - 6, 2, 88, cy, 18); g.addColorStop(0, '#ffd9a0'); g.addColorStop(1, '#d2553f'); c.fillStyle = g; c.beginPath(); c.arc(88, cy, 17, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,220,180,.6)'; c.lineWidth = 2; c.beginPath(); c.ellipse(88, cy, 26, 6, -.35, .2, 2.95); c.stroke();
        const [sx, sy] = pos(star.a, D[star.n]); c.fillStyle = '#8ff5d2'; c.save(); c.translate(sx, sy); c.rotate(now * .002); c.fillRect(-3.5, -3.5, 7, 7); c.rotate(.785); c.fillRect(-3.5, -3.5, 7, 7); c.restore();
        for (const k of rocks) { const [u, v] = pos(k.a, D[k.n]); c.fillStyle = '#9c8fa8'; c.beginPath(); c.arc(u, v, 5, 0, 7); c.fill(); rect(u - 2, v - 2, 2, 2, '#6d6179', 1); }
        for (let i = 8; i >= 0; i--) { const [x, y] = pos(a - i * .06, r); c.globalAlpha = i ? .5 - i * .055 : now - flash < 1200 && now % 200 < 100 ? .2 : 1; c.fillStyle = i ? '#ffb84d' : '#fff6d8'; c.beginPath(); c.arc(x, y, i ? 4 - i * .35 : 4.6, 0, 7); c.fill(); } c.globalAlpha = 1;
        txt('星芒 ' + score, 6, 14, { bold: 1 }); for (let i = 0; i < hp; i++) { c.fillStyle = '#ffb84d'; c.beginPath(); c.arc(168 - i * 11, 14, 3.5, 0, 7); c.fill(); }
        if (over) { rect(14, 88, 148, 64, 'rgba(0,0,0,.78)', 5); txt('流星燃盡', 88, 108, { size: 15, align: 'center', bold: 1 }); txt(`收集 ${score}　最佳 ${st.best2}`, 88, 132, { align: 'center' }); } else if (!score) txt('按中央鍵切換內外軌道', 88, 34, { size: 11, align: 'center' });
      },
      key(k) { if (over) { if (k === 's1' || k === 'ok') init(); } else if (k === 'ok' || k === '5') ring ^= 1; else if (k === 'up') ring = 1; else if (k === 'down') ring = 0; },
    };
  }

  // ---------- 原創小遊戲：三色雨傘 ----------
  function umbrella() {
    const COL = ['#ff5a4f', '#ffd23f', '#3fb4ff']; let x, dx, col, drops, score, hp, over, last, next, fx;
    const init = () => { x = 88; dx = 0; col = 0; drops = []; score = 0; hp = 3; over = false; last = now; next = now + 400; fx = []; };
    return {
      enter: init, get soft() { return over ? ['再玩', '', ''] : ['', '換色', '']; },
      draw() {
        const dt = Math.min(.05, (now - last) / 1000), gy = H - 22, uy = gy - 34; last = now;
        if (!over) {
          x = Math.max(20, Math.min(156, x + dx * 95 * dt));
          if (now > next) { drops.push({ x: 14 + Math.random() * 148, y: -8, k: Math.random() * 3 | 0, v: 44 + Math.min(60, score * 2) + Math.random() * 14 }); next = now + Math.max(520, 1350 - score * 28); }
          drops = drops.filter(d => {
            d.y += d.v * dt;
            if (d.y > uy - 14 && d.y < uy + 4 && Math.abs(d.x - x) < 21) { const ok = d.k === col; fx.push({ x: d.x, y: d.y, c: COL[d.k], t: now }); if (ok) { score++; A.tone(660 + d.k * 160, .08, { type: 'triangle' }); } else { hp--; A.tone(150, .2, { type: 'triangle' }); } return false; }
            return d.y < gy; // 沒接到只是落地，不扣分
          });
          if (hp <= 0) { over = true; if (score > st.best3) { st.best3 = score; save('best3', score); } }
        }
        rect(0, 0, W, H, grad(0, H, '#46587a', '#8fa3b8', '#c9cfcf')); for (const [a, b, s] of [[30, 26, 1], [92, 18, 1.4], [150, 30, 1.1]]) { c.fillStyle = 'rgba(240,244,250,.75)'; c.beginPath(); c.ellipse(a, b, 24 * s, 8 * s, 0, 0, 7); c.ellipse(a - 8, b - 6, 11 * s, 9 * s, 0, 0, 7); c.fill(); }
        rect(0, gy, W, H - gy, '#4d5a55'); for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(200,220,235,.35)'; c.beginPath(); c.ellipse(18 + i * 37, gy + 8, 12, 2.4, 0, 0, 7); c.fill(); }
        for (const d of drops) { c.fillStyle = COL[d.k]; c.beginPath(); c.moveTo(d.x, d.y - 9); c.quadraticCurveTo(d.x + 7, d.y + 1, d.x, d.y + 5); c.quadraticCurveTo(d.x - 7, d.y + 1, d.x, d.y - 9); c.fill(); rect(d.x - 2, d.y - 1, 1.6, 2.6, 'rgba(255,255,255,.7)', 1); }
        fx = fx.filter(f => now - f.t < 350); for (const f of fx) { const q = (now - f.t) / 350; c.globalAlpha = 1 - q; c.strokeStyle = f.c; c.lineWidth = 2; c.beginPath(); c.arc(f.x, f.y, 4 + q * 14, Math.PI, 0); c.stroke(); c.globalAlpha = 1; }
        const step = dx && !over ? Math.sin(now * .016) * 4 : 0; c.lineCap = 'round'; c.strokeStyle = '#2b2f3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, gy - 9); c.lineTo(x - 3 + step, gy); c.moveTo(x, gy - 9); c.lineTo(x + 3 - step, gy); c.stroke();
        rect(x - 5, gy - 21, 10, 13, '#f4f0e6', 4); c.fillStyle = '#e9b98f'; c.beginPath(); c.arc(x, gy - 25, 5, 0, 7); c.fill(); c.strokeStyle = '#5a4632'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + 6, gy - 14); c.lineTo(x + 6, uy - 12); c.stroke();
        c.fillStyle = COL[col]; c.beginPath(); c.arc(x, uy, 22, Math.PI, 0); for (let i = 3; i >= 0; i--) c.quadraticCurveTo(x - 22 + i * 11 + 5.5, uy - 6, x - 22 + i * 11, uy); c.fill(); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for (const q of [-11, 0, 11]) { c.beginPath(); c.moveTo(x, uy - 22); c.quadraticCurveTo(x + q, uy - 14, x + q, uy - 2); c.stroke(); }
        txt('接住 ' + score, 6, 12, { bold: 1 }); for (let i = 0; i < hp; i++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(168 - i * 11, 12, 3.5, 0, 7); c.fill(); }
        if (over) { rect(14, 78, 148, 64, 'rgba(0,0,0,.76)', 5); txt('被淋濕了', 88, 98, { size: 15, align: 'center', bold: 1 }); txt(`接住 ${score}　最佳 ${st.best3}`, 88, 122, { align: 'center' }); } else if (!score) txt('左右移動，中央鍵換傘色接同色雨', 88, 52, { size: 10, align: 'center' });
      },
      key(k) { if (over) { if (k === 's1' || k === 'ok') init(); } else if (k === 'left' || k === '4') dx = -1; else if (k === 'right' || k === '6') dx = 1; else if (k === 'down' || k === '8') dx = 0; else if (k === 'ok' || k === 'up' || k === '5') col = (col + 1) % 3; },
    };
  }

  // ---------- 工具 ----------
  function calendar() {
    const d = new Date(); d.setDate(1);
    return {
      soft: ['', '今天', ''],
      draw() {
        frame(`${d.getFullYear()} 年 ${d.getMonth() + 1} 月`); const n = new Date(); [...'日一二三四五六'].forEach((s, i) => txt(s, 16 + i * 24, 52, { size: 11, align: 'center', color: i % 6 ? '#fff' : '#ffc27a' }));
        const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); for (let i = 1; i <= days; i++) { const q = i + d.getDay() - 1, x = 16 + q % 7 * 24, y = 72 + (q / 7 | 0) * 22, on = i === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear(); if (on) rect(x - 11, y - 10, 22, 20, T().hi, 3); txt(i, x, y, { align: 'center', bold: on, color: on ? '#04101f' : '#fff' }); }
      },
      key(k) { const m = { left: -1, right: 1, up: -12, down: 12 }[k]; if (m) d.setMonth(d.getMonth() + m); if (k === 'ok') { const n = new Date(); d.setFullYear(n.getFullYear(), n.getMonth(), 1); } },
    };
  }
  function calc() {
    let a = null, op = '', s = '0', fresh = true; const O = { up: '+', down: '−', left: '×', right: '÷' };
    const run = () => { if (!op || a == null) return; const b = +s, r = { '+': a + b, '−': a - b, '×': a * b, '÷': b ? a / b : NaN }[op]; s = Number.isFinite(r) ? String(+r.toPrecision(10)) : '錯誤'; a = null; op = ''; fresh = true; };
    return {
      soft: ['', '=', ''],
      draw() { frame('計算機'); rect(6, 48, 164, 46, 'rgba(255,255,255,.92)', 3); txt(a == null ? '' : a + ' ' + op, 163, 59, { size: 11, align: 'right', color: '#444' }); txt(s, 163, 78, { size: 21, align: 'right', color: '#111', max: 154 }); [['+', 88, 118], ['−', 88, 172], ['×', 58, 145], ['÷', 118, 145]].forEach(([t, x, y]) => { if (op === t) rect(x - 12, y - 12, 24, 24, T().hi, 12); txt(t, x, y, { size: 20, align: 'center' }); }); txt('* 小數點', 6, 190, { size: 10 }); txt('# 正負號', 170, 190, { size: 10, align: 'right' }); },
      key(k) {
        if (/^\d$/.test(k)) { s = fresh || s === '0' ? k : s.length < 12 ? s + k : s; fresh = false; } else if (k === '*') { if (fresh) { s = '0.'; fresh = false; } else if (!s.includes('.')) s += '.'; } else if (k === '#') { if (+s) s = String(-s); }
        else if (O[k]) { if (!fresh) run(); if (s === '錯誤') s = '0'; a = +s; op = O[k]; fresh = true; } else if (k === 'ok') run(); else if (k === 'c') { s = '0'; a = null; op = ''; fresh = true; }
      },
    };
  }
  function stopwatch() {
    let t0 = 0, acc = 0, run = false, laps = []; const el = () => (acc + (run ? now - t0 : 0)) / 1000, f = v => ms(v) + '.' + (v * 10 % 10 | 0);
    return { get soft() { return [run ? '停止' : '開始', '', run ? '分段' : '歸零']; }, draw() { frame('碼錶'); txt(f(el()), 88, 74, { size: 32, align: 'center' }); laps.slice(0, 5).forEach((l, i) => txt(`${laps.length - i}.  ${f(l)}`, 88, 112 + i * 18, { align: 'center' })); }, key(k) { if (k === 's1' || k === 'ok') { if (run) acc += now - t0; else t0 = now; run = !run; } else if (k === 's2') { if (run) laps.unshift(el()); else { acc = 0; laps = []; } } } };
  }
  function alarm() {
    const d = new Date(); let v = st.alarm ? [...st.alarm] : [d.getHours(), d.getMinutes()], i = 0; const set = a => { st.alarm = a; save('alarm', a); alarmFired = ''; };
    return { get soft() { return ['儲存', '', st.alarm ? '關閉' : '']; }, draw() { frame('鬧鐘'); v.forEach((n, k) => { if (k === i) rect(28 + k * 64, 78, 56, 48, T().sel, 4); txt(pad(n), 56 + k * 64, 103, { size: 36, align: 'center' }); }); txt(':', 88, 100, { size: 32, align: 'center' }); txt(st.alarm ? '已設定 ' + st.alarm.map(pad).join(':') : '尚未設定', 88, 152, { align: 'center' }); }, key(k) { if (k === 'left' || k === 'right') i ^= 1; else if (k === 'up' || k === 'down') { const m = i ? 60 : 24; v[i] = (v[i] + (k === 'up' ? 1 : m - 1)) % m; } else if (/^\d$/.test(k)) { const n = v[i] % 10 * 10 + +k; v[i] = n < (i ? 60 : 24) ? n : +k; } else if (k === 's1' || k === 'ok') { set([...v]); pop(); say('鬧鐘已設定'); } else if (k === 's2') { set(null); say('鬧鐘已關閉'); } } };
  }
  const setTorch = v => { torch = v; hw.light(v); };
  const quick = () => list('快速選單', [{ label: '撰寫訊息', go: () => push(compose()) }, { label: '鬧鐘', go: () => push(alarm()) }, ...spec.noLed ? [{ label: '通話記錄', go: () => push(callLog()) }] : [{ label: '手電筒', value: () => torch ? '開' : '關', go: () => setTorch(!torch) }], { label: '計算機', go: () => push(calc()) }]);
  const tools = () => list('管理工具', [{ label: '鬧鐘', value: () => st.alarm ? st.alarm.map(pad).join(':') : '關', go: () => push(alarm()) }, { label: '行事曆', go: () => push(calendar()) }, { label: '計算機', go: () => push(calc()) }, { label: '碼錶', go: () => push(stopwatch()) }, { label: '手電筒', value: () => torch ? '開' : '關', go: () => { setTorch(!torch); say(torch ? '背面 LED 已點亮' : 'LED 已關閉'); } }].filter(e => !spec.noLed || e.label !== '手電筒'));
  const settings = () => list('設定', [
    { label: '佈景主題', value: () => T().name, go: () => { st.theme = (st.theme + 1) % THEMES.length; st.wall = null; save('theme', st.theme); } },
    { label: '鈴聲', value: () => A.TUNES[st.ring].name, go: () => push(ringtones()) },
    { label: '音量', value: () => A.vol.v + ' / 8', go: () => { A.vol.v = (A.vol.v + 1) % 9; A.tone(880, .1); } },
    { label: '還原桌布', go: () => { st.wall = null; say('已還原'); } },
    { label: '鎖定鍵盤', go: () => { home(); locked = true; } },
    { label: '關於手機', go: () => push(page('關於手機', spec.about)) },
  ]);

  // C510 這類沒有返回鍵的機型：右軟鍵空著時就是「返回」
  const softOf = s => { const a = s.soft; return !a || !spec.a200 || s === standby || s.modal ? a : [a[0], a[1], spec.noC && s.clear ? '清除' : a[2] || '返回']; };
  function setPower(on) { while (stack.length) { const s = stack.pop(); s.leave && s.leave(); } stack = [standby]; A.stop(); setTorch(false); locked = false; toast = null; power = on ? 'boot' : 'off'; bootAt = lastKey = now; }
  setPower(true);

  let hashAt = 0;
  return {
    get power() { return power; }, get screen() { return top(); }, photos,
    lit: () => power !== 'off' && now - lastKey < 30000,
    slideOpened() { lastKey = now; const s = top(); if (power === 'on' && s.modal && s.ringing) s.key('call'); },
    slideClosed() { lastKey = now; const s = top(); if (power === 'on' && s.modal && !s.ringing) s.key('back'); },
    coverOpened() { if (power !== 'on' || top().modal) return; if (!top().cam) { locked = false; home(); push(camera()); } },
    coverClosed() { const s = stack.find(s => s.cam); s && remove(s); },
    incoming() { if (power !== 'on' || stack.some(s => s.modal)) return; const e = contacts[Math.random() * Math.min(4, contacts.length) | 0] || ['', '0900-000-123']; lastKey = now; call(e[1], true); },
    key(k) {
      if (k === 'power') { A.click(); return setPower(power === 'off'); }
      if (power === 'off' && k === 'end') return setPower(true);
      if (power !== 'on') return; const was = now - lastKey < 60000; lastKey = now;
      const s = top();
      if (locked && !s.modal) { if (k === '*') { hashAt = now; say('再按右軟鍵解鎖'); } else if (k === 's2' && now - hashAt < 3000) { locked = false; say('鍵盤已解鎖'); } else say('按 * 再按右軟鍵解鎖'); return; }
      if (/^[0-9*#]$/.test(k) && (s === standby || !s.cam)) A.dtmf(k); else A.click();
      if (!was && s === standby && k === 'c') return;
      if (k[0] === 'v' && !s.cam) { A.vol.v = Math.max(0, Math.min(8, A.vol.v + (k === 'v+' ? 1 : -1))); say('音量 ' + A.vol.v); if (!s.modal) return; }
      if (k === 'end') return s.modal ? s.key('back') : home();
      if (!s.modal && s !== standby && spec.a200) {
        if (k === 's2' && spec.noC && s.clear) return s.key('c');
        const own = s.soft && s.soft[2];
        if ((k === 's2' && !own) || (k === 'c' && own && !s.typing)) return pop();
      }
      if (k === 'call' && !s.modal) return s.typing ? s.key('s1') : s.callable ? s.key(k) : push(callLog());
      if (!s.modal) {
        if (k === 'music') return s.isPlayer ? s.key('ok') : push(player());
        if (k === 'back') return pop();
        if (k === 'web') return s === standby ? push(web()) : home();
        if (k === 'act') return push(quick());
        if (k === 'cam' && !s.cam) { home(); return push(camera()); }
      }
      s.key(k);
    },
    longKey(k) {
      if (power !== 'on') return;
      if (k === 'end') setPower(false);
      else if (k === 'c' && top() === standby) { A.vol.v = A.vol.v ? 0 : 5; say(A.vol.v ? '聲音開啟' : '靜音'); }
    },
    frame(ctx, t) {
      c = ctx; now = t;
      if (power === 'off') { rect(0, 0, W, H, '#000'); return; }
      if (power === 'boot') {
        const p = (now - bootAt) / 2600; rect(0, 0, W, H, '#000'); const g = c.createRadialGradient(88, 104, 0, 88, 104, 20 + p * 130); g.addColorStop(0, T().hi); g.addColorStop(.4, T().b); g.addColorStop(1, 'transparent'); c.globalAlpha = Math.sin(Math.min(1, p) * Math.PI); rect(0, 0, W, H, g); txt(spec.name, 88, 104, { size: 30, align: 'center', bold: 1 }); c.globalAlpha = 1;
        if (p >= 1) { power = 'on'; lastKey = now; } return;
      }
      const d = new Date();
      if (st.alarm && d.getHours() === st.alarm[0] && d.getMinutes() === st.alarm[1]) {
        const id = d.toDateString() + hm(d);
        if (alarmFired !== id && !stack.some(s => s.modal)) { alarmFired = id; lastKey = now; const s = { modal: true, soft: ['', '關閉鬧鐘', ''], enter: () => A.play(st.ring), leave: () => A.stop(), draw() { wallpaper(); status(); txt(hm(new Date()), 88, 100, { size: 44, align: 'center' }); txt('鬧鐘', 88, 136, { size: 14, align: 'center' }); }, key: () => remove(s) }; push(s); }
      }
      top().draw(); softbar(softOf(top()));
      if (toast) { if (now > toast.until) toast = null; else { rect(12, 86, 152, 40, 'rgba(8,12,20,.88)', 5); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.stroke(); txt(toast.s, 88, 106, { align: 'center', max: 144 }); } }
      const idle = now - lastKey; if (idle > 30000 && !top().modal && !top().cam && A.playing() < 0) rect(0, 0, W, H, `rgba(0,0,0,${idle > 60000 ? .82 : .5})`);
    },
  };
}
