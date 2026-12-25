// mean bar darkness of PAT 25 along the flank (y=0, z -.45..+.45) against pixel size, box-filter truth beside it
const st=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const B=[[.152,.032],[-.003,.039],[-.167,.039],[-.310,.032],[-.402,.020]];
const code=(z:number,fw:number,lim=1e9)=>{const aw=Math.min(lim,Math.max(.008,fw*.7));return Math.max(...B.map(([c,h])=>1-st(h-aw,h+aw,Math.abs(z-c))));};
const cov=(z:number,fw:number)=>{const aw=Math.max(.008,fw*.7);return Math.min(1,B.reduce((s,[c,h])=>s+Math.max(0,Math.min(z+aw,c+h)-Math.max(z-aw,c-h))/(2*aw),0));};
const mean=(f:(z:number)=>number)=>{let s=0;for(let i=0;i<4000;i++)s+=f(-.45+.9*(i+.5)/4000);return s/4000;};
const p6=mean(z=>{const b=Math.abs(((z*4.2+.1)%1+1)%1-.5);return (1-st(.1,.15,b))*(z<=.35?1:0);});
console.log('pat 6 on main mean',p6.toFixed(3));
for(const fw of [.005,.0114,.02,.03,.05,.08,.12,.2,.3]) console.log('fw',fw,'| px per unit',(1/fw).toFixed(0),'| code',mean(z=>code(z,fw)).toFixed(3),'| box',mean(z=>cov(z,fw)).toFixed(3),'| on z>.25 (head)',code(.34,fw).toFixed(2));
