// 遊戲主機場景共用零件：群組、合併方塊、貼面、桌面陰影、線材
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mesh, tex, decal } from './stage.js';
export const group = (p, x = 0, y = 0, z = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); p.add(o); return o; };
export const bx = (w, h, d, x, y, z, r = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d).toNonIndexed(); return g.translate(x, y, z); };
export const pile = (list, m, p) => mesh(mergeGeometries(list), m, 0, 0, 0, p);
export const face = (p, X, Y, x, y, z) => { const a = new THREE.Vector3(...X), b = new THREE.Vector3(...Y), o = group(p, x, y, z); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b))); return o; }; // 貼在指定朝向的面上
export const mix = (a, b, t) => a + (b - a) * t;
export const led = (c, i = 0) => new THREE.MeshStandardMaterial({ color: 0x111114, emissive: c, emissiveIntensity: i, roughness: .4 });
export const makeGround = world => { const o = mesh(new THREE.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .32 }), 0, 0, 0, world); o.castShadow = false; return o; };
export const makeBlob = world => { const t = tex(64, 64, 2, g => { const q = g.createRadialGradient(32, 32, 6, 32, 32, 32); q.addColorStop(0, 'rgba(12,16,22,.62)'); q.addColorStop(.55, 'rgba(12,16,22,.3)'); q.addColorStop(1, 'rgba(12,16,22,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), o = decal(t, 1, 1, 0); world.add(o); o.rotation.x = -Math.PI / 2; o.position.y = .5; o.renderOrder = -1; return o; };
export const spot = (o, x, z, w, h, a) => { o.visible = a > .02; o.material.opacity = a; o.position.set(x, .5, z); o.scale.set(w, h, 1); };
export const tube = (pts, r, m, p, n = 160) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => q.isVector3 ? q : new THREE.Vector3(...q))), n, r, 12), m, 0, 0, 0, p);
