// The words on the screen while one is in the body: what fits here, how far the work is, one short word at the thing, the keys, the menu, and
// for fingers a few buttons by the right thumb. It says what is done and what is in the way. It never says that a thing will hold.
import { sunk, type Gave, type Missed, type Show, type WorkName } from '../actors/person';
import { endOf, forkEnd, gapXZ, isFork, wayOf } from '../actors/hand';
import type { SeenPiece, V3, View, Why } from '../isle/types';
import type { Who } from '../actors/bodies';
import type { Keys } from './keys';

const WHY: Partial<Record<string, string>> = { gone: 'もうない', 'out-of-reach': '届かない', 'hands-full': '手がふさがっている', 'hands-empty': '何も持っていない', 'too-heavy': '重い', 'too-wide': '抱えきれない', 'touches-nothing': 'どこにも触れない', 'no-room': 'ここは狭い', 'too-hard-here': 'ここは掘れない', 'needs-edge': '近くに刃がない。貝か石を',
  'needs-cord': '近くに縄がない', 'too-thick': '太すぎる', 'too-short': '短すぎる', 'others-hand': 'ほかの手がある', 'not-dry-land': '水の中', full: 'もう置けない', tied: '結ばれている', 'not-a-deed': 'ここではできない',
  'sand-gave': '根元の砂がゆるい', 'foot-slid': '足元がすべった', 'came-off': '載せた所からはずれた', 'knot-gave': '結び目がゆるんだ', 'beside-fork': '二股からそれた', 'nothing-there': 'ここには何もない', 'far-off': '遠い。もう少し近くで', 'too-high': '高くて手が届かない' } satisfies Partial<Record<Why | Gave | Missed, string>>;
export const WORK: Record<WorkName, string> = { dig: '掘る', pack: '踏み固める', press: '砂に押し込む', cut: '切る', snap: '折る', point: '先をとがらせる', tie: '結ぶ', undo: 'ほどく', raise: '端を持ち上げる' };
const DOING: Record<string, string> = { take: '持つ', drag: '引く', set: '置く', let: '手を離す', drop: '下ろす', lie: '寝る', up: '起きる', push: '押す', ...WORK };
export const WHO: Record<Who, string> = { newcomer: '木の人形', kame: 'カメマルの大きさと力', rakko: 'ラッコの大きさと力', dot: 'ドットの大きさと力', lantern: 'ランタンの大きさと力' };
export type Weather = 'shower' | 'blow' | 'storm';
export interface PanelFrom { keys: Keys; who: Who; project(p: V3): { x: number; y: number; front: boolean } | null; sky(k: Weather | null): void; beside?: { on(): boolean; set(on: boolean): void }; light?: { now(): 'day' | 'dark' | 'light'; turn(): void }; body(w: Who): void; again(): void; leave(keep: boolean): void; /** into the body again */ enter(): void }

