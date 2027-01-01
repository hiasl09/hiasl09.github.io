// Bodies with bones: loading, and putting an ape into a pose from its head and hands
import * as T from './three.module.js'; import { Crew, pic } from './look.js'; import { image } from './world.js';
const un = (s, K) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new K(a.buffer); };
export const body = async (base, name, max, o = {}) => bodyOf(base, await (await fetch(base + name + '.json')).json(), max, o), PICS = {};
export async function bodyOf(base, J, max, o = {}) { const t = await (PICS[J.pic] ??= image(base + J.pic).then(i => pic(i))); const g = { pos: un(J.pos, Float32Array), nor: un(J.nor, Int8Array), uv: un(J.uv, Uint16Array), bi: un(J.bi, Uint8Array), bw: un(J.bw, Uint8Array), idx: un(J.idx, Uint16Array) }; const c = new Crew(g, J.bones.length, max, t, { ts: J.ts, ...o }); c.rest = J.rest; c.bones = J.bones; c.R = J.bones.map(b => J.rest[b] || [0, 0, 0]); c.J = J; return c; }
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), m1 = new T.Matrix4(), one = new T.Vector3(1, 1, 1);
export const DOWN = new T.Vector3(0, -1, 0), UP = new T.Vector3(0, 1, 0);
// bone b of instance i: its joint is at p, turned by q, stretched by s (vector)
export function setBone(c, i, b, p, q, s = one) { const r = c.R[b]; m1.compose(p, q, s); v5.set(-r[0], -r[1], -r[2]).applyMatrix4(m1); m1.elements[12] = v5.x; m1.elements[13] = v5.y; m1.elements[14] = v5.z; c.put(i, b, m1.elements); }
// two-part limb from a to c with lengths l1, l2; bends toward `pole`. Sets both bones; rest direction is straight down
export function limb(c, i, b1, b2, a, e, l1, l2, pole, twist, k = 1) { // twist: quaternion that says where the limb's front is
  const d = v1.copy(e).sub(a); let L = d.length() || 1e-5; const max = (l1 + l2) * k; let s = 1; if (L > max * .999) { s = L / (max * .999); } d.divideScalar(L); const A = l1 * k * s, B = l2 * k * s, x = Math.min(A, Math.max(-A, (A * A - B * B + L * L) / (2 * L))), h = Math.sqrt(Math.max(0, A * A - x * x)); const p = v2.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(d, -d.z); p.normalize(); const j = v3.copy(a).addScaledVector(d, x).addScaledVector(p, h);
  const up = v4.copy(j).sub(a).normalize(), S = k * s; aim(q1, up, p, twist); setBone(c, i, b1, a, q1, new3(k, S, k)); const lo = v4.copy(e).sub(j).normalize(); aim(q2, lo, p, twist); setBone(c, i, b2, j, q2, new3(k, S, k)); return j;
}
const _s = V(), new3 = (x, y, z) => _s.set(x, y, z), X = V(), Y = V(), Z = V(), M = new T.Matrix4();
function aim(q, dir, pole, back) { Y.copy(dir).negate(); Z.copy(pole).multiplyScalar(back); Z.addScaledVector(Y, -Z.dot(Y)); if (Z.lengthSq() < 1e-8) Z.set(1, 0, 0).addScaledVector(Y, -Y.x); Z.normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); q.setFromRotationMatrix(M); }
export { aim };
const bq = Q(), bp = V(), sh = V(), hp = V(), hq = Q(), po = V(), fw = V(), hh = V();
// ape: head {p,q}, hands [{p,q},{p,q}] in the world; yaw of the body; k size
export function poseApe(c, i, head, hands, yaw, k = 1, lean = -.46) { // the hips are behind and low, like an ape on its knuckles
  const B = 0, Hd = 1, uL = 2, fL = 3, hL = 4, uR = 5, fR = 6, hR = 7, R = c.R; setBone(c, i, Hd, hp.set(R[Hd][0], R[Hd][1], R[Hd][2]).multiplyScalar(k).applyQuaternion(head.q).add(head.p), head.q, new3(k, k, k)); // eyes at head.p
  bq.setFromAxisAngle(UP, yaw); q3.setFromAxisAngle(X.set(1, 0, 0), lean); bq.multiply(q3); const neck = hh.set(0, -.10 * k, .02 * k).applyQuaternion(head.q).add(head.p); bp.set(R[B][0], R[B][1] + .10, R[B][2] - .02).multiplyScalar(k).applyQuaternion(bq).add(neck); setBone(c, i, B, bp, bq, new3(k, k * .80, k));
  for (let s = 0; s < 2; s++) { const u = s ? uR : uL, f = s ? fR : fL, h = s ? hR : hL, r = R[u]; sh.set(r[0] - R[B][0], r[1] - R[B][1], r[2] - R[B][2]).multiplyScalar(k).applyQuaternion(bq).add(bp); po.set(s ? .7 : -.7, -.25, .9).applyQuaternion(bq); hq.copy(hands[s].q); limb(c, i, u, f, sh, fw.set(0, -.022 * k, 0).applyQuaternion(hq).add(hands[s].p), .30, .30, po, 1, k); /* the sleeve goes a bit over the hand, so that a bent wrist has no gap */ setBone(c, i, h, hands[s].p, hq, new3(k, k, k));
    if (c.nb > 8) { // fingers: they close around things
      const K = s ? 10 : 8, N = K + 1, g = .14 + .86 * (hands[s].g || 0), sg = s ? -1 : 1, H = R[h], A = R[K], C = R[N]; fw.set(A[0] - H[0], A[1] - H[1], A[2] - H[2]).multiplyScalar(k).applyQuaternion(hq).add(hands[s].p); hq.multiply(q3.setFromAxisAngle(X.set(0, 0, 1), sg * g * 1.25)); setBone(c, i, K, fw, hq, new3(k, k, k)); hh.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]).multiplyScalar(k).applyQuaternion(hq).add(fw); hq.multiply(q3.setFromAxisAngle(X.set(0, 0, 1), sg * g * 1.45)); setBone(c, i, N, hh, hq, new3(k, k, k)); }
  }
}
