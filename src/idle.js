// 判斷「和上一格相比有沒有變」：螢幕看下了哪些繪圖指令，3D 場景看位置、材質與貼圖版本
const F = new Float64Array(1), U = new Uint32Array(F.buffer), P = CanvasRenderingContext2D.prototype, ink = new WeakMap();
const mix = (h, v) => Math.imul(h ^ v, 16777619) ^ (h >>> 15), num = (h, v) => { F[0] = Math.round(v * 256); return mix(mix(h, U[0]), U[1]); }; // 1/256 以下的差異看不出來
const text = new Map(), str = s => { let h = text.get(s); if (h === undefined) { h = 7; for (let i = 0; i < s.length; i++) h = mix(h, s.charCodeAt(i)); if (text.size > 5000) text.clear(); text.set(s, h); } return h; };
const ids = new WeakMap(); let next = 1, video = 0; const idOf = o => { let i = ids.get(o); if (!i) ids.set(o, i = next++); return i; };
function val(h, v) {
  if (typeof v === 'number') return num(h, v); if (typeof v === 'string') return mix(h, str(v)); if (typeof v === 'boolean' || v == null) return mix(h, v ? 3 : 5);
  if (v instanceof HTMLCanvasElement) return mix(mix(h, idOf(v)), ink.get(v) || 0); if (v instanceof HTMLVideoElement) return mix(h, ++video); if (Array.isArray(v) || ArrayBuffer.isView(v)) { for (const q of v) h = val(h, q); return h; }
  if (v instanceof CanvasGradient) return mix(h, grad.get(v) || 0); if (v instanceof ImageData) return mix(h, ++video); return mix(h, idOf(v));
}
const note = (c, n, a) => { let h = mix(ink.get(c) || 0, n); for (let i = 0; i < a.length; i++) h = val(h, a[i]); ink.set(c, h); };
const grad = new WeakMap(), READ = new Set(['constructor', 'getImageData', 'createImageData', 'measureText', 'getTransform', 'getLineDash', 'isPointInPath', 'isPointInStroke', 'getContextAttributes', 'isContextLost']); let op = 1;
for (const k of Object.getOwnPropertyNames(P)) {
  const d = Object.getOwnPropertyDescriptor(P, k), n = op++; if (READ.has(k) || !d.configurable) continue;
  if (/^create.*Gradient$/.test(k)) P[k] = function (...a) { const g = d.value.apply(this, a); let h = n; for (const v of a) h = num(h, v); grad.set(g, h); return g; };
  else if (typeof d.value === 'function') P[k] = function (...a) { note(this.canvas, n, a); return d.value.apply(this, a); };
  else if (d.set) Object.defineProperty(P, k, { ...d, set(v) { note(this.canvas, n, [v]); d.set.call(this, v); } });
}
{ const add = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (o, c) { grad.set(this, mix(num(grad.get(this) || 0, o), str(c))); return add.call(this, o, c); }; }
export const resetInk = c => ink.set(c, 0), inkOf = c => ink.get(c) || 0;

const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer), q = (h, v) => { f32[0] = Math.round(v * 2e4); return mix(h, u32[0]); };
/** 場景指紋：任何零件移動、顯示、變色、發光或換貼圖都會改變 */
export function sceneSign(root, shapeOnly, ...more) { // shapeOnly：只看位置與顯示，給陰影用
  let h = 17; const at = o => { const p = o.position, r = o.quaternion, s = o.scale; h = q(q(q(q(q(q(q(h, p.x), p.y), p.z), r.x), r.y), r.z), r.w); h = q(q(q(h, s.x), s.y), s.z); };
  const walk = o => { if (!o.visible) { h = mix(h, 11); return; } at(o); if (shapeOnly) { for (const c of o.children) walk(c); return; } if (o.isLight) h = q(h, o.intensity); const m = o.material; if (m) { h = q(mix(h, m.id), m.opacity); if (m.color) h = mix(h, m.color.getHex()); if (m.emissive) h = q(mix(h, m.emissive.getHex()), m.emissiveIntensity); h = mix(q(h, m.roughness || 0), m.visible ? 1 : 2); if (m.map) h = mix(q(h, m.map.rotation), m.map.version); } for (const c of o.children) walk(c); };
  walk(root); for (const v of more) if (typeof v === 'number') h = q(h, v); else { at(v); h = q(h, v.fov); } return h;
}
