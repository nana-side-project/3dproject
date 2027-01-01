// ?play=1 keeps an island of its own. The FIRST import of main.ts, importing nothing: it has to be in force before anything reads a save.
// Without the word in the address this file asks for the address once and does nothing else.
//  - refused together with live, film, lantern-study, newisland: a plain message, and nothing of the page starts
//  - the first time every `seaglass.*` value is copied to `play:seaglass.*` (not seaglass.ai*, nor the day logs); from then on the page's reads
//    and writes of such keys go to the copy only: what was not copied reads as empty, and the real island's save is never written
//  - the store is one purse for all pages of the site: the copy, and every later write that grows, must leave ROOM free, else it is taken back
const PRE = 'play:', BEGUN = 'play:begun', ROOM = 1 << 20;   // (ROOM: characters)
const mine = (k: string) => k.startsWith('seaglass.') && !k.startsWith('seaglass.ai');
const copied = (k: string) => mine(k) && !k.startsWith('seaglass.log.');
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search);
/** This page is the trial's. */
export const playing = asked?.get('play') === '1';
/** What the page may want to say of its save. full: a write was refused and the last good one kept. */
export const ownSave = { full: false, begun: '' };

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
/** Takes away all the trial keeps: the next opening copies the real island anew. */
export function clearOwnSave() { if (!real) return; for (const k of keysOf(localStorage)) if (k.startsWith(PRE)) real.del.call(localStorage, k); }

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
  if (!real!.get.call(l, BEGUN)) {
    clearOwnSave();   // (one cut short in the middle)
    try { for (const k of keysOf(l)) if (copied(k)) put(l, PRE + k, real!.get.call(l, k)!); put(l, BEGUN, new Date().toISOString()); }
    catch { clearOwnSave(); stop('保存の空きが足りないため、始められません。いつもの島はそのままです。', 'Too little room to keep a copy. The usual island is as it was.'); }
  }
  ownSave.begun = real!.get.call(l, BEGUN)!;
  S!.getItem = function (k) { return real!.get.call(this, this === l && mine(`${k}`) ? PRE + k : k); };
  S!.removeItem = function (k) { real!.del.call(this, this === l && mine(`${k}`) ? PRE + k : k); };
  S!.setItem = function (k, v) {
    if (this !== l || !mine(`${k}`)) return real!.set.call(this, k, v);
    try { put(l, PRE + k, `${v}`); ownSave.full = false; } catch (e) { ownSave.full = true; throw e; }
  };
}
