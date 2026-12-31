// The new look's sea animals (render/look.ts, look 2; the shapes: art/objects/sakana, oogata-gyo, manta, madara-ei, utsubo, handed
// out by the model bank, models2.ts). Today's meshes stay where they are and are moved as ever — the world reads them (where a
// fish is, how big, who bites it, what the camera follows) — but are not drawn: just before a camera draws the sea, each animal it
// can see goes into the pool of its level (pool2.ts), with the numbers today's mesh gives it (how it swims, bends, beats). The
// motion is today's own vertex shader, word for word, on the new shapes; only the skin is new: the painted pictures, lit with
// today's sums for a fish in this water. While a file is on its way, or if it does not come, today's shapes are drawn.
import { U } from './common';
import * as THREE from 'three';
import { COMMON, mat } from './common';
import { quietly } from './model-file';
import { bank, type Model, type Piece } from './models2';
import { AIRLIT } from './airlit';
import { AIRLIT2, look2Mat, look2Own } from './light2';
import { eye2, Pool, SCREEN2 } from './pool2';

const LENS = 1 / Math.tan(THREE.MathUtils.degToRad(60) / 2);
/** The numbers of a vertex, under the names today's shaders know them by. */
const NAMES: Record<string, string> = { _afin: 'aFin', _ab: 'aB', _aeye: 'aEye', _apart: 'aPart', _aup: 'aUp', _as: 'aS', _aa: 'aA', _aside: 'aSide', _au: 'aU', _av: 'aV', _aceph: 'aCeph', _ak: 'aK', _afold: 'aFold', _aleg: 'aLeg', _aroot: 'aRoot', _at: 'aT', _aarm: 'aArm', _acs: 'aCs' };
/** What each kind's skin needs: how much it glints, whether a side seen from behind is turned to the eye. */
export interface Life {
  /** Today's mesh, moved by its owner as ever (instanced, or one animal). */
  old: THREE.InstancedMesh | THREE.Mesh; file: string; state: string;
  /** The material whose vertex shader moves it (today's). */
  by: THREE.ShaderMaterial;
  /** The numbers each has, of today's instanced attributes, and how many parts. */
  nums?: [string, number][];
  gloss?: number; flip?: boolean;
  /** The bony fish's breathing follows the new outline (uGill). */
  gill?: boolean;
  /** Lit by the open air (a bird, a crab on the sand) instead of through the water. */
  air?: boolean;
  /** Both faces drawn (a folded wing lies inside out). */
  both?: boolean;
  /** Its own colours over the picture: a crab's from one to another, an octopus's of the rock it sits on. */
  tint?: 'crab' | 'octopus';
  /** One turning part of a shape (a turtle's flipper), and whether today's is the other side's seen in a mirror. */
  part?: string; mirror?: boolean;
  /** Hidden, nothing drawn for it (what the new shape has no place for). */
  none?: boolean;
  /** Which of today's are this one (default: all). */
  pick?: (i: number) => boolean;
  /** Drawn with the material `by` as it stands (the cocoon's film, today's; a burrow's), at these levels. */
  asIs?: ('near' | 'mid')[];
  /** m each way its motion takes it past its shape, a size 1. */
  slack?: number;
}
interface Made { life: Life; pools: Pool[]; solo: THREE.Mesh[][]; lv: { value: THREE.Vector2 }[]; tris: number[]; R: number; from: number[] }

