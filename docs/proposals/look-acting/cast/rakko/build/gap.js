// how far the food is from each paw (nearest corner to surface), from mouth and body, through whole acts
(()=>{ const out=[], R=CAST0.bot, tri=new THREE.Triangle(), q=new THREE.Vector3();
const g=n=>{const r=[];R.root.traverse(o=>{if(o.isMesh&&o.name.startsWith(n))r.push(o)});return r};
const V=m=>{const p=m.geometry.attributes.position,r=[];for(let i=0;i<p.count;i++)r.push(new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));return r};
// signed by nothing: smallest distance between the corners of one and the faces of the other
const gap=(A,B)=>{let b=9;for(const x of A){const P=V(x).filter((_,i)=>i%2===0);for(const y of B){const W=V(y),I=y.geometry.index.array;for(let i=0;i<I.length;i+=3){tri.set(W[I[i]],W[I[i+1]],W[I[i+2]]);for(const p of P){if(p.distanceToSquared(W[I[i]])>(b+.03)**2)continue;tri.closestPointToPoint(p,q);const d=q.distanceTo(p);if(d<b)b=d}}}}return (b*1000).toFixed(1)};
const pos=R.root.position.clone(),rot=R.root.rotation.clone();R.root.position.set(0,0,0);R.root.rotation.set(0,0,0);
const M=[];R.root.traverse(o=>{if(o.isMesh&&o.parent.name==='head'&&/fur|nose/.test(o.name))M.push(o)});
const L=[]; for(const f of ['urchin','crab','clam'])for(const t of [2,2.5,3.0,3.4,3.9,4.3])L.push([f,{act:'eat',food:f},t,0]); for(const el of [.4,1.15,1.6,2.6,3.4,4.6,5.8])L.push(['clam',{act:'work',food:'clam',key:1},2,el]);
for(const [f,p,t,el] of L){ for(let i=200;i>=0;i--)R.update(t-i*.05,.05,{walk:0,wet:true,...p,...(el?{elapsed:Math.max(0,el-i*.05)}:{})}); R.root.updateMatrixWorld(true); const F=g(f);
 out.push(`${p.act} ${f} ${el?'el '+el:'t '+t}: pawL ${gap(F,g('pawL'))} pawR ${gap(F,g('pawR'))} face ${gap(F,M)} stone ${el?gap(F,g('stone')):'-'} | arm reach ${R.root.getObjectByName('armL').children.find(c=>/fur/.test(c.name)).scale.y.toFixed(2)} shoulder ${R.root.getObjectByName('armL').position.distanceTo(new THREE.Vector3(.074,-.07,.21)).toFixed(3)}`) }
R.root.position.copy(pos);R.root.rotation.copy(rot);return out.join('\n') })()
