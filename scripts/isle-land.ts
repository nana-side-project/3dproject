// The island's own land for a headless check of the isle: loaded as the other checks do (node-land.ts), then handed over as the page does it.
import './node-land';
import { mulberry32 } from '../src/core/math';
import { landOf } from '../src/play/land';
import type { Land } from '../src/isle/types';

export async function realLand(): Promise<{ land: Land; T: any; residents: any }> {
  const store = new Map<string, string>(); Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } });
  Math.random = mulberry32(2); const { loadLand } = await import('../src/ocean/land'), { DOTWORLD } = await import('../src/data/locations'), loc: any = DOTWORLD; await loadLand('kayama', loc.land.half, loc.land.far);
  const { buildOcean } = await import('../src/ocean/build'), { waterTopAt } = await import('../src/ocean/air');
  const el = () => ({ getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }) }), addEventListener() {}, removeEventListener() {} });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: el, createElementNS: el, getElementById: () => null } });
  const oc: any = buildOcean(loc); oc.residents.setBrain(null); return { land: landOf(oc.T, waterTopAt), T: oc.T, residents: oc.residents };
}
