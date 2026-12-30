// Sony CFS-B15 機殼的距離場。x 向右、y 向上（桌面為 0）、z 朝前（正面中央為 0）；打包時由 build.mjs 算成網格
import { smin, smax, rbox } from './sdf.js';
const plane = (a, b, c) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n), d = n.map(v => v / l); return (x, y, z) => (x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]; };
export const front = ax => -17 * (ax / 202) ** 2; // 正面往兩側後掠
export const outline = (ax, y) => { const side = (ax - 202 + Math.max(0, y - 42) * .212) * .978, bot = ax > 134 && y < 42 ? (Math.hypot((ax - 134) / 68, (42 - y) / 39) - 1) * 48 : -99; return smax(smax(side, bot, 1), y - 134, 22); };
const facet = plane([92, 134, -102], [203, 134, -40], [203, 106, -84]), wedge = plane([71, 35, front(100)], [143, 9, front(100)], [71, 9, front(100) - 9]);
const fs = facet(200, 200, -150) > 0 ? 1 : -1, ws = wedge(71, 0, 50) > 0 ? 1 : -1;
export function shell(x, y, z) {
  const ax = Math.abs(x); let b = smax(outline(ax, y), z - front(ax), 11); b = smax(b, smax(-100 - z, (-z + (ax - 142) * .85 - 100) * .76, 14), 12); b = smax(b, facet(ax, y, z) * fs, 2.4); b = smax(b, wedge(Math.max(66, ax), y, z) * ws, 2);
  b = smin(b, rbox(x, y, z, 0, 53, -92, 153, 51, 36.5, 9), 7); b = smax(b, 3 - y, 3);
  b = Math.max(b, -rbox(x, y, z, 0, 146, -77, 72, 23, 44, 2)); // 提把收納槽
  b = Math.max(b, -rbox(x, y, z, 0, 53.5, 0, 61, 40.5, 31, 1)); // 卡帶艙
  return Math.max(b, -rbox(x, y, z, 0, 43.5, -115, 137, 34, 41, 1)); // 電池艙
}
export const BAKE = { shell: [shell, [-208, -3, -140], [208, 142, 6], 2] };