const TINT = /* glsl */ `
#if TINT == 1
varying float vTintN; uniform vec3 uBase; uniform vec3 uAlt;
vec3 tinted(vec3 a){ return a * mix(uBase, uAlt, vTintN) / max(mix(uBase, uAlt, 0.5), vec3(1e-3)); }
#elif TINT == 2
// (painted in the sand's and rock's middle colours: turned to those of the rock it sits on; alarmed, a flush of dark red)
uniform vec3 uCamo; uniform float uAlarm;
vec3 tinted(vec3 a){ float l = dot(a, vec3(0.3, 0.6, 0.1)); return mix(a * 1.35 * mix(vec3(1.0), uCamo / vec3(0.58, 0.47, 0.34), 0.6), vec3(0.62, 0.2, 0.13) * (0.25 + 1.4 * l), uAlarm * 0.85); }
#else
vec3 tinted(vec3 a){ return a; }
#endif
`;
const SKIN = TINT + /* glsl */ `
uniform sampler2D tMap; uniform sampler2D tNor; uniform float uGloss, uFlip;
varying vec2 vUvN; varying vec4 vAoN; varying vec3 vColN; varying vec3 vWp; varying vec3 vN; varying float vFinN;
#ifdef INST
varying vec2 vLvN;
#else
uniform vec2 uLv;
#endif
void main(){
  #ifdef INST
  vec2 lv = vLvN;
  #else
  vec2 lv = uLv;
  #endif
  // (one level gives way to the next pixel by pixel, both by the same fixed screen: render/models2-mat.ts)
  ${SCREEN2}
  vec3 n = normalize(vN), V = normalize(uCamPos - vWp); if (uFlip > 0.5 && dot(n, V) < 0.0) n = -n;
  vec3 q0 = dFdx(vWp), q1 = dFdy(vWp); vec2 s0 = dFdx(vUvN), s1 = dFdy(vUvN);
  vec3 px = cross(q1, n), py = cross(n, q0), T = px * s0.x + py * s1.x, B = px * s0.y + py * s1.y;
  float d = max(dot(T, T), dot(B, B)), k = d > 0.0 ? inversesqrt(d) : 0.0;
  vec3 mp = texture2D(tNor, vUvN, -0.6).xyz * 2.0 - 1.0;
  vec3 alb = max(texture2D(tMap, vUvN, -0.6).rgb * vColN, vec3(0.0));
  if (gone) discard;
  vec3 nm = normalize(T * (mp.x * k) + B * (mp.y * k) + n * mp.z);
  #ifdef AIR
  alb = tinted(alb); float vis = l2Vis(vWp, nm, 0.0, 1.0);
  vec3 col = airLit2(alb, nm, vWp, 0.12, vis, vAoN.w); float am = l2Amb;
  #if TINT == 0
  // (a bird over the sea: plumage lets some light round it, and the sunlit water lights it from below)
  col = col * 1.25 + alb * (sunAirCol() * max(uAirSun.y, 0.0) * 0.45 * (1.0 - 0.6 * s2Cloud()) + skyAir(vec3(0.0, 1.0, 0.0), -1.0) * 0.2) * (0.35 + 0.65 * max(-nm.y, 0.0));
  #endif
  col = fogIt(l2Sheen(col, nm, vWp, 0.5, uGloss, vis, 1.0), vWp); l2Amb = am;
  gl_FragColor = vec4(col, l2Alpha());
  #else
  // (painted as light; a fish is lit in the colours it is shown in, as today's is)
  alb = tinted(pow(alb, vec3(0.4545)));
  vec2 cl = caveLight(vWp);
  float fres = pow(1.0 - max(dot(nm, V), 0.0), 3.0) * 0.3 * uAmb, spec = pow(max(dot(reflect(-SUN, nm), V), 0.0), 40.0) * 0.55 * uGloss * uSunI * cl.x;
  vec3 lit = alb * (lightAt(nm, cl) * mix(0.55, 1.0, vAoN.w) + uTint * uAmb * 0.1) * 1.3;
  vec3 col = absorb(lit + (spec + fres * vec3(0.7, 0.9, 1.0) * min(uGloss, 1.0)) * uTint, vWp.y);
  #ifdef SILVER
  // (its flanks are mirrors standing upright: the water beside it, the bright window overhead when it tips — ocean/models.ts)
  float mir = 0.5 * step(vFinN, 0.5) * smoothstep(0.35, 0.6, dot(alb, vec3(0.3, 0.6, 0.1))); vec3 R = reflect(-V, nm); float sd = max(dot(R, SUN), 0.0);
  vec3 env = waterCol(R) * 1.2 + uTint * uSunI * (pow(sd, 90.0) * 5.0 + pow(sd, 10.0) * 0.45) * cl.x + absorb(uTint * (0.3 + 0.7 * uSunI) + uUp * 0.35, vWp.y) * smoothstep(0.45, 0.85, R.y) * cl.y;
  col = mix(col, mix(env, vec3(dot(env, vec3(0.3, 0.5, 0.2))), 0.35), mir);
  #endif
  col += absorb(vec3(0.9, 1.0, 0.9), vWp.y) * caus2(vWp) * max(nm.y, 0.0) * 0.4 * alb;
  col += lamp(alb, vWp, nm) * 1.2;
  gl_FragColor = vec4(fogIt(col, vWp), 1.0);
  #endif
}`;
const HOLE = `void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); mat3 m = mat3(instanceMatrix); vWp = w.xyz; vN = normalize(mat3(modelMatrix) * m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])))); gl_Position = projectionMatrix * viewMatrix * w; }`;

