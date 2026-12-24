// The page film.mjs draws in: the true Actor on kamemaru.glb over the scenes of scripts/fixtures/acting/kamemaru.ts, on plain sand. For looking at, not for how the island looks.
import * as THREE from 'three';
import { loadModelFile } from '../../../src/render/model-file';
import { rigOf } from '../../../src/robots/acting/rig';
import { Actor } from '../../../src/robots/acting/actor';
import { plainParts } from '../../../src/robots/acting/plain';
import { kame, heldOf, onHim, FIND_R } from '../../../src/robots/acting/kamemaru';
import { CH, type Chan, type Snap } from '../../../src/robots/acting/types';
import { sm, wrap, clamp } from '../../../src/robots/acting/math';
import { World } from '../../../scripts/fixtures/acting/shared';
import { scenes, type KameScene } from '../../../scripts/fixtures/acting/kamemaru';

const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; document.body.append(R.domElement);
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1.6, 0.05, 80), hemi = new THREE.HemisphereLight(0xcfe6ff, 0xd8c49a, 1.6), sun = new THREE.DirectionalLight(0xfff0d8, 3.4); S.background = new THREE.Color(0xbfdcea); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.012; Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.1, far: 14 }); S.add(hemi, sun, sun.target);
const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!; g.fillStyle = '#dcc79c'; g.fillRect(0, 0, 512, 512); let q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,95,60,.22)' : 'rgba(255,246,222,.28)'; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } g.strokeStyle = 'rgba(90,70,45,.35)'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
const g = await loadModelFile('/models/kamemaru.glb'), body = rigOf(g.scene, 'kame'); let skin!: THREE.SkinnedMesh; g.scene.traverse((o: any) => { if (o.isMesh) { skin = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); S.add(g.scene);
const real = skin.material, flat = new THREE.MeshBasicMaterial({ color: 0x101010 }), brown = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.8 }), pale = new THREE.MeshStandardMaterial({ color: 0xbd9a68, roughness: 0.8 });
const sand = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); sand.receiveShadow = true; S.add(sand);
const sea = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2f8fa0, transparent: true, opacity: 0.38, roughness: 0.15, side: THREE.DoubleSide })); S.add(sea);
const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), brown), shelf = new THREE.Group(), man = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.7, 4, 12).translate(0, 0.53, 0), new THREE.MeshStandardMaterial({ color: 0xe8e4da })); ball.castShadow = man.castShadow = true; { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.3), pale); b.position.y = 0.55; b.castShadow = true; shelf.add(b); for (const x of [-0.4, 0.4]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55), pale); l.position.set(x, 0.27, 0); shelf.add(l); } } S.add(ball, shelf, man);

// what the jobs-and-talk part will bring, at its plainest: he looks where he is told to, a line has its gesture, an event its answer
const parts = () => (ch: any, rig: any, host: any) => { const p = plainParts(ch, rig, host); let ev: any = null, yaw = 0, pit = 0, k = 0;
  p.gaze = (s: Snap, c: Chan) => { const on = s.look ? 1 : 0, dt = s.dt; k += (on - k) * (1 - Math.exp(-dt / 0.35)); if (s.look) { yaw = clamp(wrap(Math.atan2(s.look.x - s.x, s.look.z - s.z) - s.head), -1.1, 1.1); pit = clamp(-Math.atan2(s.look.y - s.y - 0.4, Math.hypot(s.look.x - s.x, s.look.z - s.z)), -0.5, 0.5); } c[CH.neckYaw] += (yaw - c[CH.neckYaw]) * k; c[CH.headPitch] += pit * k; c[CH.neckPitch] -= 0.45 * k; };
  p.event = (e: any) => { ev = { ...e }; }; p.talk = (s: Snap, c: Chan) => { if (s.line) ch.gesture({ name: s.line.act, main: 0.3, dur: s.line.dur, beats: 0, at: s.line.at, carry: true }, s.line.age, s, c, p.hands); if (ev) { ev.age += s.dt; if (ev.age > 14) ev = null; else ch.react(ev, s, c, p.hands); } if ((window as any).DEED) { const D = (window as any).DEED; ch.gesture({ name: D[0], main: 0, dur: 8, beats: 0, at: D[1] ?? null, carry: true }, s.now - 1, s, c, p.hands); } }; return p; };
