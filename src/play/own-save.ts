// ?play=1 keeps an island of its own. The FIRST import of main.ts, importing nothing: it has to be in force before anything reads a save.
// Without the word in the address the page is as it always was: this file asks for the address, and whether a trial's copy lies in this browser. Only
// where one does, a write of the real page that finds the store full throws that copy away and is done again: THE REAL ISLAND COMES FIRST.
//  - refused together with live, film, lantern-study, newisland: a plain message, and nothing of the page starts
//  - the first time every `seaglass.*` value is copied to `play:seaglass.*` (not seaglass.ai*, nor the day logs); from then on the page's reads
//    and writes of such keys go to the copy only: what was not copied reads as empty, and the real island's save is never written
//  - the store is one purse for all pages of the site: the copy, and every later write that grows, must leave ROOM free, else it is taken back
//  - the isle itself: two texts, the last good one and the one before it (isleSave)
const PRE = 'play:', BEGUN = 'play:begun', ROOM = 1 << 20;   // (ROOM: characters)
const mine = (k: string) => k.startsWith('seaglass.') && !k.startsWith('seaglass.ai');
const copied = (k: string) => mine(k) && !k.startsWith('seaglass.log.');
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
/** This page is the trial's. */
export const playing = asked?.get('play') === '1';
/** What the page may want to say of its save. full: a write was refused and the last good one kept. gone: left and cleared, or open in another page already (second): nothing is kept any more. */
export const ownSave = { full: false, begun: '', gone: false, second: false };

const S = typeof Storage === 'undefined' ? null : Storage.prototype, real = S && { get: S.getItem, set: S.setItem, del: S.removeItem };
const keysOf = (l: Storage) => Array.from({ length: l.length }, (_, i) => l.key(i)!);

/** Puts v under k and makes sure ROOM is still free after it; if not, everything is as before and it throws. */
function put(l: Storage, k: string, v: string) {
  const was = real!.get.call(l, k); if (was === v) return;
  try {
    real!.set.call(l, k, v);
    if (v.length > (was?.length ?? 0)) { const t = `${PRE}room`; try { real!.set.call(l, t, ' '.repeat(ROOM)); } finally { real!.del.call(l, t); } }
  } catch (e) { if (was === null) real!.del.call(l, k); else real!.set.call(l, k, was); throw e; }
}
const wipe = (l: Storage) => { let n = 0; for (const k of keysOf(l)) if (k.startsWith(PRE)) { real!.del.call(l, k); n++; } return n; };
/** Takes away all the trial keeps: the next opening copies the real island anew. Nothing is kept after it, for the page saves once more as it is left. */
export function clearOwnSave() { if (!real) return; if (playing) ownSave.gone = true; wipe(localStorage); }

const ISLE = 'seaglass.isle.v1', BEFORE = `${ISLE}.before`;
const good = (t: string | null) => { try { return !!t && JSON.parse(t).v === 1; } catch { return false; } };
/** The isle's own text, in the trial's copy. In a page without the switch it reads nothing and writes nothing. */
export const isleSave = {
  read(): string | null { if (!playing) return null; for (const k of [ISLE, BEFORE]) { const t = localStorage.getItem(k); if (good(t)) return t; } return null; },
  /** false: the store refused, and what was kept before is still there. */
  write(text: string): boolean {
    if (!playing || ownSave.gone) return false;
    try { const was = localStorage.getItem(ISLE); if (was === text) return true; if (good(was)) localStorage.setItem(BEFORE, was!); localStorage.setItem(ISLE, text); return true; } catch { ownSave.full = true; return false; }
  },
};

function stop(ja: string, en: string): never {
  const d = document.createElement('div'); d.id = 'playStop'; d.setAttribute('role', 'alert'); d.lang = 'ja';
  d.style.cssText = 'position:fixed;inset:0;z-index:999;display:grid;place-content:center;gap:10px;padding:24px;background:#03161d;color:#eafffb;font:16px/1.8 sans-serif;text-align:center';
  for (const [t, lang, s] of [[ja, 'ja', '16px'], [en, 'en', '13px']]) { const p = document.createElement('div'); p.lang = lang; p.style.fontSize = s; p.textContent = t; d.append(p); }
  document.body.append(d); throw Error(`play=1 not started: ${en}`);   // (thrown as the first import is run: nothing after it is)
}

if (playing) {
  const not = ['live', 'film', 'lantern-study', 'newisland'].find((w) => asked!.has(w));
  if (not) stop(`「${not}」とは一緒に開けません。何も始めていません。`, `play=1 cannot be opened together with "${not}". Nothing was started.`);
  let l: Storage;
  try { l = localStorage; l.getItem(BEGUN); } catch { stop('このブラウザでは保存ができないため、始められません。', 'This browser keeps no save, so the trial cannot start.'); }
  real!.del.call(l, `${PRE}room`);   // (a page killed while it tried the room)
  if (!real!.get.call(l, BEGUN)) {
    wipe(l);   // (one cut short in the middle)
    try { for (const k of keysOf(l)) if (copied(k)) put(l, PRE + k, real!.get.call(l, k)!); put(l, BEGUN, new Date().toISOString()); }
    catch { wipe(l); stop('保存の空きが足りないため、始められません。いつもの島はそのままです。', 'Too little room to keep a copy. The usual island is as it was.'); }
  }
  ownSave.begun = real!.get.call(l, BEGUN)!;
  // (the word alone is enough of an address: the trial is on the residents' island, and is made to be seen in look 2. Written in before anything reads it)
  if (typeof history !== 'undefined' && typeof location.hash === 'string') { if (!asked!.has('look')) asked!.set('look', '2'); const q = asked!.toString().replace(/=(&|$)/g, '$1'), at = location.hash.length > 1 ? location.hash : '#planet'; if (`?${q}` !== location.search || at !== location.hash) history.replaceState(null, '', `${location.pathname}?${q}${at}`); }
  // (one page keeps it at a time: a second one that is opened beside it may be played in, and keeps nothing)
  if (typeof navigator !== 'undefined' && navigator.locks) { let got = false; void navigator.locks.request('seaglass-play', () => { got = true; return ownSave.second ? undefined : new Promise<void>(() => {}); }); setTimeout(() => { if (!got) ownSave.second = ownSave.gone = true; }, 4000); }
  S!.getItem = function (k) { return real!.get.call(this, this === l && mine(`${k}`) ? PRE + k : k); };
  S!.removeItem = function (k) { if (this === l && mine(`${k}`) && ownSave.gone) return; real!.del.call(this, this === l && mine(`${k}`) ? PRE + k : k); };
  S!.setItem = function (k, v) {
    if (this !== l || !mine(`${k}`)) return real!.set.call(this, k, v);
    if (ownSave.gone) return;
    try { put(l, PRE + k, `${v}`); ownSave.full = false; } catch (e) { ownSave.full = true; throw e; }
  };
} else if (asked && real) {
  // (the real page. A tab that was open before the trial began hears of it by the store's own event)
  const first = () => {
    if (S!.setItem !== real.set) return;
    S!.setItem = function (k, v) { try { real.set.call(this, k, v); } catch (e) { let n = 0; try { n = this === localStorage ? wipe(this) : 0; } catch { /* no store */ } if (!n) throw e; real.set.call(this, k, v); } };
  };
  try { if (localStorage.getItem(BEGUN)) first(); } catch { /* no store */ }
  if (typeof addEventListener === 'function') addEventListener('storage', (e) => { if (e.key === BEGUN && e.newValue) first(); });
}
