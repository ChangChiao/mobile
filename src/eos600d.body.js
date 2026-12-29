// Canon EOS 600D 機身與閃光燈蓋的距離場。不依賴瀏覽器：打包時由 build.mjs 算成網格，執行時只用來判定點擊與貼齊零件
import { smin, smax, rbox, step01 } from './sdf.js';
export const CX = 9.5, LY = 38.5, PV = [CX, 86, -13]; // 鏡頭中心、閃光燈蓋轉軸
const hump = (x, y, z) => { const dx = Math.abs(x - CX) - (28.5 - (y - 70) * .43), top = y - 98.6 + 5.2 * ((z - 12) / 27) ** 2; return smax(smax(smax(dx * .92, top, 8), z - 40.4 + 4.6 * (1 - step01(82, 88, y)), 5), Math.max(-23 - z, 48 - y), 4); };
const plate = (x, z, r = 0) => smax(Math.abs(x - CX) - 13.6 - r, z - 15 - r, 9);
const lidCut = (x, y, z) => Math.max(84.5 + 11.6 * step01(23, 39, z) - y, -15 - z, -plate(x, z));
export function body(x, y, z) {
  let b = rbox(x, y, z, 1, 38.5, -6.2, 65.4, 38.5, 20.3, 8);
  b = smax(b, (x - 49) * .5 + (y - 76.4) * .866, 7); b = smax(b, (x - 60) * .73 + (z - 5) * .69, 9); b = smax(b, (y - 71) * .8 - (z + 26.5) * .6, 4);
  let g = rbox(x, y, z, -52.5, 33, 2, 14, 33, 27.6, 11.5); const cap = smax(rbox(x, y, z, -49.6, 62, 6, 16.4, 15, 23.2, 7), (y - 76.6) * .93 + Math.max(0, z - 8) * .36, 5); g = smin(g, cap, 2.4); b = smin(b, g, 6);
  const q = Math.hypot(x - CX, y - LY), c = smax(q - 33.4 - Math.max(0, 36.6 - z) * .1, Math.max(z - 38.7, -z - 8), 1.4); b = smin(b, c, 7);
  b = smin(b, smax(Math.hypot(x - 50, y - 40) - 9.4, Math.max(z - 18.5, -z), 2.4), 3); // 鏡頭釋放鈕的底座
  const h = hump(x, y, z), hb = Math.min(smax(h, -lidCut(x, y, z), .5), h + 3.2); b = smin(b, hb, 13);
  b = smin(b, rbox(x, y, z, CX, 74, -23.4, 18.5, 13, 9, 5), 4);
  b = smin(b, rbox(x, y, z, -52.6, 65.6, -24.4, 11.6, 5.6, 4.4, 4), 4); // 後方兩顆 AF 鍵的斜台
  b = smax(b, -rbox(x, y, z, 13.5, 32, -34, 39.4, 28.6, 12.4, 1), .8); // 螢幕凹槽
  b = smax(b, -Math.max(q - 36.6 - Math.max(0, z - 39) * 3, 37 - z), .7); // 鏡座環的位置
  b = smax(b, -y, 2.4); // 融合會往外凸，底面要切平
  b = smax(b, 26.6 - q - Math.max(0, 6 - z) * 3, .8); // 鏡室
  for (const s of [-66.8, 66.8]) b = smax(b, -rbox(x, y, z, s, 68.4, -6.5, 5, 4.4, 8, 2.2), 1.4); // 背帶扣凹槽
  return b;
}
export const lidShape = (x, y, z) => { const X = x + PV[0], Y = y + PV[1], Z = z + PV[2], h = hump(X, Y, Z); return Math.max(smax(h, lidCut(X, Y, Z) + .4, .5), -(h + 2.4)); };
export const BAKE = { body: [body, [-69, -2, -36], [69, 102, 43], .95], lid: [lidShape, [-32, -8, -5], [32, 15, 56], .85] };
