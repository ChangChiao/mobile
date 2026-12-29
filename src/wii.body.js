// Wii 遙控器與雙節棍外殼的距離場。x 向右、y 朝前端、z 朝按鍵面；打包時由 build.mjs 算成網格
import { smin, smax, rbox } from './sdf.js';
export function remote(x, y, z) { // 148 x 36.2 x 30.8 mm，按鍵面 z = 0；前段薄、後段握把厚
  let b = smax(rbox(x, y, z, 0, 0, -12, 18.1, 74, 12, 4.2), -19.6 - z, 3);
  b = smin(b, rbox(x, y, z, 0, -23.5, -14.8, 18.1, 50.5, 16, 9), 14); b = smax(b, Math.abs(x) - 18.1, 1.2); b = smax(b, -30.8 - z, 5);
  return smax(b, z, 1.6);
}
// 雙節棍：沿長度給定上緣、下緣與半寬，截面是橢圓
const U = 113, TOP = [[0, -7.2], [18, 5.4], [41, 15.3], [65, 18.9], [83, 17.1], [101, 9], [113, -1]], BOT = [[0, -13], [7, -23.4], [20, -27.9], [34, -26], [52, -19.4], [67, -16.4], [78, -19.5], [87, -25.6], [97, -20.5], [108, -11.6], [113, -3]], WID = [[0, 6], [8, 12.6], [25, 15.5], [60, 17], [85, 19], [100, 18.4], [108, 14.6], [113, 5]];
const curve = (T, u) => { u = Math.max(0, Math.min(U, u)); let i = 0; while (i < T.length - 2 && u > T[i + 1][0]) i++; const s = k => k < 1 || k > T.length - 2 ? (T[Math.min(k + 1, T.length - 1)][1] - T[Math.max(k - 1, 0)][1]) / (T[Math.min(k + 1, T.length - 1)][0] - T[Math.max(k - 1, 0)][0]) : (T[k + 1][1] - T[k - 1][1]) / (T[k + 1][0] - T[k - 1][0]), [a, p] = T[i], [b, q] = T[i + 1], h = b - a, t = (u - a) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p + (t3 - 2 * t2 + t) * h * s(i) + (3 * t2 - 2 * t3) * q + (t3 - t2) * h * s(i + 1); };
export const nTop = y => curve(TOP, y + U / 2), nBot = y => curve(BOT, y + U / 2);
export function nunchuk(x, y, z) { const t = nTop(y), b = nBot(y), w = curve(WID, y + U / 2), h = Math.max(1.5, (t - b) / 2), m = (t + b) / 2, r = (Math.abs(x / w) ** 2.3 + Math.abs((z - m) / h) ** 2.3) ** (1 / 2.3); return smax((r - 1) * Math.min(w, h) * .9, Math.abs(y) - U / 2, 2.4); }
export const BAKE = { remote: [remote, [-20, -76, -33], [20, 76, 2], .9], nunchuk: [nunchuk, [-21, -59, -31], [21, 59, 22], .9] };
