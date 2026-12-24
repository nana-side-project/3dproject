// The film page: draws one scene of tools/lab/acting, a frame at a time, at the command of film.cjs. See
// docs/proposals/look-acting/FILM.md.
import * as THREE from 'three';
import { Isle } from './isle';
import { Mini } from './mini';
import { SCENES, type Built } from './scenes';
import { stickBody } from './stick';
import { NAMES, geo, lib, matOf, mats, stage } from './world';
import { Props } from '../../../../src/robots/acting/props';
import { ARMS } from '../../../../src/robots/acting/hands';

interface Opt { scene: string; at: number; zoom: number; w: number; h: number; shade: boolean; side: number; slope: number; only: string; hz: number }
let R3: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, st: ReturnType<typeof stage>, isle: Isle, actors: Mini[] = [], built: Built, opt: Opt, T = 0, aim = new THREE.Vector3(), log: any[] = [];
const black = new THREE.MeshBasicMaterial({ color: 0 });
const DT = () => 1 / opt.hz;

function load(o: Opt) {
  opt = o; const def = SCENES.find((s) => s.name === o.scene); if (!def) throw Error('no scene ' + o.scene + ': ' + SCENES.map((s) => s.name).join(' '));
  st = stage(); isle = new Isle(geo, matOf); isle.slope = o.slope; st.ground.rotation.x = -Math.atan(o.slope); st.scene.add(isle.group); built = def.make(isle); isle.lives = built.lives.map((l) => l.life); T = 0; log = [];
  actors = built.lives.map(({ life, part }) => { const body = stickBody(life.id), props = new Props(life.id, lib, NAMES, mats.rope, mats.bit); props.veil = (id, on) => isle.veil(id, on); const m = new Mini(body, props, part, (x, z) => isle.ground(x, z)); st.scene.add(body.root, props.group); return m; });
  if (built.wide && !o.w) { o.w = built.wide[0]; o.h = built.wide[1]; } o.w ||= 640; o.h ||= 400;
  R3 ??= new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R3.setPixelRatio(1); R3.setSize(Math.round(o.w * o.zoom), Math.round(o.h * o.zoom), false); R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap; R3.toneMapping = THREE.ACESFilmicToneMapping;
  if (!R3.domElement.parentElement) document.body.append(R3.domElement);
  cam = new THREE.PerspectiveCamera(70, 1920 / 1080, 0.1, 200); const a = built.look(); aim.set(a.x, a.y, a.z);
  if (o.shade) { st.scene.background = new THREE.Color(0xffffff); st.scene.fog = null; isle.group.visible = false; st.ground.visible = false; for (const m of actors) { m.root.traverse((x: any) => { if (x.isMesh) x.material = black; }); m.props.group.visible = false; } R3.shadowMap.enabled = false; R3.toneMapping = THREE.NoToneMapping; }
  for (const l of isle.lives) l.s.dt = 1e-4; actors.forEach((m, i) => { m.update(isle.lives[i].s); isle.lives[i].s.jump = false; });
  return { dur: built.dur, frames: built.frames ?? null, about: def.about, w: R3.domElement.width, h: R3.domElement.height };
}
const wp = (o: any) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return [v.x, v.y, v.z]; };
function to(t: number) {
  while (T < t - 1e-6) { const dt = DT(); isle.tick(dt); actors.forEach((m, i) => m.update(isle.lives[i].s)); T += dt; record(); }
  const a = built.look(); aim.lerp(new THREE.Vector3(a.x, a.y, a.z), 0.12);
}
function record() { log.push(actors.map((m, i) => { const J = m.body.rig, s = isle.lives[i].s, th: any = {}; m.props.each((t) => { th[t.key] = t.node.position.toArray(); }); return { t: T, kind: s.kind, job: s.t, arrived: s.arrived, off: Math.hypot(m.off.x, m.off.z), hands: m.hands.hand.map((h, k) => ({ p: wp(J.marks[ARMS[J.id][k][3]].node), on: h.on, miss: h.miss })), soles: J.soles.map((x) => wp(J.marks[x.name].node)), head: wp(J.marks.at_look.node), th }; })); }
function draw() {
  const yaw = built.yaw + opt.side, hgt = built.high ?? 1.6, d = opt.at, f = Math.sqrt(Math.max(1, d * d - (hgt - aim.y) ** 2)); cam.position.set(aim.x + Math.sin(yaw) * f, hgt, aim.z + Math.cos(yaw) * f); cam.lookAt(aim);
  const z = opt.zoom, W = 1920 * z, H = 1080 * z; cam.setViewOffset(W, H, (W - opt.w * z) / 2, (H - opt.h * z) / 2, opt.w * z, opt.h * z); cam.updateProjectionMatrix();
  st.sun.position.set(aim.x + 5, 9, aim.z + 6); st.sun.target.position.set(aim.x, 0, aim.z); st.sun.target.updateMatrixWorld();
  R3.render(st.scene, cam);
}
const shot = (q = 0.93) => { draw(); return R3.domElement.toDataURL('image/jpeg', q); };
/** Numbers of the run: touches, slips, jumps. */
function report() {
  return actors.map((m, i) => {
    const id = isle.lives[i].id, L = log.map((r) => r[i]), dt = DT(); const by: Record<string, [number, number]> = {}; let miss = 0, missAt = 0, slip = 0, slipAt = 0, jerk: Record<string, [number, number]> = {}; const touch: string[] = [];
    const track = (n: string, k: number, get: (r: any) => number[] | undefined) => { const a = get(L[k - 1]), b = get(L[k]), c = get(L[k + 1]); if (!a || !b || !c) return; const e = Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1], a[2] - 2 * b[2] + c[2]) * (1 / 3600) / (dt * dt); if (!jerk[n] || e > jerk[n][0]) jerk[n] = [e, L[k].t]; };
    for (let k = 1; k < L.length - 1; k++) { L[k].hands.forEach((h: any, j: number) => { if (h.on && h.miss > miss) { miss = h.miss; missAt = L[k].t; } if (h.on && h.miss > (by['LR'[j] + ':' + h.on]?.[0] ?? 0.01)) by['LR'[j] + ':' + h.on] = [h.miss, L[k].t]; track('hand' + j, k, (r) => r.hands[j].p); });
      L[k].soles.forEach((p: number[], j: number) => { const o = L[k - 1].soles[j], g = isle.ground(p[0], p[2]); if (p[1] - g < 0.004 && o[1] - isle.ground(o[0], o[2]) < 0.004) { const e = Math.hypot(p[0] - o[0], p[2] - o[2]); if (e > slip) { slip = e; slipAt = L[k].t; } } });
      track('head', k, (r) => r.head); for (const n of Object.keys(L[k].th)) track('thing ' + n, k, (r) => r.th[n]); }
    const spans: Record<string, number[][]> = {}; L.forEach((r) => r.hands.forEach((h: any, j: number) => { const n = 'LR'[j] + ':' + h.on; if (h.on) { const a = spans[n] ??= [], e = a[a.length - 1]; if (e && r.t - e[1] < 0.05) e[1] = r.t; else a.push([r.t, r.t]); } }));
    for (const [n, a] of Object.entries(spans)) touch.push(n + ' ' + a.map((e) => e.map((x) => x.toFixed(1)).join('-')).join(' '));
    return { id, handMissCm: +(miss * 100).toFixed(1), at: +missAt.toFixed(2), missOver1cm: Object.fromEntries(Object.entries(by).map(([n, [e, t]]) => [n, `${(e * 100).toFixed(1)} @${t.toFixed(2)}`])), footSlipMm: +(slip * 1000).toFixed(1), slipAt: +slipAt.toFixed(2), jumpsCm: Object.fromEntries(Object.entries(jerk).map(([n, [e, t]]) => [n, `${(e * 100).toFixed(1)} @${t.toFixed(2)}`])), touch };
  });
}
/** A picture of the run: height of each hand, sole and thing over time, touches marked under them. */
function trace() {
  const m = actors.length, cv = document.createElement('canvas'), W = 1400, H = 340; cv.width = W; cv.height = H * m; const x = cv.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); x.font = '13px sans-serif'; const X = (t: number) => 50 + (W - 200) * t / T;
  for (let i = 0; i < m; i++) { const y0 = H * i, Y = (h: number) => y0 + 250 - 80 * h; x.strokeStyle = '#ddd'; x.fillStyle = '#555'; for (let h = 0; h <= 3; h++) { x.beginPath(); x.moveTo(50, Y(h)); x.lineTo(W - 150, Y(h)); x.stroke(); x.fillText(h + ' m', 14, Y(h) + 4); } for (let t = 0; t <= T; t += 2) { x.fillText(t + ' s', X(t) - 6, y0 + 330); }
    const line = (n: string, col: string, k: number, f: (r: any) => number[] | undefined) => { x.strokeStyle = col; x.lineWidth = 1.6; x.beginPath(); let on = false; for (const r of log) { const p = f(r[i]); if (!p) { on = false; continue; } if (on) x.lineTo(X(r[i].t), Y(p[1])); else x.moveTo(X(r[i].t), Y(p[1])); on = true; } x.stroke(); x.fillStyle = col; x.fillText(n, W - 140, y0 + 40 + 17 * k); };
    line('left hand', '#d1495b', 0, (r) => r.hands[0].p); line('right hand', '#2e74b5', 1, (r) => r.hands[1].p); line('head', '#888', 2, (r) => r.head); line('held thing', '#3a8a4d', 3, (r) => r.th.held); line('left sole', '#e8a0aa', 4, (r) => r.soles[0]); line('right sole', '#9cc3e6', 5, (r) => r.soles[1]);
    for (const r of log) r[i].hands.forEach((h: any, j: number) => { if (h.on) { x.fillStyle = j ? '#2e74b5' : '#d1495b'; x.fillRect(X(r[i].t), y0 + 268 + j * 14, 1.6, 10); } }); x.fillStyle = '#555'; x.fillText('touch', 10, y0 + 284); }
  return cv.toDataURL('image/png');
}
/** Pictures side by side. */
async function strip(urls: string[], cols: number, notes: string[], title: string) {
  const im = await Promise.all(urls.map((u) => new Promise<HTMLImageElement>((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; }))), k = Math.min(1, 600 / im[0].width), w = Math.round(im[0].width * k), h = Math.round(im[0].height * k), top = title ? 34 : 0, cv = document.createElement('canvas'); cv.width = w * cols; cv.height = top + h * Math.ceil(im.length / cols); const x = cv.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#222'; x.font = '20px sans-serif'; if (title) x.fillText(title, 10, 24);
  im.forEach((m, i) => { const a = (i % cols) * w, b = top + Math.floor(i / cols) * h; x.drawImage(m, a, b, w, h); x.strokeStyle = '#999'; x.strokeRect(a, b, w, h); if (notes[i]) { x.font = '16px sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(a + 4, b + 4, x.measureText(notes[i]).width + 10, 22); x.fillStyle = '#222'; x.fillText(notes[i], a + 9, b + 20); } });
  return cv.toDataURL('image/jpeg', 0.9);
}
(window as any).film = { list: () => SCENES.map((s) => ({ name: s.name, who: s.who, about: s.about })), load, to, shot, report, trace, strip };
