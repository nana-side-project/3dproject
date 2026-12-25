// The shown films: who stands where, what the island orders, what stands round them, and one quiet camera each.
// Places are the stage's own: x to the right, z toward the viewer, the sea begins at about z -2. Scenes: scripts/fixtures/acting/shared.ts.
const S = (id, from, steps, more = {}) => ({ name: id, id, from, steps, ...more }), G = (what, x, z, yaw = 0, more = {}) => ({ what: 'prop/' + what, at: [x, -z], yaw, ...more })
const BENCH = { x: -.35, z: .2, ry: -Math.PI / 2 }
const ev = (kind, at, p, size = 1) => ({ at, e: { kind, size, at: p, who: null } })
export const FILMS = [
  /* ---------- Dot ---------- */
  { name: 'dot-log', about: 'ドットが丸太を持ち上げて運ぶ', from: .8, upto: 8.6,
    cast: [S('dot', [-1.7, -.9, 1.1], [{ go: [0, 0], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0, what: 'wood' } }, { go: [2.6, 1.6] }, { stand: 1 }], { items: [{ x: 0, z: 0, ry: 1.03, kind: 'wood' }] })],
    track: { who: 0, sm: 1.6 }, cam: [{ t: 0, p: [2.1, .85, 3.5], a: [.1, .48, 0], f: 52 }] },
  { name: 'dot-bench', about: 'ドットが作業台で木を削る', from: 1, upto: 12,
    cast: [S('dot', [1.65, .2, -Math.PI / 2], [{ stand: .05, holds: 'wood' }, { go: [BENCH.x, BENCH.z], job: 'craft', act: 'work', dur: 40, holds: 'piece', data: { place: 'bench', n: 0, what: 'wood' } }, { go: [1.6, 1.8] }, { stand: .5 }], { slots: { bench: [{ at: { x: BENCH.x, y: .495, z: BENCH.z }, q: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }] } })],
    bench: BENCH, cam: [{ t: 0, p: [-1.55, 1.4, 2.8], a: [-.02, .5, .2], f: 50 }] },
  { name: 'dot-think', about: 'ドットが考えて、当たっていたことにうなずく', from: 1.7, upto: 10.4,
    cast: [S('dot', [-1.6, -.9, 1.2], [{ go: [0, .1] }, { stand: 1.4, look: { x: .45, y: .1, z: .6 }, event: ev('first', .05, { x: .45, y: .1, z: .6 }) }, { stand: 4.2, look: { x: .45, y: .1, z: .6 }, set: { thinking: 0, thinkWhy: 'new' } }, { stand: 3, set: { thinking: -1 }, event: ev('confirmed', .2, { x: .45, y: .1, z: .6 }, 2) }], { items: [{ x: .45, z: .6, ry: .5, kind: 'drift0' }] })],
    track: { who: 0, sm: 1.5 }, cam: [{ t: 0, p: [1.6, .8, 3.4], a: [.18, .42, 0], f: 48 }] },
  /* ---------- Lantern ---------- */
  { name: 'lantern-probe', about: 'ランタンが歩いて、足で地面をたしかめる', from: .6, upto: 8.4,
    cast: [S('lantern', [-1.9, -.7, 1.2], [{ go: [.2, .2] }, { stand: .5 }, ...Array.from({ length: 96 }, (_, i) => ({ stand: .01, set: { probe: i / 96 } })), { stand: .6, set: { probe: -1 } }, { go: [2.4, 1.2] }, { stand: 1 }])],
    track: { who: 0, sm: 1.6 }, cam: [{ t: 0, p: [1.7, .6, 3.1], a: [.05, .32, 0], f: 56 }] },
  { name: 'lantern-cairn', about: 'ランタンが石を拾って積む',
    cast: [S('lantern', [1.9, -.5, -1.2], [{ go: [.4, .1], job: 'fetch', dur: 3, holds: 'stone', data: { n: 0, kind: 'stone', item: 0 } }, { go: [-1, .5], job: 'stack', dur: 5, holds: '', data: { place: 'cairn', n: 2 } }, { stand: 2 }], { items: [{ x: .4, z: .1, ry: .4, s: .9, kind: 'stone' }], slots: { cairn: [0, 1, 2, 3].map(k => ({ at: { x: -1.6, y: .1 + .22 * k, z: .7 } })) }, next: { what: 'cairn', n: 2, appears: 'now' }, solid: [{ x: -1.6, z: .7, r: .12 }] })],
    stand: [['tsumi-ishi/a', -1.6, .1, .7, 0, 1.2], ['tsumi-ishi/b', -1.6, .32, .7, 1, 1]], 
    shots: [{ from: .5, upto: 10.1, track: { who: 0, sm: 1.8 }, cam: [{ t: 0, p: [-1.6, .75, 3.5], a: [-.25, .33, 0], f: 52 }] },
      { from: 10.1, upto: 13.2, cam: [{ t: 0, p: [-2.75, .7, 3.6], a: [-1.0, .36, .3], f: 52 }] }] },   // (from the other side: there one sees the foot come down beside the pile, not in it)
  { name: 'lantern-meet', about: 'やって来たドットとランタンがあいさつする', from: 1.3, upto: 8.2,
    cast: [S('lantern', [.5, .1, -.5], [{ stand: 2.4 }, { stand: 12, look: { x: -1.1, y: .7, z: .1 }, eyes: 'dot', set: { meet: 0 } }]),
      S('dot', [-2.5, -.7, 1.2], [{ go: [-.25, .0] }, { stand: 12, eyes: 'lantern', set: { meet: 0 } }])],
    talk: [{ at: 2.9, line: { act: 'greet', frame: null, age: 0, dur: 2.2, to: 'lantern', at: null, who: 'dot', conv: 1 } }, { at: 5.2, line: { act: 'greet', frame: null, age: 0, dur: 2.6, to: 'dot', at: null, who: 'lantern', conv: 2 } }],
    cam: [{ t: 0, p: [-.05, .7, 3.6], a: [-.18, .47, 0], f: 46 }] },
  /* ---------- Rakko ---------- */
  { name: 'rakko-sea', about: 'ラッコがうにを持って浮かび上がり、あおむけで食べる', 
    cast: [S('rakko', [.2, -6, 1.2], [{ job: 'forage', act: 'swim', dur: 36, set: { food: 'urchin', hunger: .5, sleepy: .2 } }, { job: 'eat', act: 'eat', dur: 15, set: { food: 'urchin' } }], { sea: -.3, deep: 3 })],
    wet: true, shots: [{ from: 32.3, upto: 38.4, track: { who: 0, sm: 1 }, cam: [{ t: 0, p: [.75, .75, 2.5], a: [.05, -.12, 0], f: 46 }] }, { from: 43.7, upto: 47.0, track: { who: 0, sm: 1 }, cam: [{ t: 0, p: [.95, .62, 1.6], a: [.3, .0, .08], f: 34 }] }] },
  { name: 'rakko-shell', about: 'ラッコが貝を拾う',   // (a cut over the 1.3 s in which he lies still with the shell under his chin)
    cast: [S('rakko', [-1.1, -.6, 1.1], [{ go: [0, .2], job: 'collect', dur: 3.6, holds: 'shell', data: { item: 0, what: 'shell' } }, { stand: 6 }], { items: [{ x: 0, z: .2, ry: .4, kind: 'shell' }] })],
    shots: [{ from: .5, upto: 2.6, track: { who: 0, sm: 1.4 }, cam: [{ t: 0, p: [.4, .3, 2.75], a: [.12, .28, 0], f: 48 }] },
      { from: 3.9, upto: 8, cam: [{ t: 3.9, p: [1.35, .55, 2.75], a: [-.18, .36, .1], f: 52 }, { t: 8, p: [1.2, .6, 2.5], a: [-.2, .42, .1], f: 56 }] }] },
  { name: 'rakko-give', about: 'ラッコがドットに丸太を手わたす',
    cast: [S('rakko', [-1.7, .2, Math.PI / 2], [{ stand: .05, holds: 'wood' }, { go: [.42, .2], job: 'give', act: 'give', dur: 2.5, holds: '', data: { to: 'dot', what: 'wood' } }, { stand: 9, eyes: 'dot' }], { others: { dot: [.42, .201] } }),
      S('dot', [.42, .2, -Math.PI / 2], [{ stand: 60, eyes: 'rakko' }, { stand: 9, eyes: 'rakko' }])],
    talk: [{ at: 7.5, line: { act: 'received', frame: null, age: 0, dur: 2, to: 'rakko', at: null, who: 'dot', conv: 1 } }],
    shots: [{ from: 1.2, upto: 7.95, cam: [{ t: 0, p: [-.75, 1.0, 3.3], a: [-.3, .42, .2], f: 50 }] }, { from: 7.95, upto: 12.4, cam: [{ t: 0, p: [-1.15, .85, 2.35], a: [.0, .48, .2], f: 46 }] }] },
  /* ---------- Kamemaru ---------- */
  { name: 'kame-crawl', about: 'カメマルがのんびり這う', from: .4, upto: 6.4,
    cast: [S('kame', [-.9, -.5, .9], [{ go: [1.6, 1.3] }, { stand: 2 }])],
    track: { who: 0, sm: 2 }, cam: [{ t: 0, p: [1.75, .85, 2.6], a: [.05, .2, 0], f: 58 }] },
  { name: 'kame-coconut', about: 'カメマルがヤシの実をすくって首にのせて運ぶ', from: 2.6, upto: 13.6,
    cast: [S('kame', [-1.35, -.05, 1.45], [{ go: [.2, .2], job: 'find', act: 'pick', dur: 6, holds: 'drift', set: { findKind: 0 }, data: { item: 0 } }, { go: [2.4, 1.3] }, { stand: 1 }], { items: [{ x: .2, z: .2, ry: 2.25, kind: 'drift0' }] })],
    track: { who: 0, sm: 2 }, cam: [{ t: 0, p: [.5, .5, 3.1], a: [.3, .27, 0], f: 44 }] },
  { name: 'kame-glad', about: 'カメマルが何かに気づいて、うれしくなる', from: 1.1, upto: 6.9,
    cast: [S('kame', [-.4, -.1, .75], [{ stand: 1.2 }, { stand: 4.2, look: { x: .5, y: .03, z: .75 }, event: ev('first', .1, { x: .5, y: .03, z: .75 }) }, { stand: 8, event: ev('laid', .1, { x: .5, y: .03, z: .75 }) }], { items: [{ x: .5, z: .75, ry: .6, kind: 'shell' }] })],
    cam: [{ t: 0, p: [1.4, .5, 2.6], a: [-.05, .25, .1], f: 58 }] },
  // (a study, not a scene: the lids alone, moved by hand through the acting's own springs, the head held still)
  { name: 'kame-blink', about: 'カメマルのまばたき：ゆっくり、すばやく、眠そう、うれしい（斜め、正面）',
    cast: [S('kame', [0, 0, 0], [{ stand: 60 }])], face(t, c, own, CH) {
      const up = (a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x) }, go = (a, b, x, d) => up(a, b) * (1 - up(x, d)), twice = t0 => Math.max(go(t0, t0 + .35, t0 + .6, t0 + 1.1), 1.5 * go(t0 + 1.75, t0 + 1.8, t0 + 1.9, t0 + 1.95))
      for (const n of ['neckYaw', 'neckPitch', 'neckRoll', 'headYaw', 'headPitch', 'headRoll']) c[CH[n]] = 0; for (const n of ['neckUp', 'neckDown', 'neckOut']) c[own(n)] = 0; c[own('neckUp')] = .5
      const sleepy = .6 * go(3.3, 4.0, 4.6, 5.0) + .2 * go(4.0, 4.25, 4.3, 4.6), glad = go(5.2, 5.6, 6.7, 7.2); c[CH.lids] = Math.max(twice(.9), sleepy, glad, twice(7.7)); c[own('smile')] = up(5, 5.2) * (1 - up(7.2, 7.5)) },
    shots: [{ from: .5, upto: 3.2, cam: [{ t: 0, p: [.75, .5, 1.35], a: [.03, .37, .52], f: 88 }] }, { from: 3.2, upto: 5.05, cam: [{ t: 0, p: [.03, .43, 1.75], a: [0, .36, .52], f: 88 }] }, { from: 5.05, upto: 7.4, cam: [{ t: 0, p: [.75, .5, 1.35], a: [.03, .37, .52], f: 88 }] }, { from: 7.4, upto: 9, cam: [{ t: 0, p: [.03, .43, 1.75], a: [0, .36, .52], f: 88 }] }] },
  { name: 'rakko-blink', about: 'ラッコのまばたきと、ねむった目（斜め、正面）',
    cast: [S('rakko', [0, 0, 0], [{ stand: 60 }])], face(t, c, own, CH) {
      const up = (a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x) }, go = (a, b, x, d) => up(a, b) * (1 - up(x, d))
      for (const n of ['neckYaw', 'neckPitch', 'neckRoll', 'headYaw', 'headPitch', 'headRoll']) c[CH[n]] = 0
      c[CH.lids] = Math.max(go(.6, .76, .8, 1.02), go(1.5, 2.3, 2.8, 3.6), .5 * go(4, 4.5, 5, 5.4), go(5.2, 5.6, 6.5, 7)); c[own('lidLow')] = .45 * c[CH.lids] },
    shots: [{ from: .3, upto: 3.8, cam: [{ t: 0, p: [.6, .45, 1.1], a: [.06, .31, .36], f: 75 }] }, { from: 3.8, upto: 7.2, cam: [{ t: 0, p: [.03, .4, 1.3], a: [0, .31, .3], f: 75 }] }] },
]
