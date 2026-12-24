// How each kind of animal is driven today: which of the island's materials moves it, and the numbers every single animal gets.
const num = f => ({ aSwim: [f.ph ?? 0, f.rate ?? 6, 1], aBend: [f.bend ?? 0], aHide: [f.hide ?? 0], aAge: [f.age ?? .3], aShade: [1, 1] })
export const drivers = {
  fish(k, f) {
    const sp = k.all[f.sp ?? f.s], sh = k.M.SHAPES[sp.shape], shape = k.bonyFromShape(sp.shape, sh), bony = f.plain ? null : sp.model ?? shape
    if (f.old) { const m = k.M.fishMaterial(sp, false, !!f.plain, { bony: bony ?? undefined }); return [{ g: bony ? k.bonyGeometry(bony) : k.M.fishGeometry(sh), m, inst: num(f) }] }
    const src = k.M.fishMaterial(sp, false, !!f.plain, { bony: bony ?? undefined, hide: f.hide !== undefined })
    return k.G[f.s + '/' + (f.lod ?? 'near')].map(p => { const m = k.newMat(src, p, { gloss: f.gloss ?? 1 }); if (f.gill) m.uniforms.uGill = { value: new k.THREE.Vector2(...f.gill) }; return { g: p.g, m, inst: num(f) } })
  },
}
