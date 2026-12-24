// The sheets: [kept with the object?, what to draw (runs in the page: pose, shoot, sheet, level)]
export const approved = [true, () => {
  const o = { w: 900, h: 620 }, cam = (az, y, d, ty) => { const a = az * Math.PI / 180; return { p: [Math.sin(a) * d, -Math.cos(a) * d, y], a: [0, 0, ty], f: 60 } }; pose('stand')
  const rows = [['three-quarter', 32, .92, 3.3, .345], ['side', 90, .72, 3.05, .37], ['back', 204, .98, 3.3, .345], ['low, front', 8, .5, 3, .40]]
  return sheet(rows.flatMap(([t, ...c]) => [['approved', 'approved'], ['now', 'pose/stand']].map(([w, k]) => [shoot({ ...o, items: [{ what: k }], cam: cam(...c) }), w + ', ' + t])).reduce((a, x, i) => (i % 2 ? a.at(-1).push(x) : a.push([x]), a), []), 1500, .88) }]
export const tray = [true, () => {
  const cam = (az, y, d, ty, f = 60) => { const a = az * Math.PI / 180; return { p: [Math.sin(a) * d, -Math.cos(a) * d, y], a: [0, 0, ty], f } }, S = { stone: [.264, .14, .222], up: .072, at: 'at_tray' }
  pose('carry', { tray: 1, by: -.03, bz: -.02 }, S); pose('half', { tray: .5 }); pose('coco', { tray: 1, by: -.03, bz: -.02 }, { prop: 'Coconut', at: 'at_tray', k: 1, up: 0 }); pose('chart', { tray: 1, trx: .1, tx: .2 })
  return sheet([[['carry', 0, .5, 3], ['carry', 32, .92, 3.3]], [['carry', 90, .6, 3], ['chart', 28, 1.02, 3.15]], [['half', 40, .6, 2.4], ['carry', 35, .2, 1.7]]].map(r => r.map(([k, a, y, d]) => [shoot({ w: 900, h: 620, items: [{ what: 'pose/' + k }], cam: cam(a, y, d, .38) }), `${k}, camera ${y} m high, ${a} deg`])), 1500, .88) }]
export const foot = [true, () => {
  const cam = (p, a, f = 60) => ({ p: [p[0], -p[2], p[1]], a: [a[0], -a[2], a[1]], f }), S = [.264, .14, .222]
  pose('stand'); pose('ready', { yFL: .20, zFL: .52, xFL: .30, openFL: .75, bx: -.05, bz: -.05, tx: .1 }); pose('grip', { xFL: .16, yFL: .175, zFL: .62, openFL: .62, bx: -.05, bz: -.04, tx: .22, by: -.02 }, { stone: S, root: [.16, .066, .62] })
  const t = pose('totray', { xFL: .02, yFL: .505, zFL: .462, openFL: .62, poleFL: .9, tray: 1, bx: -.05, bz: -.05, tx: .05 }, { stone: S, up: .072, at: 'at_tray' }); console.log('::', JSON.stringify(t))
  const s = pose('sit', { by: -.279, bz: 0, xFL: .13, yFL: .22, zFL: .50, xFR: -.13, yFR: .22, zFR: .50, openFL: .5, openFR: .5, poleFL: .7, poleFR: .7, tx: .2 }, { stone: S, root: [0, .066, .52] }); console.log('::', JSON.stringify(s)); pose('tall', { by: .12 }); console.log('::', JSON.stringify(pose('tall', { by: .12 }).short))
  return sheet([[['stand', [1.1, .22, 1.3], [.4, .06, .4], 80], ['ready', [1.2, .3, 1.5], [.3, .16, .5], 80]], [['grip', [1.6, .7, 2.4], [0, .35, .2]], ['totray', [1.6, .7, 2.4], [0, .4, .2]]], [['totray', [.2, .6, 3], [0, .4, .2]], ['sit', [1.8, .7, 2.4], [0, .3, .2]]], [['sit', [0, .6, 3], [0, .3, .2]], ['tall', [1.6, .7, 2.6], [0, .4, 0]]]].map(r => r.map(([k, p, a, f]) => [shoot({ w: 900, h: 620, items: [{ what: 'pose/' + k }], cam: cam(p, a, f) }), k])), 1500, .88) }]
