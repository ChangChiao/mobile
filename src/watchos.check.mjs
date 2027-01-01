// 自我檢查：node src/watchos.check.mjs
import assert from 'node:assert/strict';
let T = 0; performance.now = () => T; Object.defineProperty(globalThis, 'navigator', { value: { userActivation: { hasBeenActive: false } }, configurable: true });
const { createWatch } = await import('./watchos.js'), ctx = new Proxy({}, { get: (o, k) => o[k] ?? (k === 'measureText' ? s => ({ width: s.length * 8 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
const make = feat => { const o = createWatch({ id: 't', lcd: [176, 215], feat: { rate: 1, ...feat }, about: ['t'] }); wait(o, 2000); return o; }, wait = (o, ms) => { for (const e = T + ms; T < e;) { T += 100; o.frame(ctx); } }, tap = (o, x, y) => { o.touch('down', x, y); o.touch('up', x, y); wait(o, 200); }, press = (o, k) => { o.key(k); o.up(); wait(o, 200); };
let o = make(); press(o, 'cw'); assert.equal(o.D.face, 1); press(o, 'ccw'); press(o, 'ccw'); assert.equal(o.D.face, 4); // 錶冠換錶面會繞回
wait(o, 20000); assert.ok(o.st.aod); press(o, 'crown'); assert.ok(!o.st.aod); assert.equal(o.scr, 'face'); // 待機時第一下只喚醒
press(o, 'crown'); assert.equal(o.scr, 'list'); tap(o, 32, 136); assert.equal(o.scr, 'timer'); press(o, 'ccw'); assert.equal(o.D.tmin, 4); tap(o, 88, 190); press(o, 'crown'); wait(o, 241000); assert.equal(o.scr, 'timer'); // 沒有血氧時第 7 格是計時器；時間到會跳回
press(o, 'crown'); o.incoming(); wait(o, 200); assert.equal(o.scr, 'note'); tap(o, 88, 155); assert.equal(o.scr, 'msg');
const lv = o.st.level; o.charge(true); wait(o, 5000); assert.ok(o.st.level > lv + 4); o.charge(false);
press(o, 'crown'); press(o, 'side'); assert.equal(o.scr, 'panel'); tap(o, 130, 170); assert.ok(!o.st.on); press(o, 'crown'); assert.ok(o.st.on); // 關機、按錶冠開機
o = make({ oxygen: 1 }); press(o, 'crown'); tap(o, 88, 84); assert.equal(o.scr, 'oxygen'); tap(o, 88, 146); wait(o, 16000); assert.equal(o.scr, 'oxygen'); // 量測中不會睡著
console.log('watchos ok'); process.exit();
