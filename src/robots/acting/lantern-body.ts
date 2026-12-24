// Lantern's joints from its channels: the cradle, the box, four legs of two bones with a turning thigh, the petals and the tray.
// Plain sums, no three.js: used by the actor (lantern.ts), by its tests and by the workshop's pictures. All places in the frame of the root
// (x to its left, y up from the ground, z ahead), metres and radians. Joint angles are written as they stand, not as differences from rest.
export type Q4 = [number, number, number, number];
export interface NodeLike { position: { set(x: number, y: number, z: number): unknown }; quaternion: { set(x: number, y: number, z: number, w: number): unknown }; visible?: boolean }
export const A = 0.25, B = 0.395, ANKLE = 0.042, HIP = 0.48, HIPX = 0.215;
/** How far out from (.2, .2) a foot stands, along the diagonal. */
export const OUT = 0.22 * Math.sin(1.15) + 0.4 * Math.sin(0.2), STAND = 0.2 + OUT * Math.SQRT1_2;
export const LEGS = ['FL', 'FR', 'HL', 'HR'] as const, SX = [1, -1, 1, -1], SZ = [1, 1, -1, -1];
/** Channel names, in order. Feet: the middle of the ankle; ft*: the slope under the sole; pole: 0 knee up and out, 1 knee out to the side. */
export const CH = ['bx', 'by', 'bz', 'brx', 'bry', 'brz', 'tx', 'ty', 'tz', 'dx', 'dy', 'ring', 'up', 'low', 'disc', 'handle', 'tray', 'trx', 'trz', 'lamp',
  ...LEGS.flatMap((l) => ['x', 'y', 'z', 'rx', 'rz', 'pole'].map((k) => k + l)), 'openFL', 'openFR', 'yawFL', 'yawFR', 'chart'] as const;
