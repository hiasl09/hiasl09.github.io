// The solid world: a pile of triangles in a box tree. Rays, moving balls, pushing balls out.
const hyp = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
export const hit = { t: 0, tri: -1, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, soup: null };
const cp = [0, 0, 0], ST = new Int32Array(128);
// nearest point on a triangle to p (Ericson) -> cp
export function near(P, o, px, py, pz) {
  const ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) { cp[0] = ax; cp[1] = ay; cp[2] = az; return; }
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) { cp[0] = bx; cp[1] = by; cp[2] = bz; return; }
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); cp[0] = ax + abx * v; cp[1] = ay + aby * v; cp[2] = az + abz * v; return; }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) { cp[0] = cx; cp[1] = cy; cp[2] = cz; return; }
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); cp[0] = ax + acx * w; cp[1] = ay + acy * w; cp[2] = az + acz * w; return; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); cp[0] = bx + (cx - bx) * w; cp[1] = by + (cy - by) * w; cp[2] = bz + (cz - bz) * w; return; }
  const q = 1 / (va + vb + vc), v = vb * q, w = vc * q; cp[0] = ax + abx * v + acx * w; cp[1] = ay + aby * v + acy * w; cp[2] = az + abz * v + acz * w;
}
export class Soup {
  constructor(P, info) { // P: 9 numbers a triangle
    const n = this.n = P.length / 9; this.info = info; const id = new Uint32Array(n).map((_, i) => i), C = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const p = P[i * 9 + a], q = P[i * 9 + 3 + a], r = P[i * 9 + 6 + a]; lo[i * 3 + a] = Math.min(p, q, r); hi[i * 3 + a] = Math.max(p, q, r); C[i * 3 + a] = (lo[i * 3 + a] + hi[i * 3 + a]) / 2; }
    const B = [], K = []; // boxes, [first, count] or [-right child, 0]
    const build = (s, e) => {
      const me = K.length / 2, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = s; k < e; k++) { const i = id[k] * 3; for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], lo[i + a]); b[a + 3] = Math.max(b[a + 3], hi[i + a]); c[a] = Math.min(c[a], C[i + a]); c[a + 3] = Math.max(c[a + 3], C[i + a]); } }
      B.push(...b); K.push(s, e - s); if (e - s <= 4) return; let ax = 0; for (let a = 1; a < 3; a++) if (c[a + 3] - c[a] > c[ax + 3] - c[ax]) ax = a;
      if (c[ax + 3] - c[ax] < 1e-6) { if (e - s > 40) { const m = (s + e) >> 1; K[me * 2 + 1] = 0; build(s, m); K[me * 2] = K.length / 2; build(m, e); } return; }
      const m = (s + e) >> 1, sub = Array.from(id.subarray(s, e)).sort((p, q) => C[p * 3 + ax] - C[q * 3 + ax]); id.set(sub, s); K[me * 2 + 1] = 0; build(s, m); K[me * 2] = K.length / 2; build(m, e);
    }; if (n) build(0, n); this.B = new Float32Array(B); this.K = new Int32Array(K); this.id = id; this.on = true;
    const Q = this.P = new Float32Array(n * 9); for (let k = 0; k < n; k++) Q.set(P.subarray(id[k] * 9, id[k] * 9 + 9), k * 9); // triangles in tree order
    const N = this.N = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const o = k * 9, ux = Q[o + 3] - Q[o], uy = Q[o + 4] - Q[o + 1], uz = Q[o + 5] - Q[o + 2], vx = Q[o + 6] - Q[o], vy = Q[o + 7] - Q[o + 1], vz = Q[o + 8] - Q[o + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = hyp(x, y, z) || 1; N[k * 3] = x / l; N[k * 3 + 1] = y / l; N[k * 3 + 2] = z / l; }
  }
  ray(ox, oy, oz, dx, dy, dz, max) { // d has length 1. Sets hit when something is nearer than max
    if (!this.on || !this.n) return false; const { B, K, P } = this, ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, best = max, tri = -1; ST[sp++] = 0;
    while (sp) {
      const i = ST[--sp], o = i * 6; let a = (B[o] - ox) * ix, b = (B[o + 3] - ox) * ix, lo = Math.min(a, b), hi = Math.max(a, b); a = (B[o + 1] - oy) * iy; b = (B[o + 4] - oy) * iy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); a = (B[o + 2] - oz) * iz; b = (B[o + 5] - oz) * iz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
      if (hi < 0 || lo > hi + 1e-5 || lo > best) continue; const c = K[i * 2 + 1]; if (!c) { ST[sp++] = K[i * 2]; ST[sp++] = i + 1; continue; }
      for (let k = K[i * 2], e = k + c; k < e; k++) {
        const q = k * 9, ax = P[q], ay = P[q + 1], az = P[q + 2], ux = P[q + 3] - ax, uy = P[q + 4] - ay, uz = P[q + 5] - az, vx = P[q + 6] - ax, vy = P[q + 7] - ay, vz = P[q + 8] - az, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (Math.abs(det) < 1e-12) continue;
        const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < -1e-6 || u > 1.000001) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = f * (dx * qx + dy * qy + dz * qz); if (v < -1e-6 || u + v > 1.000001) continue; const t = f * (vx * qx + vy * qy + vz * qz); if (t >= 0 && t < best) { best = t; tri = k; }
      }
    }
    if (tri < 0) return false; const s = this.N[tri * 3] * dx + this.N[tri * 3 + 1] * dy + this.N[tri * 3 + 2] * dz > 0 ? -1 : 1; hit.t = best; hit.tri = tri; hit.x = ox + dx * best; hit.y = oy + dy * best; hit.z = oz + dz * best; hit.nx = this.N[tri * 3] * s; hit.ny = this.N[tri * 3 + 1] * s; hit.nz = this.N[tri * 3 + 2] * s; hit.soup = this; return true;
  }
  sweep(ox, oy, oz, dx, dy, dz, len, r) { // a ball rolls along d (length 1). Things it already touches at the start don't count
    if (!this.on || !this.n) return false; const { B, K, P, N } = this, ex = ox + dx * len, ey = oy + dy * len, ez = oz + dz * len, x0 = Math.min(ox, ex) - r, x1 = Math.max(ox, ex) + r, y0 = Math.min(oy, ey) - r, y1 = Math.max(oy, ey) + r, z0 = Math.min(oz, ez) - r, z1 = Math.max(oz, ez) + r; let sp = 0, best = len, got = false; ST[sp++] = 0;
    while (sp) {
      const i = ST[--sp], o = i * 6; if (B[o] > x1 || B[o + 3] < x0 || B[o + 1] > y1 || B[o + 4] < y0 || B[o + 2] > z1 || B[o + 5] < z0) continue; const c = K[i * 2 + 1]; if (!c) { ST[sp++] = K[i * 2]; ST[sp++] = i + 1; continue; }
      for (let k = K[i * 2], e = k + c; k < e; k++) {
        const q = k * 9; near(P, q, ox, oy, oz); let wx = ox - cp[0], wy = oy - cp[1], wz = oz - cp[2], d0 = hyp(wx, wy, wz); if (d0 < r) continue; if (d0 > best + r) continue;
        let nx = N[k * 3], ny = N[k * 3 + 1], nz = N[k * 3 + 2], s = (ox - P[q]) * nx + (oy - P[q + 1]) * ny + (oz - P[q + 2]) * nz; if (s < 0) { nx = -nx; ny = -ny; nz = -nz; s = -s; } const dn = dx * nx + dy * ny + dz * nz; let done = false;
        if (dn < -1e-7 && s >= r) { const t = (s - r) / -dn; if (t > best) continue; const cx = ox + dx * t, cy = oy + dy * t, cz = oz + dz * t; near(P, q, cx, cy, cz); const m = hyp(cx - cp[0], cy - cp[1], cz - cp[2]); if (m <= r + 1e-5) { best = t; got = true; hit.t = t; hit.tri = k; hit.x = cp[0]; hit.y = cp[1]; hit.z = cp[2]; hit.nx = nx; hit.ny = ny; hit.nz = nz; hit.soup = this; done = true; } }
        if (done) continue;
        for (let j = 0; j < 3; j++) { // edges and corners
          const a = q + j * 3, b = q + ((j + 1) % 3) * 3, ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, L2 = ux * ux + uy * uy + uz * uz; if (L2 < 1e-12) continue; const mx = ox - ax, my = oy - ay, mz = oz - az, du = dx * ux + dy * uy + dz * uz, mu = mx * ux + my * uy + mz * uz, A = L2 - du * du, Bq = L2 * (mx * dx + my * dy + mz * dz) - mu * du, Cq = L2 * (mx * mx + my * my + mz * mz - r * r) - mu * mu; let t = -1, w = 0;
          if (A > 1e-9) { const D = Bq * Bq - A * Cq; if (D >= 0) { const T = (-Bq - Math.sqrt(D)) / A; w = (mu + T * du) / L2; if (T >= 0 && w >= 0 && w <= 1) t = T; } }
          if (t < 0) for (let g = 0; g < 2; g++) { const vx = ox - ax - ux * g, vy = oy - ay - uy * g, vz = oz - az - uz * g, bb = vx * dx + vy * dy + vz * dz, cc = vx * vx + vy * vy + vz * vz - r * r, D = bb * bb - cc; if (D < 0) continue; const T = -bb - Math.sqrt(D); if (T >= 0 && (t < 0 || T < t)) { t = T; w = g; } }
          if (t >= 0 && t < best) { best = t; got = true; const hx = ax + ux * w, hy = ay + uy * w, hz = az + uz * w; hit.t = t; hit.tri = k; hit.x = hx; hit.y = hy; hit.z = hz; hit.nx = (ox + dx * t - hx) / r; hit.ny = (oy + dy * t - hy) / r; hit.nz = (oz + dz * t - hz) / r; hit.soup = this; }
        }
      }
    } return got;
  }
  touch(x, y, z, r, f) { // f(nx, ny, nz, depth, triangle) for everything the ball touches
    if (!this.on || !this.n) return; const { B, K, P } = this; let sp = 0; ST[sp++] = 0;
    while (sp) {
      const i = ST[--sp], o = i * 6; if (B[o] > x + r || B[o + 3] < x - r || B[o + 1] > y + r || B[o + 4] < y - r || B[o + 2] > z + r || B[o + 5] < z - r) continue; const c = K[i * 2 + 1]; if (!c) { ST[sp++] = K[i * 2]; ST[sp++] = i + 1; continue; }
      for (let k = K[i * 2], e = k + c; k < e; k++) { near(P, k * 9, x, y, z); const wx = x - cp[0], wy = y - cp[1], wz = z - cp[2], d = hyp(wx, wy, wz); if (d < r && d > 1e-6) f(wx / d, wy / d, wz / d, r - d, k, this); }
    }
  }
}
// several soups act as one (the map, plus doors that can be switched off)
export class Solid {
  constructor() { this.L = []; }
  add(s) { this.L.push(s); return s; }
  ray(ox, oy, oz, dx, dy, dz, max) { let g = false; for (const s of this.L) if (s.ray(ox, oy, oz, dx, dy, dz, max)) { max = hit.t; g = true; } return g; }
  cast(ox, oy, oz, vx, vy, vz, max) { const l = hyp(vx, vy, vz); return l < 1e-9 ? false : this.ray(ox, oy, oz, vx / l, vy / l, vz / l, max ?? l); }
  sweep(ox, oy, oz, vx, vy, vz, len, r) { const l = hyp(vx, vy, vz); if (l < 1e-9) return false; len ??= l; let g = false; for (const s of this.L) if (s.sweep(ox, oy, oz, vx / l, vy / l, vz / l, len, r)) { len = hit.t; g = true; } return g; }
  touch(x, y, z, r, f) { for (const s of this.L) s.touch(x, y, z, r, f); }
  see(ax, ay, az, bx, by, bz) { const x = bx - ax, y = by - ay, z = bz - az, l = hyp(x, y, z); return l < 1e-4 || !this.ray(ax, ay, az, x / l, y / l, z / l, l - 1e-3); }
}
export function boxSoup(c, d, info = 1) { const [x, y, z] = c, [a, b, e] = d.map(v => v / 2), v = [[-a, -b, -e], [a, -b, -e], [a, b, -e], [-a, b, -e], [-a, -b, e], [a, -b, e], [a, b, e], [-a, b, e]], f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5]], P = []; for (const t of f) for (const i of t) P.push(v[i][0] + x, v[i][1] + y, v[i][2] + z); return new Soup(new Float32Array(P), new Uint8Array(12).fill(info)); }
