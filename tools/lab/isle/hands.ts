// LAB: one person at the isle with no island round it: flat sand, lines for pieces, the true keys, fingers, panel and hands (tools/lab/isle/hands.cjs).
import { makeWorld, hold, opening, STAND_IN, STEPS } from '../../../src/isle';
import { BODIES, type Who } from '../../../src/actors/bodies';
import { makeAsker } from '../../../src/play/asker';
import { isleSave } from '../../../src/play/own-save';
import { wayOf } from '../../../src/actors/hand';
import type { Land, Sky, V3 } from '../../../src/isle/types';

const q = new URLSearchParams(location.search), land: Land = { h: (x) => 1 + x * 0.04, soft: () => 1, water: (x) => Math.max(0, -1 - x * 0.04), blocks: () => null }, who = (q.get('body') ?? 'newcomer') as Who;
const kept = isleSave.read(), world = makeWorld(land, hold, kept ?? { seed: +(q.get('seed') ?? 1), opening: opening(land, 0, 0, +(q.get('seed') ?? 1)) }), door = world.enter('guest', BODIES[who], [0, 0, 0]);
const c = document.getElementById('scene') as HTMLCanvasElement, g = c.getContext('2d')!; c.width = innerWidth; c.height = innerHeight; const F = 1.2 * innerHeight / 2;
const cam = { p: [0, 3, -3] as V3, f: [0, 0, 1] as V3, r: [-1, 0, 0] as V3, u: [0, 1, 0] as V3 };
const ray = (x: number, y: number) => { const a = x * innerWidth / 2 / F, b = y * innerHeight / 2 / F; return { eye: cam.p, way: [cam.f[0] + cam.r[0] * a + cam.u[0] * b, cam.f[1] + cam.r[1] * a + cam.u[1] * b, cam.f[2] + cam.r[2] * a + cam.u[2] * b] as V3 }; };
const project = (p: V3) => { const d = [p[0] - cam.p[0], p[1] - cam.p[1], p[2] - cam.p[2]], k = (v: V3) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], z = k(cam.f); return z < 0.05 ? null : { x: innerWidth / 2 + k(cam.r) / z * F, y: innerHeight / 2 - k(cam.u) / z * F, front: true }; };
let air: Sky = { rainMmH: 0, windMs: 0, gustMs: 0, from: 0, sun: [0, 1, 0] };
const me = makeAsker({ canvas: c, door, world, who, ray, project, sky: (k) => { air = { ...air, gustMs: k === 'storm' ? 26 : k === 'blow' ? 14 : k ? 6 : 0, windMs: k ? 6 : 0, rainMmH: k ? 5 : 0 }; } }); me.look(0, -0.5); me.enter();
function camera() { const b = world.isle.bodies.guest.p, y = me.yaw, p = me.pitch; cam.f = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)]; cam.r = [-Math.cos(y), 0, Math.sin(y)]; cam.u = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)]; cam.p = [b[0] - cam.f[0] * 3, b[1] + 1.1 - cam.f[1] * 3, b[2] - cam.f[2] * 3]; }
const line = (a: V3, b: V3, w: number, s: string) => { const p = project(a), r = project(b); if (!p || !r) return; g.strokeStyle = s; g.lineWidth = Math.max(1, w); g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(r.x, r.y); g.stroke(); };
function draw() {
  g.fillStyle = '#9fc4cc'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#cdbb95'; const hy = innerHeight / 2 + Math.tan(me.pitch) * F; g.fillRect(0, hy, c.width, c.height);
  for (let i = -8; i <= 8; i++) { line([i, land.h(i, 0), -8], [i, land.h(i, 0), 8], 1, '#b5a27c'); for (let x = -8; x < 8; x += 2) line([x, land.h(x, 0), i], [x + 2, land.h(x + 2, 0), i], 1, '#b5a27c'); }
  const S = me.show, d = (p: V3) => Math.hypot(p[0] - cam.p[0], p[1] - cam.p[1], p[2] - cam.p[2]);
  for (const h of Object.values(world.isle.holes)) line([h.p[0] - h.r, h.p[1], h.p[2]], [h.p[0] + h.r, h.p[1], h.p[2]], 8, '#6d5b3d');
  for (const x of Object.values(world.isle.pieces)) { const o = S.offer?.id === x.id && S.offer, pose = o ? o.pose : x.at.pose, u = wayOf(pose.q), l = Math.max(x.shape === 'cord' ? 0.15 : x.len, 0.1) / 2, a: V3 = [pose.p[0] - u[0] * l, pose.p[1] - u[1] * l, pose.p[2] - u[2] * l], b: V3 = [pose.p[0] + u[0] * l, pose.p[1] + u[1] * l, pose.p[2] + u[2] * l]; g.globalAlpha = o && !o.touches ? 0.4 : 1; line(a, b, Math.max(x.d0, x.d1, 0.02) * F / d(pose.p), S.aim?.id === x.id ? '#fff4d0' : x.shape === 'bundle' ? '#7f8b4d' : x.edge ? '#ffffff' : '#7a5a3a'); x.ends.forEach((e, i) => { if (e === 'fork') { const t = i ? b : a, k = i ? 1 : -1; for (const s of [-1, 1]) line(t, [t[0] + u[0] * 0.08 * k + cam.r[0] * 0.06 * s, t[1] + u[1] * 0.08 * k, t[2] + u[2] * 0.08 * k + cam.r[2] * 0.06 * s], 4, '#5a3f26'); } }); g.globalAlpha = 1; }
  const B = world.isle.bodies.guest, t = B.spec.tall; line(B.p, [B.p[0], B.p[1] + t, B.p[2]], B.spec.r * 2 * F / 3, 'rgba(190,150,100,.85)'); line([B.p[0], B.p[1] + t * 0.8, B.p[2]], [B.p[0] + Math.sin(B.head) * 0.35, B.p[1] + t * 0.8, B.p[2] + Math.cos(B.head) * 0.35], 8, '#e2c69a');
}
let owed = 0, was = 0; const live = { time: 0, step(n: number) { for (let i = 0; i < n; i++) { camera(); me.step(door, 1 / STEPS); world.step(air); } camera(); me.frame(n / STEPS); draw(); } };
if (!q.has('byhand')) requestAnimationFrame(function f(t) { owed += Math.min(0.25, (t - (was || t)) / 1000); was = t; let n = 0; while (owed >= 1 / STEPS) { owed -= 1 / STEPS; n++; camera(); me.step(door, 1 / STEPS); world.step(air); } camera(); me.frame(n / STEPS); draw(); requestAnimationFrame(f); });
Object.assign(window, { world, door, me, live, project, standIn: STAND_IN });