export const at: Record<string, number> = Object.fromEntries(CH.map((n, i) => [n, i]));
/** Standing still: every channel at rest. */
export function rest(c: Float32Array) {
  c.fill(0); c[at.ring] = 0.8; c[at.up] = c[at.low] = 1; c[at.disc] = 0;
  for (let i = 0; i < 4; i++) { c[at['x' + LEGS[i]]] = SX[i] * STAND; c[at['y' + LEGS[i]]] = ANKLE; c[at['z' + LEGS[i]]] = SZ[i] * STAND; }
  return c;
}
const mul = (a: Q4, b: Q4, o: Q4) => { const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const rx = (a: number, o: Q4) => { o[0] = Math.sin(a / 2); o[1] = o[2] = 0; o[3] = Math.cos(a / 2); return o; }, ry = (a: number, o: Q4) => { o[1] = Math.sin(a / 2); o[0] = o[2] = 0; o[3] = Math.cos(a / 2); return o; };
/** turned about x, then z, then y */
const yzx = (x: number, y: number, z: number, o: Q4) => { const a = Math.cos(x / 2), b = Math.sin(x / 2), c = Math.cos(y / 2), d = Math.sin(y / 2), e = Math.cos(z / 2), f = Math.sin(z / 2); o[0] = c * e * b + d * f * a; o[1] = d * e * a + c * f * b; o[2] = c * f * a - d * e * b; o[3] = c * e * a - d * f * b; return o; };
/** the vector turned back by q */
const back = (q: Q4, x: number, y: number, z: number, o: number[]) => { const ix = -q[0], iy = -q[1], iz = -q[2], w = q[3], a = 2 * (iy * z - iz * y), b = 2 * (iz * x - ix * z), c = 2 * (ix * y - iy * x); o[0] = x + w * a + iy * c - iz * b; o[1] = y + w * b + iz * a - ix * c; o[2] = z + w * c + ix * b - iy * a; return o; };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const q: Q4 = [0, 0, 0, 1], qb: Q4 = [0, 0, 0, 1], qa: Q4 = [0, 0, 0, 1], qc: Q4 = [0, 0, 0, 1], qd: Q4 = [0, 0, 0, 1], v = [0, 0, 0], f = [0, 0, 0];
/** The box may lean this far on its seat, any way (less when it is turned: art/objects/lantern/clear.py); for more the cradle leans too. */
export const LEAN = 0.3;
export interface Report { short: number; yaw: number; pitch: number; turn: number; knee: number }
/** last solution of each leg: how far the foot fell short (m), and its angles */
export const legs: Report[] = LEGS.map(() => ({ short: 0, yaw: 0, pitch: 0, turn: 0, knee: 0 }));
type Nodes = Readonly<Record<string, NodeLike>>;
/** The box on its seat: tipped forward x, turned y, over to its right z; held to what the seat allows. */
export function box(n: Nodes, x: number, y: number, z: number) { y = clamp(y, -0.5, 0.5); const l = Math.hypot(x, z), most = LEAN - 0.3 * Math.max(0, Math.abs(y) - 0.1); if (l > most) { x *= most / l; z *= most / l; } yzx(x, y, z, q); n.JTop.quaternion.set(...q); }
export function dotAt(n: Nodes, x: number, y: number) { n.JDot.position.set(clamp(x, -0.06, 0.06), 0.11 + clamp(y, -0.06, 0.06), 0.216); }
/** The tray, in 0 .. 1 out: the front leaf leads, the others follow and come up level with it at the end of their way. */
export function trayAt(n: Nodes, out: number, tipX: number, tipZ: number) {
  const t = clamp(out, 0, 1), s = (a: number, b: number) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, free = s(0.9, 1);
  if (n.JLeafA) { n.JLeafA.position.set(0, -0.058, -0.0555 + 0.3 * s(0, 0.9)); n.JLeafB.position.set(0, -0.0648 + 0.0068 * s(0.88, 1), -0.0555 + Math.max(0, 0.3 * s(0, 0.9) - 0.107)); n.JLeafC.position.set(0, -0.0716 + 0.0136 * s(0.88, 1), -0.0555 + Math.max(0, 0.3 * s(0, 0.9) - 0.214)); }
  n.JTray.quaternion.set(...yzx(clamp(tipX, -0.12, 0.12) * free, 0, clamp(tipZ, -0.1, 0.1) * free, q));
}
/** The three petals of a fore foot: 0 shut to a flat sole, 1 wide open. */
export function petals(n: Nodes, l: string, open: number) { if (!n['JToeA' + l]) return; rx(-clamp(open, -0.45, 1) * 1.2, qa); for (let j = 0; j < 3; j++) { ry(j === 0 ? 0 : j === 1 ? 2.0943951 : -2.0943951, qc); n['JToe' + 'ABC'[j] + l].quaternion.set(...mul(qc, qa, q)); } }
/** Channels to joints. n: joints by name. */
export function apply(c: Float32Array, n: Readonly<Record<string, NodeLike>>) {
  const by = HIP + c[at.by];
  yzx(c[at.brx], c[at.bry], c[at.brz], qb); n.JBody.position.set(c[at.bx], by, c[at.bz]); n.JBody.quaternion.set(...qb);
  box(n, c[at.tx], c[at.ty], c[at.tz]); dotAt(n, c[at.dx], c[at.dy]); n.JHandleBack.quaternion.set(...rx(c[at.handle], q)); trayAt(n, c[at.tray], c[at.trx], c[at.trz]);
  for (let i = 0; i < 4; i++) {
    const l = LEGS[i], k = at['x' + l], sx = SX[i], sz = SZ[i];
    back(qb, c[k] - c[at.bx], c[k + 1] - by, c[k + 2] - c[at.bz], f);
    // the sole lies as the ground does (or as the hand is held), whatever the leg above it does
    yzx(c[k + 3], Math.atan2(sx, sz) + (i < 2 ? c[at['yaw' + l]] : 0), c[k + 4], qw); qu[0] = -qb[0]; qu[1] = -qb[1]; qu[2] = -qb[2]; qu[3] = qb[3]; mul(qu, qw, qs);
    leg(n, i, f[0], f[1], f[2], c[k + 5], qs);
    if (i < 2) petals(n, l, c[at['open' + l]]);
  }
}
const qw: Q4 = [0, 0, 0, 1], qu: Q4 = [0, 0, 0, 1], qs: Q4 = [0, 0, 0, 1];
/** One leg (0 fl, 1 fr, 2 hl, 3 hr) with its ankle at (fx, fy, fz) and its foot turned by `sole`, both in the frame of the cradle (JBody).
 *  pole 0: the knee up and out, as it stands; 1: out to the side, clear of the face (a fore foot at work). Returns how far it falls short (m). */
export function leg(n: Nodes, i: number, fx: number, fy: number, fz: number, pole: number, sole: Readonly<Q4>): number {
  const l = LEGS[i], sx = SX[i], sz = SZ[i], R = legs[i]; let dx = fx - sx * HIPX, dy = fy, dz = fz - sz * HIPX;
  // the leg never quite straight: the last few percent of its reach are eased
  const want = Math.hypot(dx, dy, dz) || 1e-6, full = A + B, soft = 0.03 * full, h = full - soft; let d = want > h ? h + soft * (1 - Math.exp(-(want - h) / soft)) : want; d = clamp(d, B - A + 2e-3, full - 1e-4); R.short = Math.max(0, want - d);
  dx /= want; dy /= want; dz /= want;
  const x = (A * A - B * B + d * d) / (2 * d), r = Math.sqrt(Math.max(0, A * A - x * x));
  // (the higher it reaches, the higher the knee: the shin comes down on what it holds)
  let px = sx * (0.42 + 0.9 * pole), py = 0.6 - 0.25 * pole + 1.5 * pole * clamp((dy * want + 0.16) / 0.3, 0, 1), pz = sz * 0.42 * (1 - 0.7 * pole); const e = px * dx + py * dy + pz * dz; px -= e * dx; py -= e * dy; pz -= e * dz; const m = Math.hypot(px, py, pz) || 1;
  const kx = (dx * x + px / m * r) / A, ky = (dy * x + py / m * r) / A, kz = (dz * x + pz / m * r) / A;   // the thigh's direction
  let yaw = Math.atan2(kx, kz), pitch = -Math.acos(clamp(-ky, -1, 1));
  if (kx * sx + kz * sz * 0.6 < 0 && Math.hypot(kx, kz) < 0.34) { yaw = Math.atan2(-kx, -kz); pitch = -pitch; }
  mul(ry(yaw, qa), rx(pitch, qc), qd); back(qd, dx * d - kx * A, dy * d - ky * A, dz * d - kz * A, v);
  const knee = Math.acos(clamp(-v[1] / B, -1, 1)), turn = knee < 1e-3 ? 0 : Math.atan2(-v[0], -v[2]);
  R.yaw = yaw; R.pitch = pitch; R.turn = turn; R.knee = knee;
  n['JHip' + l].quaternion.set(...ry(yaw, q)); n['JThigh' + l].quaternion.set(...rx(pitch, q)); n['JTurn' + l].quaternion.set(...ry(turn, q)); n['JShin' + l].quaternion.set(...rx(knee, q));
  mul(qd, ry(turn, qa), qc); mul(qc, rx(knee, qa), qd); qa[0] = -qd[0]; qa[1] = -qd[1]; qa[2] = -qd[2]; qa[3] = qd[3]; n['JFoot' + l].quaternion.set(...mul(qa, sole as Q4, q)); return R.short;
}