/** Today's material moving the new shape, with the new skin. lv: how much of a lone animal's level shows. */
function skin(l: Life, p: Piece, g: THREE.BufferGeometry, inst: boolean, lv: { value: THREE.Vector2 }) {
  const src = l.by, hole = l.state === 'hole';
  let vs = hole ? COMMON + 'varying vec3 vWp; varying vec3 vN;\n' + HOLE : src.vertexShader;
  const from = l.file === 'manta' ? 'vec4 w = modelMatrix * vec4(p, 1.0);' : ''; if (from && !vs.includes(from)) throw Error('the manta\'s shader has changed');
  // (today's works the disc out from numbers: the new relief and hooked tips ride on it)
  if (from) vs = vs.replace(from, 'if (part < 0.5) { p += aDP; n = normalize(n + aDN); } ' + from);
  const was = vs; vs = vs.replace(/void main\(\)\s*\{/, `attribute vec4 _ao; attribute vec4 color; varying vec2 vUvN; varying vec4 vAoN; varying vec3 vColN; varying float vFinN;
${l.tint === 'crab' ? 'varying float vTintN;' : ''}
${from ? 'attribute vec3 aDP, aDN;' : ''}
#ifdef INST
attribute vec2 aLv; varying vec2 vLvN;
#endif
void main(){ vUvN = uv; vAoN = _ao; vColN = color.rgb * 4.0; vFinN = ${g.attributes.aFin ? 'aFin' : '0.0'};${l.tint === 'crab' ? ' vTintN = aCr2.z;' : ''}
#ifdef INST
vLvN = aLv;
#endif
`); if (vs === was) throw Error('no main in the vertex shader');
  const d: Record<string, any> = {}; for (const k of ['PAT', 'BONY', 'SILVER', 'SHARK', 'SHARKEYE', 'MZ', 'MK', 'MW']) if (!hole && src.defines && k in src.defines) d[k] = k === 'PAT' || k === 'BONY' ? 1 : src.defines[k];
  const m = mat('', '', { defines: { ...d, TINT: { none: 0, crab: 1, octopus: 2 }[l.tint ?? 'none'], ...(l.air ? { AIR: 1 } : {}), ...(inst ? { INST: 1 } : {}) }, opts: { side: l.both ? THREE.DoubleSide : THREE.FrontSide } }); look2Own.add(m); if (l.air) look2Mat(m);   // (a fin is two skins back to back)
  m.vertexShader = vs; m.fragmentShader = COMMON + (l.air ? AIRLIT + AIRLIT2 : '') + SKIN;
  m.uniforms = { ...m.uniforms, ...(hole ? {} : src.uniforms), tMap: { value: p.stuff.map }, tNor: { value: p.stuff.nrm }, uGloss: { value: l.gloss ?? 1 }, uFlip: { value: l.flip ? 1 : 0 }, uLv: lv };
  if (l.gill && g.attributes.aB) {   // (how high the gill cover's edge stands: from the shape itself)
    const a = g.attributes; let lo = Infinity, hi = -Infinity; for (let i = 0; i < a.position.count; i++) if (a.aFin.getX(i) < 0.5 && Math.abs(a.aB.getZ(i)) < 0.02) { lo = Math.min(lo, a.position.getY(i)); hi = Math.max(hi, a.position.getY(i)); }
    if (hi > lo) m.uniforms.uGill = { value: new THREE.Vector2(lo, hi) };
  }
  return m;
}
/** The shape under today's names. */
const shapes = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function named(geo: THREE.BufferGeometry, manta: boolean) {
  let g = shapes.get(geo); if (g) return g;
  g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (k !== '_nb' && k !== 'tangent') g.setAttribute(NAMES[k] ?? k, geo.attributes[k]);
  g.setIndex(geo.index); geo.computeBoundingBox(); g.boundingBox = geo.boundingBox; if (manta) relief(g); shapes.set(geo, g); return g;
}

export class Life2 {
  /** LAB / a way back: off, today's shapes are drawn; k: every distance stretched. */
  on = true; k = 1; loaded = false; stats = { n: [0, 0, 0], tris: 0, draws: 0 };
  private all = new Set<Life>(); private made = new Map<Life, Made>(); private files = new Map<string, Model>(); private shown: THREE.Object3D[] = []; private hid: THREE.Object3D[] = []; private f = new THREE.Frustum();
  constructor(private group: THREE.Object3D) {}
  /** An animal's mesh to be drawn anew; `drop` when it is taken away. */
  add(l: Life) { this.all.add(l); const m = this.files.get(l.file); if (m) this.make(l, m); }
  drop(old: THREE.Object3D) { for (const l of this.all) if (l.old === old) { const m = this.made.get(l); m?.pools.forEach((p) => p.drop()); m?.solo.flat().forEach((s) => { this.group.remove(s); (s.material as THREE.Material).dispose(); }); this.made.delete(l); this.all.delete(l); } }
  /** Ask the bank for the files. more: files wanted later on (the manta that passes by), with what would be drawn, to make ready. */
  load(ready: (o: THREE.Object3D[]) => Promise<unknown>, later: Life[] = []) {
    const files = [...new Set([...this.all, ...later].map((l) => l.file))]; let left = files.length; if (!left) this.loaded = true;
    for (const f of files) bank(f, (model) => void (async () => {
      const now = [...this.all].filter((l) => l.file === f), first: Made[] = [...now, ...later.filter((l) => l.file === f)].flatMap((l) => this.build(l, model) ?? []);
      await ready(first.flatMap((m) => [...m.pools.flatMap((p) => p.meshes), ...m.solo.flat()])).catch(() => {});
      this.files.set(f, model); for (const m of first) if (this.all.has(m.life)) this.made.set(m.life, m); for (const l of this.all) if (l.file === f && !this.made.has(l)) this.make(l, model);
      if (!--left) this.loaded = true;
    })().catch((e) => console.warn(`[look 2] ${f}: today's drawing stays`, e)));
  }
  private make(l: Life, model: Model) { try { const m = this.build(l, model); if (m) this.made.set(l, m); } catch (e) { console.warn(`[look 2] ${l.state}: today's drawing stays`, e); } }
  private build(l: Life, model: Model): Made | null {
    const st = model.states[l.state]; if (!st && !l.none) return null;
    return quietly(() => {
      const levels = (l.asIs ? l.asIs : ['near', 'mid', 'far'] as const).map((k) => (l.none ? [] : st[k as 'near'].filter((p) => (p.part ?? '') === (l.part ?? '')))).filter((p) => p.length), inst = !!(l.old as THREE.InstancedMesh).isInstancedMesh, lv: Made['lv'] = [], tris: number[] = []; let R = 0;
      const parts = levels.map((ps) => {
        const v = { value: new THREE.Vector2(1, 0) }; lv.push(v); let t = 0;
        const out = ps.map((p) => { const geo = named(p.geo, l.file === 'manta'), b = geo.boundingBox!; R = Math.max(R, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(-b.min.y, b.max.y), Math.max(-b.min.z, b.max.z))); t += (geo.index?.count ?? geo.attributes.position.count) / 3; return { geo, mat: l.asIs ? l.by : skin(l, p, geo, inst, v) }; });
        tris.push(t); return out;
      });
      const nums = l.asIs && l.asIs.length < 2 ? [] : [['aLv', 2], ...(l.nums ?? [])] as [string, number][];
      const pools = inst ? parts.map((p) => new Pool(p, nums, this.group, 'life2')) : [];
      if (l.asIs) for (const p of pools) for (const m of p.meshes) m.renderOrder = l.old.renderOrder;
      const solo = inst ? [] : parts.map((ps) => ps.map(({ geo, mat }) => { const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.raycast = () => {}; m.name = 'life2'; m.userData.decor = true; this.group.add(m); return m; }));
      return { life: l, pools, solo, lv, tris, R: R + (l.slack ?? 0.25), from: [model.upto.near, model.upto.mid] };
    });
  }
  /** Before a camera draws: what it sees of each, into its level; today's shapes hidden from it. */
  view(cam: THREE.Camera) {
    this.done(); this.stats = { n: [0, 0, 0], tris: 0, draws: 0 }; if (!this.on || !this.made.size) return;
    const f = this.f; f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = cam.matrixWorld.elements, zoom = (cam as THREE.PerspectiveCamera).isPerspectiveCamera ? Math.max(0.2, LENS / cam.projectionMatrix.elements[5]) : 1, P = f.planes, E = eye2(this, cam); E.next(e[12], e[13], e[14], zoom);
    const sea = U.uSeaH.value as number, up0 = e[13] - sea;
    for (const m of this.made.values()) {
      const { life: l, R, pools, solo } = m, old = l.old as THREE.InstancedMesh; let up: THREE.Object3D | null = old, seen = true; while (up) { if (!up.visible && !this.hid.includes(up)) { seen = false; break; } up = up.parent; }
      if (!seen || !old.parent) continue;
      if (old.visible) { old.visible = false; this.hid.push(old); } if (l.none) continue; if (l.tint === 'crab') (old.onBeforeRender as () => void)();   // (the lab's crabs are posed there)
     
      const from = [...m.from.slice(0, m.tris.length - 1), 1e9], W = old.matrixWorld.elements, inst = pools.length > 0, M = inst ? old.instanceMatrix.array : W, n = inst ? old.count : 1, A = (l.nums ?? []).map(([k]) => old.geometry.attributes[k]?.array);
      const S = E.levels(l, n); if (inst) for (const p of pools) p.begin();
      each: for (let i = 0; i < n; i++) {
        const o = i * 16, x = M[o + 12], y = M[o + 13], z = M[o + 14], s = Math.sqrt(Math.max(M[o] ** 2 + M[o + 1] ** 2 + M[o + 2] ** 2, M[o + 4] ** 2 + M[o + 5] ** 2 + M[o + 6] ** 2, M[o + 8] ** 2 + M[o + 9] ** 2 + M[o + 10] ** 2)), r = R * s;
        if (!(s > 1e-5) || (l.pick && !l.pick(i))) continue;
        for (let k = 0; k < 6; k++) { const q = P[k].normal; if (q.x * x + q.y * y + q.z * z + P[k].constant < -r) continue each; }
        if (up0 > 0 && r < 1 && y < sea && up0 < 0.05 * Math.hypot(x - e[12], z - e[14])) continue;   // (from a lens over the water, looked at under three degrees: the surface shows the sky there, and a small body under it cost its draws for nothing)
        const d = Math.hypot(x - e[12], y - e[13], z - e[14]) * zoom / this.k;
        E.each(S, i, d, from, (k, into, out) => {
            this.stats.n[k]++; this.stats.tris += m.tris[k];
            if (inst) { const p = pools[k], at = p.put(M, i, i); if (p.X.length) { p.X[0][at * 2] = into; p.X[0][at * 2 + 1] = out; for (let q = 0; q < A.length; q++) { const w = l.nums![q][1], src = A[q], to = p.X[q + 1]; for (let j = 0; j < w; j++) to[at * w + j] = src ? src[i * w + j] : 0; } } }
            else { m.lv[k].value.set(into, out); for (const q of solo[k]) { q.matrixWorld.copy(old.matrixWorld); if (l.mirror) q.matrixWorld.multiply(_flip); q.visible = true; this.shown.push(q); } }
        });
      }
      for (const p of pools) { p.end(this.shown, true); if (p.n) this.stats.draws += p.meshes.length; }
    }
  }
  /** The camera has drawn. */
  done() { for (const m of this.shown) m.visible = false; this.shown.length = 0; for (const m of this.hid) m.visible = true; this.hid.length = 0; }
}
const _m = new THREE.Matrix4(), _flip = new THREE.Matrix4().makeScale(-1, 1, 1);

