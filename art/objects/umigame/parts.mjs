// The numbers of src/eco/animals.ts:176-182 (updateTurtles): t.ph the stroke, stroke its strength, rk 1 at rest
const at = (ph, stroke, rk = 0) => { const f = Math.sin(ph) * .75 * Math.min(stroke, 1.45), sw = Math.sin(ph - 1.2) * .45 * stroke, fe = Math.cos(ph) * .35 * stroke, r = Math.sin(ph * .8) * .2 * Math.max(stroke, .2) * (1 - rk * .8)
  return { fr: [fe, sw, f - .16 * rk, 'YZX'], fl: [fe, -sw, -f + .16 * rk, 'YZX'], br: [0, 0, r - .12 * rk, 'XYZ'], bl: [0, 0, -r + .12 * rk, 'XYZ'] } }
export default { poses: { up: { parts: at(1.57, 1) }, down: { parts: at(4.71, 1) }, forward: { parts: at(2.8, 1) }, back: { parts: at(5.9, 1) }, flee: { parts: at(1.57, 1.45), turn: [-20, 0, 20] }, rest: { parts: at(0, 0, 1) } } }