const HOW = ['枝や葉は、クリック（タップ）で拾い、もう一度で置きます。置いても、手を離すまでは支えています。', '砂は掘れます。深い穴に立て、周りの砂を踏み固めるほど、柱は倒れにくくなります。', '二股の枝には、別の枝を掛けられます。斜めに立て掛けた枝には、葉の束を載せられます。', '長い枝は、刃になる貝か石が近くにあれば切れます。', '持つかどうかは、手を離すまで分かりません。'];
const CSS = `
.pl{position:fixed;inset:0;z-index:40;pointer-events:none;font:14px/1.7 var(--f-body);color:#f3f7ef;text-shadow:0 1px 3px rgba(0,20,26,.75)}
.pl button{font:inherit;color:inherit;pointer-events:auto;touch-action:none;background:rgba(5,29,37,.62);border:1px solid rgba(214,238,233,.3);border-radius:10px;min-height:44px;min-width:44px;padding:4px 12px;cursor:pointer;text-shadow:none}
.pl button:focus-visible{outline:2px solid #ffd98f;outline-offset:2px}.pl button[aria-pressed=true]{background:rgba(226,214,184,.9);color:#10262b}
.pl kbd{font:12px/1 var(--f-mono);border:1px solid rgba(243,247,239,.45);border-radius:4px;padding:1px 5px;margin-right:6px;text-shadow:none}
.pl-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fffdf2;box-shadow:0 0 0 1px rgba(0,20,26,.55)}
.pl-dot.on{width:12px;height:12px;margin:-6px;background:transparent;border:2px solid #fffdf2}
.pl-works{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:min(680px,94vw)}
.pl-works button{min-height:40px;padding:2px 12px}.pl-works button.no{opacity:.62}
.pl-do{position:absolute;left:50%;bottom:86px;transform:translateX(-50%);width:200px;text-align:center;padding:2px 12px 8px;border-radius:10px;background:rgba(5,29,37,.5)}.pl-do i{display:block;height:4px;border-radius:2px;background:rgba(255,253,242,.28)}.pl-do i b{display:block;height:100%;border-radius:2px;background:#fffdf2}
.pl-word{position:absolute;left:0;top:0;padding:2px 10px;border-radius:8px;background:rgba(5,29,37,.72);white-space:nowrap}
.pl-name{position:absolute;left:0;top:0;font-size:12.5px;padding:0 8px;border-radius:7px;background:rgba(5,29,37,.5);white-space:nowrap}
.pl-keys{position:absolute;left:16px;bottom:16px;font-size:12.5px;line-height:1.95;padding:6px 12px;border-radius:10px;background:rgba(18,32,38,.42)}.pl-keys p{margin:0}
.pl-top{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));display:flex;gap:8px}.pl-say{width:max-content;word-break:auto-phrase;text-wrap:balance;position:absolute;left:50%;top:64px;transform:translateX(-50%);max-width:min(560px,92vw);text-align:center;padding:6px 14px;border-radius:10px;background:rgba(5,29,37,.66)}
.pl-touch{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:grid;grid-template-columns:repeat(2,minmax(72px,auto));gap:8px}.pl-touch .wide{grid-column:1/3;min-height:58px}
.pl-stick{position:absolute;width:112px;height:112px;margin:-56px;border-radius:50%;border:1px solid rgba(243,247,239,.5);background:rgba(5,29,37,.25)}.pl-stick i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px;border-radius:50%;background:rgba(243,247,239,.6)}
.pl-menu{position:absolute;inset:0;display:grid;place-items:center;background:rgba(3,22,29,.55);pointer-events:auto;text-shadow:none}.pl-menu>div{width:min(520px,92vw);max-height:88vh;overflow:auto;padding:18px 20px;border-radius:14px;background:#0a2a33;border:1px solid rgba(214,238,233,.2)}
.pl-menu h2{font-size:17px;margin:0 0 8px;font-weight:600}.pl-menu h3{font-size:13px;margin:14px 0 6px;font-weight:500;opacity:.8}.pl-menu p{margin:4px 0;font-size:13px}.pl-menu .row{display:flex;flex-wrap:wrap;gap:8px}.pl-menu button{touch-action:manipulation}
body.in-body :is(.hud,#reveal,#minimap,#pip,#newMark,#capRing,#tapRing,#caption){display:none!important}body.in-body canvas#scene{cursor:crosshair}
.pl.touch .pl-works{left:40%;max-width:38vw}.pl.touch .pl-do{left:40%}
@media (pointer:coarse),(max-width:720px){.pl-keys{display:none}}
`;
const el = (cls: string, tag = 'div') => { const d = document.createElement(tag); d.className = cls; return d; };
const btn = (text: string, on: () => void, more: Partial<HTMLButtonElement> = {}) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = on; return Object.assign(b, more); };

