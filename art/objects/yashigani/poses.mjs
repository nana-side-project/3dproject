// aCr: gait phase, speed 0..1, sunk 0..1, eyes 0..1 (up); aCr2: seed, size, colour (src/ocean/crab.ts)
const c = (ph, run, sunk, eyes) => ({ attributes: { aCr: [ph, run, sunk, eyes], aCr2: [.5, 1, .3, 0] }, uniforms: { uCamPos: [0, .6, 1.4] } })
export default { from: 'src/ocean/crab.ts', material: "crabMat('coconut')", geometry: "coconutGeo()",
  poses: { rest: c(0, 0, 0, 1), run1: c(.9, 1, 0, 1), run2: c(2.6, 1, 0, 1), run3: c(4.3, 1, 0, 1), eyesdown: c(0, 0, 0, 0), sinking: c(0, 0, .35, 1), far: { ...c(0, 0, 0, 1), uniforms: { uCamPos: [0, 4, 30] } } } }
