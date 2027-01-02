// 自我檢查：node src/trackpados.check.mjs
import assert from 'node:assert/strict';
Object.defineProperty(globalThis, 'navigator', { value: { userActivation: { hasBeenActive: false } }, configurable: true });
const { createPad, W } = await import('./trackpados.js'); let T = 0; const wait = (o, ms) => { for (const e = T + ms; T < e;) { T += 16; o.tick(T); } };
const swipe = (o, n, x0, y0, x1, y1, pinch = false, ms = 250) => { for (let i = 0; i <= 10; i++) { o.fingers(o.fake(x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10, n, pinch)); wait(o, ms / 10); } o.fingers([]); wait(o, 600); }, tap = (o, n = 1) => { o.fingers(o.fake(160, 115, n, false)); wait(o, 60); o.fingers([]); wait(o, 300); }, make = () => { const o = createPad(); wait(o, 50); return o; };
let o = make(); const c = [...o.st.cur]; swipe(o, 1, 100, 100, 140, 100); assert.ok(o.st.cur[0] > c[0] + 50 && o.st.cur[1] === c[1]); // 單指移動游標
o.st.cur = [350, 150]; swipe(o, 2, 160, 160, 160, 80); assert.ok(o.art.y > 60); assert.equal(o.ph.s, 1); swipe(o, 2, 220, 115, 120, 115); assert.equal(o.art.p, 1); // 捲動、換頁
o.st.cur = [120, 120]; swipe(o, 2, 190, 115, 260, 115, true); assert.ok(o.ph.s > 2); swipe(o, 2, 260, 115, 160, 20, true); assert.ok(Math.abs(o.ph.a) > 1); // 縮放、旋轉
swipe(o, 3, 160, 170, 160, 90); assert.equal(o.st.view, 'over'); swipe(o, 3, 160, 80, 160, 170); assert.equal(o.st.view, ''); swipe(o, 4, 220, 115, 110, 115); assert.equal(o.st.desk, 1); // 總覽、換桌面
swipe(o, 4, 290, 110, 190, 114, true); assert.equal(o.st.view, 'grid'); swipe(o, 4, 190, 114, 290, 110, true); assert.equal(o.st.view, ''); swipe(o, 4, 190, 114, 290, 110, true); assert.equal(o.st.view, 'show'); // 捏合、張開
o = make(); swipe(o, 2, 300, 115, 220, 115); assert.ok(o.st.panel); // 右緣滑入
o = make(); tap(o, 2); assert.ok(o.st.menu); tap(o); assert.equal(o.st.menu, null); // 雙指點按叫出選單
o = make(); o.st.cur = [350, 150]; o.fingers(o.fake(160, 115, 1, false)); wait(o, 1200); assert.ok(o.st.look && o.st.deep); o.fingers([]); wait(o, 100); assert.ok(o.st.look && !o.st.press); // 久按變成強力點按
o = make(); o.st.cur = [60, 40]; const w = o.WIN[0].find(q => q.id === 'photo'), x = w.x; o.key('press'); swipe(o, 1, 100, 100, 130, 110); o.up('press'); assert.ok(w.x > x + 30); // 按住拖視窗
o.key('power'); const k = [...o.st.cur]; swipe(o, 1, 100, 100, 160, 100); assert.deepEqual(o.st.cur, k); o.incoming(); wait(o, 18000); assert.ok(o.st.power && !o.busy() && o.st.cur[0] < W); // 關電源沒反應；示範會跑完
console.log('trackpados ok'); process.exit();
