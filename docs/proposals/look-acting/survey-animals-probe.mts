import * as THREE from 'REPO/node_modules/three/build/three.module.js';
import { creatureKit } from 'REPO/src/robots/creatures.ts';
const m=new THREE.MeshBasicMaterial();const h:any={get:(t:any,k:any)=>k==='chibi'?new Proxy({},{get:()=>m}):m};
const kit=creatureKit(new Proxy({},h) as any);
const dt=1/60;let t=100;
function sim(r:any,secs:number,p:any,track?:(e:number)=>void){for(let e=0;e<secs;e+=dt){t+=dt;r.update(t,dt,{walk:0,...p,elapsed:e,k:Math.min(1,e/(p.dur??50))});track?.(e);}}
const box=(o:any)=>{const b=new THREE.Box3();o.updateWorldMatrix(true,true);b.setFromObject(o,true);return [b.min.y,b.max.y].map(x=>+x.toFixed(3));};
// Rakko
const R:any=kit.makeRakko();R.root.scale.setScalar(1.2);
const body=R.root.children[0];const arms=body.children.filter((c:any)=>c.type==='Group'&&Math.abs(Math.abs(c.position.x)-.072)<1e-6);
const stone=body.children.filter((c:any)=>c.isMesh&&Math.abs(c.position.y+.155)<1e-6)[0];
const wp=(o:any)=>{const v=new THREE.Vector3();o.updateWorldMatrix(true,true);o.getWorldPosition(v);return v.toArray().map((x:number)=>+x.toFixed(3));};
sim(R,4,{act:'idle'});console.log('idle ashore: stone',stone.visible,box(stone),'hand',wp(R.hand));
sim(R,4,{act:'carry',walk:1});console.log('carry ashore: stone vis',stone.visible,'hand',wp(R.hand));
sim(R,4,{act:'sit',task:'fire'});console.log('sit: hand',wp(R.hand));
function jump(from:any,to:any,name:string){sim(R,5,from);let prev=arms.map((a:any)=>a.rotation.x);let mx=0;sim(R,1.5,to,()=>{arms.forEach((a:any,i:number)=>{mx=Math.max(mx,Math.abs(a.rotation.x-prev[i]));prev[i]=a.rotation.x;});});console.log('largest foreleg jump in one frame',name,(mx*57.3).toFixed(0)+' deg');}
jump({act:'swim',wet:true},{act:'walk',walk:1},'swim>walk');jump({act:'walk',walk:1},{act:'swim',wet:true},'walk>swim');jump({act:'dive',wet:true,dur:50},{act:'eat',wet:true,food:'urchin'},'dive>eat');jump({act:'float',wet:true},{act:'sleep',wet:true},'float>sleep');jump({act:'swim',wet:true},{act:'float',wet:true},'swim>float');jump({act:'eat',wet:true},{act:'dive',wet:true},'eat>dive');
jump({act:'walk',walk:1},{act:'pick',task:'collect'},'walk>collect');jump({act:'sit'},{act:'walk',walk:1},'sit>walk');
sim(R,4,{act:'swim',wet:true});for(const s of [.3,1,2,3]){} 
let log:string[]=[];sim(R,4,{act:'float',wet:true},(e)=>{if([.25,.5,1,1.5,2,3].some(x=>Math.abs(e-x)<dt/2))log.push(e.toFixed(2)+'s '+(body.rotation.z*57.3).toFixed(0));});console.log('roll onto back',log.join(' | '));
sim(R,5,{act:'float',wet:true});log=[];sim(R,4,{act:'swim',wet:true},(e)=>{if([.5,1,2,3].some(x=>Math.abs(e-x)<dt/2))log.push(e.toFixed(1)+'s '+(body.rotation.z*57.3).toFixed(0));});console.log('roll off back',log.join(' | '));
sim(R,5,{act:'dive',wet:true,dur:40},(e)=>{});log=[];sim(R,34,{act:'dive',wet:true,dur:30,task:'forage'},(e)=>{if([2,3.5,8,20,27,30].some(x=>Math.abs(e-x)<dt/2))log.push(e.toFixed(0)+'s pitch '+(body.rotation.x*57.3).toFixed(0));});console.log('dive 30s',log.join(' | '));
sim(R,5,{act:'work',wet:true,task:'post'});let n=0,seen=0;sim(R,8,{act:'work',wet:true,task:'post'},()=>{n++;if(stone.visible)seen++;});console.log('post/nest/ledge: roll',(body.rotation.z*57.3).toFixed(0),'cracking stone shown',seen===n);
let lo=9,hi=-9;sim(R,60,{act:'groom',wet:true},()=>{lo=Math.min(lo,body.rotation.z);hi=Math.max(hi,body.rotation.z)});console.log('groom roll range',(lo*57.3).toFixed(0),(hi*57.3).toFixed(0));
// forepaw path on the ground when walking 0.35 m/s
{let z0=0,min=9,max=-9;let z=0;for(let e=0;e<8;e+=dt){t+=dt;z+=.35*dt;R.update(t,dt,{act:'walk',walk:1,stride:z});const paw=arms[0].children[1];const w=wp(paw);if(e>3){min=Math.min(min,w[2]);max=Math.max(max,w[2]);}}console.log('forepaw travel fore-aft',(max-min).toFixed(3),'m; ground covered per half stride .22 m');}
// Kame
const K:any=kit.makeKame();const kb=K.root.children[0];
sim(K,6,{act:'walk',walk:1});console.log('kame crawl box y',box(kb));
sim(K,8,{act:'swim',wet:true,walk:1,bottom:0});console.log('kame act swim, root on the ground in the shallows: box y',box(kb));
sim(K,8,{act:'graze',wet:true,bottom:1});console.log('graze pitch',(kb.rotation.x*57.3).toFixed(0));
const fr=kb.children.filter((c:any)=>c.type==='Group'&&Math.abs(Math.abs(c.position.x)-.28)<1e-6);
lo=9;hi=-9;sim(K,7,{act:'breathe',wet:true,bottom:.3},()=>{lo=Math.min(lo,fr[0].rotation.z);hi=Math.max(hi,fr[0].rotation.z)});let a=9,b=-9;sim(K,7,{act:'breathe',wet:true,bottom:.3},()=>{a=Math.min(a,fr[0].rotation.z);b=Math.max(b,fr[0].rotation.z)});console.log('fore-flipper sweep rising to breathe',((b-a)*57.3).toFixed(1)+' deg');
a=9;b=-9;sim(K,4,{act:'swim',wet:true});sim(K,8,{act:'swim',wet:true},()=>{a=Math.min(a,fr[0].rotation.z);b=Math.max(b,fr[0].rotation.z)});console.log('  swimming',((b-a)*57.3).toFixed(0)+' deg');
sim(K,8,{act:'look',wet:true,bottom:1});console.log('watching a fish on the bottom: body pitch',(kb.rotation.x*57.3).toFixed(0));
sim(K,8,{act:'pick'});console.log('kame find/shelve box',box(kb));sim(K,8,{act:'idle'});const s=new THREE.Object3D();s.position.set(0,.5,.27);console.log('shell top at z .27', (0.3*Math.sqrt(1-(.27/.48)**2)+.12).toFixed(3),'held thing at .5');
