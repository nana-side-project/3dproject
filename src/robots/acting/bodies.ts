// The new bodies, read from their model files and dressed in the island's material (material.ts). A body has up to three
// levels by distance (near, mid, far) and a coarse shape for its shadow, all on the same joints; a level its file lacks is
// stood in for by the next finer one. Everything of three.js's is made here, inside quietly(): none of the world's chance
// is drawn, now or at the first frame (the joints' picture is made here too).
import * as THREE from 'three';
import { quietly } from '../../render/model-file';
import { modelFile } from '../../render/models2';
import { actorCaster, actorMaterial, heldBall, newSkin, type Skin } from './material';
import type { Id } from './types';

export const FILE: Readonly<Record<Id, string>> = { dot: 'dot', lantern: 'lantern', rakko: 'rakko', kame: 'kamemaru' };
const TALL: Record<Id, number> = { dot: 1.2, lantern: 1.1, rakko: 1.1, kame: 0.9 };
export const LEVELS = ['near', 'mid', 'far'] as const; export type Level = 0 | 1 | 2 | 3;   // (3: none of it)
export interface NewBody { id: Id; root: THREE.Object3D; skin: Skin; parts: THREE.SkinnedMesh[][]; shadow: THREE.SkinnedMesh[]; level: Level; show(level: Level): void; tris: number[]; dispose(): void }

export async function loadBody(id: Id): Promise<NewBody> {
  const g = await modelFile(FILE[id]);
  return quietly(() => dress(id, g.scene));
}
/** (inside quietly) */
export function dress(id: Id, root: THREE.Object3D): NewBody {
  const skin = newSkin(), parts: THREE.SkinnedMesh[][] = [[], [], []], shadow: THREE.SkinnedMesh[] = [], mats = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isMesh) return; if (!m.isSkinnedMesh) throw Error(`${id}: ${m.name} hangs on no joints`);
    const lod = m.name.split('__')[1]; if (lod === 'shadow') shadow.push(m); else parts[Math.max(0, LEVELS.indexOf(lod as 'near'))].push(m); });
  if (!parts[0].length) throw Error(`${id}: no near level in its file`);
  for (const p of parts) for (const m of p) { const m0 = m.material as THREE.MeshPhysicalMaterial; let k = mats.get(m0); if (!k) mats.set(m0, k = actorMaterial(m0, m.geometry, skin, false, id === 'rakko' || id === 'kame')); m.material = k; if (m0.name === 'glass') m.renderOrder = 3; }
  if (id === 'rakko') for (const p of parts) { snug(p); for (const m of p) if (/fur/.test(m.name)) lashes(m); }
  // (Rakko's eyes, to be met from a few steps away: a little larger than they were made. Kamemaru's are made so, lids and all)
  root.traverse((o) => { if (/^JSock[LR]$/.test(o.name)) o.scale.multiplyScalar(1.16); });
  // (its shadow: the coarse shape if the file has one, or the coarsest level's opaque parts)
  const cast = actorCaster();
  if (!shadow.length) for (const m of (parts[2].length ? parts[2] : parts[1].length ? parts[1] : parts[0])) if (!/__(glass|glow|warm|face|solar)$/.test(m.name)) { const s = new THREE.SkinnedMesh(m.geometry, cast); s.name = 'shadow'; s.bind(m.skeleton, m.bindMatrix); m.parent!.add(s); shadow.push(s); }
  for (const s of shadow) { s.material = cast; s.layers.mask = 0; }   // (seen by the shadow maps' cameras only: land-shadow.ts puts casters on theirs)
  const all = [...parts.flat(), ...shadow], sk = new Set<THREE.Skeleton>();
  for (const m of all) { heldBall(m, TALL[id]); m.raycast = () => {}; m.castShadow = m.receiveShadow = false; sk.add(m.skeleton); }
  for (const s of sk) s.computeBoneTexture();
  const tris = [...parts, shadow].map((p) => p.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0));
  const B: NewBody = { id, root, skin, parts, shadow, level: 0, tris,
    show(l) { B.level = l; let k = l as number; while (k > 0 && k < 3 && !parts[k].length) k--; parts.forEach((p, i) => { for (const m of p) m.visible = i === k; }); for (const m of shadow) m.visible = l < 3; },
    dispose() { for (const m of all) m.geometry.dispose(); for (const m of mats.values()) m.dispose(); cast.dispose(); for (const s of sk) s.dispose(); } };
  B.show(0); return B;
}

