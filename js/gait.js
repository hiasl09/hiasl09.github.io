// Hands for apes nobody is steering with real hands: knuckle walking, jumping, climbing
import * as T from './three.module.js';
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
const Y = new T.Vector3(0, 1, 0), q0 = new T.Quaternion(), e = new T.Euler(), mix = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
export class Gait {
  constructor() { this.ph = Math.random(); this.h = [0, 1].map(() => ({ p: new T.Vector3(), q: new T.Quaternion(), down: true })); this.hit = [0, 0]; this.k = 0; this.first = true; }
  step(dt, head, yaw, vx, vz, mode, floor) { // mode: 'ground' | 'air' | 'climb'
    const sp = hyp(vx, vz), c = Math.cos(yaw), s = Math.sin(yaw), lx = sp > .15 ? (vx * c - vz * s) / sp : 0, lz = sp > .15 ? (vx * s + vz * c) / sp : -1; this.hit[0] = this.hit[1] = 0; if (mode === 'climb') this.ph += dt * 1.9; else if (sp > .15) this.ph += dt * sp / (1.0 + sp * .16); this.ph %= 1;
    for (let i = 0; i < 2; i++) {
      const u = (this.ph + i * .5) % 1, sd = i ? 1 : -1, h = this.h[i]; let x, y, z, rx = 0, rz = 0, down = false;
      if (mode === 'climb') { const st = u < .6, a = st ? u / .6 : (u - .6) / .4; x = sd * .19; y = st ? mix(.30, -.16, a) : mix(-.16, .30, sm(a)); z = -.33 + (st ? 0 : Math.sin(a * Math.PI) * .12); rx = 2.7; down = st; } else if (mode === 'air') { x = sd * .34; y = -.18; z = -.16; rz = sd * .5; } else if (sp > .15) { const st = u < .52, a = st ? u / .52 : (u - .52) / .48, f = st ? mix(.36, -.24, a) : mix(-.24, .36, sm(a)); x = sd * .23 + lx * f; z = -.04 + lz * f; y = floor - head[1] + .135 + (st ? 0 : Math.sin(a * Math.PI) * .13); rx = st ? .15 : -.5 * Math.sin(a * Math.PI); down = st; } else { x = sd * .25; z = -.13; y = floor - head[1] + .135; down = true; }
      const X = head[0] + x * c + z * s, Z = head[2] - x * s + z * c, W = head[1] + y, k = this.first ? 1 : Math.min(1, dt * (mode === 'ground' && sp > .15 ? 26 : 13)); h.p.x += (X - h.p.x) * k; h.p.y += (W - h.p.y) * k; h.p.z += (Z - h.p.z) * k; e.set(rx, yaw, rz, 'YXZ'); q0.setFromEuler(e); h.q.slerp(q0, k); if (down && !h.down) this.hit[i] = mode === 'climb' ? 1.4 : .6 + sp * .55; h.down = down;
    } this.first = false; return this.h;
  }
}
