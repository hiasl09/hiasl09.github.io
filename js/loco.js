// Moving with your arms: push off floors and walls with your hands.
// The hand rules follow GorillaLocomotion by Another Axiom (MIT License, Copyright (c) 2021 Another-Axiom), rewritten for this game.
import { hit } from './phys.js';
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], len = a => hyp(a[0], a[1], a[2]);
export const HAND = .055, HEAD = .16, REACH = 1.7, TALL = .50; // hand ball, head ball, longest arm, head above ground
const FLOAT = .62; // in the water the eyes stay well above it
export class Loco {
  constructor(solid) { this.S = solid; this.pos = [0, 0, 0]; this.vel = [0, 0, 0]; this.last = [null, null]; this.was = [false, false]; this.lastHead = null; this.H = Array.from({ length: 9 }, () => [0, 0, 0]); this.hi = 0; this.avg = [0, 0, 0]; this.lastPos = [0, 0, 0]; this.mult = 1.3; this.max = 8.2; this.glide = 2.6; /* how quickly the ground stops you, m/s each second */ this.top = 6.9; this.limit = .35; this.ground = false; this.surf = [0, 0]; this.slap = [0, 0]; this.gravity = 9.8; this.frozen = false; this.boing = 0; this.sea = null; this.sub = 0; this.dir = [0, 0, -1]; this.hp = [null, null]; this.plunge = 0; this.stroke = [0, 0]; this.sw = [0, 0]; this.under = false; }
  place(p, head) { this.pos = p.slice(); this.lastPos = p.slice(); this.vel = [0, 0, 0]; this.last = [null, null]; this.was = [false, false]; this.lastHead = null; this.avg = [0, 0, 0]; this.hp = [null, null]; this.sub = 0; for (const h of this.H) h.fill(0); }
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
      this.info = a.so.info[a.so.id[a.tri]]; this.ny = a.n[1]; const T = add(p, m); let q = sub(T, a.p); const k = q[0] * a.n[0] + q[1] * a.n[1] + q[2] * a.n[2], sl = single ? .001 : .03; q = mul(sub(q, mul(a.n, k)), sl); const b = this.cast(a.p, r, q, prec * prec); if (b) return b.p; const c0 = add(a.p, q), c = this.cast(c0, r, sub(T, c0), prec ** 3); return c ? c.p : a.p;
    }
    const L = len(m); if (L > 1e-9 && this.cast(p, r * prec * .66, mul(m, (L + r * prec * .34) / L), prec * .66)) return p.slice(); return null;
  }
  // head, hands: places in the room (before moving), as functions of this.pos
  step(dt, headL, handsL) {
    if (dt <= 0) return; dt = Math.min(dt, .05); const W = l => add(this.pos, l), P = .995, arm = i => { const h = W(headL), q = W(handsL[i]), d = sub(q, h), l = len(d); return l < REACH ? q : add(h, mul(d, REACH / l)); };
    if (!this.lastHead) { this.lastHead = W(headL); for (let i = 0; i < 2; i++) { const h = this.lastHead, d = sub(arm(i), h), e = this.iter(h, HAND, d, P, true); this.last[i] = e || arm(i); } }
    const c = [false, false], F = [[0, 0, 0], [0, 0, 0]], flat = [true, true]; this.slap = [0, 0];
    if (!this.frozen) {
      for (let i = 0; i < 2; i++) { const cur = arm(i), d = sub(cur, this.last[i]); d[1] -= 2 * 9.8 * dt * dt; const e = this.iter(this.last[i], HAND, d, P, true); if (e && !(this.sea && (this.info & 7) === 5)) { F[i] = this.was[i] ? sub(this.last[i], cur) : sub(e, cur); if (!this.was[i]) this.slap[i] = len(d) / dt; this.vel = [0, 0, 0]; c[i] = true; this.surf[i] = this.info; flat[i] = this.ny > .8; } }
      const both = (c[0] || this.was[0]) && (c[1] || this.was[1]); let mv = add(F[0], F[1]); if (both) mv = mul(mv, .5);
      const h = W(headL), to = sub(add(h, mv), this.lastHead), e = this.iter(this.lastHead, HEAD, to, P, false); if (e) { mv = sub(e, h); const g = sub(e, this.lastHead); if (len(g) > 1e-6 && this.S.cast(...this.lastHead, ...g, len(g) + HEAD * .99)) mv = sub(this.lastHead, h); }
      this.pos = add(this.pos, mv); this.lastHead = W(headL);
      for (let i = 0; i < 2; i++) { const cur = arm(i), d = sub(cur, this.last[i]), e = this.iter(this.last[i], HAND, d, P, !both); if (e) { this.last[i] = e; if (this.sea && (this.info & 7) === 5) continue; if (!c[i]) { this.surf[i] = this.info; if (!this.was[i]) this.slap[i] = Math.max(this.slap[i], len(d) / dt); } c[i] = true; flat[i] = this.ny > .8; } else this.last[i] = cur; }
      this.hi = (this.hi + 1) % this.H.length; const old = this.H[this.hi], v = mul(sub(this.pos, this.lastPos), 1 / dt); for (let a = 0; a < 3; a++) this.avg[a] += (v[a] - old[a]) / this.H.length; this.H[this.hi] = v;
      const s = len(this.avg); if ((c[0] || c[1]) && s > this.limit) { this.vel = mul(this.avg, Math.min(this.mult, this.max / s)); const y = this.vel[1]; if (y > this.top) this.vel[1] = this.top; /* not higher than the places are made for */ else if (y > 0 && y < 3.2 && flat[0] && flat[1]) { const k = Math.max(0, (y - 1) / 2.2); this.vel[1] = y * k * k * (3 - 2 * k); } /* leaning on the floor is not a jump: the hands stay down and go on pushing */ }
      for (let i = 0; i < 2; i++) { const cur = arm(i); if (c[i] && len(sub(cur, this.last[i])) > 1) { const h = W(headL), d = sub(cur, h), l = len(d); if (!this.S.sweep(...h, ...d, Math.max(.01, l - HAND), HAND * P)) { this.last[i] = cur; c[i] = false; } } }
    } else { this.last = [arm(0), arm(1)]; this.lastHead = W(headL); }
    this.lastPos = this.pos.slice(); this.was = c; if (this.sea) this.swim(dt, headL, handsL, c); this.body(dt, headL);
    // hands ride along with the body, but never through walls
    for (let i = 0; i < 2; i++) { const cur = arm(i); if (!c[i]) { const d = sub(cur, this.last[i]), e = this.iter(this.last[i], HAND, d, P, true); this.last[i] = e || cur; } }
  }
  // in the water: you float with your eyes above it, the water holds you back, and every hand that pulls through it pushes you the other way.
  // A pull toward where you look counts in full, pushing the hands forward again brakes only a little
  swim(dt, headL, handsL, c) {
    const S = this.sea; this.plunge = 0; for (let i = 0; i < 2; i++) { const l = handsL[i], q = this.last[i], o = this.hp[i], y = S(q[0], q[1], q[2]), inn = q[1] < y - .02; this.stroke[i] = 0; if (o) { let x = (l[0] - o[0]) / dt, h = (l[1] - o[1]) / dt, z = (l[2] - o[2]) / dt, v = hyp(x, h, z); if (v > 4.5) { const k = 4.5 / v; x *= k; h *= k; z *= k; v = 4.5; } const was = this.wetH?.[i]; if (inn && !was && v > .9) { this.slap[i] = Math.max(this.slap[i], Math.min(4, v)); this.surf[i] = 5; } if (inn && !c[i] && !this.frozen && v > .35) { const k = -v * 1.12 * dt; x *= k; h *= k; z *= k; const D = this.dir, a = x * D[0] + h * D[1] + z * D[2]; if (a < 0) { x -= D[0] * a * .7; h -= D[1] * a * .7; z -= D[2] * a * .7; } else { const m = hyp(x, h, z) * .6; x = x * .4 + D[0] * m; h = h * .4 + D[1] * m; z = z * .4 + D[2] * m; } /* you swim where you look */ this.vel[0] += x; this.vel[1] += h; this.vel[2] += z; if (D[1] < -.3 && v > .8) this.dive = .9; /* whoever looks down and swims goes down */ if (v > 1.3 && (this.sw[i] -= dt) <= 0) { this.sw[i] = .42; this.stroke[i] = v; } } } (this.wetH ??= [false, false])[i] = inn; (this.hp[i] ??= [0, 0, 0])[0] = l[0]; this.hp[i][1] = l[1]; this.hp[i][2] = l[2]; }
    const s = hyp(this.vel[0], this.vel[1], this.vel[2]); if (this.sub > .5 && s > 3.5) { const k = 1 - Math.min(1, dt * 6) * (1 - 3.5 / s); this.vel[0] *= k; this.vel[1] *= k; this.vel[2] *= k; }
  }
  depth(headL, dt) { // how deep the body hangs in the water, 0 to 1
    const x = this.pos[0] + headL[0], y = this.pos[1] + headL[1], z = this.pos[2] + headL[2], w = this.sea(x, y, z), s = Math.max(0, Math.min(1, (w - y + FLOAT) / .5)); this.under = y < w - .02; if (s > .3 && this.sub <= .3 && this.vel[1] < -1) this.plunge = -this.vel[1]; this.sub = s; return s;
  }
  body(dt, headL) { // falling, sliding, bumping: three balls under the head
    const s_ = this.sea ? this.depth(headL, dt) : this.sub = 0; this.dive = Math.max(0, (this.dive || 0) - dt); if (s_) { const k = Math.exp(-dt * s_ * 1.55), k2 = Math.exp(-dt * s_ * 2.3); this.vel[0] *= k; this.vel[2] *= k; this.vel[1] *= k2; } this.vel[1] -= this.gravity * (1 - s_ * (this.dive ? 1.02 : 1.16)) * dt; const L = len(this.vel) * dt, n = Math.max(1, Math.ceil(L / .06)); this.ground = false;
    for (let s = 0; s < n; s++) { for (let a = 0; a < 3; a++) this.pos[a] += this.vel[a] * dt / n; this.push(headL, dt / n); }
    this.lastHead = add(this.pos, headL); // Loco keeps its own idea of where the head was
  }
  push(headL, dt) {
    const S = this.S, p = this.pos, act = (N, d) => { for (let a = 0; a < 3; a++) p[a] += N[a] * d; const v = this.vel[0] * N[0] + this.vel[1] * N[1] + this.vel[2] * N[2]; if (v < 0) for (let a = 0; a < 3; a++) this.vel[a] -= N[a] * v; if (N[1] > .6) { this.ground = true; const h = hyp(this.vel[0], this.vel[2]), f = Math.max(0, h - (this.slick ? .5 : this.steps ? 7 : h < .4 ? 9 : this.glide + 9.8 * N[1] * Math.sqrt(Math.max(0, 1 - N[1] * N[1]))) * dt) / (h || 1); this.vel[0] *= f; this.vel[2] *= f; } };
    for (let k = 0; k < 4; k++) { // the head
      let best = 0, N = null; S.touch(p[0] + headL[0], p[1] + headL[1], p[2] + headL[2], HEAD, (x, y, z, d) => { if (d > best) { best = d; N = [x, y, z]; } }); if (!N || best < 1e-5) break; act(N, best + 1e-5);
    }
    const R = .15, L = TALL - R, room = (N, d) => { const x = p[0] + headL[0], y = p[1] + headL[1], z = p[2] + headL[2]; if (S.sweep(x, y, z, N[0], N[1], N[2], d + .01, HEAD * .97)) d = Math.max(0, hit.t - .01); if (S.cast(x, y, z, N[0], N[1], N[2], d + HEAD)) d = Math.min(d, Math.max(0, hit.t - HEAD)); return d; }; // the body hangs under it, but never lifts the head into something
    this.slick = false; for (let k = 0; k < 3; k++) { if (!S.sweep(p[0] + headL[0], p[1] + headL[1], p[2] + headL[2], 0, -1, 0, L, R)) break; this.slick = !!this.sea && hit.soup.info[hit.soup.id[hit.tri]] === 5; const N = [hit.nx, hit.ny, hit.nz], up = L - hit.t; if (hit.soup.info[hit.soup.id[hit.tri]] === 7 && N[1] > .5 && this.vel[1] < -1.3) { let b = Math.min(9.2, Math.max(6.9, -this.vel[1] * 1.1)); if (S.ray(p[0] + headL[0], p[1] + headL[1], p[2] + headL[2], 0, 1, 0, 6)) b = Math.min(b, Math.sqrt(19.6 * Math.max(.5, hit.t - .4))); /* not into the ceiling */ p[1] += Math.max(0, up); this.vel[1] = b; this.boing = b; break; } if (this.steps && up < .37 && this.vel[1] < 1 && !this.slick) { if (up > 1e-5) { p[1] += room([0, 1, 0], up + 1e-6); if (this.vel[1] < 0) this.vel[1] = 0; } this.ground = true; const h = hyp(this.vel[0], this.vel[2]), f = Math.max(0, h - 7 * dt) / (h || 1); this.vel[0] *= f; this.vel[2] *= f; break; } const d = up * Math.max(.05, N[1]); if (d < 1e-5) { if (N[1] > .6) this.ground = true; break; } act(N, room(N, d + 1e-6)); }
  }
  swing(a) { const c = Math.cos(a), s = Math.sin(a), R = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; for (let i = 0; i < this.H.length; i++) this.H[i] = R(this.H[i]); this.avg = R(this.avg); } // a bit of smooth turning: what the hands did turns along
  turn(a) { // turn the room around the head by a (radians) at once; positions in the room are turned by the caller
    this.swing(a); this.last = [null, null]; this.lastHead = null; this.was = [false, false];
  }
}
