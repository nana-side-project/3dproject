// Look 2: the hut, the house, the pier and the raft on the island itself — built2.ts with its models from public/models.
import * as THREE from 'three';
import { loadModelFile, quietly } from '../render/model-file';
import { look2Movers } from '../render/light2';
import { makeBuilt2, type Bank2, type Built2, type Built2Host, type FileMesh, type Level } from './built2';
import { UPTO } from './built2-table';
import { built2Material, built2Shadow } from './built2-material';

/** The models as files. The same picture comes in many of them: the first that is read is kept, and used for all. */
export function fileBank(): Bank2 {
  const pics = new Map<string, THREE.Texture>(), kinds = new Map<string, THREE.MeshStandardMaterial>(), mats = new Map<string, THREE.Material>(); let shade: THREE.Material | null = null;
  const one = (t: THREE.Texture | null) => { if (!t) return t; const had = pics.get(t.name); if (had) return had; pics.set(t.name, t); return t; };
  // (one after another: they are large, and nothing waits for them. One that fails leaves today's drawing where it is)
  let line: Promise<unknown> = Promise.resolve();
  return {
    load(id, done) {
      line = line.then(() => loadModelFile(`${import.meta.env.BASE_URL}models/${id}.glb`)).then((g) => {
        const by = new Map<string, FileMesh[]>();
        g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
          let at: THREE.Object3D | null = m; while (at && at.userData.lod === undefined) at = at.parent; if (!at) return;
          const m0 = m.material as THREE.MeshStandardMaterial, name = m0.name || String(m.userData.material);
          if (at.userData.lod !== 'shadow' && !kinds.has(name)) { m0.map = one(m0.map); m0.normalMap = one(m0.normalMap); kinds.set(name, m0); }
          else if (kinds.get(name) !== m0) for (const t of [m0.map, m0.normalMap]) if (t && pics.get(t.name) !== t) (t.image as ImageBitmap | null)?.close?.();   // (a copy of one that is kept: never drawn with)
          const k = `${at.userData.state}/${at.userData.lod}`; let l = by.get(k); if (!l) by.set(k, l = []); l.push({ name, geo: m.geometry, k: m.userData.colorScale ?? m.geometry.userData.colorScale ?? 1 }); });
        done({ get: (s: string, l: Level) => by.get(`${s}/${l}`) ?? null, upto: UPTO[id] ?? { near: 8, mid: 25 } });
      }).catch((e) => { console.warn(`model ${id}: ${e?.message ?? e} — drawn as before`); done(null); });
    },
    material(name, k) { const q = `${name} ${k.toFixed(4)}`; let m = mats.get(q); if (!m) mats.set(q, m = quietly(() => built2Material(kinds.get(name)!, k))); return m; },
    shadow: () => (shade ??= quietly(built2Shadow)),
  };
}

export function makeBuilt2OnIsland(host: Built2Host, bank: Bank2 = fileBank()): Built2 {
  const b = makeBuilt2(host, bank);
  // (what is carried or thrown goes about: not in the shadows that are kept, nor in the sky each place sees)
  const loose = host.group.children.find((c) => c.name === 'built2-loose'); if (loose) { look2Movers.add(loose); loose.userData.decor = true; }
  return b;
}