/** Which points of Rakko's fur are lids (1), and which their edges (up to 2), for the material: skin and not hair, a dark line where they meet. */
function lashes(m: THREE.SkinnedMesh) {
  const A = m.geometry.attributes, B = m.skeleton.bones, out = new Float32Array(A.position.count), v = new THREE.Vector3();
  for (let i = 0; i < out.length; i++) for (let k = 0; k < 4; k++) if (A.skinWeight.getComponent(i, k) > 0.5) {
    const n = A.skinIndex.getComponent(i, k), up = /^JLid/.test(B[n].name) ? 1 : /^JLow/.test(B[n].name) ? -1 : 0; if (!up) continue;
    // (each a half ball round its own pole, turned about x by as much as art/objects/rakko/body.py says)
    v.fromBufferAttribute(A.position, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[n]).normalize(); const a = up > 0 ? -1.02 : 0.98, from = Math.acos(Math.max(-1, Math.min(1, up * (v.y * Math.cos(a) + v.z * Math.sin(a)))));
    out[i] = 1 + Math.max(0, Math.min(1, (from - 1.22) / 0.3));
  }
  m.geometry.setAttribute('_lid', new THREE.BufferAttribute(out, 1));
}
/** Rakko's kelp lies on its neck however that bends: each point of the round goes with the fur right under it. (In the file it
 *  hangs on two joints, stiffly: on all fours, the head up, it stood off as a hoop.) The loose ends keep their own joints. */
function snug(p: THREE.SkinnedMesh[]) {
  const kelp = p.find((m) => /kelp/.test(m.name)), fur = p.find((m) => /fur/.test(m.name)); if (!kelp || !fur) return;
  const A = fur.geometry.attributes, K = kelp.geometry.attributes, J = fur.skeleton.bones.map((b) => b.name), own = kelp.skeleton.bones.map((b) => b.name), near: number[] = [];
  for (let i = 0; i < A.position.count; i++) { const z = A.position.getZ(i); let w = 0; for (let k = 0; k < 4; k++) if (/^J(Neck|Chest|Waist)$/.test(J[A.skinIndex.getComponent(i, k)])) w += A.skinWeight.getComponent(i, k); if (z > 0.1 && z < 0.34 && w > 0.97) near.push(i); }
  if (near.length < 12) return; const by = new Float32Array(own.length), at = J.map((n) => own.indexOf(n));
  const I = new Uint16Array(K.position.count * 4), W = new Float32Array(I.length);
  for (let i = 0; i < K.position.count; i++) {
    for (let k = 0; k < 4; k++) { I[i * 4 + k] = K.skinIndex.getComponent(i, k); W[i * 4 + k] = K.skinWeight.getComponent(i, k); } if (/Scarf/.test(own[I[i * 4]])) continue;
    // (the mean of what lies within a couple of centimetres of the nearest: a smooth band, not one that follows each tuft)
    const x = K.position.getX(i), y = K.position.getY(i), z = K.position.getZ(i), d2 = (j: number) => (A.position.getX(j) - x) ** 2 + (A.position.getY(j) - y) ** 2 + (A.position.getZ(j) - z) ** 2; let d = 1e9; for (const j of near) d = Math.min(d, d2(j)); const r = Math.sqrt(d) + 0.02; by.fill(0); let all = 0;
    for (const j of near) { const q = 1 - Math.sqrt(d2(j)) / r; if (q <= 0) continue; for (let k = 0; k < 4; k++) { const n = at[A.skinIndex.getComponent(j, k)], w = q * A.skinWeight.getComponent(j, k); if (n >= 0) { by[n] += w; all += w; } } } if (!(all > 0)) continue;
    const best = [...by.keys()].sort((a, b) => by[b] - by[a]).slice(0, 4), s = best.reduce((q, n) => q + by[n], 0); best.forEach((n, k) => { I[i * 4 + k] = n; W[i * 4 + k] = by[n] / s; });
  }
  kelp.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); kelp.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
}

/** Things of their own (tools, a slate, a stone) from a file of the kit, by name, the near shape of each (and the middle
 *  one, if `mid`: not shown until props.ts asks for it), dressed as the bodies are: `wood__near__end` is part of `wood`. A thing within another (the stars on the slate) comes along inside it. */
export async function loadThings(file: string, mid = false): Promise<Map<string, THREE.Object3D>> {
  const g = await modelFile(file), out = new Map<string, THREE.Object3D>();
  quietly(() => {
    const skin = newSkin(), mats = new Map<THREE.Material, THREE.Material>(), away: THREE.Object3D[] = [];
    g.scene.traverse((o) => { if (mid && /__mid$/.test(o.name)) { o.visible = false; o.parent!.userData.mid = true; } else if (/__(mid|far|shadow|hull)$/.test(o.name)) away.push(o); const m = o as THREE.Mesh; if (!m.isMesh) return; const m0 = m.material as THREE.MeshPhysicalMaterial; let k = mats.get(m0); if (!k && m.geometry.attributes.normal) mats.set(m0, k = actorMaterial(m0, m.geometry, skin, true, file.startsWith('rakko'))); if (k) m.material = k; });
    for (const o of away) o.removeFromParent();
    g.scene.updateWorldMatrix(true, true); for (const o of [...g.scene.children]) if (o.name) out.set(o.name, o);
  });
  return out;
}
