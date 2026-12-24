// aFly: strength of the beat, its phase, folded, dive; aFly2: feet down, tail spread, head bowed, seed (src/ocean/seabird.ts)
const c = (a, p, fold, dive, feet, tail, head, turn = [0, 0, 0]) => ({ attributes: { aFly: [a, p, fold, dive], aFly2: [feet, tail, head, .3] }, place: { scale: 1, turn } })
export default { from: 'src/ocean/seabird.ts', material: "seabirdMaterial('tern', { c1: [.9,.92,.94], c2: [.98,.98,.98], bill: [.05,.05,.05], cap: 'nape' })", geometry: "seabirdGeometry('tern')",
  poses: { glide: c(0, 0, 0, 0, 0, .2, 0), down: c(.7, 3.6, 0, 0, 0, .1, 0), up: c(.7, .4, 0, 0, 0, .1, 0), hover: c(.8, 1.4, 0, 0, .4, .9, .7, [-20, 0, 0]), folded: c(0, 0, 1, 0, 0, 0, 0), dive: c(0, 0, 0, 1, 0, 0, 0, [55, 0, 0]), landing: c(.5, 1.2, 0, 0, 1, 1, .1, [-25, 0, 0]) } }
