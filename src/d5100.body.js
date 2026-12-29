// Nikon D5100 機身與閃光燈蓋的距離場。不依賴瀏覽器：打包時由 build.mjs 算成網格，執行時只用來判定點擊與貼齊零件
import { smin, smax, rbox, step01 } from './sdf.js';
export const CX = 15.6, LY = 36.5, PV = [CX, 89.5, -7]; // 鏡頭中心、閃光燈蓋轉軸
const hump = (x, y, z) => { const dx = Math.abs(x - CX) - (20.5 - (y - 76) * .42), top = y - 95.4 + 5.5 * (Math.max(0, z + 5) / 43) ** 2; return smax(smax(smax(dx * .92, top, 7), z - 38.6, 5), Math.max(-23 - z, 56 - y), 4); };
const lidCut = (x, y, z) => Math.max(77 + 11.5 * step01(17, 38, z) - y, -5 + 5 * (1 - ((x - CX) / 13) ** 2) - z);
export function body(x, y, z) {
  const deck = (y - 75) * .976 + z * .215; let b = rbox(x, y, z, .5, 39, -6.2, 62.5, 39, 20.3, 7);
  b = smax(b, (x - 37) * .46 + (y - 77) * .888, 5); b = smax(b, -(x + 24) * .254 + (y - 76) * .967, 5); b = smax(b, (y - 69) * .8 - (z + 26.5) * .6, 4);
  b = smax(b, (x - 58) * .6 + (z - 8) * .8, 6);
  let g = smin(rbox(x, y, z, -46, 34, 1, 17.4, 34, 27.6, 12), rbox(x, y, z, -44.8, 66, 8.5, 18.4, 9, 25.3, 7), 2.5); b = smax(smin(b, g, 7), deck, 3);
  const q = Math.hypot(x - CX, y - LY), c = smax(q - 32.6 - Math.max(0, 36.6 - z) * .1, Math.max(z - 36.8, -z - 8), 1.6); b = smin(b, c, 9);
  const h = hump(x, y, z), hb = Math.min(smax(h, -lidCut(x, y, z), .5), h + 3.2); b = smin(b, hb, 6);
  b = smin(b, rbox(x, y, z, CX, 71, -24, 17.5, 13, 8.4, 5), 4); b = smin(b, rbox(x, y, z, CX, 86, -18, 13.6, 9, 11, 3.5), 3);
  b = smin(b, rbox(x, y, z, -50.6, 48.5, -25, 10.5, 8, 4, 3.6), 5);
  b = smax(b, -y, 2.4); // 融合會往外凸，底面要切平
  b = smax(b, -rbox(x, y, z, 13.1, 25.4, -34, 41.1, 28.8, 12.4, 1), .8); // 螢幕凹槽
  b = smax(b, 25.8 - q - Math.max(0, 6 - z) * 3, .8); // 鏡室
  for (const sx of [-63, 63.4]) b = smax(b, -rbox(x, y, z, sx, 66, -8, 3.4, 4.2, 8, 2), 1.4); // 背帶扣凹槽
  return b;
}
export const lidShape = (x, y, z) => { const X = x + PV[0], Y = y + PV[1], Z = z + PV[2], h = hump(X, Y, Z); return Math.max(smax(h, lidCut(X, Y, Z) + .4, .5), -(h + 2.4)); };
export const BAKE = { body: [body, [-66, -2, -36], [67, 100, 42], .95], lid: [lidShape, [-26, -16, -4], [26, 10, 50], .85] };