/* ---------- who is who ---------- */
export const mantaLife = (old: THREE.Mesh): Life => ({ old, by: old.material as THREE.ShaderMaterial, file: 'manta', state: 'whole', gloss: 0.35, flip: true, slack: 0.6 });
const BIRDS: Record<string, [string, string]> = { erigure: ['ajisashi', 'whole'], beniajisashi: ['ajisashi', 'roseate'], katsuodori: ['katsuodori', 'whole'] };
const SMALL = new Set(['ocellaris', 'chromis', 'mitsuji', 'sergeant', 'oyabiccha', 'idol', 'auriga', 'hatatate', 'nokogiri', 'yarai', 'akamatsukasa', 'akahimeji', 'hibudai', 'tatejima']), BIG = new Set(['gomamongara', 'suji-ara', 'onikamasu', 'blacktip']);
/** All that swims in a sea just built and has a new shape. */
export function lifeOf(oc: any): Life[] {
  const out: Life[] = [], fish: [string, number][] = [['aSwim', 3], ['aBend', 1]], as = (m: any) => m.material as THREE.ShaderMaterial;
  for (const s of oc.fish) { const id = s.sp.id, u = s.mesh?.userData.life2; if (!u || !(SMALL.has(id) || BIG.has(id))) continue;
    out.push({ old: s.mesh, by: u.by, file: BIG.has(id) ? 'oogata-gyo' : 'sakana', state: id, nums: fish, gill: true });
    if (u.cocoon) out.push({ old: u.cocoon, by: as(u.cocoon), file: 'sakana', state: 'cocoon', asIs: ['mid'] }); }
  oc.riders?.group.traverse((m: any) => { if (m.userData.life2) out.push({ old: m, by: as(m), file: 'oogata-gyo', state: m.userData.life2, nums: fish }); });
  oc.critters?.group.traverse((m: any) => { const s = m.userData.life2; if (s) out.push({ old: m, by: as(m), file: 'utsubo', state: s, nums: s === 'hole' ? [] : [['aM', 4]], gloss: s === 'hole' ? 0.1 : 1.4 }); });
  if (oc.eaglerays) out.push({ old: oc.eaglerays.mesh, by: as(oc.eaglerays.mesh), file: 'madara-ei', state: 'whole', nums: [['aRay', 4]], gloss: 0.4, slack: 0.6 });
  for (const m of oc.mantas) out.push(mantaLife(m.mesh));
  for (const t of oc.turtles) if (oc.loc.animals.turtle.style === 'green') {
    const by = as(t.group.children[0]), one = (old: THREE.Mesh, more: Partial<Life>) => out.push({ old, by, file: 'umigame', state: 'whole', gloss: 0.4, slack: 0.1, ...more });
    one(t.group.children[0], {}); one(t.group.children[1], { none: true });   // (its few barnacles sit on today's shell)
    one(t.fr, { part: 'fr' }); one(t.fl, { part: 'fl', mirror: true }); one(t.br, { part: 'br' }); one(t.bl, { part: 'bl', mirror: true });
  }
  for (const o of oc.octopi ?? []) out.push({ old: o.mesh, by: as(o.mesh), file: 'tako', state: 'whole', gloss: 0.5, tint: 'octopus', slack: 0.9 });
  for (const f of oc.birds?.flocks ?? []) { const s = BIRDS[f.sp.id]; if (s) out.push({ old: f.mesh, by: as(f.mesh), file: s[0], state: s[1], nums: [['aFly', 4], ['aFly2', 4]], air: true, both: true, flip: true, gloss: 0.3, slack: 0.3 }); }
  oc.group.traverse((m: any) => { if (m.name.startsWith('crab-look/')) out.push({ old: m, by: as(m), file: m.name.endsWith('ghost') ? 'tsunomegani' : 'yashigani', state: 'whole', nums: [['aCr', 4], ['aCr2', 4]], air: true, tint: 'crab', gloss: 1, slack: 0.15 }); });
  oc.group.traverse((m: any) => { if (m.name === 'burrow-look') for (const den of [0, 1]) out.push({ old: m, by: burrowMat(), file: 'kani-ana', state: den ? 'coconut' : 'ghost', air: true, asIs: ['near', 'mid'], pick: (i) => m.geometry.attributes.aDen.getX(i) === den, slack: 0.02 }); });
  return out;
}
/** A crab's hole: its shape as light and shade laid over the sand that is there (multiplied, as today's flat one is), so that it is of
 *  any sand's colour and has no edge. Let go of before it is smaller than a pixel, as today's. */
