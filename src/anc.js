// 環境噪音與降噪：頻譜曲線（示意，不是實測）與即時合成的噪音濾波鏈
import * as A from './audio.js';
const { log2, max, min, random } = Math; export const N = 30, FQ = Array.from({ length: N }, (_, i) => 31.5 * 2 ** (i / 3.2)), hump = (f, c, w, h) => h * Math.exp(-((log2(f / c) / w) ** 2)), sig = x => 1 / (1 + Math.exp(-x));
export const ENVS = [
  { name: '客機', f: f => 74 - max(0, log2(f / 180)) * 5.2 + hump(f, 110, 1, 6), lp: 620, g: .5 },
  { name: '列車', f: f => 72 - max(0, log2(f / 125)) * 5.6 + hump(f, 800, 1.2, 7), lp: 480, g: .46, tick: .62 },
  { name: '咖啡廳', f: f => 44 + hump(f, 650, 2, 18), lp: 1900, g: .16, talk: 1 },
  { name: '辦公室', f: f => 47 - max(0, log2(f / 200)) * 3 + hump(f, 2600, 1, 6), lp: 800, g: .13, keys: 1 },
  { name: '安靜', f: f => 24 - max(0, log2(f / 250)) * 1.5, lp: 500, g: .008 }];
export const total = L => 10 * Math.log10(L.reduce((s, v) => s + 10 ** (v / 10), 0));
const quiet = () => navigator.userActivation && !navigator.userActivation.hasBeenActive;
export function createNoise() { let nz = null, evT = 0, tk = false; // update：on 開關、env 環境、hi 高頻被動隔音 dB、lo 低頻主動降噪 dB
  return { get live() { return !!nz; }, update(on, env, hi, lo, now) {
    if (quiet()) return; if (!nz) { const a = A.ctx(), n = a.sampleRate * 4 | 0, b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); let p = 0; for (let i = 0; i < n; i++) { const w = random() * 2 - 1; p = (p + .03 * w) / 1.03; x[i] = p * 2.6 + w * .12; } for (let i = 0; i < 4000; i++) x[i] = x[i] * i / 4000 + x[n - 4000 + i] * (1 - i / 4000); const s = a.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / a.sampleRate; const F = (t, f) => { const q = a.createBiquadFilter(); q.type = t; q.frequency.value = f; return q; }; nz = { a, lp: F('lowpass', 600), hi: F('highshelf', 900), lo: F('lowshelf', 480), g: a.createGain(), bus: a.createGain() }; nz.g.gain.value = 0; s.connect(nz.lp).connect(nz.g).connect(nz.bus); nz.bus.connect(nz.hi).connect(nz.lo).connect(a.destination); s.start(); }
    const E = ENVS[env], t = nz.a.currentTime, to = (p, v, k = .18) => p.setTargetAtTime(v, t, k); to(nz.g.gain, on ? E.g : 0); to(nz.lp.frequency, E.lp); to(nz.hi.gain, hi); to(nz.lo.gain, lo, .3);
    if (on && now > evT) { const hit = (f, d, g, type = 'sine') => { const o = nz.a.createOscillator(), e = nz.a.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(e).connect(nz.bus); o.start(t); o.stop(t + d); }; evT = now + 300; if (E.tick) { tk = !tk; hit(70, .16, .5); evT = now + (tk ? 170 : 950); } if (E.talk) { hit(170 + random() * 190, .12 + random() * .12, .035, 'sawtooth'); if (random() < .05) hit(2300 + random() * 1200, .3, .05); evT = now + 90 + random() * 170; } if (E.keys) { hit(1700 + random() * 900, .025, .05, 'square'); evT = now + 90 + random() * 320; } }
  } };
}
