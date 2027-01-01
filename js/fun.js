// Things apes do with their hands: beat their chest, and give each other five. Bots give five too
import * as T from './three.module.js';
const V = () => new T.Vector3(), a = V(), b_ = V(), c = V(), R = (x, y) => x + Math.random() * (y - x), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), sm = t => t * t * (3 - 2 * t), E = new T.Euler(), q_ = new T.Quaternion(), A3 = p => [p.x, p.y, p.z];
const palm = (h, o) => o.set(0, -.085, 0).applyQuaternion(h.q).add(h.p);
export const FUN = {
  // my own hands, each frame
  apes(dt) {
    const me = this.me, h = me.head.p, S = this.sound, F = this.fn_ ??= { d: [9, 9], n: 0, t: 0, w: [0, 0], f: new Map() }; if (!me.vr || this.scare || this.fly || me.L.frozen) { F.d[0] = F.d[1] = 9; return; }
    const y = me.body || 0; c.set(h.x - Math.sin(y) * .10, h.y - .30, h.z - Math.cos(y) * .10); // the chest
    for (let i = 0; i < 2; i++) { F.w[i] -= dt; const d = me.ball[i].distanceTo(c), v = (F.d[i] - d) / dt; if (d < .20 && F.d[i] >= .20 && F.d[i] < 2 && v > .8 && v < 12 && F.w[i] <= 0 && !me.full?.[i] && !me.L.was?.[i]) { F.w[i] = .11; const p = A3(c); S.play('beat' + i, { p, g: Math.min(1, .45 + v * .14), ref: 2.4, far: 60, r: R(.94, 1.06) }); me.buzz(i, .5, 45); F.n = this.now - F.t < 1.1 ? F.n + 1 : 1; F.t = this.now; if (F.n === 6) { F.n = 0; this.ask('roar', { p }); } else this.ask('beat', { p }); } F.d[i] = d; }
    for (const q of this.players.values()) { if (q.id === this.id || !q.shown || !q.vis || q.d2 > 5 || q.inf) continue; for (let k = 0; k < 2; k++) { palm(q.hands[k], a); for (let i = 0; i < 2; i++) { const d = a.distanceTo(me.ball[i]), key = q.id + k + i, o = F.f.get(key) || { d: 9, t: 0 }; if (d < .16 && o.d >= .16 && o.d < 1 && (o.d - d) / dt > .5 && this.now - o.t > .45 && a.y > h.y - .45) { o.t = this.now; S.play('clap' + (Math.random() * 2 | 0), { p: A3(a), g: 1, ref: 2, r: R(.94, 1.08) }); me.buzz(i, .9, 70); } o.d = d; F.f.set(key, o); } } } if (F.f.size > 300) F.f.clear();
  },
  // the host passes it on; it makes noise, and some hear that
  funAsked(type, d, from) { const p = this.players.get(from); if (!p || this.now - (p.bt || -9) < .07) return; p.bt = this.now; const at = A3(p.h.p); at[1] -= .3; this.noise(at, type === 'roar' ? 1.9 : .8, from); this.tell(type, { id: from, p: at }); if (type === 'roar') for (const b of this.bots) if (!(b.dead > 0) && Math.random() < .6 && b.p.h.p.distanceTo(p.h.p) < 9) { b.ans = R(.5, 1.5); b.ansT = 'hoot'; } },
  funHappens(type, d) { const S = this.sound, n = Math.random() * 2 | 0; if (type === 'beat') { if (d.id !== this.id) S.play('beat' + n, { p: d.p, g: .9, ref: 2.4, far: 60, r: R(.94, 1.06), real: true }); } else { if (d.id !== this.id) S.play('beat' + n, { p: d.p, g: .9, ref: 2.4, far: 60 }); S.play('apecall', { p: d.p, g: 1, ref: 5, far: 90, r: R(.92, 1.06), real: d.id !== this.id, at: .06 }); } },
  // somebody holds his hand up in front of a bot: it gives five
  botFive(b, dt) {
    const p = b.p; if (b.ans > 0 && (b.ans -= dt) <= 0) this.tell('hoot', { p: A3(p.h.p) }); b.five = Math.max(0, (b.five || 0) - dt * 2.6); b.fiveT = (b.fiveT || 0) - dt; if (p.inf || b.flee > 0) return; let hand = null, who = null; if (b.fiveT <= 0) for (const q of this.players.values()) { if (q.bot || !q.shown && q.id !== this.id || q.inf || q.h.p.distanceToSquared(p.h.p) > 1.9 || Math.abs(q.h.p.y - p.h.p.y) > .55) continue; for (const h of q.hands) if (palm(h, a).y > q.h.p.y - .04 && a.distanceTo(p.h.p) < 1.25) { hand = h; who = q; c.copy(a); } if (hand) break; }
    if (hand) { b.path = []; b.wait = Math.max(b.wait, .4); b.five = Math.min(1, b.five + dt * 6.5); b.yaw += wrap(Math.atan2(-(who.h.p.x - p.h.p.x), -(who.h.p.z - p.h.p.z)) - b.yaw) * Math.min(1, dt * 9); b.fp ??= V(); if (b.five < .35) b.fp.copy(c); else b.fp.lerp(c, Math.min(1, dt * 1.6)); } // it waits for your hand, it does not run after it
    if (b.five > 0 && b.fp) { const k = sm(b.five); a.copy(p.h.p).sub(b.fp).setY(0).normalize().multiplyScalar(.19).add(b.fp); a.y -= .08; p.r.p.lerp(a, k); q_.setFromEuler(E.set(2.75, b.yaw, 0, 'YXZ')); p.r.q.slerp(q_, k); p.r.g = .05; if (hand && b.five > .8 && palm(p.r, b_).distanceTo(c) < .15) { b.fiveT = 1.6; if (Math.random() < .5) { b.ans = .35; } } }
  },
};
