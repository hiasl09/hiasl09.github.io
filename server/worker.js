// Room server for Last Ape. Runs on Cloudflare (free plan is enough to start).
// /room/NAME  a room where everything goes through this server, so players never see each other's internet address
// /sig/TOPIC  a notice board where headsets find each other for rooms with a code (the notes are encrypted, this server can't read them)
import { DurableObject } from 'cloudflare:workers';
const MAX = { room: 12, sig: 60 }, enc = new TextEncoder();

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = u.pathname.match(/^\/(room|sig)\/([A-Za-z0-9-]{1,40})$/);
    if (!m) return new Response('Last Ape room server', { headers: { 'content-type': 'text/plain', 'access-control-allow-origin': '*' } });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
    const from = req.headers.get('Origin') || '', ok = (env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (ok.length && !ok.includes(from)) return new Response('Not from here', { status: 403 });
    const v = (u.searchParams.get('v') || '0').replace(/[^0-9]/g, '').slice(0, 4);
    return env.ROOMS.get(env.ROOMS.idFromName(`${m[1]}/${v}/${m[2]}`)).fetch(req);
  }
};

export class Rooms extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.P = new Map(); for (const ws of ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a) this.P.set(a.n, { ws, ...a, left: 80, at: Date.now() }); } this.next = Math.max(0, ...this.P.keys()) + 1; }
  async fetch(req) {
    const kind = new URL(req.url).pathname.split('/')[1], { 0: a, 1: b } = new WebSocketPair(); this.ctx.acceptWebSocket(b);
    if (this.P.size >= MAX[kind]) { b.serializeAttachment(null); b.send(JSON.stringify({ t: 'full' })); b.close(4001, 'full'); return new Response(null, { status: 101, webSocket: a }); }
    const n = this.next++, o = { ws: b, n, kind, left: 80, at: Date.now() }; b.serializeAttachment({ n, kind }); this.P.set(n, o);
    if (kind === 'room') { const h = this.host(); this.say(o, { t: 'you', n, host: h.n }); if (h !== o) this.say(h, { t: 'in', n }); }
    return new Response(null, { status: 101, webSocket: a });
  }
  host() { return this.P.get(Math.min(...this.P.keys())); } // whoever is here longest
  who(ws) { for (const o of this.P.values()) if (o.ws === ws) return o; const a = ws.deserializeAttachment(); return a ? this.P.get(a.n) : null; }
  say(o, m) { try { o.ws.send(typeof m === 'string' || m instanceof ArrayBuffer || ArrayBuffer.isView(m) ? m : JSON.stringify(m)); } catch { } }
  webSocketMessage(ws, d) {
    const o = this.who(ws); if (!o) return; const now = Date.now(), size = typeof d === 'string' ? d.length : d.byteLength; o.left = Math.min(80, o.left + (now - o.at) * .045); o.at = now; if (size > 24000 || (o.left -= 1) < 0) { if (o.left < -40 || size > 24000) { ws.close(4002, 'too much'); this.gone(o); } return; } // about 45 messages a second are fine
    if (o.kind === 'sig') { for (const q of this.P.values()) if (q !== o) this.say(q, d); return; }
    let h = this.host(); if (o !== h && now - h.at > 7000) { h.ws.close(4003, 'asleep'); this.gone(h); h = this.host(); } if (o === h && now - (this.swept || 0) > 5000) { this.swept = now; for (const q of [...this.P.values()]) if (q !== o && now - q.at > 30000) { q.ws.close(4003, 'asleep'); this.gone(q); } } // a headset on the table does not hold up the others
    if (typeof d === 'string') { let m; try { m = JSON.parse(d); } catch { return; } if (o === h) { const s = JSON.stringify({ f: o.n, m: m.m }); if (m.to) { const q = this.P.get(m.to); if (q && q !== o) this.say(q, s); } else for (const q of this.P.values()) if (q !== o) this.say(q, s); } else this.say(h, { f: o.n, m: m.m }); return; }
    const b = new Uint8Array(d.byteLength + 4); new DataView(b.buffer).setUint32(0, o.n, true); b.set(new Uint8Array(d), 4); if (o === h) { for (const q of this.P.values()) if (q !== o) this.say(q, b); } else this.say(h, b);
  }
  gone(o) { if (this.P.get(o.n) !== o) return; const was = this.host(); this.P.delete(o.n); if (o.kind !== 'room' || !this.P.size) return; const h = this.host(); if (was === o) for (const q of this.P.values()) this.say(q, { t: 'host', host: h.n }); else this.say(h, { t: 'out', n: o.n }); }
  webSocketClose(ws) { const o = this.who(ws); if (o) this.gone(o); try { ws.close(); } catch { } }
  webSocketError(ws) { const o = this.who(ws); if (o) this.gone(o); }
}
