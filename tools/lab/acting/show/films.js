// The shown films: who stands where, what the island orders, what stands round them, and one quiet camera each.
// Places are the stage's own: x to the right, z toward the viewer, the sea begins at about z -2. Scenes: scripts/fixtures/acting/shared.ts.
const S = (id, from, steps, more = {}) => ({ name: id, id, from, steps, ...more }), G = (what, x, z, yaw = 0, more = {}) => ({ what: 'prop/' + what, at: [x, -z], yaw, ...more })
const BENCH = { x: -.35, z: .2, ry: -Math.PI / 2 }
const ev = (kind, at, p, size = 1) => ({ at, e: { kind, size, at: p, who: null } })
export const FILMS = [
  /* ---------- Dot ---------- */
  { name: 'dot-log', about: 'ドットが丸太を持ち上げて運ぶ', from: .6, upto: 9.6,
    cast: [S('dot', [-1.7, -.9, 1.1], [{ go: [0, 0], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0, what: 'wood' } }, { go: [2.6, 1.6] }, { stand: 1 }], { items: [{ x: 0, z: 0, ry: 1.03, kind: 'wood' }] })],
    track: { who: 0, sm: 1.6 }, cam: [{ t: 0, p: [2.1, .85, 3.5], a: [.1, .48, 0], f: 52 }] },
  { name: 'dot-bench', about: 'ドットが作業台で木を削る', from: 1, upto: 12.4,
    cast: [S('dot', [1.65, .2, -Math.PI / 2], [{ stand: .05, holds: 'wood' }, { go: [BENCH.x, BENCH.z], job: 'craft', act: 'work', dur: 40, holds: 'piece', data: { place: 'bench', n: 0, what: 'wood' } }, { go: [1.6, 1.8] }, { stand: .5 }], { slots: { bench: [{ at: { x: BENCH.x, y: .495, z: BENCH.z }, q: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }] } })],
    bench: BENCH, cam: [{ t: 0, p: [-1.5, .95, 3.0], a: [-.02, .47, .2], f: 44 }] },
  { name: 'dot-think', about: 'ドットが考えて、当たっていたことにうなずく', from: .6, upto: 12.4,
    cast: [S('dot', [-1.6, -.9, 1.2], [{ go: [0, .1] }, { stand: 1.4, look: { x: .45, y: .1, z: .6 }, event: ev('first', .05, { x: .45, y: .1, z: .6 }) }, { stand: 6, look: { x: .45, y: .1, z: .6 }, set: { thinking: 0, thinkWhy: 'new' } }, { stand: 3, set: { thinking: -1 }, event: ev('confirmed', .2, { x: .45, y: .1, z: .6 }, 2) }], { items: [{ x: .45, z: .6, ry: .5, kind: 'drift0' }] })],
    track: { who: 0, sm: 1.5 }, cam: [{ t: 0, p: [1.6, .8, 3.4], a: [.18, .42, 0], f: 48 }] },
  /* ---------- Lantern ---------- */
  { name: 'lantern-probe', about: 'ランタンが歩いて、足で地面をたしかめる', from: .6, upto: 9.4,
    cast: [S('lantern', [-1.9, -.7, 1.2], [{ go: [.2, .2] }, { stand: .5 }, ...Array.from({ length: 96 }, (_, i) => ({ stand: .01, set: { probe: i / 96 } })), { stand: .6, set: { probe: -1 } }, { go: [2.4, 1.2] }, { stand: 1 }])],
    track: { who: 0, sm: 1.6 }, cam: [{ t: 0, p: [1.7, .6, 3.1], a: [.05, .32, 0], f: 56 }] },
  { name: 'lantern-cairn', about: 'ランタンが石を拾って積む', from: .5, upto: 13,
    cast: [S('lantern', [-1.9, -.5, 1.2], [{ go: [-.4, .1], job: 'fetch', dur: 3, holds: 'stone', data: { n: 0, kind: 'stone', item: 0 } }, { go: [1, .5], job: 'stack', dur: 5, holds: '', data: { place: 'cairn', n: 2 } }, { stand: 2 }], { items: [{ x: -.4, z: .1, ry: .4, s: .9, kind: 'stone' }], slots: { cairn: [0, 1, 2, 3].map(k => ({ at: { x: 1.6, y: .1 + .22 * k, z: .7 } })) }, next: { what: 'cairn', n: 2, appears: 'now' }, solid: [{ x: 1.6, z: .7, r: .12 }] })],
    stand: [['tsumi-ishi/a', 1.6, .1, .7, 0, 1.2], ['tsumi-ishi/b', 1.6, .32, .7, 1, 1]], track: { who: 0, sm: 1.8 }, cam: [{ t: 0, p: [1.6, .75, 3.5], a: [.25, .33, 0], f: 52 }] },
  { name: 'lantern-meet', about: 'やって来たドットとランタンがあいさつする', from: .5, upto: 8.7,
    cast: [S('lantern', [-.5, .1, .5], [{ stand: 2.4 }, { stand: 12, look: { x: 1.1, y: .7, z: .1 }, eyes: 'dot', set: { meet: 0 } }]),
      S('dot', [2.5, -.7, -1.2], [{ go: [.25, .0] }, { stand: 12, eyes: 'lantern', set: { meet: 0 } }])],
    talk: [{ at: 2.9, line: { act: 'greet', frame: null, age: 0, dur: 2.2, to: 'lantern', at: null, who: 'dot', conv: 1 } }, { at: 5.2, line: { act: 'greet', frame: null, age: 0, dur: 2.6, to: 'dot', at: null, who: 'lantern', conv: 2 } }],
    cam: [{ t: 0, p: [.05, .7, 3.6], a: [.18, .47, 0], f: 46 }] },
  /* ---------- Rakko ---------- */
  { name: 'rakko-sea', about: 'ラッコが海へ入り、浮かんで食べる',
    cast: [S('rakko', [-.9, -3.3, 2.8], [{ stand: .1, set: { hunger: .5, sleepy: .2 } }, { go: [.2, -8.6] }, { stand: .8 }, { job: 'eat', act: 'eat', dur: 40, set: { food: 'urchin' } }], { sea: -.3, deep: -5.5 })],
    shots: [{ from: .5, upto: 6.6, track: { who: 0, sm: 1.6 }, cam: [{ t: 0, p: [-1.9, .75, -1.9], a: [0, -.02, .05], f: 48 }] }, { from: 17, upto: 23, track: { who: 0, sm: 1 }, cam: [{ t: 0, p: [-1.75, 1.35, -1.2], a: [0, -.18, 0], f: 41 }] }] },
  { name: 'rakko-shell', about: 'ラッコが貝を拾う', from: .5, upto: 8.9,
    cast: [S('rakko', [-1.1, -.6, 1.1], [{ go: [0, .2], job: 'collect', dur: 4.2, holds: 'shell', data: { item: 0, what: 'shell' } }, { stand: 6 }], { items: [{ x: 0, z: .2, ry: .4, kind: 'shell' }] })],
    track: { who: 0, sm: 1.4 }, cam: [{ t: 0, p: [1.5, .5, 2.5], a: [.1, .32, 0], f: 48 }, { t: 4.4, p: [1.5, .5, 2.5], a: [.1, .32, 0], f: 48 }, { t: 7.6, p: [1.15, .62, 2.4], a: [.03, .42, 0], f: 54 }] },
  { name: 'rakko-give', about: 'ラッコがドットに丸太を手わたす',
    cast: [S('rakko', [-1.7, .2, Math.PI / 2], [{ stand: .05, holds: 'wood' }, { go: [.42, .2], job: 'give', act: 'give', dur: 2.5, holds: '', data: { to: 'dot', what: 'wood' } }, { stand: 9, eyes: 'dot' }], { others: { dot: [.42, .201] } }),
      S('dot', [.42, .2, -Math.PI / 2], [{ stand: 60, eyes: 'rakko' }, { stand: 9, eyes: 'rakko' }])],
    talk: [{ at: 7.5, line: { act: 'received', frame: null, age: 0, dur: 2, to: 'rakko', at: null, who: 'dot', conv: 1 } }],
    shots: [{ from: 2.7, upto: 7.9, cam: [{ t: 0, p: [-1, .8, 3.7], a: [-.06, .45, .2], f: 45 }] }, { from: 7.9, upto: 9.45, cam: [{ t: 0, p: [1.35, .8, 2.9], a: [.02, .51, .2], f: 45 }] }] },
  /* ---------- Kamemaru ---------- */
  { name: 'kame-crawl', about: 'カメマルがのんびり這う', from: .4, upto: 9.4,
    cast: [S('kame', [-.9, -.5, .9], [{ go: [1.6, 1.3] }, { stand: 2 }])],
    track: { who: 0, sm: 2 }, cam: [{ t: 0, p: [1.7, .5, 2.6], a: [.05, .22, 0], f: 60 }] },
  { name: 'kame-coconut', about: 'カメマルがヤシの実をすくって首にのせて運ぶ', from: 1.5, upto: 15.5,
    cast: [S('kame', [-1.35, -.05, 1.45], [{ go: [.2, .2], job: 'find', act: 'pick', dur: 6, holds: 'drift', set: { findKind: 0 }, data: { item: 0 } }, { go: [2.4, 1.3] }, { stand: 1 }], { items: [{ x: .2, z: .2, ry: .4, kind: 'drift0' }] })],
    track: { who: 0, sm: 2 }, cam: [{ t: 0, p: [.5, .5, 3.1], a: [.3, .27, 0], f: 44 }] },
  { name: 'kame-glad', about: 'カメマルが何かに気づいて、うれしくなる', from: .4, upto: 8,
    cast: [S('kame', [-.4, -.1, .75], [{ stand: 1.2 }, { stand: 4.2, look: { x: .5, y: .03, z: .75 }, event: ev('first', .1, { x: .5, y: .03, z: .75 }) }, { stand: 8, event: ev('laid', .1, { x: .5, y: .03, z: .75 }) }], { items: [{ x: .5, z: .75, ry: .6, kind: 'shell' }] })],
    cam: [{ t: 0, p: [1.4, .5, 2.6], a: [-.05, .25, .1], f: 58 }] },
]
