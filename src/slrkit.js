// 單眼相機共用零件：材質、皮紋著色器、按鍵、標籤、滾花環，以及把零件貼到曲面上的工具
import * as THREE from 'three';
import { phys, tex, mesh, decal, key } from './stage.js';
import { grad } from './sdf.js';
export const SANS = '"Avenir Next","Helvetica Neue","Segoe UI",sans-serif';
export const mBlack = phys({ color: 0x101012, roughness: .42 }), mDark = phys({ color: 0x040405, roughness: .6 }), mRub = phys({ color: 0x0c0c0d, roughness: .78 }), mChrome = phys({ color: 0xd4d6d9, metalness: .95, roughness: .2 }), mSteel = phys({ color: 0xa8aaae, metalness: .9, roughness: .34 }), mGloss = phys({ color: 0x060607, roughness: .08, clearcoat: 1 }), mBtn = phys({ color: 0x19191b, roughness: .38 }), mBarrel = phys({ color: 0x121214, roughness: .5 });
export function grainSkin(region, grain = .075) { // region：GLSL，依 vO 設定 gRub（皮紋）與 gRed（飾條）
  const skin = phys({ color: 0x1a1a1c, roughness: .56 });
skin.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO; uniform mat3 normalMatrix; float gRub, gRed;
float hsh(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec4 nz(vec3 x){ vec3 i = floor(x), w = fract(x), u = w*w*(3.-2.*w), d = 6.*w*(1.-w); float a=hsh(i),b=hsh(i+vec3(1,0,0)),c=hsh(i+vec3(0,1,0)),e=hsh(i+vec3(1,1,0)),f=hsh(i+vec3(0,0,1)),g=hsh(i+vec3(1,0,1)),h=hsh(i+vec3(0,1,1)),k=hsh(i+vec3(1,1,1));
 float k1=b-a,k2=c-a,k3=f-a,k4=a-b-c+e,k5=a-c-f+h,k6=a-b-f+g,k7=-a+b+c-e+f-g-h+k; return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z, d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{ ${region} }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .72, gRub), .24, gRed);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 a = nz(vO * 2.6).yzw, b = nz(vO * vec3(1.5, 1.1, 1.5)).yzw + .6 * nz(vO * 3.1 + 7.).yzw; normal = normalize(normal - normalMatrix * mix(a * ${grain}, b * .17, gRub) * (1. - gRed)); }`);
}; skin.customProgramCacheKey = () => region + grain; return skin; // 著色內容隨參數而變，不指定的話 three 會誤用別的材質的程式
}
// 從 dir 方向射向機身，回傳貼在表面的群組：+z 為法線
const DIR = { front: [0, 0, 1], back: [0, 0, -1], top: [0, 1, 0], left: [-1, 0, 0], right: [1, 0, 0], bottom: [0, -1, 0] };
export const surface = (root, body) => function on(dir, a, b, flatN) { // front/back：a=x b=y；top/bottom：a=x b=z；left/right：a=z b=y
  const d = DIR[dir]; let p = dir === 'front' || dir === 'back' ? [a, b, d[2] * 70] : dir === 'left' || dir === 'right' ? [d[0] * 90, b, a] : [a, d[1] > 0 ? 130 : -30, b]; for (let i = 0; i < 160; i++) { const v = body(...p); if (v < .01) break; p = p.map((q, k) => q - d[k] * v * .75); }
  const g = flatN ? d : grad(body, ...p, .8), n = new THREE.Vector3(g[0], g[1], g[2]).normalize(), up = new THREE.Vector3(...(dir === 'top' ? [0, 0, 1] : dir === 'bottom' ? [0, 0, 1] : [0, 1, 0])), x = up.clone().cross(n).normalize(), o = new THREE.Group(); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n.clone().cross(x), n)); o.position.set(...p); root.add(o); return o;
};
export const cylZ = (r0, r1, h, m, z, p, seg = 48) => mesh(new THREE.CylinderGeometry(r1, r0, h, seg).rotateX(Math.PI / 2), m, 0, 0, z, p);
export const label = (w, h, draw, p, x = 0, y = 0, z = .04, k = 40) => { const o = decal(tex(w, h, k, g => { g.fillStyle = g.strokeStyle = '#e9eaec'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = g.lineJoin = 'round'; g.translate(w / 2, h / 2); draw(g); }), w, h, 0); p.add(o); o.position.set(x, y, z); return o; };
export const word = (s, size, w = 600, col) => g => { if (col) g.fillStyle = col; g.font = `${w} ${size}px ${SANS}`; g.fillText(s, 0, size * .06); };
export function button(o, id, r, draw, m = mBtn, h = 1.3) { cylZ(r + .55, r + .55, .3, mDark, .02, o); const k = new THREE.Group(); o.add(k); key(cylZ(r, r * .95, h, m, h / 2 - .1, k), id, k); key(mesh(new THREE.SphereGeometry(r * 2.4, 40, 8, 0, Math.PI * 2, 0, .4).rotateX(Math.PI / 2), m, 0, 0, h - .1 - r * 2.4 * Math.cos(.4), k), id, k); if (draw) label(r * 2, r * 2, draw, k, 0, 0, h - .1 + r * 2.4 * (1 - Math.cos(.4)) + .06); return k; }
export const lathe = (pts, m, p, seg = 128) => mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg).rotateX(Math.PI / 2), m, 0, 0, 0, p);
export const ribs = (r0, r1, z0, z1, n, rows, id, p) => { // 滾花環：外圈凸條，可分段
  const s = new THREE.Shape(), T = Math.PI * 2 / n; for (let i = 0; i < n; i++) for (const [f, r] of [[.02, r0], [.12, r1], [.78, r1], [.88, r0]]) { const a = (i + f) * T; i || f > .02 ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const h = new THREE.Path(); h.absarc(0, 0, r0 - 2, 0, Math.PI * 2); s.holes.push(h); lathe([[r0 - 1, z0], [r0 + .02, z0], [r0 + .02, z1], [r0 - 1, z1]], mRub, p); const L = (z1 - z0) / rows; for (let k = 0; k < rows; k++) { const o = mesh(new THREE.ExtrudeGeometry(s, { depth: L - .7, bevelEnabled: false, curveSegments: 24 }), mRub, 0, 0, z0 + k * L + .35, p); if (id) key(o, id, p); } };
export const wrap = (r, z, len, arc0, w, draw, p) => { const t = tex(w, len, 30, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g); }); const a = w / r, o = mesh(new THREE.CylinderGeometry(r, r, len, 48, 1, true, Math.PI + arc0 - a / 2, a).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }), 0, 0, z, p); o.castShadow = o.receiveShadow = false; return o; };
export const BOLT = g => { g.beginPath(); [[.3, -1.3], [-.7, .2], [0, .2], [-.3, 1.3], [.8, -.3], [.1, -.3]].forEach(p => g.lineTo(...p)); g.fill(); };
