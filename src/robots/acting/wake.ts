// Where a body breaks the water: small rings that widen and fade, and a few drops. One mesh for a resident, one draw while
// any ring is alive, none otherwise; made once (inside quietly) and never by chance: what it needs of chance comes from hk().
import * as THREE from 'three';
import type { Host, Snap, V3 } from './types';
import type { Body } from './rig';
import type { Bits } from './props';
import { clamp, hk, lerp, sm } from './math';

const N = 10, K = 28, WHITE = 0xdfeef0, _p = new THREE.Vector3();
/** Which points of a body are watched as they go through the surface, and how big a ring each makes (m). */
const PLACES: Partial<Record<Snap['id'], readonly (readonly [string, number])[]>> = { rakko: [['at_look', 0.075], ['at_hug', 0.10], ['JHip', 0.12], ['at_sole_hl', 0.05], ['at_sole_hr', 0.05]], kame: [['at_look', 0.07], ['at_sole_fl', 0.09], ['at_sole_fr', 0.09]] };

/** For the film page: its light is stronger, its waves stand a little over the water's level. */
export const wakeLook = { light: 1, lift: 0.004 };

export class Wake {
  readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private col: THREE.BufferAttribute; private mat: THREE.MeshBasicMaterial;
  private x = new Float32Array(N); private y = new Float32Array(N); private z = new Float32Array(N); private r = new Float32Array(N); private t = new Float32Array(N).fill(9); private life = new Float32Array(N).fill(1); private a = new Float32Array(N); private seed = new Float32Array(N);
  private next = 0; private n = 0; private was: number[] = []; private last: number[] = []; private calm = 0; private roll = NaN; private eye = 0; private sun: V3 = { x: 0, y: 1, z: 0 };
  constructor(readonly body: Body, readonly host: Host, readonly bits: Bits) {
    const g = new THREE.BufferGeometry(), idx: number[] = []; this.pos = new THREE.BufferAttribute(new Float32Array(N * K * 3 * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(N * K * 3 * 4), 4); g.setAttribute('position', this.pos); g.setAttribute('color', this.col);
    for (let i = 0; i < N; i++) for (let l = 0; l < 2; l++) for (let k = 0; k < K; k++) { const a = (i * 3 + l) * K + k, b = (i * 3 + l) * K + (k + 1) % K; idx.push(a, b, a + K, b, b + K, a + K); }
    g.setIndex(idx); this.mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.userData.flat = true; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
  }
  ring(x: number, y: number, z: number, r: number, a: number, life = 1.5) { const i = this.next; this.next = (i + 1) % N; this.x[i] = x; this.y[i] = y; this.z[i] = z; this.r[i] = r; this.a[i] = a; this.life[i] = life; this.t[i] = 0; this.seed[i] = ++this.n; }
  /** After the body is posed. */
  step(s: Snap, dt: number) {
    const list = PLACES[s.id]; if (!list) return;
    if (s.jump) { this.was.length = 0; this.t.fill(9); }
    if (s.wet && s.depth > 0.1) {
      const top = s.y + Math.max(0, s.depth - 0.18) * s.under;
      list.forEach(([n, r], i) => {
        const o = this.body.node(n); if (!o) return; o.getWorldPosition(_p); const h = _p.y - top, w = this.was[i], since = (this.last[i] ?? 9) + dt; this.last[i] = since;
        if (w !== undefined && (w > 0) !== (h > 0) && since > 0.45) {
          const v = Math.abs(h - w) / Math.max(dt, 1e-3); if (v > 0.06) { this.last[i] = 0; this.calm = 0; this.ring(_p.x, top, _p.z, r, clamp(0.25 + v * 0.5, 0, 0.6), 1.3 + clamp(v) * 0.6);
            if (v > 0.22) this.bits.fly(Math.min(6, 2 + Math.round(v * 5)), { x: _p.x, y: top + 0.01, z: _p.z }, { x: 0, y: 0.45 + 0.7 * clamp(v), z: 0 }, { x: 0.009, y: 0.009, z: 0.009 }, WHITE, top, ++this.n, 0.55, true); }
        }
        this.was[i] = h;
      });
      // rolling over it stirs the water along both its sides; lying or swimming, a faint ring now and then
      const J = this.body.node('JHip'), C = this.body.node('JChest'), E = this.body.node('at_look'); if (J && C && E && s.under < 0.6) {
        const up = J.matrixWorld.elements, a = Math.atan2(up[4], up[5]), turn = Number.isNaN(this.roll) ? 0 : Math.abs(Math.atan2(Math.sin(a - this.roll), Math.cos(a - this.roll))) / Math.max(dt, 1e-3); this.roll = a;
        E.getWorldPosition(_p); const e = _p.y - top, ey = Math.abs(e - this.eye) / Math.max(dt, 1e-3); this.eye = e; const stir = Math.max(sm(0.5, 2, turn), Math.abs(e) < 0.5 ? sm(0.05, 0.3, ey) : 0); this.calm += dt * (1 + 4 * stir + 2.5 * sm(0.1, 0.5, s.speed));
        if (this.calm > 1.9) { const q = ++this.n % 2, o = q ? C : J; o.getWorldPosition(_p); if (_p.y < top - 0.22) E.getWorldPosition(_p); if (_p.y > top - 0.1 || turn > 0.5) { this.calm = 0; this.ring(_p.x, top, _p.z, 0.11, lerp(0.2, 0.45, stir), 2); } }
      }
    } else { this.was.length = 0; this.roll = NaN; }
    let any = false; for (let i = 0; i < N; i++) if ((this.t[i] += dt) < this.life[i]) any = true;
    this.mesh.visible = any; if (!any) return;
    const day = clamp(0.12 + 1.6 * this.host.sun(this.sun).y) * wakeLook.light; this.mat.color.setRGB(0.92 * day, 0.97 * day, 1.0 * day); const P = this.pos.array as Float32Array, A = this.col.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const u = this.t[i] / this.life[i], on = u < 1, e = 1 - (1 - Math.min(1, u)) ** 2, R = this.r[i] * (0.8 + 2.0 * e), w = 0.03 + 0.03 * e, al = on ? 0.7 * this.a[i] * sm(0, 0.22, u) * (1 - u) ** 1.4 : 0;
      for (let k = 0; k < K; k++) {
        const g = k / K * 6.2832, sd = this.seed[i], rr = R * (1 + 0.05 * Math.sin(2 * g + sd) + 0.03 * Math.sin(5 * g + 2 * sd)), c = Math.cos(g), q = Math.sin(g), part = 0.12 + 0.88 * clamp(0.1 + 0.9 * (0.5 + 0.7 * Math.sin(3 * g + sd * 1.7) + 0.4 * hk(sd, k)));
        for (let l = 0; l < 3; l++) { const j = (i * 3 + l) * K + k, d = rr + (l - 1) * w; P[j * 3] = this.x[i] + c * d; P[j * 3 + 1] = this.y[i] + wakeLook.lift; P[j * 3 + 2] = this.z[i] + q * d; A[j * 4] = A[j * 4 + 1] = A[j * 4 + 2] = 1; A[j * 4 + 3] = l === 1 ? al * part : 0; }
      }
    }
    this.pos.needsUpdate = true; this.col.needsUpdate = true;
  }
}
