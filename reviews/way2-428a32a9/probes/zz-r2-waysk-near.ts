import './node-land';
import { R } from './zz-rv-way-setup';
const G = R.pierHost.G;
for (const [x,z] of [[268,42],[265,40],[262,35],[278.6,44.8],[284,47],[282.9,46.2],[390.9,99.1],[400.2,119.6],[419,113],[227.8,19.1],[-120.3,-339.3],[-80.7,-218.9]]) { const h: any = {}; R.solids.each(x,z,3,(o:any)=>{const d=Math.hypot(o.x-x,o.z-z)-o.r; (h[o.kind] ??= []).push(+d.toFixed(2));}); console.log(x,z,'g',G(x,z).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(h).map(([k,v]:any)=>[k,[v.length,Math.min(...v)]])))); }
process.exit(0);
