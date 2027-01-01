// 自我檢查：node src/bravoos.check.mjs
import assert from 'node:assert/strict';
let T = 0; performance.now = () => T; Object.defineProperty(globalThis, 'navigator', { value: { userActivation: { hasBeenActive: false } }, configurable: true });
const { createBravo } = await import('./bravoos.js'), make = () => { const o = createBravo(); T += 10; return o; };
const wait = (o, ms) => { for (const e = T + ms; T < e;) { T += 100; o.tick(T); } }, tap = (o, k) => { o.key(k); o.release(); }, page = (o, n) => { o.send(n); wait(o, 12000); };
let o = make(); tap(o, 'read'); assert.equal(o.text, 'NO PAGES'); wait(o, 2500);
o.send('520'); wait(o, 2500); assert.ok(o.alert); tap(o, 'menu'); assert.equal(o.alert, null); assert.equal(o.text, ' 1 PAGE'); // 任意鍵先停止提示
tap(o, 'read'); assert.equal(o.text, '520'); tap(o, 'menu'); assert.ok(o.D.msgs[0].lock); tap(o, 'read'); assert.match(o.text, /^01 /); wait(o, 5000);
page(o, '12345678901234567890999'); tap(o, 'read'); assert.equal(o.text, '123456789012'); tap(o, 'read'); assert.equal(o.text, '34567890'); wait(o, 9000); // 上限 20 字、分兩頁
page(o, '520'); assert.equal(o.D.msgs.length, 2); tap(o, 'read'); assert.equal(o.text, 'DUPLICATE'); wait(o, 2300); assert.equal(o.text, '520'); wait(o, 9000);
tap(o, 'menu'); tap(o, 'menu'); assert.equal(o.text, 'ERASE ALL'); tap(o, 'read'); assert.deepEqual(o.D.msgs.map(m => m.n), ['520']); // 已鎖定的留著
o.key('read'); wait(o, 9000); assert.equal(o.text, '520'); o.release(); wait(o, 9000); // 按住凍結畫面
for (let i = 0; i < 17; i++) page(o, String(100 + i)); assert.equal(o.D.msgs.length, 16); assert.equal(o.D.msgs[0].n, '520'); assert.equal(o.text, 'OVERFLOW');
for (let i = 0; i < 40; i++) tap(o, 'read'); wait(o, 9000); assert.equal(o.text, 'MEMORY FULL');
for (let i = 1; i < 6; i++) { tap(o, 'read'); while (o.text !== o.D.msgs[i].n) tap(o, 'read'); tap(o, 'menu'); if (i === 5) assert.equal(o.text, 'HOLD FULL'); wait(o, 12000); } assert.equal(o.D.msgs.filter(m => m.lock).length, 5);
o = make(); for (let i = 0; i < 12; i++) page(o, String(i).padStart(20, '7')); assert.equal(o.D.msgs.length, 8); // 160 字上限
tap(o, 'sw'); assert.equal(o.D.sw, 0); const n = o.D.msgs.length; page(o, '886'); assert.equal(o.D.msgs.length, n); // 關機收不到
o = make(); tap(o, 'menu'); tap(o, 'read'); for (const k of ['read', 'menu', 'read', 'menu', 'read', 'menu']) tap(o, k); const d = new Date(), a = d.getHours() * 60 + d.getMinutes(); assert.ok(Math.abs(((a + o.D.off + 2880) % 1440) - (((a / 60 | 0) + 1) % 24 * 60 + (((a % 60 / 10 | 0) + 1) % 6) * 10 + (a % 10 + 1) % 10)) <= 1);
console.log('bravoos ok');
