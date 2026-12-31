// 無線耳機與充電盒的距離場。單位 mm。耳機以左耳為準（右耳鏡射）：原點在圓身中心，+x 朝耳塞、+y 向上、+z 朝充電盒正面；打包時由 build.mjs 算成網格
import { smin, smax, rbox } from './sdf.js';
const { hypot, abs, max, min, sin, cos } = Math;
const ell = (x, y, z, a, b, c) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
const cone = (x, y, z, A, B, ra, rb) => { const d = B.map((v, i) => v - A[i]), p = [x - A[0], y - A[1], z - A[2]], t = max(0, min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - ra - (rb - ra) * t; };
export const TIP = -7 * Math.PI / 180, TX = 6.7; // 耳塞軸線的下傾角、耳塞底部位置
export const S0 = [-3.9, -2.5, .6], S1 = [1.05, -22.55, .2], SR = 2.85; // 耳機柄軸線與半徑
const L = hypot(...S1.map((v, i) => v - S0[i])), SD = S1.map((v, i) => (v - S0[i]) / L); export const SN = [.5, .12, -.86]; // SN：感測區朝向
export function bud(x, y, z) {
  const u = x * cos(TIP) + y * sin(TIP); let d = ell(x + .1, y, z, 7.7, 7.6, 7); d = smin(d, cone(x, y, z, [0, 0, 0], [6.4, -.8, 0], 5.6, 4.5), 3); d = smax(d, u - TX - .5, 1.4);
  const p = [x - S0[0], y - S0[1], z - S0[2]], h = p[0] * SD[0] + p[1] * SD[1] + p[2] * SD[2], r = hypot(p[0] - SD[0] * h, p[1] - SD[1] * h, p[2] - SD[2] * h), a = r - SR + .8, b = max(-h, h - L) + .8; d = smin(d, hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - .8, 5);
  const n = p[0] * SN[0] + p[1] * SN[1] + p[2] * SN[2], sx = p[0] * -SN[2] + p[2] * SN[0], g = hypot(sx, max(abs(h - 12.6) - 2.8, 0)) - 1.45; return smax(d, -max(2.42 - n, g), .35);
}
export const PN = [.93, .36, 0], PD = 2.4, seam = (x, y) => x * PN[0] + y * PN[1] - PD, hollow = (x, y, z, d) => smax(d, -(d + 1.05), .1);
export const outer = (x, y, z) => { const d = bud(x, y, z); return smax(hollow(x, y, z, d), seam(x, y) + .02, .02); }, inner = (x, y, z) => { const d = bud(x, y, z), u = x * cos(TIP) + y * sin(TIP); return smax(smax(hollow(x, y, z, d), -seam(x, y) + .02, .02), -(hypot(y * cos(TIP) - x * sin(TIP), z) - 1.9), .1); };
// 充電盒：60.6 x 45.2 x 21.7，圓角外形、四周全圓
export const W = 30.3, H = 22.6, D = 10.85, CUT = 8.9; const pw = (a, n) => a <= 0 ? 0 : a ** n;
export function solid(x, y, z) { const R = 16.5, u = max(abs(x) - W + R, 0) / R, v = max(abs(y) - H + R, 0) / R, e = R * (1 - (pw(u, 2.25) + pw(v, 2.25)) ** (1 / 2.25)), w = max(0, 1 - e / 11.5); return ((pw(w, 2.2) + pw(abs(z) / D, 2.2)) ** (1 / 2.2) - 1) * D; }
export const POSE = { x: -17.3, y: 11.7, a: -12 * Math.PI / 180 }; // 左耳機在盒中的位置與傾角
const tipd = (x, y, z) => { const u = x * cos(TIP) + y * sin(TIP), v = y * cos(TIP) - x * sin(TIP), a = hypot(v, z) - 5.95, b = abs(u - TX - 4.3) - 4.4; return hypot(max(a + 2, 0), max(b + 2, 0)) + min(max(a + 2, b + 2), 0) - 2; };
export const seat = (x, y, z) => { const X = -abs(x) - POSE.x, Y = y - POSE.y, c = cos(POSE.a), s = sin(POSE.a), a = X * c + Y * s, b = Y * c - X * s; return min(bud(a, b, z), tipd(a, b, z)); }; // 盒子座標裡的耳機
const well = (x, y, z) => { let d = 9; for (let t = 0; t < 15; t += 1.25) d = min(d, seat(x, y - t, z)); return d - .4; }, notch = (x, y, z) => rbox(x, y, z, 0, CUT, 11.3, 14.3, 1.55, 1.05, 1);
const lanyard = (x, y, z) => max(hypot(z, max(abs(y - .2) - 2.8, 0)) - 2.35, 28.8 - x);
export const base = (x, y, z) => smax(smax(smax(solid(x, y, z), y - CUT + .05, .03), -well(x, y, z), 1.3), -min(notch(x, y, z), lanyard(x, y, z)), .03);
const dome = (x, y, z) => { const q = ell(max(abs(abs(x) - 15.2) - 1.2, 0), y - CUT + .5, z, 10.8, 12.4, 8.9); return smin(q, seat(x, y, z) - .5, 1.5); };
export const lid = (x, y, z) => smax(smax(smax(solid(x, y, z), CUT + .05 - y, .03), -dome(x, y, z), 1.8), -notch(x, y, z), .03);
const top = (x, y) => y - CUT + .05, bottom = (x, y) => CUT + .05 - y, s0 = (x, y) => seam(x, y) + .02, s1 = (x, y) => -seam(x, y) + .02, wall = (x, y, z) => bud(x, y, z) + 1.05;
// 假人的左耳：x 朝臉、y 向上、z 朝外
export function ear(x, y, z) {
  const t = 5 + max(0, 9 - x) * .34, k = 1 + .16 * max(0, -y / 30), e = (hypot(x * k / 16, (y - 2) / 27) - 1) * 17, front = max(0, (x - 7) / 6) * max(0, min(1, (9 - y) / 12)) * 7;
  let d = smax(e, abs(z - t + 1) - 1.5, 2); d = smin(d, hypot(e + 1, z - t - 2) - 2.7 + front, 3); d = smin(d, ell(x + 1, y, z - 1, 11, 20, 6), 4); d = smin(d, ell(x - 3.5, y + 27, z - 6.5, 7.5, 8, 3.4), 5); // 耳廓、耳輪、耳垂
  d = smin(d, hypot(hypot(x + 1.5, (y - 4) * .62) - 9.5, z - t - 1.2) - 1.9 + max(0, x) * .8, 2.5); // 對耳輪
  d = smax(d, -ell(x - 4, y + 2, z - 9.5, 8.4, 10, 9), 3); return smin(d, ell(x - 13, y + 2.5, z - 6.5, 3.6, 5.6, 4.4), 2.5); // 耳甲腔、耳屏
}
export const BAKE = { outer: [outer, [-9, -25, -9], [9, 9, 9], .42, [[bud, s0], [wall, s0]]], inner: [inner, [-5, -10, -9], [9, 9, 9], .42, [[bud, s1], [wall, s1]]], base: [base, [-32, -24, -12], [32, 10, 12], .5, [[solid, top], [solid, lanyard], [solid, notch], [top, notch]]], lid: [lid, [-32, 8, -12], [32, 24, 12], .5, [[solid, bottom], [solid, notch], [bottom, notch]]], ear: [ear, [-24, -40, -8], [22, 36, 24], .9] };
