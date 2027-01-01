// The switch ?play=1 and its own save (src/play/own-save.ts, src/main.ts).
//  1 without the word: nothing of the store is touched, not even its functions, and no file of the isle is in the page's first load
//  2 with it: everything read and written by the page goes to the copy; the real island's keys stay the same text, whatever is done
//  3 too little room, cut short, refused words: nothing started, the real keys as they were
// That the days of the four are the same without the switch is asked by living them (minutes): node --import tsx tools/lab/life-guard/compare.ts
// and app-check.ts, before each push that touches an old file.
import fs from 'node:fs';
import { check, end } from './isle-kit';

/** A browser's store with a limit, in characters. */
class Store { m = new Map<string, string>(); constructor(public limit = Infinity) {}
  get length() { return this.m.size; } key(i: number) { return [...this.m.keys()][i] ?? null; } getItem(k: string) { return this.m.get(`${k}`) ?? null; } removeItem(k: string) { this.m.delete(`${k}`); }
  setItem(k: string, v: string) { let n = 0; for (const [a, b] of this.m) if (a !== k) n += a.length + b.length; if (n + k.length + `${v}`.length > this.limit) throw Error('QuotaExceededError'); this.m.set(`${k}`, `${v}`); } }
const G = globalThis as any; let n = 0;
/** The file run anew as the page at `search` would, on this store. */
async function open(search: string, l: Store, session = new Store()) {
  class Own extends Store {} ; Object.setPrototypeOf(l, Own.prototype); for (const k of ['getItem', 'setItem', 'removeItem'] as const) Own.prototype[k] = Store.prototype[k] as any;
  const said: string[] = [], el = () => ({ style: {}, setAttribute() {}, append(...x: any[]) { for (const e of x) if (e.textContent) said.push(e.textContent); } });
  Object.assign(G, { Storage: Own }); for (const [k, value] of Object.entries({ localStorage: l, sessionStorage: session, location: { search }, document: { createElement: el, body: { append() {} } } })) Object.defineProperty(G, k, { configurable: true, writable: true, value });
  const ears: ((e: any) => void)[] = []; Object.defineProperty(G, 'addEventListener', { configurable: true, writable: true, value: (k: string, f: any) => { if (k === 'storage') ears.push(f); } });
  const before = { ...Object.fromEntries((['getItem', 'setItem', 'removeItem'] as const).map((k) => [k, Own.prototype[k]])) };
  let m: typeof import('../src/play/own-save') | null = null, error = ''; try { m = await import(`../src/play/own-save.ts?${++n}`); } catch (e) { error = (e as Error).message; }
  return { m, error, said, ears, same: Object.entries(before).every(([k, f]) => (Own.prototype as any)[k] === f) };
}
const REAL: [string, string][] = [['seaglass.residents.v1', '{"v":1,"day":9}'], ['seaglass.island.epoch', '1792000000000'], ['seaglass.view', 'fpv'], ['seaglass.aikey', 'secret'], ['seaglass.log.kayama.2026-11-12', '[1,2]'], ['another.site', 'x']];
const store = (limit?: number) => { const l = new Store(limit); for (const [k, v] of REAL) l.m.set(k, v); return l; };
const realOf = (l: Store) => JSON.stringify([...l.m].filter(([k]) => !k.startsWith('play:')).sort()), WAS = realOf(store()), mineOf = (l: Store) => [...l.m.keys()].filter((k) => k.startsWith('play:'));

