// The place: loads the map, draws it, makes it solid
import * as T from './three.module.js'; import { U, LIGHT, PIXEL, mat, pic, NZ, sky } from './look.js'; import { Soup, Solid } from './phys.js';
const un = (s, K) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new K(a.buffer); };
export const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture ' + src)); i.src = src; });
function layers(iA) {
  const cv = document.createElement('canvas'); cv.width = iA.width; cv.height = iA.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(iA, 0, 0); const D = cx.getImageData(0, 0, iA.width, iA.height).data, S = 256, N = iA.height / S, B = new Uint8Array(S * S * 4 * N); for (let l = 0; l < N; l++) for (let y = 0; y < S; y++) B.set(D.subarray((l * S + S - 1 - y) * S * 4, (l * S + S - y) * S * 4), (l * S + y) * S * 4);
  const tA = new T.DataArrayTexture(B, S, S, N); tA.format = T.RGBAFormat; tA.colorSpace = T.SRGBColorSpace; tA.wrapS = tA.wrapT = T.RepeatWrapping; tA.magFilter = T.LinearFilter; tA.minFilter = T.LinearMipmapLinearFilter; tA.generateMipmaps = true; tA.anisotropy = 4; tA.needsUpdate = true; cv.width = cv.height = 1; return tA;
}
const bitmap = async src => { try { const r = await fetch(src); if (r.ok && self.createImageBitmap) return await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch { } return image(src); }; // unpacked beside the game, not in the middle of it
export async function loadWorld(base, tick = () => {}, name = 'map', old = null) { // old: another place that is already here, its pictures are used again
  const lab = name === 'map', LN = lab ? 'light' : name, breath = () => lab ? null : new Promise(r => setTimeout(r, 12)); // the second place comes in small bites, so that the headset keeps its pace
  const get = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); }, step = p => p.then(v => (tick(), v));
  const [J, nav, iA, iS, iE, iM] = await Promise.all([step(get(name + '.json')), step(get(lab ? 'nav.json' : name + 'nav.json')).catch(() => null), old ? null : step(image(base + 'world.png')), old ? null : step(image(base + 'stickers.png')), step((lab ? image : bitmap)(base + LN + 'E.jpg')), step((lab ? image : bitmap)(base + LN + 'M.jpg'))]);
  const n = J.n, pos = un(J.pos, Uint16Array), uv = un(J.uv, Int16Array), lm = un(J.lm, Uint16Array), nor = un(J.nor, Int8Array), lay = un(J.lay, Uint8Array), zone = un(J.zone, Uint8Array), glow = un(J.glow, Uint8Array), snd = un(J.snd, Uint8Array);
  await breath(); const ex = (a, k) => { const o = new a.constructor(n * 4 * k); for (let i = 0; i < n; i++) for (let v = 0; v < 4; v++) for (let c = 0; c < k; c++) o[(i * 4 + v) * k + c] = a[i * k + c]; return o; }, info = new Uint8Array(n * 16); for (let i = 0; i < n; i++) for (let v = 0; v < 4; v++) { const o = (i * 4 + v) * 4; info[o] = lay[i]; info[o + 1] = zone[i]; info[o + 2] = glow[i]; }
  await breath(); const A = { position: new T.BufferAttribute(pos, 3, true), uv: new T.BufferAttribute(uv, 2, false), lmap: new T.BufferAttribute(lm, 2, true), normal: new T.BufferAttribute(ex(nor, 3), 3, true), info: new T.BufferAttribute(info, 4, false) }, ix = new Uint32Array(n * 6); for (let i = 0; i < n; i++) { const o = i * 6, v = i * 4; ix[o] = v; ix[o + 1] = v + 1; ix[o + 2] = v + 2; ix[o + 3] = v; ix[o + 4] = v + 2; ix[o + 5] = v + 3; } const index = new T.BufferAttribute(ix, 1);
  const lo = new T.Vector3(...J.lo), sz = new T.Vector3(...J.hi).sub(lo);
  // pictures: 32 layers
  const tA = old ? old.tA : layers(iA);
  const tE = pic(iE, { lin: true, mip: false }), tM = pic(iM, { lin: true, mip: false }), tS = old ? old.tS : pic(iS, { flip: true });
  const vs = /* glsl */`in vec2 lmap; in vec4 info; uniform vec3 uLo, uSz; uniform float uPow[${NZ}], uEm[${NZ}]; out vec3 vP, vN; out vec2 vUv, vL; flat out vec4 vI; void main() { vec3 p = uLo + position * uSz; vP = p; vN = normal; vUv = uv / 2048.; vL = lmap; int z = int(info.y + .5); vI = vec4(info.x, uPow[z], uEm[z], info.z); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
  const fs = /* glsl */`precision highp float; precision highp sampler2DArray; ${LIGHT} ${PIXEL}
