// DualShock 4（CUH-ZCT2）外殼的距離場：x 向右、y 朝肩鍵、z 朝按鍵面。比例取自實拍俯視照。打包時由 build.mjs 算成網格
import { smin, smax, rbox } from './sdf.js';
export const LX = 51.5, SX = 26.5, SY = -21.5; // 按鍵盤中心、搖桿座中心
const disc = (x, y, z, r, z0, z1, k) => smax(Math.hypot(x, y) - r, Math.max(z - z1, z0 - z), k);
const cone = (x, y, z, a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], t = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (r0 + (r1 - r0) * t); };
export function body(x, y, z) {
  x = Math.abs(x);
  let b = disc(x - LX, y, z, 20.6, -21, 1.2, 3); // 十字鍵與圖形鍵的圓盤
  b = smin(b, cone(x, y, z, [56, -15, -18], [63.4, -62.6, -24.5], 20.6, 16.9), 13); // 握把
  b = smin(b, rbox(x, y, z, 0, -7, -11.5, 42, 27, 12.7, 5), 5); // 中央機身
  b = smin(b, rbox(x, y, z, 51, 12, -13, 14, 10, 12, 5), 5); // 肩鍵座
  b = smax(b, z - 1.2, 1); // 融合處會凸起，切平才能貼標示
  b = smin(b, disc(x - SX, y - SY, z, 16.2, -22, 3.4, 3.4), 3.4); // 搖桿座
  b = smax(b, -disc(x - SX, y - SY, z, 12.4, -7, 12, .8), .9);
  b = smax(b, -disc(x - 63.4, y + 47, z, 2.4, -60, -36.6, .4), .5); // 背面螺絲孔
  return smax(b, -disc(x - 34, y - 11, z, 2.3, -60, -22.4, .4), .5);
}
export const BAKE = { pad: [body, [-84, -84, -43], [84, 26, 6], .94] };
