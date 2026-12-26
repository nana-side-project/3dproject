// Where the resident is drawn beside where the island has it (docs/proposals/look-acting/DESIGN.md 1.5). The island stops
// just under .6 m short of a stand that is itself up to 1.55 m from the work: hands would never touch it. The WORK POINT is
// where the feet have to be. On the last stretch the drawn body goes along the island's own way a little faster (or slower,
// where the thing would lie under its feet), and stands there as the island stops: one walk, one stop. What a short way
// does not make up is finished by real steps after it. Nothing here is ever written back.
import type { Host, Snap, V3, Work } from './types';
import { clamp, lerp, sm, wrap } from './math';

export const LEAD = 0.2, BACK = 0.35, STOP = 0.59;     // faster by; walked off by (when far out); where move() stops (residents.ts:3250)
export class Stance {
  x = 0; z = 0; head = 0; vx = 0; vz = 0; turn = 0;     // the drawn place, how fast it goes
  ox = 0; oz = 0;                                       // its distance from the island's point
  px = 0; pz = 0;                                       // out of the way of the others (apart.ts), beside that
  atWork = 0; toWork = 0;                               // it stands where the work is; metres left to there
  want: { x: number; z: number; face: number } | null = null;   // the work point
  cap = 0.35;
  private hv = 0; private stopAt: V3 = { x: 0, y: 0, z: 0 }; private tmp: V3 = { x: 0, y: 0, z: 0 }; private key = ''; private from = { x: 0, z: 0 }; private stuck = 0; private ready = false; private lead = 0; private ly = 0;
  constructor(readonly turnRate: number, readonly walkRate: number) {}
  reset(s: Snap) { this.x = s.x + this.px; this.z = s.z + this.pz; this.head = s.head; this.ox = this.oz = this.vx = this.vz = this.turn = this.lead = 0; this.hv = 0; this.want = null; this.key = ''; this.atWork = this.toWork = this.stuck = 0; this.ready = true; }
  /** Whether it can walk there straight (what lies within its own size of where it starts does not count: it stands there). */
  private open(s: Snap, host: Host, x0: number, z0: number, x1: number, z1: number) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(l / 0.09); for (let i = 1; i < n; i++) if (l * i / n > 0.1 && !host.free(s.id, x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
  /** The work point of w, coming from where it is now: found once for a thing, kept while it is worked on. */
  private place(s: Snap, w: Work, host: Host) {
    const key = w.thing + '|' + w.at.x.toFixed(2) + '|' + w.at.z.toFixed(2), stands = s.arrived;
    // (kept — but it stopped elsewhere than was foreseen, or cannot get there from where it is: found again from here. It had stood behind the posts and hammered at the air)
    if (key === this.key && this.want && !(stands && (Math.hypot(this.from.x - s.x, this.from.z - s.z) > 0.15 && this.toWork > 0.06 || this.stuck > 0.6))) return; this.key = key; this.stuck = 0; const cap = this.cap = Math.max(w.cap, w.grips.length ? 0.6 : 0);   // (what is taken hold of may lie .59 m from the stop, plus the stand-off, less the lead: DESIGN.md 1.5)
    let gx = 0, gz = 0; for (const g of w.grips) { gx += g.p.x; gz += g.p.z; } if (w.grips.length) { gx /= w.grips.length; gz /= w.grips.length; } else { gx = w.at.x; gz = w.at.z; }
    const A = s.arrived || s.speed < 0.02 && s.togo < 0.01 ? (this.stopAt.x = s.x, this.stopAt.z = s.z, this.stopAt) : host.ahead(s.id, 1e9, this.stopAt), B = s.arrived ? A : host.ahead(s.id, Math.max(0, s.togo - 0.5), this.tmp); this.from.x = A.x; this.from.z = A.z; const x0 = stands ? s.x + this.ox : A.x, z0 = stands ? s.z + this.oz : A.z;
    // from the grip back along the way it comes by the stand-off; where that is not free, round the thing by the nearest side
    let dx = gx - A.x, dz = gz - A.z; if (Math.hypot(dx, dz) < 0.12) { dx = A.x - B.x; dz = A.z - B.z; if (Math.hypot(dx, dz) < 0.05) { dx = Math.sin(s.head); dz = Math.cos(s.head); } }
    const base = Math.atan2(dx, dz); let best: { x: number; z: number; face: number } | null = null, score = 1e9;
    for (let far = 0; far < 4 && !best; far++) for (let k = 0; k < 13; k++) {   // (nowhere free at that distance, a wall's stones, say: a little further off, not left where the island stopped)
      const w0 = w.stand + 0.08 * far, a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.35, x = gx - Math.sin(a) * w0, z = gz - Math.cos(a) * w0, off = Math.hypot(x - A.x, z - A.z);
      if (!host.free(s.id, x, z)) continue; const c = off + 0.3 * Math.abs(a - base) + (off > cap ? 10 : 0) + (off > 0.12 && !this.open(s, host, x0, z0, x, z) ? 4 : 0); if (c < score) { score = c; best = { x, z, face: a }; }
    }
    if (!best) best = { x: A.x, z: A.z, face: base };
    const off = Math.hypot(best.x - A.x, best.z - A.z);
    // (further than it may be: as near as it may, still facing it; the hands then say whether they reach)
    if (off > cap) { const k = cap / off; best.x = A.x + (best.x - A.x) * k; best.z = A.z + (best.z - A.z) * k; if (!host.free(s.id, best.x, best.z)) { best.x = A.x; best.z = A.z; } best.face = Math.atan2(gx - best.x, gz - best.z); }
    this.want = best;
  }
  step(s: Snap, w: Work | null, host: Host, k = 1) {
    if (!this.ready || s.jump) this.reset(s);
    const dt = Math.max(s.dt, 1e-4), lx = this.x, lz = this.z, lh = this.head, still = s.speed < 0.02;
    if (w && k > 0) this.place(s, w, host); else { this.want = null; this.key = ''; }
    let gx = 0, gz = 0, face = 0, near = 0;             // the offset wanted now
    const W = this.want;
    if (W) {
      if (s.arrived || (still && s.togo < 0.02)) { gx = W.x - s.x; gz = W.z - s.z; }
      else {
        const A = host.ahead(s.id, 1e9, this.stopAt), Dx = W.x - A.x, Dz = W.z - A.z, D = Math.hypot(Dx, Dz), Q = host.ahead(s.id, Math.max(0, s.togo - 0.3), this.tmp), ax = A.x - Q.x, az = A.z - Q.z;
        const lead = clamp(D - s.togo * LEAD, 0, D);     // (what must have been gained by now to be there at the stop)
        if (Dx * ax + Dz * az < 0) { const q = lead / Math.max(D, 1e-6); gx = Dx * q; gz = Dz * q; }      // it lies under its feet: hanging back
        else if (lead <= s.togo) { const P = host.ahead(s.id, lead, this.tmp); gx = P.x - s.x; gz = P.z - s.z; }
        else { const q = (lead - s.togo) / Math.max(D, 1e-6); gx = A.x + Dx * q - s.x; gz = A.z + Dz * q - s.z; }
      }
      const g = Math.hypot(gx, gz); if (g > this.cap) { gx *= this.cap / g; gz *= this.cap / g; }
      near = s.arrived ? 1 : 1 - sm(0.25, 0.8, s.togo); face = wrap(W.face - s.head) * near;
    }
    // (seen anew: it is where it would be by now)
    if (s.jump && W && host.free(s.id, s.x + gx, s.z + gz)) { this.ox = gx; this.oz = gz; this.head = s.head + face; }
    // toward it no faster than a walk's own share; standing, by steps at its own pace, setting off and stopping softly
    const ex = gx - this.ox, ez = gz - this.oz, e = Math.hypot(ex, ez), far = Math.hypot(this.ox, this.oz);
    const waits = still && !s.arrived && s.togo > 0.02;    // (turning before it sets off, a halt on the way: it gains nothing standing)
    const top = waits && far < 0.02 ? 0 : still ? (waits ? 0 : 1) * this.walkRate * clamp(e / 0.12, 0.25, 0.8) : s.speed * (W ? LEAD + 0.02 : far > 0.6 ? BACK : LEAD);
    this.ly += (top - this.ly) * (1 - Math.exp(-dt / 0.08)); const m = Math.min(e, (still ? Math.min(this.ly, top) : top) * dt);
    if (e > 1e-6) {
      const nx = this.ox + ex / e * m, nz = this.oz + ez / e * m;
      // (never into something solid, deep water, another: it stays where it was beside the island, or comes back toward it)
      if (far < 0.02 || host.free(s.id, s.x + nx, s.z + nz) || Math.hypot(nx, nz) < far) { this.ox = nx; this.oz = nz; }
      // (something in the way of where it is to stand: round it, by the side that gives least)
      else if (still && W && [0.6, -0.6, 1.1, -1.1].some((q) => { const c = Math.cos(q), d = Math.sin(q), x = this.ox + (ex * c + ez * d) / e * m, z = this.oz + (ez * c - ex * d) / e * m; if (!host.free(s.id, s.x + x, s.z + z)) return false; this.ox = x; this.oz = z; return true; })) { /* gone */ }
      else { const b = Math.max(0, 1 - dt * 1.5); this.ox *= b; this.oz *= b; }
    }
    this.x = s.x + this.ox + this.px; this.z = s.z + this.oz + this.pz;
    // the way it faces: the island turns in a moment, a body on its feet does not; no faster than its own rate, begun and ended softly
    const err = wrap(s.head + face - this.head), top2 = clamp(err / 0.22, -this.turnRate, this.turnRate); this.hv += (top2 - this.hv) * (1 - Math.exp(-dt / 0.09)); if (Math.abs(this.hv * dt) > Math.abs(err)) this.hv = err / dt; this.head += this.hv * dt;
    this.toWork = W ? Math.hypot(W.x - s.x - this.ox, W.z - s.z - this.oz) : 0; this.stuck = W && s.arrived && this.toWork > 0.08 && Math.hypot(this.x - lx, this.z - lz) < 0.03 * dt ? this.stuck + dt : 0; const at = W && this.toWork < 0.05 && still ? 1 : 0; this.atWork = lerp(this.atWork, at, 1 - Math.exp(-dt / 0.06));
    if (s.jump) { this.vx = this.vz = this.turn = 0; } else { this.vx = (this.x - lx) / dt; this.vz = (this.z - lz) / dt; this.turn = wrap(this.head - lh) / dt; }
  }
}
