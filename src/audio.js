// 所有聲音皆即時合成，旋律由種子演算法產生（非原廠鈴聲）
let ac, out;
export const vol = { v: 5 };
export function ctx() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  out.gain.value = (vol.v / 8) ** 1.5;
  return ac;
}
const quiet = () => navigator.userActivation && !navigator.userActivation.hasBeenActive; // 使用者還沒操作前，瀏覽器不允許出聲
export function tone(f, d = .1, { type = 'sine', g = .12, at = 0 } = {}) {
  if (quiet()) return;
  const a = ctx(), t = a.currentTime + at, o = a.createOscillator(), e = a.createGain();
  o.type = type; o.frequency.value = f;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + .006);
  e.gain.setValueAtTime(g, t + d * .5); e.gain.exponentialRampToValueAtTime(.0004, t + d);
  o.connect(e).connect(out); o.start(t); o.stop(t + d + .02);
}
function burst(d, freq, g) {
  if (quiet()) return;
  const a = ctx(), n = a.sampleRate * d | 0, b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), e = a.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; e.gain.value = g;
  s.connect(f).connect(e).connect(out); s.start();
}
export const click = () => burst(.02, 2600, .5);
export const slide = () => burst(.13, 1500, .5);
export const shutter = () => { burst(.04, 3200, 1); setTimeout(() => burst(.07, 1900, 1), 90); };
const R = [697, 770, 852, 941], C = [1209, 1336, 1477], PAD = '123456789*0#';
export function dtmf(k) { const i = PAD.indexOf(k); if (i >= 0) { tone(R[i / 3 | 0], .13, { g: .07 }); tone(C[i % 3], .13, { g: .07 }); } }

let noise;
export function setNoise(g) {
  if (!noise) {
    if (!g) return;
    const a = ctx(), b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(); s.buffer = b; s.loop = true; noise = a.createGain(); s.connect(noise).connect(out); s.start();
  }
  noise.gain.value = g;
}
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const TUNES = [
  { name: '晨間通勤', seed: 4211, ms: 150, root: 392, type: 'triangle' },
  { name: '玻璃雨滴', seed: 977, ms: 190, root: 523, type: 'sine' },
  { name: '深夜便利店', seed: 31337, ms: 230, root: 294, type: 'square' },
  { name: '口袋霓虹', seed: 8086, ms: 125, root: 440, type: 'sawtooth' },
].map(t => {
  const r = rng(t.seed), sc = [0, 2, 4, 7, 9, 12, 14, 16], a = [], m = []; let p = 3;
  for (let i = 0; i < 16; i++) { p = Math.max(0, Math.min(7, p + Math.round((r() - .5) * 5))); m.push(r() < .72 ? sc[p] : null); }
  const v = m.map((n, i) => i > 11 ? sc[r() * 8 | 0] : n);
  for (const q of [m, v, m, v.slice().reverse()]) a.push(...q);
  return { ...t, notes: a, len: a.length * t.ms / 1000 };
});
let timer, cur = -1, step = 0;
export const playing = () => cur;
export const position = () => cur < 0 ? 0 : step * TUNES[cur].ms / 1000;
export function stop() { clearInterval(timer); cur = -1; }
export function play(i, { loop = true, from = 0, g = 1, end } = {}) {
  stop(); cur = i; const t = TUNES[i]; step = Math.round(from * 1000 / t.ms);
  timer = setInterval(() => {
    if (step >= t.notes.length) { if (!loop) { stop(); end && end(); return; } step = 0; }
    const n = t.notes[step], f = s => t.root * 2 ** (s / 12);
    if (n != null) tone(f(n), t.ms / 1000 * 1.7, { type: t.type, g: (t.type === 'sine' || t.type === 'triangle' ? .13 : .045) * g });
    if (step % 8 === 0) tone(f([0, -5, -3, -7][(step >> 3) % 4] - 12), t.ms / 1000 * 6, { type: 'triangle', g: .1 * g });
    step++;
  }, t.ms);
}
