// Look 2: the hut, the house, the pier and the raft on the island itself — built2.ts with the island's models (render/models2.ts).
import { look2Before, look2Movers } from '../render/light2';
import { bank, models2Ready, models2Views, type Piece } from '../render/models2';
import { castStuff, stuffMat, type Stuff } from '../render/models2-mat';
import { U } from '../render/common';
import { quietly } from '../render/model-file';
import { makeBuilt2, type Bank2, type Built2, type Built2Host, type Level } from './built2';

/** The bank as built2.ts asks for it: pieces by what they are made of, so that those of many files are drawn as one. */
function islandBank(): Bank2 {
  const of = new Map<string, Stuff>();
  const name = (s: Stuff) => { const n = s.name + (s.map ? '' : ' plain') + (s.nb ? '' : ' open'); if (!of.has(n)) of.set(n, s); return n; };
  return {
    load(id, done) {
      bank(id, (m) => {
        const all = Object.values(m.states).flatMap((s) => [...s.near, ...s.mid, ...s.far]);
        void models2Ready(all.map((p) => ({ geo: p.geo, mat: stuffMat(of.get(name(p.stuff))!) }))).then(() => done({ upto: m.upto, get: (s: string, l: Level) => m.states[s]?.[l]?.map((p: Piece) => ({ name: l === 'shadow' ? 'shadow' : name(p.stuff), geo: p.geo })) ?? null }));
      }, true);
    },
    material: (n) => stuffMat(of.get(n)!),
    shadow: () => castStuff(false),
    now: () => U.uTime.value,
  };
}

export function makeBuilt2OnIsland(host: Built2Host): Built2 {
  const b = quietly(() => makeBuilt2(host, islandBank()));
  // (what is carried or thrown goes about: not in the shadows that are kept, nor in the sky each place sees)
  const loose = host.group.children.find((c) => c.name === 'built2-loose'); if (loose) { look2Movers.add(loose); loose.userData.decor = true; }
  look2Before.push(b.before); models2Views.push((at, _zoom, cam, v) => b.view(cam, v, at));
  return b;
}
