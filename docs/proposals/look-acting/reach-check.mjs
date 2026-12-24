// Arithmetic behind DESIGN.md: how long Dot's fork must be, and how low/high his hands get. Run: node reach-check.mjs
const HW=1.35,HD=1.8,EAVE=2.1,OVER=.5,RY=EAVE+HW,RZ=HD-HW
const seg=(p,a,b)=>{const d=b.map((v,i)=>v-a[i]),l=d.reduce((s,v)=>s+v*v,0),t=Math.max(0,Math.min(1,p.reduce((s,v,i)=>s+(v-a[i])*d[i],0)/l));return a.map((v,i)=>v+d[i]*t)}
const pcs=[];const add=(n,a,b,lift)=>pcs.push([n,a,b,lift])
for(const s of[-1,1])add('plate',[s*HW,EAVE-.04,-HD],[s*HW,EAVE-.04,HD]);for(const z of[-HD,0,HD])add('tie',[-HW,EAVE+.04,z],[HW,EAVE+.04,z])
add('ridge(foot of king posts)',[0,EAVE+.04,-RZ],[0,EAVE+.04,RZ])
for(const[x,z,s]of[[-HW,-HD,1],[HW,-HD,1],[-HW,HD,-1],[HW,HD,-1]])add('brace',[x,EAVE-.9,z],[x,EAVE-.05,z+s*.85])
const e=(x,z)=>{const k=OVER/HW;return[x*(1+k),EAVE-OVER,z+Math.sign(z)*OVER]}
for(const[x,z]of[[-HW,-HD],[HW,-HD],[HW,HD],[-HW,HD]])add('hip rafter',e(x,z),[0,RY,Math.sign(z)*RZ])
add('rafter',[-HW-OVER,EAVE-OVER,0],[0,RY,0]);add('rafter',[HW+OVER,EAVE-OVER,0],[0,RY,0]);add('rafter',[0,EAVE-OVER,-HD-OVER],[0,RY,-RZ]);add('rafter',[0,EAVE-OVER,HD+OVER],[0,RY,RZ])
const st=[[HW+1,.4],[-.4,HD+1],[-HW-1,-.4],[.4,-HD-1]];let mx=0
pcs.forEach(([n,a,b],i)=>{const k=6+i,[sx,sz]=st[k%4];const H=[sx,.8,sz],q=seg(H,a,b),dx=q[0]-sx,dz=q[2]-sz,h=Math.max(0,Math.hypot(dx,dz)-.5),L=Math.hypot(h,q[1]-.8)+.4;mx=Math.max(mx,L);console.log(k,n.padEnd(28),'stand',st[k%4].map(v=>v.toFixed(2)).join(','),'fork point y',q[1].toFixed(2),'horizontal',Math.hypot(dx,dz).toFixed(2),'fork length',L.toFixed(2))})
console.log('longest fork, house',mx.toFixed(2))
for(let k=0;k<8;k++){const s=k/8,hx=(HW+OVER)*(1-s),y=EAVE-OVER+(RY-EAVE+OVER)*s,h=2.35-hx-.5;console.log('thatch course',k,'edge y',y.toFixed(2),'fork from side stand',(Math.hypot(Math.max(0,h),y-.8)+.4).toFixed(2))}
// Dot: hip .36, legs .32+ankle .075, shoulder .22 above the hip, arm .39 to the palm, waist bend up to 1.0 (hip lean .5 + chest .6)
for(const[drop,lean]of[[0,0],[.05,.3],[.12,.8],[.18,1.0]]){const y=.36-drop+.22*Math.cos(lean),z=.22*Math.sin(lean)-.06*(drop/.18);const low=y-.39,r=(h)=>{const d=y-h;return Math.abs(d)>.39?null:+(z+Math.sqrt(.39*.39-d*d)).toFixed(2)};console.log('Dot drop',drop,'lean',lean,'shoulder',y.toFixed(2),z.toFixed(2),'lowest',low.toFixed(2),'forward reach at y=.03/.30/.50/.70:',r(.03),r(.3),r(.5),r(.7))}