for (const q of ['', '?look=2', '?play=0', '?play', '?live&look=2', '?display=1']) { const l = store(), r = await open(q, l); check(`1 "${q}": off, and the store untouched`, !!r.m && !r.m.playing && r.same && realOf(l) === WAS && !mineOf(l).length, r.error); }
{
  const l = store(), s = new Store(), r = await open('?play=1&look=2', l, s), L = G.localStorage as Storage;
  check('2 on, with a copy', !!r.m?.playing && L.getItem('seaglass.residents.v1') === REAL[0][1], r.error); check('2 the day logs and the keys for the AI are not copied', !mineOf(l).some((k) => /log\.|seaglass\.ai/.test(k)), mineOf(l).join(', '));
  check('2 what was not copied reads as empty; the AI\'s key is the page\'s own', L.getItem('seaglass.log.kayama.2026-11-12') === null && L.getItem('seaglass.aikey') === 'secret');
  L.setItem('seaglass.residents.v1', 'another'); L.setItem('seaglass.new', '1'); L.removeItem('seaglass.view'); L.removeItem('seaglass.log.kayama.2026-11-12'); G.sessionStorage.setItem('seaglass.safe', '1');
  check('2 written and removed: the real island is the same text', realOf(l) === WAS, realOf(l)); check('2 and the page reads what it wrote', L.getItem('seaglass.residents.v1') === 'another' && L.getItem('seaglass.new') === '1' && L.getItem('seaglass.view') === null); check('2 the tab\'s own store is left alone', s.m.get('seaglass.safe') === '1');
  l.m.set('seaglass.residents.v1', 'the real one went on'); const again = await open('?play=1', l); check('2 opened again: the copy goes on, not the real one', !!again.m && G.localStorage.getItem('seaglass.residents.v1') === 'another'); l.m.set('seaglass.residents.v1', REAL[0][1]);
  again.m!.clearOwnSave(); check('2 left and cleared: nothing of it stays', !mineOf(l).length && realOf(l) === WAS);
}
{
  const l = store(1 << 20), r = await open('?play=1', l); check('3 no room for the copy and 1 MB more: not started, all as it was', !r.m && realOf(l) === WAS && !mineOf(l).length && r.said.length === 2, r.said.join(' / '));
  const size = [...store().m].reduce((a, [k, v]) => a + k.length + v.length, 0), t = store((1 << 20) + 2 * size + 400), q = await open('?play=1', t); let refused = false; try { G.localStorage.setItem('seaglass.residents.v1', 'x'.repeat(5000)); } catch { refused = true; }
  check('3 a later write that would take the room: refused, the last good one kept, and said', !!q.m && refused && q.m.ownSave.full && G.localStorage.getItem('seaglass.residents.v1') === REAL[0][1] && realOf(t) === WAS, q.error);
  { // the isle's own text
    const u = store(), o = (await open('?play=1', u)).m!; check('3 the isle: nothing kept yet reads as nothing', o.isleSave.read() === null);
    o.isleSave.write('{"v":1,"n":1}'); o.isleSave.write('{"v":1,"n":2}'); u.m.set('play:seaglass.isle.v1', '{"v":1,"n"'); check('3 the isle: a text cut short is passed over for the good one before it', (await open('?play=1', u)).m!.isleSave.read() === '{"v":1,"n":1}');
    u.limit = [...u.m].reduce((a, [k, v]) => a + k.length + v.length, 0) + (1 << 20) + 50; const o2 = (await open('?play=1', u)).m!; o2.isleSave.write('{"v":1,"n":3}'); const no = o2.isleSave.write(JSON.stringify({ v: 1, n: 'x'.repeat(9999) })); check('3 the isle: a write refused is told and the last good one stays', !no && o2.ownSave.full && o2.isleSave.read() === '{"v":1,"n":3}' && realOf(u) === WAS);
    o2.clearOwnSave(); G.localStorage.setItem('seaglass.residents.v1', 'as the page is left'); o2.isleSave.write('{"v":1}'); check('3 left and cleared: the last save of the page that is left brings nothing back', !mineOf(u).length && realOf(u) === WAS, mineOf(u).join(', '));
    check('3 without the switch the isle reads and writes nothing', await (async () => { const v = store(), q = (await open('', v)).m!; return q.isleSave.read() === null && !q.isleSave.write('{"v":1}') && realOf(v) === WAS && !mineOf(v).length; })());
  }
  for (const late of [false, true]) { // THE REAL ISLAND COMES FIRST: a store full to the last letter, with the trial's copy lying in it, never costs the real one a save
    const u = store(), a = late ? await open('', u) : null; if (!late) { await open('?play=1', u); } else for (const [k, v] of REAL) u.m.set('play:' + k, v), u.m.set('play:begun', 'x');
    const r = a ?? await open('?look=2', u); if (late) for (const f of r.ears) f({ key: 'play:begun', newValue: 'x' });
    u.limit = [...u.m].reduce((n, [k, v]) => n + k.length + v.length, 0); const big = '{"v":1,"day":10,"more":true}'; let threw = false; try { G.localStorage.setItem('seaglass.residents.v1', big); } catch { threw = true; }
    check(`3 the store is full and the real island saves all the same${late ? ' (its page was open before the trial began)' : ''}`, !threw && u.m.get('seaglass.residents.v1') === big && !mineOf(u).length);
    u.limit = 0; let still = false; try { G.localStorage.setItem('seaglass.residents.v1', big + ' '); } catch { still = true; } check('3 and full with nothing of the trial in it: the page is told as ever', still);
  }
  const c = store(); c.m.set('play:seaglass.view', 'half'); await open('?play=1', c); check('3 a copy cut short is made anew', G.localStorage.getItem('seaglass.view') === 'fpv');
}
for (const w of ['live', 'film=1', 'lantern-study', 'newisland=2026-11-12']) { const l = store(), r = await open(`?play=1&${w}`, l); check(`3 together with ${w}: refused, nothing started`, !r.m && r.said.length === 2 && realOf(l) === WAS && !mineOf(l).length, r.said[1]); }

{ // the page
  const t = fs.readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8'), first = /^import .*$/m.exec(t)![0]; check('1 main.ts brings in own-save first of all', /'\.\/play\/own-save'/.test(first), first);
  const src = fs.readFileSync(new URL('../src/play/own-save.ts', import.meta.url), 'utf8'); check('1 own-save brings in nothing', !/^\s*import\b/m.test(src));
  const stat = [...t.matchAll(/^import (?!type).*'\.\/(?:isle|actors|play)\/.*$/gm)].map((m) => m[0]).filter((l) => !/own-save'/.test(l)); check('1 and nothing of the isle with the page itself: by import() behind the switch', !stat.length, stat.join('; '));
}
end();
