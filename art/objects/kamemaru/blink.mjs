// One blink, stage by stage, close up from several directions: node blink.mjs out.jpg [stages=12] [front,quarter,side,above,below,far] [smile 0..1] [from,to] [w,h]
// The turns are those of lidsAt in src/robots/acting/kamemaru.ts, without its delay (the delay only makes the lower lid a little later).
import { spawnSync } from 'child_process'; import fs from 'fs'; import os from 'os'; import path from 'path'
const [out, n = '12', dirs = 'front,quarter,side', smile = '0', span = '0,1', size = '420,300', lag = '0'] = process.argv.slice(2), N = +n, [a, b] = span.split(',').map(Number), [w, h] = size.split(',').map(Number)
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, eye = [.092, .598 + .112, .108 + .14 + .018 + .012]   // his left eye, about
const VIEW = { front: [0, 0, .75, 90], quarter: [40, 6, .5, 150], side: [80, 2, .5, 150], above: [30, 38, .5, 150], below: [30, -22, .5, 150], far: [25, 8, 5, 234] }
const shots = []
for (const d of dirs.split(',')) { const [yaw, up, r, f] = VIEW[d], y = yaw / 57.3, u = up / 57.3, A = d === 'front' ? [0, eye[1] - .03, eye[2]] : d === 'far' ? [.03, .6, .24] : eye, F = f
  for (let i = 0; i < N; i++) { const k0 = N === 1 ? a : a + (b - a) * i / (N - 1), k = Math.min(1, k0 / .94), more = .3 * +smile, L = [(1.62 - more) * k, 0, 0], W = [-(1.065 + more) * sm(.25, 1, k - +lag * .1), 0, 0]
    const m = .0093 * sm(.15, .8, k), q = .0062 * sm(.05, .5, k) - m
    shots.push({ words: `${d} ${k0.toFixed(2)}`, fresh: false, w, h, pose: { JLidL: { r: L }, JLidR: { r: L }, JLowL: { r: W }, JLowR: { r: W }, JEyeL: { p: [-.62, -.124, -.772].map(x => x * m) }, JEyeR: { p: [.62, -.124, -.772].map(x => x * m) }, JRimL: { p: [-.62, -.124, -.772].map(x => x * q) }, JRimR: { p: [.62, -.124, -.772].map(x => x * q) } }, cam: { p: [A[0] + r * Math.sin(y) * Math.cos(u), -(A[1] + r * Math.cos(y) * Math.cos(u)), A[2] + r * Math.sin(u)], a: [A[0], -A[1], A[2]], f: F } }) } }
const js = path.join(os.tmpdir(), `blink-${process.pid}.json`); fs.writeFileSync(js, JSON.stringify(shots)); const cols = N <= 6 ? N : Math.ceil(N / 2)
const e = spawnSync('node', [path.join(import.meta.dirname, 'stills.mjs'), js, out, String(cols), String(cols * w)], { stdio: 'inherit' }); fs.rmSync(js); process.exit(e.status)
