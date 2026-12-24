// Arithmetic behind DESIGN.md 1.5 and 2: how far the drawn body stands from the island's point, what is left to step after
// the stop, what a sign measures on the screen, and what a spring leaves of a gesture. Run: node workpoint-check.mjs
// The island stops just under .6 m short of its stand, along the way it came (residents.ts:3250).
// "worst": it came from the side away from the thing. A loose thing is itself the stand, so it always lies straight ahead.
const STOP=.59, LEAD=.2                      // the drawn body may gain or drop back by 20% of the pace while it still walks
const V={dot:.6,lantern:.8,rakko:.35,kame:.22}
const rows=[ // job, who, stand to the thing's near grip (m), root to grip (m), length of the job (s), share of it by which the hands must be there
 ['loose log','dot',0,.30,3.5,.35],['loose stone, coconut','lantern',0,.45,3,.35],['loose shell','rakko',0,.45,3,.35],['find','kame',0,.72,6,.35],
 ['bench','dot',.45,.38,45,.05],['hut post','dot',.90,.38,7,.25],['house post','dot',.80,.38,60,.05],['wall stone, near face','dot',.80,.38,40,.05],['plot, middle','dot',.80,.40,20,.1],
 ['shelf, front edge','dot',1.55,.40,4,.55],['shelf, front edge','lantern',1.55,.75,3,.55],['shelf, front edge','kame',1.55,.75,4,.55],['shelf, front edge','rakko',1.55,.50,4,.55],
 ['pier post, in the water','rakko',.80,.40,8,.3]]
console.log('job | who | worst offset | way at 20% that makes it, m and s | left to step if only 2.5 m were walked: m, s | s allowed')
for(const[j,w,st,re,dur,by]of rows){const o=st+STOP-re,left=Math.max(0,Math.abs(o)-2.5*LEAD);
 console.log(j.padEnd(26),w.padEnd(8),o.toFixed(2).padStart(6),(Math.abs(o)/LEAD).toFixed(1).padStart(6),(Math.abs(o)/LEAD/V[w]).toFixed(0).padStart(4),'|',left.toFixed(2),(left/V[w]).toFixed(1),'|',(dur*by).toFixed(1))}
const px=d=>1080/(2*d*Math.tan(35*Math.PI/180))
console.log('pixels a metre at 5, 10, 12, 20 m (70 degree lens, 1080p):',[5,10,12,20].map(d=>px(d).toFixed(0)).join(', '),'| 12 cm at 10 m',(px(10)*.12).toFixed(0),'px, 15 cm',(px(10)*.15).toFixed(0),'px, Lantern ring band 1.5 cm',(px(10)*.015).toFixed(1),'px')
// springs (as in craft-test.mjs)
const spring=(s,g,h,dt)=>{const y=2*.6931472/h,j0=s.x-g,j1=s.v+j0*y,e=Math.exp(-y*dt);s.x=e*(j0+j1*dt)+g;s.v=e*(s.v-j1*y*dt);return s.x}
for(const[n,h]of[['Dot head',.09],['Dot chest',.13],['Lantern box',.18],['Rakko head',.06],['Kamemaru neck',.45],['Kamemaru body',.6]]){const s={x:0,v:0};let t=0;while(spring(s,1,h,.005)<.9)t+=.005
 const peak=T=>{const q={x:0,v:0};let m=0;for(let u=0;u<T+2;u+=.005)m=Math.max(m,spring(q,u<T?Math.sin(Math.PI*u/T):0,h,.005));return m}
 console.log(n,'half-life',h,'s: 90% after',t.toFixed(2),'s; of a down-and-up of .7 / 1.4 / 3 s it leaves',[.7,1.4,3].map(T=>(peak(T)*100).toFixed(0)+'%').join(' / '))}