const placeY = (s: Snap, h: number, W: number) => { const t = clamp((W - h - 0.55) / 0.3), lift = s.wet ? t * t * (3 - 2 * t) : 0, top = W - 0.2, swim = Math.min(Math.max(h + 0.3, W - 1.2), top), y = h + ((s.act === 'swim' ? swim : top) - h) * lift; return s.under > 0 ? y + (h + 0.075 - y) * s.under : y; };

interface View { yaw?: number; dist?: number; high?: number; fov?: number; w?: number; h?: number; black?: boolean; fix?: boolean; bare?: boolean; hz?: number; up?: number; ahead?: number }
const V = () => new THREE.Vector3(), way = V(), eye = V();
class Play {
  w: World; a: Actor; T = 0; cx = 0; cz = 0; cy = 0; first = true; lastY = 0;
  constructor(readonly sc: KameScene) { this.w = new World(sc); this.a = new Actor(kame, body, this.w.host, parts()(kame, body, this.w.host)); if ((sc.steps[0].set as any)?.holding) (this.w as any).holding = (sc.steps[0].set as any).holding; this.floor(); }
  floor() { const G = new THREE.PlaneGeometry(24, 24, 120, 120).rotateX(-Math.PI / 2), p = G.attributes.position, uv = G.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, this.w.ground(p.getX(i), p.getZ(i)) - 0.001); uv.setXY(i, p.getX(i) * 2, p.getZ(i) * 2); } G.computeVertexNormals(); sand.geometry.dispose(); sand.geometry = G; }
  step(dt: number) {
    const w = this.w, s = w.snap; w.step(dt); if (w.done) return; const W = this.sc.sea;
    if (W !== undefined) { const h = w.ground(s.x, s.z); s.depth = Math.max(0, W - h); s.wet = s.depth > 0.05; if (s.kind === 'breathe') { const b = s.t; s.under = 1 - sm(0, 14, b) * (1 - sm(32, 44, b)); } s.y = placeY(s, h, W); s.rise = this.T ? (s.y - this.lastY) / dt : 0; this.lastY = s.y; }
    else if (s.wet) { const h = w.ground(s.x, s.z); s.y = placeY(s, h, 0); s.rise = 0; }
    for (const e of w.events) this.a.event(e); this.a.update(s); this.T += dt; body.root.updateMatrixWorld(true);
    const kd = 1 - Math.exp(-dt / 0.35); if (this.first) { this.cx = s.x; this.cz = s.z; this.cy = s.y; this.first = false; } this.cx += (s.x - this.cx) * kd; this.cz += (s.z - this.cz) * kd; this.cy += (s.y - this.cy) * kd;
  }
  draw(v: View) {
    const s = this.w.snap, W = v.w ?? 640, H = v.h ?? 400, yaw = (v.yaw ?? 40) * Math.PI / 180 + (v.fix ? 0 : s.head), d = v.dist ?? 3.4, hi = (v.high ?? 16) * Math.PI / 180; R.setPixelRatio(1); R.setSize(W, H, false); cam.fov = v.fov ?? 24; cam.aspect = W / H; cam.updateProjectionMatrix();
    way.set(this.cx, this.cy + (v.up ?? 0.24), this.cz); if (v.ahead) { way.x += Math.sin(s.head) * v.ahead; way.z += Math.cos(s.head) * v.ahead; } eye.set(Math.sin(yaw) * Math.cos(hi), Math.sin(hi), Math.cos(yaw) * Math.cos(hi)).multiplyScalar(d).add(way); cam.position.copy(eye); cam.lookAt(way); sun.position.copy(way).add(new THREE.Vector3(2.4, 5, 1.6)); sun.target.position.copy(way);
    skin.material = v.black ? flat : real; const r = FIND_R[Math.max(0, s.findKind)] ?? 0.1, H_ = heldOf(s), it = this.sc.items?.[0]; ball.visible = shelf.visible = false; man.visible = false;
    if (s.look && !v.black && s.look.y > 0.3) { man.visible = true; man.position.set(s.look.x, 0, s.look.z); }
    if (it || H_) { const lie = V(), on = V(); if (it) lie.set(it.x, this.w.ground(it.x, it.z) + r, it.z); ball.visible = !!it && !s.holding || !!H_; if (H_) { onHim(body, H_.q, r, on); if (H_.lies > 0) { lie.x += Math.sin(this.a.stance.head) * 0.1 * H_.push; lie.z += Math.cos(this.a.stance.head) * 0.1 * H_.push; } ball.position.copy(on).lerp(lie, H_.lies); if (H_.put > 0) { const b = this.a.work?.at; if (b) ball.position.lerp(on.set(b.x, b.y + r, b.z), H_.put); } } else ball.position.copy(lie); ball.scale.setScalar(r); }
    const sl = this.sc.slots?.shelf?.[0]; if (sl) { shelf.visible = true; shelf.position.set(sl.at.x, 0, sl.at.z); if (!s.holding && !H_) { ball.visible = true; ball.scale.setScalar(r); ball.position.set(sl.at.x, sl.at.y + r, sl.at.z); } }
    if (v.black) ball.visible = shelf.visible = false; sand.visible = !v.black; const W0 = this.sc.sea ?? (s.wet ? 0 : undefined); sea.visible = !v.black && W0 !== undefined; if (sea.visible) { sea.position.set(s.x, W0!, s.z); } S.background = new THREE.Color(v.black ? 0xffffff : W0 !== undefined && cam.position.y < W0 ? 0x7fc4cf : 0xbfdcea);
    R.render(S, cam);
  }
}
const find = (n: string) => { const q = scenes.find((x) => x.name === n); if (!q) throw Error('no scene ' + n); return q; };
(window as any).names = scenes.map((x) => x.name);
/** Pictures at the given seconds, one row of a page each; black: outline only. */
(window as any).strip = (name: string, at: number[], v: View, sc?: any) => { const p = new Play(sc ?? find(name)), hz = v.hz ?? 60, out: HTMLCanvasElement[] = []; let i = 0; for (let n = 0; n < 60 * 400 && i < at.length; n++) { p.step(1 / hz); if (p.T >= at[i] - 1e-6 || p.w.done) { p.draw(v); const c = document.createElement('canvas'); c.width = R.domElement.width; c.height = R.domElement.height; const x = c.getContext('2d')!; x.drawImage(R.domElement, 0, 0); if (!v.bare) { x.fillStyle = '#222'; x.font = '15px sans-serif'; x.fillText(`${v.black ? '' : name + '  '}${v.black ? '' : at[i].toFixed(1) + ' s'}`, 8, 18); } out.push(c); i++; } if (p.w.done) break; } return out; };
(window as any).sheetOf = (rows: HTMLCanvasElement[][], width: number) => { const cols = Math.max(...rows.map((r) => r.length)), w = Math.floor(width / cols), first = rows[0][0], h = Math.round(w * first.height / first.width), c = document.createElement('canvas'); c.width = w * cols; c.height = h * rows.length; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; rows.forEach((r, j) => r.forEach((q, i) => x.drawImage(q, i * w, j * h, w - 2, h - 2))); return c.toDataURL('image/jpeg', 0.88); };
let cur: Play | null = null, curV: View = {};
(window as any).start = (name: string, v: View) => { cur = new Play(find(name)); curV = v; };
/** The next pictures of a film, 30 a second. */
(window as any).next = (n: number) => { const o: string[] = []; for (let i = 0; i < n; i++) { cur!.step(1 / 60); cur!.step(1 / 60); if (cur!.w.done) break; cur!.draw(curV); o.push(R.domElement.toDataURL('image/jpeg', 0.92)); } return o; };
(window as any).filmReady = true;
