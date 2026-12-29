// 距離場建模：用平滑聯集做出相機這類連續曲面，再以 surface nets 轉成網格
import * as THREE from 'three';
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const step01 = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function rbox(x, y, z, cx, cy, cz, hx, hy, hz, r) { const a = Math.abs(x - cx) - hx + r, b = Math.abs(y - cy) - hy + r, c = Math.abs(z - cz) - hz + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; }
export function grad(f, x, y, z, e = .12) { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l, l / (2 * e)]; }
/** 點擊判定改沿距離場前進，不必逐一檢查數萬個三角形 */
export function sdfRaycast(m, f, reach = 160) {
  const inv = new THREE.Matrix4(), r = new THREE.Ray(); m.raycast = (rc, out) => { r.copy(rc.ray).applyMatrix4(inv.copy(m.matrixWorld).invert()); const o = r.origin, d = r.direction; let t = Math.max(0, -o.dot(d) - reach); const end = -o.dot(d) + reach; for (let i = 0; i < 400 && t < end; i++) { const v = f(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); if (v < .02) { const point = r.at(t, new THREE.Vector3()).applyMatrix4(m.matrixWorld), distance = rc.ray.origin.distanceTo(point); out.push({ distance, point, object: m }); return; } t += Math.max(.05, v * .7); } }; return m;
}
/** f(x,y,z) < 0 為實體；lo、hi 為範圍，s 為格距 */
export function sdfGeometry(f, lo, hi, s) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), B = 6, R = B * s * .9 * 1.75;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // 先粗測，離表面遠的區塊直接跳過
    const d = f(lo[0] + (i + B / 2) * s, lo[1] + (j + B / 2) * s, lo[2] + (k + B / 2) * s), far = Math.abs(d) > R; for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[id(a, b, c)] = far ? d : f(lo[0] + a * s, lo[1] + b * s, lo[2] + c * s);
  }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) if (D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))] < 0) m |= 1 << c; if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, q = 0;
    for (let c = 0; c < 8; c++) for (let b = 1; b < 8; b <<= 1) { if (c & b) continue; const e = c | b, u = m >> c & 1, v = m >> e & 1; if (u === v) continue; const A = D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], C = D[id(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))], t = A / (A - C); x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); q++; }
    V[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / q) * s, lo[1] + (j + y / q) * s, lo[2] + (k + z / q) * s);
  }
  const quad = (a, b, c, d, r) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; r ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[id(i, j, k)] < 0; if (a !== D[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !a); if (a !== D[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !a); if (a !== D[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !a); }
  const N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { let g; for (let r = 0; r < 2; r++) { g = grad(f, P[i], P[i + 1], P[i + 2]); const d = Math.max(-s * .5, Math.min(s * .5, f(P[i], P[i + 1], P[i + 2]) / Math.max(.4, g[3]))); P[i] -= g[0] * d; P[i + 1] -= g[1] * d; P[i + 2] -= g[2] * d; } g = grad(f, P[i], P[i + 1], P[i + 2], .3); N[i] = g[0]; N[i + 1] = g[1]; N[i + 2] = g[2]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return g;
}