export function makePanel(o: PanelFrom) {
  const root = el('pl'); root.lang = 'ja'; const css = document.createElement('style'); css.textContent = CSS; document.head.append(css); document.body.append(root);
  const dot = el('pl-dot'), works = el('pl-works'), word = el('pl-word'), name = el('pl-name'), doing = el('pl-do'), keys = el('pl-keys'), top = el('pl-top'), said = el('pl-say'), touch = el('pl-touch'), stick = el('pl-stick'), menu = el('pl-menu'); said.setAttribute('role', 'status'); word.setAttribute('role', 'status'); menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'メニュー');
  stick.append(document.createElement('i')); doing.innerHTML = '<span></span><i><b></b></i>'; root.append(dot, stick, name, word, doing, works, keys, touch, top, said, menu);
  let hintsOn = true, sayT = 0, drawn = '', drawnKeys = '', onIt = false;
  const say = (t: string, s = 6) => { said.textContent = t; said.hidden = !t; sayT = s; };
  top.append(btn('メニュー', () => open(menu.hidden)));

  /* ---------- fingers ---------- */
  const work = btn('作業', () => {}, { className: 'wide' }), held = (d: boolean) => (e: PointerEvent) => { e.preventDefault(); if (d) try { work.setPointerCapture(e.pointerId); } catch { /* made up */ } o.keys.touch = true; o.keys.keep(d); };
  work.addEventListener('pointerdown', held(true)); work.addEventListener('pointerup', held(false)); work.addEventListener('pointercancel', held(false)); work.addEventListener('contextmenu', (e) => e.preventDefault());
  const bLet = btn('手を離す', () => o.keys.press('let')), bDown = btn('下ろす', () => o.keys.press('down')), bEnds = btn('反対の端', () => o.keys.press('ends')), bPush = btn('押す', () => o.keys.press('push')), bLie = btn('寝る', () => o.keys.press('lie')); touch.append(work, bLet, bDown, bEnds, bPush, bLie);

  /* ---------- the menu ---------- */
  let wasLocked = false;   // (the mouse goes back to looking about when the menu is shut, if it did so before)
  const open = (on: boolean) => { if (on === !menu.hidden) return; menu.hidden = !on; if (!on && wasLocked && onIt) o.keys.lockAgain(); if (on) { wasLocked = o.keys.locked; o.keys.loose(); fill(); (menu.querySelector('button') as HTMLElement | null)?.focus(); } };
  const line = (t: string) => { const p = document.createElement('p'); p.textContent = t; return p; }, head = (t: string) => { const h = document.createElement('h3'); h.textContent = t; return h; }, row = (...b: HTMLElement[]) => { const r = el('row'); r.append(...b); return r; };
  let sure: '' | 'again' | 'clear' = '';
  function fill() {
    const b = el(''), h = document.createElement('h2'); h.textContent = '浜の試し'; const shut = (f: () => void) => () => { f(); open(false); };
    b.append(h, row(btn(onIt ? 'つづける' : '体に戻る', shut(() => { if (!onIt) o.enter(); })), btn(hintsOn ? '操作の説明を消す' : '操作の説明を出す', () => { hintsOn = !hintsOn; fill(); })),
      head('この浜でできること'), ...HOW.map(line), ...(o.light ? [head('明かり（見た目だけ）'), row(btn(o.light.now() === 'day' ? '今の時刻の明るさに戻す' : '昼の明るさで見る', shut(() => o.light!.turn())))] : []),
      head('天気（記録から。試し）'), row(btn('雨', shut(() => o.sky('shower'))), btn('風', shut(() => o.sky('blow'))), btn('嵐', shut(() => o.sky('storm'))), btn('今日の空に戻す', shut(() => o.sky(null)))),
      head('体'), row(...(Object.keys(WHO) as Who[]).map((w) => { const q = btn(WHO[w], shut(() => o.body(w))); q.setAttribute('aria-pressed', String(w === o.who)); return q; })), line('大きさ、速さ、力だけを借りた人形です。四人本人ではありません。'),
      ...(o.beside ? [head('となり'), row(btn(o.beside.on() ? 'もう一人を休ませる' : 'もう一人を呼ぶ', shut(() => o.beside!.set(!o.beside!.on())))), line('考えず、覚えず、決まった手順だけで、雨を避ける所を作る人形です。あなたと同じ枝と葉を使います。')] : []),
      head('この浜のこと'), line('枝、落ち葉、縄12m、刃になる貝と石は、試しのために最初に一度だけ置きました。なくなれば終わりです。'), line('四人もこの島で暮らしていますが、まだこれらの物は見えていません。'), line('物の強さは、まだ仮の数字です。いつもの島の保存には触れません。'),
      head('終わる'), row(btn(sure === 'again' ? '本当に浜をやり直す' : '浜をやり直す', () => { if (sure === 'again') o.again(); else { sure = 'again'; fill(); } }), btn('体から出る', shut(() => o.leave(true))), btn(sure === 'clear' ? '本当に消して、いつもの島へ' : '消して、いつもの島へ', () => { if (sure === 'clear') o.leave(false); else { sure = 'clear'; fill(); } })), line(sure ? '作ったものは消えます。' : 'やり直すと、いつもの島をもう一度写して始めます。'));
    menu.replaceChildren(b);
  }
  menu.addEventListener('click', (e) => { if (e.target === menu) open(false); });
  menu.hidden = true; say('');

  return {
    say, get menuOpen() { return !menu.hidden; }, toggle() { sure = ''; open(menu.hidden); }, enter(on: boolean) { onIt = on; document.body.classList.toggle('in-body', on); for (const e of [dot, works, name, word, doing, keys, touch, stick]) e.hidden = !on; drawn = drawnKeys = '?'; },
    /** Once a frame. */
    draw(v: View | null, show: Show, dt: number) {
      if (sayT > 0 && (sayT -= dt) <= 0) said.hidden = true; if (!onIt || !v) return; const k = o.keys, me = v.me, set = v.pieces.find((p) => p.id === me.hold)?.at.on === 'set';
      dot.hidden = k.touch || (!k.locked && !document.pointerLockElement && k.free);
      const d = show.goesOn ? me.doing : null; doing.hidden = !d; if (d) { (doing.firstElementChild as HTMLElement).textContent = depth(v, d.do) || (d.do === 'take' && show.pulls ? '抜く' : DOING[d.do]) || ''; ((doing.lastElementChild as HTMLElement).firstElementChild as HTMLElement).style.width = `${Math.round(d.share * 100)}%`; }
      const s = JSON.stringify([show.works, show.chosen, k.touch]); if (s !== drawn) { drawn = s; works.replaceChildren(...show.works.map((w, n) => { const b = btn('', () => k.press(`w${n + 1}` as 'w1')); b.append(...(k.touch ? [] : [Object.assign(document.createElement('kbd'), { textContent: String(n + 1) })]), WORK[w.name] + (w.act ? '' : `（${WHY[w.no!] ?? ''}）`)); b.classList.toggle('no', !w.act); b.setAttribute('aria-pressed', String(n === show.chosen)); return b; })); }
      works.hidden = k.touch && show.works.length === 1 && !!show.works[0].act;   // (the one broad button says it already)
      const w = show.word, p = w && o.project(w.at); word.hidden = !(w && p && p.front); if (w && p) { word.textContent = WHY[w.why] ?? ''; word.style.transform = `translate(${Math.round(Math.max(60, Math.min(innerWidth - 60, p.x)))}px,${Math.round(Math.max(40, Math.min(innerHeight - 60, p.y - 30)))}px) translateX(-50%)`; }
      const [told, where] = d ? ['', null] : sign(v, show), c = where ? o.project(where) : null; dot.classList.toggle('on', !!show.aim || (!!show.place && show.place.what !== 'sand')); name.hidden = !(c && c.front && told); if (c && told) { name.textContent = told; name.style.transform = `translate(${Math.round(Math.max(70, Math.min(innerWidth - 70, c.x)))}px,${Math.round(Math.max(40, Math.min(innerHeight - 90, c.y + 16)))}px) translateX(-50%)`; }
      touch.hidden = !k.touch; root.classList.toggle('touch', k.touch); if (k.touch) { work.textContent = show.works[show.chosen] ? show.goesOn ? 'やめる' : WORK[show.works[show.chosen].name] : '作業'; bLet.disabled = bDown.disabled = bEnds.disabled = !me.hold && !me.drags; bLie.textContent = me.lies ? '起きる' : '寝る'; for (const b of [bLet, bDown, bEnds]) b.style.opacity = b.disabled ? '.4' : ''; }
      stick.hidden = !k.stick; if (k.stick) { stick.style.left = `${k.stick.x0}px`; stick.style.top = `${k.stick.y0}px`; (stick.firstElementChild as HTMLElement).style.transform = `translate(${k.stick.x - k.stick.x0}px,${k.stick.y - k.stick.y0}px)`; }
      keys.hidden = !hintsOn || k.touch; const rows = hints(!!me.hold, set, !!me.drags, me.lies, show, k), t = JSON.stringify(rows); if (t !== drawnKeys) { drawnKeys = t; keys.replaceChildren(...rows.map(([key, what]) => { const q = document.createElement('p'), b = document.createElement('kbd'); b.textContent = key; q.append(b, what); return q; })); }
    },
  };
}
/** What is at the aim, in a few words: the thing and how far it is to the next post; with something in the hand, the place it would go to. Lengths are only told, as an eye would tell them: what will do is for the one who builds. */
function sign(v: View, show: Show): [string, V3 | null] {
  const m = (d: number) => `${d.toFixed(1)} m`, held = v.pieces.find((q) => q.id === v.me.hold), posts = v.pieces.filter((q) => q.shape === 'rod' && q.at.on === 'work' && Math.abs(wayOf(q.at.pose.q)[1]) > 0.85), next = (p: V3, but?: string) => { let d = 5; for (const q of posts) if (q.id !== but) d = Math.min(d, gapXZ(q.at.pose.p, p)); return d < 5 && d > 0.2 ? `　隣の柱まで ${m(d)}` : ''; };
  const free = posts.filter((q) => isFork(q) && !v.joints.some((j) => j.kind === 'fork' && j.b === q.id && j.a !== held?.id)), span = () => { let d = 5; for (const q of free) for (const r of free) if (q.id < r.id) d = Math.min(d, gapXZ(endOf(q, forkEnd(q)), endOf(r, forkEnd(r)))); return d < 5 ? `　柱の間 ${m(d)}` : ''; };
  if (held) {
    const p = show.place; if (held.at.on === 'set' && !p) return ['手で支えている', held.at.pose.p]; if (!p) return ['', null]; const far = p.high ? '　高くて届かない' : p.far ? (held.at.on === 'set' ? '　手が届かない' : '　歩いて行く') : '', pole = held.shape === 'rod' && !isFork(held);
    if (p.what === 'fork') return [`二股に掛ける　この枝 ${m(held.len)}${span()}${far}`, p.at]; if (p.what === 'hole') return [`穴に立てる${next(p.at, held.id)}${far}`, p.at]; if (p.what === 'on') return [`この上に置く${far}`, p.at]; return [pole && span() ? `砂に置く　この枝 ${m(held.len)}${span()}${far}` : `砂に置く${far}`, p.at];
  }
  const a = show.aim, x = a && v.pieces.find((q) => q.id === a.id); if (a && x) return [named(x) + (sunk(v, x.id) ? `　立っている。取ると抜ける${next(x.at.pose.p, x.id)}` : x.shape === 'rod' && !isFork(x) && x.len > 1 && x.at.on !== 'work' ? span() : ''), a.at];
  return show.sand && show.works.some((w) => w.name === 'dig') && next(show.sand) ? [next(show.sand).trim(), show.sand] : ['', null];
}
/** What one points at, as a hand would judge it: what it is, how long, whether one can carry it. */
function named(x: SeenPiece) {
  const what = x.shape === 'bundle' ? '葉の束' : x.shape === 'cord' ? '縄' : x.shape === 'plate' ? '貝' : x.shape === 'stone' ? '石' : x.shape === 'litter' ? '木くず' : x.ends.includes('fork') ? '二股の枝' : x.stuff === 'drift-wood' ? '流木' : '枝';
  return `${what}${x.shape === 'rod' || x.shape === 'cord' ? `　${x.len.toFixed(1)} m` : ''}${x.edge ? '　刃がある' : ''}${x.heft === 'no' ? '　重くて動かない' : x.heft === 'drag' ? '　引ける' : x.heft === 'heavy' ? '　重い' : ''}`;
}
/** How deep the hole in hand is by now: it is for the one who digs to say when it is enough. */
function depth(v: View, d: string) { if (d !== 'dig') return ''; const h = [...v.holes].sort((a, b) => Math.hypot(a.p[0] - v.me.p[0], a.p[2] - v.me.p[2]) - Math.hypot(b.p[0] - v.me.p[0], b.p[2] - v.me.p[2]))[0]; return h ? `掘る　深さ ${Math.round(h.deep * 100)} cm` : ''; }
/** The keys that mean something now, and no more. */
function hints(hold: boolean, set: boolean, drags: boolean, lies: boolean, show: Show, k: { locked: boolean; free: boolean }): [string, string][] {
  const l: [string, string][] = []; if (lies) return [['C', '起きる'], ['M', 'メニュー']];
  l.push(['W A S D', '歩く、泳ぐ']); if (!k.locked) l.push(k.free ? ['ドラッグ', '見回す（V で固定）'] : ['クリック', 'マウスで見回す']);
  if (hold && !set) l.push(['左クリック', show.grasp ? 'そこへ持ち上げる' : 'そこに置いてみる（手は離さない）']); if (hold) l.push(['ホイール・Q E', '向きを回す'], ['Shift＋ホイール・Z X', '先を上げ下げ'], ['R', '反対の端']); if (set) l.push(['左クリック', '置き直す'], ['F', '手を離す']); if (hold) l.push(['右クリック', '下ろす']);
  if (drags) l.push(['F', '手を離す']); if (!hold && !drags) { l.push(['左クリック', '持つ、引く'], ['G', '押してみる'], ['C', '寝る']); } if (show.works.length) l.push(['Space', show.goesOn ? 'やめる' : `${WORK[show.works[show.chosen]?.name] ?? '作業'}（もう一度押すと、やめる）`]); l.push(['M', 'メニュー']); return l;
}
