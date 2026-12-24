// How each kind of animal is driven today: which of the island's materials moves it, and the numbers every single animal gets.
const num = f => ({ aSwim: [f.ph ?? 0, f.rate ?? 6, 1], aBend: [f.bend ?? 0], aHide: [f.hide ?? 0], aAge: [f.age ?? .3], aShade: [1, 1] })
export const drivers = {
  fish(k, f) {
    const sp = f.s === 'kobanzame' ? k.REMORA : k.all[f.sp ?? f.s]; if (f.s === 'kobanzame') f.plain = true; const sh = k.M.SHAPES[sp.shape], shape = sh.lofted || f.plain ? null : k.bonyFromShape(sp.shape, sh), bony = f.plain ? null : sp.model ?? shape
    if (f.old) { const m = k.M.fishMaterial(sp, false, !!f.plain && f.s !== 'kobanzame', { bony: bony ?? undefined }); return [{ g: bony ? k.bonyGeometry(bony) : k.M.fishGeometry(sh), m, inst: num(f) }] }
    const src = k.M.fishMaterial(sp, false, !!f.plain && f.s !== 'kobanzame', { bony: bony ?? undefined, hide: f.hide !== undefined })
    return k.G[f.s + '/' + (f.lod ?? 'near')].map(p => { const m = k.newMat(src, p, { gloss: f.gloss ?? 1 }); if (f.gill) m.uniforms.uGill = { value: new k.THREE.Vector2(...f.gill) }; return { g: p.g, m, inst: num(f) } })
  },
  // the manta: today's shader works every disc point out afresh. `exact`: word for word as it is (then the new relief is not seen); otherwise with the one added line that keeps the relief (position minus today's resting disc) riding on it
  manta(k, f) {
    const src = k.M.mantaMaterial(false), set = m => { Object.assign(m.uniforms, { uPhase: { value: f.ph ?? 0 }, uFeed: { value: f.feed ?? 0 }, uBeat: { value: f.rate ?? 1.05 }, uAmp: { value: f.amp ?? 1 }, uMouth: { value: f.mouth ?? -1 }, uBank: { value: f.bank ?? 0 }, uAir: { value: f.air ?? 0 }, uSeed: { value: 7 } }); return m }
    if (f.old) return [{ g: k.M.MANTA_GEO, m: set(src) }]
    return k.G['whole/' + (f.lod ?? 'near')].map(p => {
      const g = p.g.clone(); for (const [n, w] of [['_aside', 'aSide'], ['_au', 'aU'], ['_av', 'aV'], ['_apart', 'aPart'], ['_aceph', 'aCeph']]) g.setAttribute(w, g.attributes[n])
      if (!f.exact) { const a = g.attributes, n = a.position.count, D = new Float32Array(n * 3), N = new Float32Array(n * 3), V = v => new k.THREE.Vector3(...v)
        for (let i = 0; i < n; i++) if (a.aPart.getX(i) < .5) { const x = a.aU.getX(i), v = a.aV.getX(i), s = a.aSide.getX(i), r = restDisc(x, v, s), nx = Math.min(.9995, Math.max(-.9995, x)), dx = V(restDisc(nx + 4e-4, v, s)).sub(V(restDisc(nx - 4e-4, v, s))), dv = V(restDisc(nx, Math.min(.99999, v + 5e-4), s)).sub(V(restDisc(nx, Math.max(1e-5, v - 5e-4), s))), m = dx.cross(dv).normalize().multiplyScalar(s)
          for (let j = 0; j < 3; j++) { D[i * 3 + j] = a.position.getComponent(i, j) - r[j]; N[i * 3 + j] = a.normal.getComponent(i, j) - m.getComponent(j) } }
        g.setAttribute('aDP', new k.THREE.BufferAttribute(D, 3)); g.setAttribute('aDN', new k.THREE.BufferAttribute(N, 3)) }
      const vs = src.vertexShader; if (!f.exact) src.vertexShader = 'attribute vec3 aDP, aDN;\n' + vs.replace('vec4 w = modelMatrix * vec4(p, 1.0);', 'if (part < 0.5) { p += aDP; n = normalize(n + aDN); } vec4 w = modelMatrix * vec4(p, 1.0);')
      if (!f.exact && src.vertexShader.length < vs.length + 60) throw Error('the line was not found'); const m = set(k.newMat(src, p, { gloss: .35, flip: 1 })); src.vertexShader = vs; return { g, m } })
  },
  // moray and sea kraits: aM = phase, how far out of the hole (moray) or wave rate (snake), gape rhythm, seed
  critter(k, f) {
    const c = k.critters, moray = f.s === 'moray', C = { moray: { pat: 1, c1: [.32, .2, .1], c2: [.92, .9, .84] }, krait: { pat: 0, c1: [.55, .62, .72], c2: [.04, .04, .05], c3: [.92, .82, .3] }, krait2: { pat: 0, c1: [.48, .55, .66], c2: [.06, .06, .08], c3: [.75, .72, .5] } }[f.s]
    if (f.s === 'hole') { const m = new k.THREE.MeshBasicMaterial(); return k.G['hole/' + (f.lod ?? 'near')].map(p => { p = { ...p, g: p.g.clone().scale(1, 1, 1 / (.075 * (f.len ?? 1.1))) } /* the island shrinks x and y by .075 of the moray's length and leaves z, in metres, alone */; return { g: p.g, m: k.newMat(k.eagle.eagleRayMaterial(), withPart(k, p), { gloss: .1 }), inst: { aRay: [0, 0, 0, 0] } } }) }
    const src = moray ? c.morayMaterial(C) : c.snakeMaterial(C), inst = { aM: moray ? [f.ph ?? 0, f.reach ?? .3, f.gape ?? 1.2, 3] : [f.ph ?? 0, 4.5, 0, 0] }
    if (f.old) return [{ g: moray ? c.MORAY_GEO : c.SNAKE_GEO, m: src, inst }]
    return k.G[f.s + '/' + (f.lod ?? 'near')].map(p => { p.g.setAttribute('aS', p.g.attributes._as); p.g.setAttribute('aA', p.g.attributes._aa); return { g: p.g, m: k.newMat(src, p, { gloss: 1.4 }), inst } })
  },
  // the eagle ray: aRay = beat phase, strength, seed, how far the tail lags
  eagle(k, f) {
    const src = k.eagle.eagleRayMaterial(), inst = { aRay: [f.ph ?? 0, f.amp ?? 0, 3, f.bend ?? 0] }
    if (f.old) return [{ g: k.eagle.EAGLERAY_GEO, m: src, inst }]
    return k.G['whole/' + (f.lod ?? 'near')].map(p => { const g = p.g.clone(); g.setAttribute('aPart', g.attributes._apart); g.setAttribute('aUp', g.attributes._aup); return { g, m: k.newMat(src, p, { gloss: .4 }), inst } })
  },
}
const withPart = (k, p) => { const n = p.g.attributes.position.count, z = new Float32Array(n); p.g.setAttribute('aPart', new k.THREE.BufferAttribute(z.map(() => 1), 1)); p.g.setAttribute('aUp', new k.THREE.BufferAttribute(z, 1)); return p }
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** disc() of src/ocean/manta.ts, which that file keeps to itself */
function restDisc(x, v, side) { const ax = Math.abs(x), h = Math.pow(Math.max(0, Math.sin(Math.PI * v)), .7), core = Math.exp(-((x / .21) ** 2)), foil = Math.pow(Math.max(0, 1 - ax), 1.2) * h, gape = Math.sqrt(Math.max(0, 1 - Math.pow(ax / .14, 4))), F = .325 - .06 * sm(0, .2, ax) - .46 * Math.pow(Math.max(0, (ax - .2) / .8), 1.28), B = -.405 + .21 * Math.pow(ax, .62)
  return [x, (.005 * (1 - sm(.14, .24, ax)) + side * .004 * gape) * (1 - sm(0, .32, v)) + (side > 0 ? .087 * core * h + .025 * foil : -.044 * core * h - .015 * foil), F * (1 - v) + B * v] }
