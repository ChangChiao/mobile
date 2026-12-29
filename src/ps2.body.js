// DualShock 2 外殼的距離場：x 向右、y 朝肩鍵、z 朝按鍵面。不依賴瀏覽器，打包時由 build.mjs 算成網格
import { smin, smax, rbox } from './sdf.js';
export const LX = 49.5, SX = 23.5, SY = -20; // 按鍵盤中心、搖桿座中心
const disc = (x, y, z, r, z0, z1, k) => smax(Math.hypot(x, y) - r, Math.max(z - z1, z0 - z), k);
const cone = (x, y, z, a, b, r0, r1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], t = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (r0 + (r1 - r0) * t); };
export function body(x, y, z) {
  x = Math.abs(x);
  let b = disc(x - LX, y, z, 25.4, -23, 1.6, 2.2); // 十字鍵與圖形鍵的圓盤
  b = smin(b, cone(x, y, z, [51, -4, -19], [63.5, -43, -25.5], 18.6, 14), 3.2); // 握把
  b = smax(b, z - 1.6, .6); // 握把融合會讓盤面凸起，切平才能貼標示
  b = smin(b, rbox(x, y, z, 50, 22, -13.5, 14.2, 11.5, 11.5, 4), 3); // 肩鍵座
  b = smin(b, rbox(x, y, z, 0, -4, -12, 34, 23, 12, 2.4), 1.6);
  b = smin(b, disc(x - SX, y - SY, z, 17.4, -26, 1.8, 2), 1.6); // 搖桿座
  b = smax(b, -disc(x - SX, y - SY, z, 12.6, -7, 9, .8), .9);
  b = smax(b, -disc(x - 63.5, y + 45, z, 2.6, -60, -36, .4), .5); // 背面螺絲孔
  return smax(b, -disc(x - 58, y - 14, z, 2.4, -60, -21, .4), .5);
}
export const BAKE = { pad: [body, [-82, -61, -43], [82, 37, 5], .92] };
