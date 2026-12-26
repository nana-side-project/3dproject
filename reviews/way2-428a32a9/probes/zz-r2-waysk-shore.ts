import './node-land';
import { R, step, S0, mulberry32 } from './zz-rv-way-setup';
const G = R.pierHost.G, K = R.list.find((r: any) => r.id === 'kame'), rnd = mulberry32(11); S0.sim = Date.parse('2026-11-13T11:18:00+09:00'); step(1);
const run = (lab: string, pick: () => number[], N: number) => { const T0 = performance.now(); let n = 0, st = 0; const at: string[] = [];
 while (n < N && performance.now() - T0 < 50e3) { const [x, z] = pick(); let tx=0,tz=0; for(;;){tx=333+(rnd()*2-1)*130;tz=66+(rnd()*2-1)*90;const g=G(tx,tz);if(g>0.35&&g<1.4)break;} n++; const r=K; r.pos.set(x,G(x,z),z); r.talk=r.resume=r.path=r.goal=r.went=undefined; r.blocked=0; r.wet=false; r.hunger=0.1; r.sleepy=0.1; r.head=rnd()*6.28; r.mo.noWay=[]; r.mo.lastPlan=r.mo.search=undefined;
  const t:any=K.task={kind:'wander',x:tx,z:tz,act:'look',dur:50,t:0,arrived:false}; let s=0; for(;s<90&&K.task===t&&!t.arrived;s+=0.05){step(0.05);if(Math.hypot(K.pos.x-x,K.pos.z-z)>3)break;} if(s>=90){st++;if(at.length<8)at.push(`${K.pos.x.toFixed(1)},${K.pos.z.toFixed(1)} g${G(K.pos.x,K.pos.z).toFixed(2)}`);} }
 console.log(lab, st, 'of', n, at.join(' | ')); };
for (const [cx,cz] of [[278.6,44.8],[284,47],[282.9,46.2],[265,40]]) run(`near ${cx},${cz}`, () => [cx+rnd()*2.4-1.2, cz+rnd()*2.4-1.2], 60);
run('any strip g 0.05-0.35', () => { for(;;){const x=333+(rnd()*2-1)*110,z=66+(rnd()*2-1)*70,g=G(x,z);if(g>0.05&&g<0.35&&!R.solids.hit(x,z,{r:0.5,y0:0,y1:1,step:0.13},g))return[x,z];} }, 400);
process.exit(0);
