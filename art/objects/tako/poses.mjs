// uSpread 1 laid out, .25 in the den, 0 streaming behind; uWalk the wave down the arms; uJet the squeeze (src/eco/octopus.ts:136-187)
const c = (s, w, j, t, turn = [0, 0, 0], at = [0, 0, 0]) => ({ uniforms: { uSpread: s, uWalk: w, uJet: j, uTime: t, uSeed: 0 }, place: { turn, at } })
export default { from: 'src/eco/octopus.ts', material: 'octopusMaterial()', geometry: 'octopusGeometry()',
  poses: { laid: c(1, 0, 0, 0), walk1: c(1, 1, 0, 1), walk2: c(1, 1, 0, 3.1), den: c(.25, 0, 0, 2), half: c(.55, 0, .4, 1), jet: c(0, 0, 1, .2, [-37.4, 0, 0], [0, .6, 0]) } }
