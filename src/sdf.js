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
// 依內外符號找出表面經過的格子與相連的四邊形，打包與執行時共用，確保頂點順序一致
function topology(S, [nx, ny, nz]) {
  const V = new Int32Array(S.length).fill(-1), C = [], I = [], X = nx, Y = nx * ny;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) { let q = j * X + k * Y; for (let i = 0; i < nx - 1; i++, q++) { const m = S[q] + S[q + 1] + S[q + X] + S[q + X + 1] + S[q + Y] + S[q + Y + 1] + S[q + Y + X] + S[q + Y + X + 1]; if (m && m < 8) { V[q] = C.length; C.push(q); } } }
  const quad = (a, b, c, d, r) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; r ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) { let q = 1 + j * X + k * Y; for (let i = 1; i < nx - 1; i++, q++) { const a = S[q]; if (a !== S[q + 1]) quad(V[q - X - Y], V[q - Y], V[q], V[q - X], !a); if (a !== S[q + X]) quad(V[q - 1 - Y], V[q - 1], V[q], V[q - Y], !a); if (a !== S[q + Y]) quad(V[q - 1 - X], V[q - X], V[q], V[q - 1], !a); } }
  return { C, I };
}
/** 打包時執行：算出網格並壓成字串。只存內外符號、頂點位置與法線，三角形由符號重建 */
export function bake(f, lo, hi, s, edges) { // edges：[a, b][]，兩面相交成銳邊的地方；頂點會對齊稜線，避免鋸齒
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), B = 6, R = B * s * .9 * 1.75;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { // 先粗測，離表面遠的區塊直接跳過
    const d = f(lo[0] + (i + B / 2) * s, lo[1] + (j + B / 2) * s, lo[2] + (k + B / 2) * s), far = Math.abs(d) > R; for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[id(a, b, c)] = far ? d : f(lo[0] + a * s, lo[1] + b * s, lo[2] + c * s);
  }
  const S = Uint8Array.from(D, v => v < 0 ? 1 : 0), { C } = topology(S, n), out = [], P = [];
  for (const q of C) {
    const i = q % nx, j = (q / nx | 0) % ny, k = q / (nx * ny) | 0; let x = 0, y = 0, z = 0, w = 0; const at = c => D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))];
    for (let c = 0; c < 8; c++) for (let b = 1; b < 8; b <<= 1) { if (c & b) continue; const A = at(c), B = at(c | b); if (A < 0 === B < 0) continue; const t = A / (A - B); x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); w++; }
    const p = [lo[0] + (i + x / w) * s, lo[1] + (j + y / w) * s, lo[2] + (k + z / w) * s]; let g; for (let r = 0; r < 2; r++) { g = grad(f, ...p); const d = Math.max(-s * .5, Math.min(s * .5, f(...p) / Math.max(.4, g[3]))); for (let a = 0; a < 3; a++) p[a] -= g[a] * d; } if (edges) { let best = 9, to; const c0 = [i, j, k]; for (const E of edges) { if (E.some(h => Math.abs(h(...p)) > s * 1.8)) continue; const o = [...p]; for (let r = 0; r < 10; r++) for (const h of E) { const q = grad(h, ...o, .05), d = h(...o) / Math.max(.4, q[3]); for (let a = 0; a < 3; a++) o[a] -= q[a] * d; } const m = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); if (m < best && o.every((v, a) => { const t = (v - lo[a]) / s - c0[a]; return t > -.12 && t < 1.12; }) && E.every(h => Math.abs(h(...o)) < .02)) { best = m; to = o; } } if (to) for (let a = 0; a < 3; a++) p[a] = to[a]; } /* 稜線穿過這一格才對齊 */ g = grad(f, ...p, .3);
    [i, j, k].forEach((c, a) => P.push(Math.max(0, Math.min(255, Math.round(((p[a] - lo[a]) / s - c + 1) * 85))))); // 位置：格子內外各一格，解析度 s/85
    const l = Math.abs(g[0]) + Math.abs(g[1]) + Math.abs(g[2]); let u = g[0] / l, v = g[1] / l; if (g[2] < 0) [u, v] = [(1 - Math.abs(v)) * (u < 0 ? -1 : 1), (1 - Math.abs(u)) * (v < 0 ? -1 : 1)]; const a = Math.round((u + 1) * 2047.5), b = Math.round((v + 1) * 2047.5); P.push(a >> 4, (a & 15) << 4 | b >> 8, b & 255); // 法線：八面體編碼，每軸 12 位元
  }
  for (let i = 0, v = 0; i < S.length;) { let r = 0; while (i < S.length && S[i] === v) { i++; r++; } v ^= 1; do { out.push(r & 127 | (r > 127 ? 128 : 0)); r >>= 7; } while (r); } // 符號：連續長度編碼
  const b64 = a => Buffer.from(a).toString('base64'); return { n, lo, s, S: b64(out), P: b64(P) };
}
/** 執行時還原成幾何體 */
export function unbake({ n, lo, s, S: runs, P: pack }) {
  const bin = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)), R = bin(runs), B = bin(pack), S = new Uint8Array(n[0] * n[1] * n[2]); let o = 0, v = 0; for (let i = 0; i < R.length;) { let r = 0, h = 0, c; do { c = R[i++]; r |= (c & 127) << h; h += 7; } while (c & 128); if (v) S.fill(1, o, o + r); o += r; v ^= 1; }
  const { C, I } = topology(S, n), P = new Float32Array(C.length * 3), N = new Float32Array(C.length * 3);
  for (let q = 0; q < C.length; q++) { const c = C[q], a = q * 3, b = q * 6; P[a] = lo[0] + (c % n[0] + B[b] / 85 - 1) * s; P[a + 1] = lo[1] + ((c / n[0] | 0) % n[1] + B[b + 1] / 85 - 1) * s; P[a + 2] = lo[2] + ((c / (n[0] * n[1]) | 0) + B[b + 2] / 85 - 1) * s;
    let x = (B[b + 3] << 4 | B[b + 4] >> 4) / 2047.5 - 1, y = ((B[b + 4] & 15) << 8 | B[b + 5]) / 2047.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const u = x; x = (1 - Math.abs(y)) * (u < 0 ? -1 : 1); y = (1 - Math.abs(u)) * (y < 0 ? -1 : 1); } const l = Math.hypot(x, y, z); N[a] = x / l; N[a + 1] = y / l; N[a + 2] = z / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return g;
}