uniform sampler2DArray tA; uniform sampler2D tS, tE, tM; uniform vec2 uSc; in vec3 vP, vN; in vec2 vUv, vL; flat in vec4 vI; out vec4 o;
void main() {
#ifdef STICK
  vec4 t = texture(tS, vUv); if (t.a < .05) discard;
#else
  vec4 t = textureGrad(tA, vec3(crisp(vUv, vec2(256.)), vI.x), dFdx(vUv), dFdy(vUv));
#endif
  vec3 e = texture(tE, vL).rgb, m = texture(tM, vL).rgb, l = e * e * uSc.x * vI.z + m * m * uSc.y * vI.y + uAmb + lamps(vP, vN), c = t.rgb * l; if (vI.w > .5) { float p = vI.w > 1.5 ? vI.y : vI.z, b = vI.w > 2.5 ? (fract(dot(vP, vec3(.61, .83, .47)) * 1.3 - uTime * 1.3) < .5 ? 3.4 : .4) : vI.w > 1.5 ? 2.6 : 1.5; c = mix(c, t.rgb * b, clamp(p, 0., 1.)); }
  o = vec4(finish(c, vP),
#ifdef STICK
  t.a
#else
  1.
#endif
  ); }`;
  const un0 = { tA: { value: tA }, tS: { value: tS }, tE: { value: tE }, tM: { value: tM }, uLo: { value: lo }, uSz: { value: sz }, uSc: { value: new T.Vector2(J.scale[0], J.scale[1]) } };
  const M = mat({ vertexShader: vs, fragmentShader: fs, uniforms: un0 }), MS = mat({ vertexShader: vs, fragmentShader: fs, uniforms: un0, defines: { STICK: 1 }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const group = new T.Group(), zoneMesh = []; const R = J.rooms;
  const part = (a, c, m) => { const g = new T.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(index); g.setDrawRange(a * 6, c * 6); const q = new T.Mesh(g, m), bb = new T.Box3(), b = [65535, 65535, 65535, 0, 0, 0]; for (let i = a * 4; i < (a + c) * 4; i++) for (let k = 0; k < 3; k++) { const v = pos[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } bb.min.set(b[0], b[1], b[2]).multiplyScalar(1 / 65535).multiply(sz).add(lo); bb.max.set(b[3], b[4], b[5]).multiplyScalar(1 / 65535).multiply(sz).add(lo); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new T.Sphere()); q.matrixAutoUpdate = false; group.add(q); return q; };
  for (const [vis, st, z, a, c] of J.groups) if (!vis) { const q = part(a, c, st ? MS : M); q.renderOrder = st ? 5 : 0; q.userData.zone = z; zoneMesh.push(q); }
  // solid triangles, a tree for every zone outside
  await breath(); const px = i => [lo.x + pos[i * 3] / 65535 * sz.x, lo.y + pos[i * 3 + 1] / 65535 * sz.y, lo.z + pos[i * 3 + 2] / 65535 * sz.z], area = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }, by = new Map(); for (let i = 0; i < n; i++) if (snd[i] & 8) { const z = lab ? 0 : zone[i]; if (!by.has(z)) by.set(z, []); by.get(z).push(i); }
  const solid = new Solid(); for (const L of by.values()) { await breath(); const P = [], F = []; for (const i of L) { const q = [0, 1, 2, 3].map(k => px(i * 4 + k)); for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) if (area(q[a], q[b], q[c]) > 1e-6) { P.push(...q[a], ...q[b], ...q[c]); F.push(snd[i] & 7); } } solid.add(new Soup(new Float32Array(P), new Uint8Array(F))); }
  if (J.net) { const P = [], g = J.ring, [a, b] = J.net; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length]; P.push(p[0], a, p[1], q[0], a, q[1], q[0], b, q[1], p[0], a, p[1], q[0], b, q[1], p[0], b, p[1]); } solid.add(new Soup(new Float32Array(P), new Uint8Array(P.length / 9).fill(1))); } // over the fence: nobody sees it, nobody gets through
  const rooms = Object.entries(R).filter(q => q[0] !== 'vent').map(([name, b]) => ({ name, id: J.zones.indexOf(name), b })), extra = (name, b) => { if (lab) rooms.push({ name, id: J.zones.indexOf(name), b }); }; extra('vent', [23.7, 42.35, 18, 19, 2.9, 1]); extra('vent', [20, 21, 19.5, 30.5, 3, 2]); extra('vent', [33, 34, 18, 19, 2.8, .2]); extra('tunC', [12, 14, 10, 12, -2.3, 2.4]); extra('cistern', [56, 59, 9, 12, -1, 1.1]); const zoneAt = (x, y, z) => { let best = -1, bd = 9; for (const r of rooms) { const [x0, x1, z0, z1, y0, h] = r.b, d = Math.max(x0 - x, x - x1, z0 - z, z - z1, y0 - y, y - y0 - h, 0) + (r.name === 'vent' ? .05 : 0); if (d < bd) { bd = d; best = r.id; } } return best; }, outside = (x, y, z) => { let d = 9; for (const r of rooms) { const [x0, x1, z0, z1, y0, h] = r.b; d = Math.min(d, Math.max(x0 - x, x - x1, z0 - z, z - z1, y0 - y, y - y0 - h, 0)); } return d; }, ring = J.ring, edge = (x, z) => { let c = false, d = 99; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [e, f] = ring[j]; if ((b > z) !== (f > z) && x < (e - a) * (z - b) / (f - b) + a) c = !c; const u = e - a, v = f - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return c ? 0 : d; }, inn = ['den', 'lift', 'mine', 'cabin'].map(k => R[k]).filter(Boolean), out2 = (x, y, z) => { const d = outside(x, y, z); if (d > 0 || inn.some(b => x > b[0] - .7 && x < b[1] + .7 && z > b[2] - .7 && z < b[3] + .7 && y < b[4] + b[5] + .5)) return d; return Math.max(0, edge(x, z) - 1.35); }; // nobody gets behind the cliffs
  const out = new Set((J.out || []).map(n => J.zones.indexOf(n))); let night = null; if (!lab) { night = sky(J.moon || [.52, .66, -.42]); group.add(night); }
  return { name, outside: ring ? out2 : outside, J, nav, group, zoneMesh, solid, rooms, zoneAt, zones: J.zones, room: R, M, MS, tA, tS, tE, tM, out, sky: night };
}
