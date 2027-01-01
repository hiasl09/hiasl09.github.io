// INFECTED: one ape turns. Whoever it touches turns too. The last one wins. The lights go out bit by bit
import { PLACES } from './game.js';
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const A3 = v => [v.x, v.y, v.z];
export const SICK = [.13, .018, .018]; // the fur of somebody who has turned
export const TAG = {
  startTag() { const G = this.G, P = [...this.players.values()]; G.ph = 'run'; G.full = Math.min(360, 170 + P.length * 10); G.t = G.full; G.open = true; G.need = G.got = 0; G.bats = []; G.sick = false; G.n = P.length; G.level = this.level; this.sickAt = this.now + 14; for (const p of P) { p.alive = true; p.lost = p.inf = p.zero = false; p.tagT = 0; } this.mon = []; this.mad = 0; if (this.level > 2) this.spawn('mimi'); this.lit = -1; this.power(); this.dirty = true; this.tell('go', { mode: G.mode }); },
  // the host: who turns first, whom do the bots touch, is it over?
  tagSim(all) { // somebody whose headset is off does not count: nobody could touch him
    const P = all.filter(p => p.shown || p.bot || p.id === this.id), G = this.G, now = this.now, off = P.filter(p => !p.inf), on = P.filter(p => p.inf), k = Math.round(PLACES[this.place].pow.length * Math.max(0, Math.min(1, G.t / G.full * 1.25 - .15)));
    if (k !== this.lit) { if (k < this.lit) this.tell('snd', { n: 'power', p: this.W.J.node.gen, g: .8, f: 14, r: .55 }); this.lit = k; this.power(); this.dirty = true; }
    if (now < this.sickAt) return false;
    if (!on.length) { const want = Math.min(this.level > 1 && P.length > 5 ? 2 : 1, P.length - 1); for (let i = 0; i < want; i++) { const w = off.map(p => p.inf ? 0 : p.bot ? .3 : 1 / (1 + 2 * (p.first || 0))); let r = Math.random() * w.reduce((a, b) => a + b, 0), q = null; for (let j = 0; j < w.length && !q; j++) if (w[j] && (r -= w[j]) <= 1e-9) q = off[j]; if (!q) break; q.first = (q.first || 0) + 1; q.zero = true; this.infect(q, null); } return false; }
    for (const a of on) if (a.bot && !(a.bot.rest > 0) && now > (a.tagT || 0)) for (const b of off) if (!b.inf && b.shown && hyp(a.h.p.x - b.h.p.x, a.h.p.z - b.h.p.z) < .8 && Math.abs(a.h.p.y - b.h.p.y) < .75) { this.infect(b, a); break; }
    const left = P.filter(p => !p.inf); if (left.length > (G.n > 2 ? 1 : 0)) return false; this.end((left.length ? left : P.filter(p => p.zero)).map(p => p.id)); return true;
  },
  infect(b, a) { if (b.inf) return; b.inf = true; if (a) { b.got++; a.tagT = this.now + .7; } b.tagT = this.now + 1.6; this.G.sick = true; this.letGo(b.id, A3(b.h.p)); if (b.bot) Object.assign(b.bot, { path: [], flee: 0, scare: null, wait: 0, rest: 1.6, prey: null }); this.dirty = true; this.tell('sick', { id: b.id, by: a?.id, p: A3(b.h.p), left: [...this.players.values()].filter(p => !p.inf).length }); },
  // something flies: does it hit an ape that has turned? Then that one stands still for a moment
  stunned(b) {
    if (this.G.ph !== 'run' || this.players.get(b.from)?.inf) return false; for (const p of this.players.values()) { if (!p.inf || !p.shown || p.id === b.from || hyp(b.p[0] - p.h.p.x, (b.p[1] - p.h.p.y + .18) * .75, b.p[2] - p.h.p.z) > .36) continue; const s = [1.1, 1.4, 2.8][b.k], x = b.k === 2; b.hitT = this.now + .6; p.tagT = this.now + s; if (p.bot) { p.bot.rest = s; p.bot.path = []; } this.tell('toy', { k: b.k, p: b.p.slice(), g: 1, h: 1, x }); this.tell('stun', { id: p.id, s }); if (x) b.s = 'gone'; else b.v = [b.v[0] * -.3, 1.2, b.v[2] * -.3]; b.m = ++this.tm; this.dirty = true; return true; } return false;
  },
  // everybody, each frame: did my hands touch somebody?
  touch(dt) {
    const G = this.G, me = this.me, mine = this.players.get(this.id); if (G.mode !== 'INFECTED' || G.ph !== 'run' || !mine?.inf || this.fly || this.scare) { this.lone = 0; return; } let near = null, nd = 1e9;
    for (const q of this.players.values()) { if (q === mine || q.inf || !q.shown || !q.alive) continue; const h = q.h.p, d = h.distanceTo(me.head.p); if (d < nd) { nd = d; near = q; } if (d > 2.2 || this.now < (this.tagT || 0)) continue; let hit = false; for (let i = 0; i < 2 && !hit; i++) { const b = me.vr ? me.ball[i] : me.head.p, r = me.vr ? .32 : .95; hit = b.distanceTo(h) < r || hyp(b.x - h.x, b.y - h.y + .34, b.z - h.z) < r + .04; } if (hit) { this.tagT = this.now + .5; this.ask('tag', { id: q.id }); me.buzz(0, .8, 120); me.buzz(1, .8, 120); } }
    this.lone = near && nd > 9 ? (this.lone || 0) + dt : 0; if (this.lone > 16) { this.lone = 0; const z = this.W.zones[this.W.zoneAt(...A3(near.h.p))]; this.say(`SOMEBODY IS IN\n${PLACES[this.place].names[z] || 'THE DARK'}`, 4); } // it smells them
  },
  // a bot that has turned goes after the nearest one
  hunt(b, go) {
    const N = this.nav; if (this.now > (b.skipT || 0)) b.skip = null; let t = null, td = 99; for (const q of this.players.values()) { if (q.inf || !q.alive || !q.shown || q.id === b.skip) continue; const h = q.h.p, d = hyp(h.x - b.pos[0], h.z - b.pos[2]) + Math.abs(h.y - .6 - b.pos[1]) * 1.5 - (q === b.prey ? 3 : 0); if (d < td) { td = d; t = q; } } if (t !== b.prey) { b.prey = t; b.under = this.now; }
    if (!t) { if (!b.path.length) go(N.pos(N.random(2))); return; } const h = t.h.p, d = hyp(h.x - b.pos[0], h.z - b.pos[2]), up = h.y - .62 - b.pos[1]; if (!go([h.x, h.y - .6, h.z]) && !b.path.length) go(N.pos(N.random(2)));
    if (d < 1.7 && up > .45 && up < 2 && !(b.hopT > -1.5)) b.hopT = .75; /* it jumps at them */ if (!(d < 2.2 && up > .8)) b.under = this.now; else if (this.now - b.under > 7) { b.skip = t.id; b.skipT = this.now + 12; } // too high: somebody else first
  },
  sick() { if (this.sickF === this.now) return this.sickL; this.sickF = this.now; return this.sickL = [...this.players.values()].filter(p => p.inf).map(p => ({ kind: 'ape', p: [p.h.p.x, p.h.p.y - .6, p.h.p.z], state: 'chase', run: 0, pose: 0 })); },
};
