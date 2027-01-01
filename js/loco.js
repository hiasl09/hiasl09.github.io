// Moving with your arms: push off floors and walls with your hands.
// The hand rules follow GorillaLocomotion by Another Axiom (MIT License, Copyright (c) 2021 Another-Axiom), rewritten for this game.
import { hit } from './phys.js';
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => hyp(a[0], a[1], a[2]);
export const HAND = .055, HEAD = .16, REACH = 1.5, TALL = .62; // hand ball, head ball, longest arm, head above ground
export class Loco {
  constructor(solid) { this.S = solid; this.pos = [0, 0, 0]; this.vel = [0, 0, 0]; this.last = [null, null]; this.was = [false, false]; this.lastHead = null; this.H = Array.from({ length: 9 }, () => [0, 0, 0]); this.hi = 0; this.avg = [0, 0, 0]; this.lastPos = [0, 0, 0]; this.mult = 1.12; this.max = 6.8; this.limit = .35; this.ground = false; this.surf = [0, 0]; this.slap = [0, 0]; this.gravity = 9.8; this.frozen = false; this.boing = 0; }
  place(p, head) { this.pos = p.slice(); this.lastPos = p.slice(); this.vel = [0, 0, 0]; this.last = [null, null]; this.was = [false, false]; this.lastHead = null; this.avg = [0, 0, 0]; for (const h of this.H) h.fill(0); }
  cast(p, r, m, prec) { // one careful ball cast -> {p, n} or null
    const S = this.S, L = len(m); if (L < 1e-9) return null;
    if (S.sweep(...p, ...m, L + r * (1 - prec), r * prec)) {
      const n = [hit.nx, hit.ny, hit.nz], d = hit.t, tri = hit.tri, so = hit.soup; let f = [hit.x + n[0] * r, hit.y + n[1] * r, hit.z + n[2] * r]; const g = sub(f, p), G = len(g);
      if (G > 1e-9 && S.sweep(...p, ...g, G + r * (1 - prec * prec), r * prec * prec)) { const k = Math.max(0, d - r * (1 - prec * prec)) / G; return { p: add(p, mul(g, k)), n: [hit.nx, hit.ny, hit.nz], tri: hit.tri, so: hit.soup }; }
      if (G > 1e-9 && S.cast(...p, ...g, G + r * prec * prec * .999)) return { p: p.slice(), n: [hit.nx, hit.ny, hit.nz], tri: hit.tri, so: hit.soup };
      return { p: f, n, tri, so };
    }
    if (S.cast(...p, ...m, L + r * prec * .999)) return { p: p.slice(), n: [hit.nx, hit.ny, hit.nz], tri: hit.tri, so: hit.soup };
    return null;
  }
  iter(p, r, m, prec, single) {
    const a = this.cast(p, r * prec, m, prec);
    if (a) {
      this.info = a.so.info[a.so.id[a.tri]]; const T = add(p, m); let q = sub(T, a.p); const k = q[0] * a.n[0] + q[1] * a.n[1] + q[2] * a.n[2], sl = single ? .001 : .03; q = mul(sub(q, mul(a.n, k)), sl); const b = this.cast(a.p, r, q, prec * prec); if (b) return b.p; const c0 = add(a.p, q), c = this.cast(c0, r, sub(T, c0), prec ** 3); return c ? c.p : a.p;
    }
    const L = len(m); if (L > 1e-9 && this.cast(p, r * prec * .66, mul(m, (L + r * prec * .34) / L), prec * .66)) return p.slice(); return null;
  }
  // head, hands: places in the room (before moving), as functions of this.pos
  step(dt, headL, handsL) {
    if (dt <= 0) return; dt = Math.min(dt, .05); const W = l => add(this.pos, l), P = .995, arm = i => { const h = W(headL), q = W(handsL[i]), d = sub(q, h), l = len(d); return l < REACH ? q : add(h, mul(d, REACH / l)); };
    if (!this.lastHead) { this.lastHead = W(headL); for (let i = 0; i < 2; i++) { const h = this.lastHead, d = sub(arm(i), h), e = this.iter(h, HAND, d, P, true); this.last[i] = e || arm(i); } }
    const c = [false, false], F = [[0, 0, 0], [0, 0, 0]]; this.slap = [0, 0];
    if (!this.frozen) {
      for (let i = 0; i < 2; i++) { const cur = arm(i), d = sub(cur, this.last[i]); d[1] -= 2 * 9.8 * dt * dt; const e = this.iter(this.last[i], HAND, d, P, true); if (e) { F[i] = this.was[i] ? sub(this.last[i], cur) : sub(e, cur); if (!this.was[i]) this.slap[i] = len(d) / dt; this.vel = [0, 0, 0]; c[i] = true; this.surf[i] = this.info; } }
      const both = (c[0] || this.was[0]) && (c[1] || this.was[1]); let mv = add(F[0], F[1]); if (both) mv = mul(mv, .5);
      const h = W(headL), to = sub(add(h, mv), this.lastHead), e = this.iter(this.lastHead, HEAD, to, P, false); if (e) { mv = sub(e, h); const g = sub(e, this.lastHead); if (len(g) > 1e-6 && this.S.cast(...this.lastHead, ...g, len(g) + HEAD * .99)) mv = sub(this.lastHead, h); }
      this.pos = add(this.pos, mv); this.lastHead = W(headL);
      for (let i = 0; i < 2; i++) { const cur = arm(i), d = sub(cur, this.last[i]), e = this.iter(this.last[i], HAND, d, P, !both); if (e) { this.last[i] = e; if (!c[i]) { this.surf[i] = this.info; if (!this.was[i]) this.slap[i] = Math.max(this.slap[i], len(d) / dt); } c[i] = true; } else this.last[i] = cur; }
      this.hi = (this.hi + 1) % this.H.length; const old = this.H[this.hi], v = mul(sub(this.pos, this.lastPos), 1 / dt); for (let a = 0; a < 3; a++) this.avg[a] += (v[a] - old[a]) / this.H.length; this.H[this.hi] = v;
      const s = len(this.avg); if ((c[0] || c[1]) && s > this.limit) this.vel = mul(this.avg, Math.min(this.mult, this.max / s));
      for (let i = 0; i < 2; i++) { const cur = arm(i); if (c[i] && len(sub(cur, this.last[i])) > 1) { const h = W(headL), d = sub(cur, h), l = len(d); if (!this.S.sweep(...h, ...d, Math.max(.01, l - HAND), HAND * P)) { this.last[i] = cur; c[i] = false; } } }
    } else { this.last = [arm(0), arm(1)]; this.lastHead = W(headL); }
    this.lastPos = this.pos.slice(); this.was = c; this.body(dt, headL);
    // hands ride along with the body, but never through walls
    for (let i = 0; i < 2; i++) { const cur = arm(i); if (!c[i]) { const d = sub(cur, this.last[i]), e = this.iter(this.last[i], HAND, d, P, true); this.last[i] = e || cur; } }
  }
  body(dt, headL) { // falling, sliding, bumping: three balls under the head
    this.vel[1] -= this.gravity * dt; const L = len(this.vel) * dt, n = Math.max(1, Math.ceil(L / .06)); this.ground = false;
    for (let s = 0; s < n; s++) { for (let a = 0; a < 3; a++) this.pos[a] += this.vel[a] * dt / n; this.push(headL, dt / n); }
    this.lastHead = add(this.pos, headL); // Loco keeps its own idea of where the head was
  }
  push(headL, dt) {
    const S = this.S, p = this.pos, act = (N, d) => { for (let a = 0; a < 3; a++) p[a] += N[a] * d; const v = this.vel[0] * N[0] + this.vel[1] * N[1] + this.vel[2] * N[2]; if (v < 0) for (let a = 0; a < 3; a++) this.vel[a] -= N[a] * v; if (N[1] > .6) { this.ground = true; const h = hyp(this.vel[0], this.vel[2]), f = Math.max(0, h - 7 * dt) / (h || 1); this.vel[0] *= f; this.vel[2] *= f; } };
    for (let k = 0; k < 4; k++) { // the head
      let best = 0, N = null; S.touch(p[0] + headL[0], p[1] + headL[1], p[2] + headL[2], HEAD, (x, y, z, d) => { if (d > best) { best = d; N = [x, y, z]; } }); if (!N || best < 1e-5) break; act(N, best + 1e-5);
    }
    const R = .15, L = TALL - R, room = (N, d) => { const x = p[0] + headL[0], y = p[1] + headL[1], z = p[2] + headL[2]; if (S.sweep(x, y, z, N[0], N[1], N[2], d + .01, HEAD * .97)) d = Math.max(0, hit.t - .01); if (S.cast(x, y, z, N[0], N[1], N[2], d + HEAD)) d = Math.min(d, Math.max(0, hit.t - HEAD)); return d; }; // the body hangs under it, but never lifts the head into something
    for (let k = 0; k < 3; k++) { if (!S.sweep(p[0] + headL[0], p[1] + headL[1], p[2] + headL[2], 0, -1, 0, L, R)) break; const N = [hit.nx, hit.ny, hit.nz], up = L - hit.t; if (hit.soup.info[hit.soup.id[hit.tri]] === 7 && N[1] > .5 && this.vel[1] < -1.3) { let b = Math.min(9.2, Math.max(6.9, -this.vel[1] * 1.1)); if (S.ray(p[0] + headL[0], p[1] + headL[1], p[2] + headL[2], 0, 1, 0, 6)) b = Math.min(b, Math.sqrt(19.6 * Math.max(.5, hit.t - .4))); /* not into the ceiling */ p[1] += Math.max(0, up); this.vel[1] = b; this.boing = b; break; } if (this.steps && up < .37 && this.vel[1] < 1) { if (up > 1e-5) { p[1] += room([0, 1, 0], up + 1e-6); if (this.vel[1] < 0) this.vel[1] = 0; } this.ground = true; const h = hyp(this.vel[0], this.vel[2]), f = Math.max(0, h - 7 * dt) / (h || 1); this.vel[0] *= f; this.vel[2] *= f; break; } const d = up * Math.max(.05, N[1]); if (d < 1e-5) { if (N[1] > .6) this.ground = true; break; } act(N, room(N, d + 1e-6)); }
  }
  swing(a) { const c = Math.cos(a), s = Math.sin(a), R = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; for (let i = 0; i < this.H.length; i++) this.H[i] = R(this.H[i]); this.avg = R(this.avg); } // a bit of smooth turning: what the hands did turns along
  turn(a) { // turn the room around the head by a (radians) at once; positions in the room are turned by the caller
    this.swing(a); this.last = [null, null]; this.lastHead = null; this.was = [false, false];
  }
}
