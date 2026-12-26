// The four drawn beside one another (src/robots/acting/apart.ts), without drawing: walked through and into each other, set
// down on one spot, beside something solid. How long and how deep two are in each other, how fast they are moved, and that
// each comes back to its own place.   npx tsx scripts/apart-check.ts
import { apart, body, gap, FASTEST, type Body } from '../src/robots/acting/apart';
const who = (id: string, half: number, r: number) => Object.assign(body(id), { half, r, jump: false });
const dot = () => who('dot', 0, 0.24), lan = () => who('lantern', 0, 0.4), rak = () => who('rakko', 0.5, 0.22), kam = () => who('kame', 0.42, 0.33);
interface Scene { name: string; all: Body[]; go?: (t: number) => void; clear?: (id: string, x: number, z: number) => boolean; dur: number; deep: number; long: number; back?: boolean }
const walk = (o: Body, x: number, z: number, head: number, v: number, stop = 1e9, work = 0.12) => (t: number) => { const on = t < stop, m = v * Math.min(t, stop); o.bx = x + Math.sin(head) * m; o.bz = z + Math.cos(head) * m; o.head = head; o.vx = on ? Math.sin(head) * v : 0; o.vz = on ? Math.cos(head) * v : 0; o.ease = on ? 1 : work; };
const all = (...f: ((t: number) => void)[]) => (t: number) => f.forEach((q) => q(t)), S: Scene[] = [];
{ const a = dot(), b = lan(); b.ease = 0.12; S.push({ name: 'Dot walks through Lantern at work', all: [a, b], go: walk(a, 0, -4, 0, 0.6), dur: 14, deep: 0.08, long: 0.5, back: true }); }
{ const a = dot(), b = rak(); S.push({ name: 'Dot and Rakko meet head on', all: [a, b], go: all(walk(a, 0, -4, 0, 0.6), walk(b, 0, 4, Math.PI, 0.35)), dur: 14, deep: 0.08, long: 0.5, back: true }); }
{ const a = rak(), b = kam(); S.push({ name: 'Rakko crosses the way of Kamemaru', all: [a, b], go: all(walk(a, -3, 0, Math.PI / 2, 0.35), walk(b, 0, -1.7, 0, 0.2)), dur: 25, deep: 0.08, long: 0.6, back: true }); }
{ const a = dot(), b = rak(); b.ease = 0.12; S.push({ name: 'Dot stops to work half a metre from Rakko at work', all: [a, b], go: walk(a, 0.1, -3, 0, 0.6, 4.2), dur: 12, deep: 0.05, long: 0.3 }); }
{ const L = [dot(), lan(), rak(), kam()]; L.forEach((o, i) => { o.jump = true; o.head = i * 1.3; }); S.push({ name: 'all four on one spot, seen anew', all: L, dur: 6, deep: 0.03, long: 0 }); }
{ const a = dot(), b = lan(); b.ease = 0.12; S.push({ name: 'past Lantern along a wall', all: [a, b], go: walk(a, 0, -4, 0, 0.6), clear: (_i, x) => x > -0.1, dur: 14, deep: 0.2, long: 1.05, back: true }); }
for (const v of [0.6, 0.85]) { const a = dot(), b = rak(); b.ease = 0.5; b.head = 1.4; S.push({ name: `Dot walks at the side of Rakko standing, ${v} m/s`, all: [a, b], go: walk(a, 0.05, -4, 0, v), dur: 14, deep: 0.08, long: 0.5, back: true }); }
{ const a = dot(), b = rak(); b.ease = 0.12; b.head = 0.2; S.push({ name: 'Dot comes up on Rakko at work from behind', all: [a, b], go: walk(a, 0.05, -4, 0, 0.6), dur: 14, deep: 0.08, long: 0.5, back: true }); }
let bad = 0;
for (const s of S) for (const dt of [1 / 60, 1 / 20]) {
  let deep = 0, long = 0, fast = 0, solid = 0; for (let t = 0; t < s.dur; t += dt) {
    s.go?.(t); const was = s.all.map((o) => [o.px, o.pz]), jump = s.all.some((o) => o.jump); apart(s.all, dt, s.clear ?? (() => true)); let in_ = false;
    for (let i = 0; i < s.all.length; i++) for (let j = i + 1; j < s.all.length; j++) { const g = -gap(s.all[i], s.all[j]); deep = Math.max(deep, g); if (g > 0.02) in_ = true; } if (in_) long += dt;
    s.all.forEach((o, i) => { if (!jump) fast = Math.max(fast, Math.hypot(o.px - was[i][0], o.pz - was[i][1]) / dt); if (s.clear && !s.clear(o.id, o.bx + o.px, o.bz + o.pz)) solid++; o.jump = false; });
  }
  const off = Math.max(...s.all.map((o) => Math.hypot(o.px, o.pz))), ok = deep <= s.deep && long <= s.long && fast <= FASTEST * 1.05 && !solid && (!s.back || off < 0.01); if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${s.name} @${Math.round(1 / dt)}: in each other ${(Math.max(0, deep) * 100).toFixed(1)} cm at most, ${long.toFixed(2)} s; moved ${fast.toFixed(2)} m/s at most${s.clear ? `; ${solid} times into the wall` : ''}; ${(off * 100).toFixed(1)} cm off at the end`);
}
console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
