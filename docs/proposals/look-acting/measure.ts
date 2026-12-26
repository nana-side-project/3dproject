import * as THREE from 'three';
import { robotKit } from 'REPO/src/robots/models';
const m=()=>new THREE.MeshBasicMaterial();
const M:any={};for(const k of ['shell','accent','teal','joint','dark','glow','warm','panel','stone'])M[k]=m();
const f=(v:any)=>v.toArray().map((x:number)=>+x.toFixed(2)).join(',');
function run(p:any,secs:number,samples=60){const r=robotKit(M).makeDot();let t=0;const out:any[]=[];const N=Math.round(secs*30);
 for(let i=0;i<N;i++){t+=1/30;r.update(t,1/30,{walk:0,key:3,...p,elapsed:t,...(p.kf?{k:t/secs}:{}),...(p.v?{stride:t*p.v}:{})});
  r.root.updateMatrixWorld(true);const b=r.root.children[0];const hands:any[]=[],feet:any[]=[],tools:any[]=[];
  b.traverse((o:any)=>{if(o.geometry?.type==='RoundedBoxGeometry'&&o.material===M.accent&&o.position.y===-0.02)feet.push(new THREE.Box3().setFromObject(o));if(o.type==='Group'&&o.children.some((c:any)=>c.geometry?.parameters?.radiusTop===0.008&&c.geometry?.parameters?.height===0.06))hands.push(o.getWorldPosition(new THREE.Vector3()));
   if(o.type==='Group'&&o.visible&&o.children.length===2&&o.children[0].geometry?.parameters?.radiusTop===0.012){const h=o.children[1];tools.push(h.getWorldPosition(new THREE.Vector3()))}});
  out.push({t,hands,sole:Math.min(...feet.map(x=>x.min.y)),footz:feet.map(x=>(x.min.z+x.max.z)/2),solei:feet.map(x=>x.min.y),tools})}return out}
const rng=(a:number[])=>`${Math.min(...a).toFixed(2)}..${Math.max(...a).toFixed(2)}`;
for(const [n,p,s] of [['idle',{act:'idle'},4],['carry',{act:'carry'},4],['gather',{act:'pick',task:'gather'},3.5],['pick/plant',{act:'pick',task:'plant'},9],['work',{act:'work',task:'craft'},12],['hammer',{act:'hammer',task:'place'},7],['chop',{act:'chop',task:'chop'},12],['dig',{act:'dig',task:'till'},12],['sit',{act:'sit'},8],['sleep',{act:'sleep'},8]] as any){const o=run(p,s).slice(s>5?40:30);
 console.log(n,'| handR y',rng(o.map(x=>x.hands[1].y)),'z',rng(o.map(x=>x.hands[1].z)),'x',rng(o.map(x=>x.hands[1].x)),'| sole',rng(o.map(x=>x.sole)),o[0].tools.length?'| tool y '+rng(o.map(x=>x.tools[0].y))+' z '+rng(o.map(x=>x.tools[0].z)):'')}
// slip while walking: the lower foot's world z speed against 0.6 m/s
const w=run({act:'walk',walk:1,v:0.6},6);let slip=0,trav=0;for(let i=61;i<w.length;i++){const k=w[i].solei[0]<w[i].solei[1]?0:1;slip+=Math.abs((w[i].footz[k]-w[i-1].footz[k])+0.02);trav+=.02}console.log('walk: lower foot slides',(slip/trav*100).toFixed(0)+'% of distance; sole',rng(w.slice(60).map(x=>x.sole)));