const burrowMat = () => quietly(() => { const m = look2Mat(mat(
  `attribute vec4 color; attribute vec2 aLv; varying float vThere; varying vec3 vWp; varying vec3 vN; varying float vOpen; varying float vIn; varying float vBig;
   void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); mat3 m = mat3(instanceMatrix); vWp = w.xyz; vN = normalize(m * normal); vOpen = min(1.0, dot(color.rgb, vec3(1.3333))); vIn = position.y; vBig = length(m[0]); vThere = aLv.x * (1.0 - aLv.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  AIRLIT + AIRLIT2 + `varying vec3 vWp; varying vec3 vN; varying float vOpen; varying float vIn; varying float vBig; varying float vThere;
   void main(){
     vec3 n = normalize(vN), up = vec3(0.0, 1.0, 0.0); float vis = l2Vis(vWp, up, 0.0, 1.0);
     vec3 a = airLit2(vec3(0.5), n, vWp, 0.0, vis, 1.0), b = airLit2(vec3(0.5), up, vWp, 0.0, vis, 1.0);
     float k = clamp(dot(a, vec3(0.3, 0.6, 0.1)) / max(dot(b, vec3(0.3, 0.6, 0.1)), 1e-4), 0.3, 1.25) * mix(0.06, 1.0, smoothstep(0.1, 1.0, vOpen));
     k = mix(1.0, k, max(smoothstep(0.0, 0.003, vIn), smoothstep(0.95, 0.6, vOpen)));
     k = mix(k, 1.0, smoothstep(9.0, 14.0, distance(uCamPos, vWp) / max(1.0, vBig)));
     gl_FragColor = vec4(vec3(pow(k, vThere)), 1.0);   // (two levels at once: together one hole)
   }`,
  { opts: { transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true } })); look2Own.add(m); return m; });

/* ---------- the manta's relief ---------- */
// disc() of src/ocean/manta.ts at rest: what the new shape differs from it by is what rides on the moving one
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function disc(x: number, v: number, side: number) {
  const ax = Math.abs(x), h = Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.7), core = Math.exp(-((x / 0.21) ** 2)), foil = Math.pow(Math.max(0, 1 - ax), 1.2) * h, gape = Math.sqrt(Math.max(0, 1 - Math.pow(ax / 0.14, 4)));
  const F = 0.325 - 0.06 * sm(0, 0.2, ax) - 0.46 * Math.pow(Math.max(0, (ax - 0.2) / 0.8), 1.28), B = -0.405 + 0.21 * Math.pow(ax, 0.62);
  return new THREE.Vector3(x, (0.005 * (1 - sm(0.14, 0.24, ax)) + side * 0.004 * gape) * (1 - sm(0, 0.32, v)) + (side > 0 ? 0.087 * core * h + 0.025 * foil : -0.044 * core * h - 0.015 * foil), F * (1 - v) + B * v);
}
function relief(g: THREE.BufferGeometry) {
  const a = g.attributes, n = a.position.count, D = new Float32Array(n * 3), N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) if (a.aPart.getX(i) < 0.5) {
    const x = a.aU.getX(i), v = a.aV.getX(i), s = a.aSide.getX(i), r = disc(x, v, s), nx = Math.min(0.9995, Math.max(-0.9995, x));
    const m = disc(nx + 4e-4, v, s).sub(disc(nx - 4e-4, v, s)).cross(disc(nx, Math.min(0.99999, v + 5e-4), s).sub(disc(nx, Math.max(1e-5, v - 5e-4), s))).normalize().multiplyScalar(s);
    D.set([a.position.getX(i) - r.x, a.position.getY(i) - r.y, a.position.getZ(i) - r.z], i * 3); N.set([a.normal.getX(i) - m.x, a.normal.getY(i) - m.y, a.normal.getZ(i) - m.z], i * 3);
  }
  g.setAttribute('aDP', new THREE.BufferAttribute(D, 3)); g.setAttribute('aDN', new THREE.BufferAttribute(N, 3));
}
