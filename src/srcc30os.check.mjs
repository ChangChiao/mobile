// 自我檢查：node src/srcc30os.check.mjs
import assert from 'node:assert/strict';
Object.defineProperty(globalThis, 'navigator', { value: { userActivation: { hasBeenActive: false } }, configurable: true });
const { createPot, CAP, CUP } = await import('./srcc30os.js'); let T = 0; const wait = (o, ms) => { for (const e = T + ms; T < e;) { T += 20; o.tick(T); } }, near = (a, b, e = .1) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
let o = createPot(); o.st.vol = CAP; o.pass(10); near(o.temp(), 74); o.pass(14); near(o.temp(), 59); // 原廠標示的保溫效力
o = createPot(); T = 0; const v = o.st.vol; o.key('pump'); o.up('pump'); wait(o, 1500); near(o.st.cup, 110, 1); near(o.st.vol + o.st.cup, v); assert.equal(o.st.phase, 0); // 按一下出水一次，水量守恆
o.key('pump'); wait(o, 5000); near(o.st.cup, CUP); o.up('pump'); wait(o, 1500); o.key('cup'); assert.equal(o.st.cup, 0); // 按住連續出水，杯滿就停
o.key('lock'); o.key('pump'); wait(o, 1000); assert.equal(o.st.cup, 0); o.key('lock'); o.coverOpened(); o.key('pump'); o.up('pump'); wait(o, 1500); assert.equal(o.st.cup, 0); // 上鎖、開蓋都不出水
o.key('empty'); o.key('ice'); wait(o, 5000); assert.equal(o.st.vol, CAP); near(o.temp(), 2, .5); const c = o.temp(); o.pass(5); assert.ok(o.temp() > c && o.temp() < 20);
console.log('srcc30os ok');
