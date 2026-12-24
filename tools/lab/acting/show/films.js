// The shown films: who stands where, what the island orders, what stands round them, and one quiet camera each.
// Places are the stage's own: x to the right, z toward the viewer, the sea begins at about z -2. Scenes: scripts/fixtures/acting/shared.ts.
const GREEN = [{ what: 'prop/Scaevola', at: [-3.6, 1.6], yaw: 30 }, { what: 'prop/Grass', at: [-2.4, 1.0] }, { what: 'prop/Rock', at: [3.1, 1.2], yaw: 40 }]
const S = (id, from, steps, more = {}) => ({ name: id, id, from, steps, ...more })
export const FILMS = [
  { name: 'dot-log', about: 'ドットが丸太を持ち上げて運ぶ', from: 0, upto: 11, items: GREEN,
    cast: [S('dot', [-1.6, -.3, 1.5], [{ stand: .6 }, { go: [0, 0], job: 'gather', dur: 3.5, holds: 'wood', data: { item: 0, what: 'wood' } }, { go: [2.6, 1] }, { stand: 1 }], { items: [{ x: 0, z: 0, ry: .3, kind: 'wood' }] })],
    cam: [{ t: 0, p: [.3, .9, 4.2], a: [-.3, .55, 0], f: 70 }] },
  { name: 'lantern-cairn', about: 'ランタンが石を拾って積む', from: 0, upto: 14, items: GREEN,
    cast: [S('lantern', [-1.8, -.2, 1.5], [{ stand: .4 }, { go: [-.3, .1], job: 'fetch', dur: 3, holds: 'stone', data: { n: 0, kind: 'stone', item: 0 } }, { go: [1, .1], job: 'stack', dur: 5, holds: '', data: { place: 'cairn', n: 1 } }, { stand: 2 }], { items: [{ x: -.3, z: .1, ry: .4, s: .9, kind: 'stone' }], slots: { cairn: [0, 1, 2, 3].map(k => ({ at: { x: 1.6, y: .1 + .22 * k, z: 0 } })) }, next: { what: 'cairn', n: 1, appears: 'now' }, solid: [{ x: 1.6, z: 0, r: .12 }] })],
    cam: [{ t: 0, p: [.3, .8, 4], a: [0, .4, 0], f: 65 }] },
  { name: 'rakko-shell', about: 'ラッコが貝を拾う', from: 0, upto: 10, items: GREEN,
    cast: [S('rakko', [-1, 0, 1.2], [{ stand: .3 }, { go: [0, .2], job: 'collect', dur: 3, holds: 'shell', data: { item: 0, what: 'shell' } }, { go: [1.6, .8] }, { stand: 1 }], { items: [{ x: 0, z: .2, ry: .4, kind: 'shell' }] })],
    cam: [{ t: 0, p: [.4, .6, 2.6], a: [-.1, .3, .1], f: 60 }] },
  { name: 'kame-coconut', about: 'カメマルがヤシの実をすくって首にのせて運ぶ', from: 0, upto: 14, items: GREEN,
    cast: [S('kame', [-1.4, 0, 1.4], [{ stand: .4 }, { go: [.2, .2], job: 'find', act: 'pick', dur: 6, holds: 'drift', set: { findKind: 0 }, data: { item: 0 } }, { go: [2, 1] }, { stand: 1 }], { items: [{ x: .2, z: .2, ry: .4, kind: 'drift0' }] })],
    cam: [{ t: 0, p: [.6, .8, 3.4], a: [0, .3, 0], f: 60 }] },
]
