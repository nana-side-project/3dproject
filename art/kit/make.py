# art/make <id>: build -> check -> trace light -> match the levels -> .glb -> entry.json. (Pictures: stills.cjs, called by art/make.)
import sys,os,time,json,subprocess,importlib.util,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np
import lib,obj,export as X,mats
from obj import LODS
from paths import *
args=[a for a in sys.argv[1:] if not a.startswith('-')]; fast='--fast' in sys.argv; id_=args[0]; t0=time.time(); say=lambda *a: print(f'{time.time()-t0:6.1f}s',*a,flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); o=obj.Obj(id_); S=o.spec
sys.path.insert(0,o.dir); sp=importlib.util.spec_from_file_location('build',o.dir+'build.py'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m); m.build(o); lib.NOW.clear(); bpy.context.view_layer.update(); say('built')
# ---- checks: names, levels, sizes, triangles, materials, broken geometry
bad=[]; note=[]; BUD=S['triangles']; TR={}; BO={}; fail=bad.append
if not re.fullmatch(r'[a-z][a-z0-9-]*',id_) or S.get('id')!=id_: fail(f"id '{S.get('id')}' must be the folder's name, small letters, digits and -")
for ob in bpy.data.objects:
    if ob.type=='MESH' and not ob.get('state'): fail(f'{ob.name}: made before any o.shape(...)')
for st in o.states:
    for l in LODS:
        ms=o.meshes(st,l); n=sum(len(p.vertices)-2 for q in ms for p in q.data.polygons); TR[st,l]=n
        if not n:
            if l in S['states'][st].get('without',[]): continue
            fail(f'{st}/{l}: missing'); continue
        top=S['states'][st].get('triangles',{}).get(l,BUD[l])
        if n>top: fail(f'{st}/{l}: {n} triangles, at most {top}')
        p=o.points(st,l); lo,hi=p.min(0),p.max(0); BO[st,l]=(lo,hi)
        if not np.isfinite(p).all(): fail(f'{st}/{l}: a point that is not a number')
        F=o.frozen(st); tol=F.get('tol',.01)*(1 if l=='near' else 4 if l=='mid' else 8); tol=max(tol,.06*float(max(hi-lo))) if l=='shadow' else tol   # (a shadow shape lies a little inside: helpers.tuck)
        for k,v in(('min',lo),('max',hi),('size',hi-lo)):
            for a,(want,got) in enumerate(zip(F.get(k,[]),v)):
                if want is not None and abs(want-got)>tol: fail(f'{st}/{l}: {k} {"xyz"[a]} is {got:.4f} m, frozen at {want} (+-{tol:.3f})')
        for q in ms:
            mn=X.mname(q); co,li,nr,uv,c,lt,_=X.arr(q)
            if mats.MAT[mn]['d'] and 'tri' not in mats.MAT[mn] and l!='shadow' and not uv.any(): fail(f'{q.name}: {mn} has a picture but the mesh has no uv')
            if l=='near' and c[:,:3].max()>4: note.append(f'{q.name}: vertex colour up to {c[:,:3].max():.1f}')
def holes(q):
    """small rims in a body that is otherwise closed: a pole left open, a missing face (leaves and cards, all rim, are not meant)"""
    co=np.array([v.co[:] for v in q.data.vertices]); _,ix=np.unique(np.round(co,5),axis=0,return_inverse=True); ix=ix.ravel(); E={}; up=list(range(ix.max()+1)); at=np.zeros((ix.max()+1,3)); at[ix]=co
    def top(a,up):
        while up[a]!=a: up[a]=up[up[a]]; a=up[a]
        return a
    for p in q.data.polygons:
        r=[ix[v] for v in p.vertices]
        for a,b in zip(r,r[1:]+r[:1]):
            if a!=b: E[min(a,b),max(a,b)]=E.get((min(a,b),max(a,b)),0)+1; up[top(a,up)]=top(b,up)
    rim=[e for e,k in E.items() if k==1]; lo={}; size={}; body={}
    for a in range(len(up)): body.setdefault(top(a,up),[]).append(a)
    ring=list(range(len(up)))
    for a,b in rim: ring[top(a,ring)]=top(b,ring)
    for a in {v for e in rim for v in e}: lo.setdefault(top(a,ring),[]).append(a)
    return [at[r].mean(0) for r in lo.values() if len(r)>4 and np.ptp(at[r],axis=0).max()<.12*np.ptp(at[body[top(r[0],up)]],axis=0).max()]
for q in bpy.data.objects:
    if q.type=='MESH' and q.get('lod')=='near':
        h=holes(q)
        if h: note.append(f"{q.name}: {len(h)} small open rim(s), a hole one may see through? at island "+', '.join(str([round(float(c),3) for c in (p[0],p[2],-p[1])]) for p in (np.array(q.matrix_world@lib.Vector(x)) for x in h[:4])))
own=sorted({X.mname(q) for q in bpy.data.objects if q.type=='MESH' and q.get('lod')!='shadow'})
if len(own)>S.get('materials',4): fail(f'{len(own)} materials ({", ".join(own)}), at most {S.get("materials",4)}: each is a draw call')
for a in S.get('needs',[]):
    if a not in o.anchors: fail(f'anchor {a} is missing')
SHARED=set(mats.MAT)-getattr(mats,'OWN',set())
for k in S.get('textures') or {}:
    if k in SHARED: note.append(f"textures: '{k}' is a shared picture; at a size of its own it cannot be shared on the graphics card")
for n in note: print('note:',n)
if bad: print('\n'.join('FAIL '+b for b in bad)); sys.exit(1)
say('checked',{f'{s}/{l}':n for (s,l),n in TR.items() if n})
# ---- light, levels matched to the near shape, file
rays=48 if fast else S.get('rays',192); G=X.Glb(S.get('textures')); size=max((BO[o.states[0],'near'][1]-BO[o.states[0],'near'][0])); eps=float(np.clip(size*.002,.0002,.004)); MATCH={}
for st in o.states:
    sn=G.node(root=True,name=st,extras=dict(state=st)); ref=None; H=o.sway and BO[st,'near'][1][1]
    for l in LODS:
        ms=o.meshes(st,l)
        if not ms: continue
        ln=G.node(parent=sn,name=f'{st}__{l}',extras=dict(state=st,lod=l))
        if l=='shadow':
            for pt in sorted({q.get('part','') for q in ms}): G.mesh('__'.join(x for x in(st,l,pt,'cast') if x),'shadow',X.merge([X.pull(q,None,H) for q in ms if q.get('part','')==pt]),ln,bare=True,extras=dict(part=pt) if pt else {},pivot=o.anchors[pt]['at'] if pt in o.anchors else None)
            continue
        occ=np.concatenate([X.tris(q) for q in ms]); own_=S.get('shade')=='part'; byp={p:np.concatenate([X.tris(q) for q in ms if q.get('part','')==p]) for p in {q.get('part','') for q in ms}} if own_ else {}; P={}
        for q in ms: P.setdefault((X.mname(q),q.get('part','')),[]).append(X.pull(q,None if X.mname(q) in('glass','glow','face') else X.lightdata(q,byp[q.get('part','')] if own_ else occ,rays,eps),H))
        P={k:X.merge(v) for k,v in P.items()}; whole={}
        for (mn,pt),r in P.items(): whole[mn]=r if mn not in whole else X.merge([whole[mn],r])
        look=X.looks(whole)
        if ref is None: ref=look
        elif S.get('match',True): k=np.clip(ref/np.maximum(look,1e-5),.6,1.6); MATCH[f'{st}/{l}']=k.round(2).tolist(); [r['c'].__setitem__((slice(None),slice(0,3)),r['c'][:,:3]*k) for r in P.values()]
        for (mn,pt),r in P.items(): G.mesh('__'.join(x for x in(st,l,pt,mn) if x),mn,r,ln,extras=dict(part=pt) if pt else {},pivot=o.anchors[pt]['at'] if pt in o.anchors else None)
    say(st,'light traced, levels matched')
an=G.node(root=True,name='anchors') if o.anchors else None
for k,a in o.anchors.items():
    e=lib.Matrix.Rotation(np.radians(a['turn'][1]),4,'Y')@lib.Matrix.Rotation(np.radians(a['turn'][0]),4,'X')@lib.Matrix.Rotation(np.radians(a['turn'][2]),4,'Z'); q=e.to_quaternion(); G.node(parent=an,name='at_'+k,translation=a['at'],rotation=[q.x,q.y,q.z,q.w],extras=dict(anchor=k))
G.J['scenes'][0]['extras']=dict(id=id_,states=o.states,avg={k:[round(float(x),4) for x in mats.avg(k)] for k in own}); os.makedirs(OUT,exist_ok=True); raw=f'{CACHE}{id_}.raw.glb'; out=f'{OUT}{id_}.glb'; G.write(raw); subprocess.run(['node',KIT+'pack.mjs',raw,out],check=True); os.remove(raw)
b=os.path.getsize(out); pics=sum(p['bytes'] for p in G.pic.values()); lim=S.get('bytes',1000000)
shared={mats.MAT[k][w] for k in SHARED for w in('d','n','extra') if mats.MAT[k].get(w)}; alone=b-sum(p['bytes'] for f,p in G.pic.items() if f in shared)   # (shared pictures are to be kept once for the whole island, so they do not count here)
r3=lambda v:[round(float(x),4) for x in v]
E=dict(id=id_,name=S['name'],lane=S['lane'],file=f'models/{id_}.glb',stateNames=o.states,bytes=b,pictureBytes=pics,pictures=G.pic,materials=sorted(own),states={st:{l:dict(triangles=TR[st,l],**(dict(draws=len({(X.mname(q),q.get('part','')) for q in o.meshes(st,l)})) if l!='shadow' else dict(draws=len({q.get('part','') for q in o.meshes(st,l)}))),min=r3(BO[st,l][0]),max=r3(BO[st,l][1])) for l in LODS if TR[st,l]} for st in o.states},upto=S.get('upto'),anchors=o.anchors,sway=bool(o.sway),sources=S.get('sources',[]),matched=MATCH)
json.dump(E,open(o.dir+'entry.json','w'),indent=1,ensure_ascii=False); open(o.dir+'entry.json','a').write('\n'); subprocess.run(['node',KIT+'share.mjs',id_],check=True)   # (its pictures go to public/models/tex/, each once for all files)
say(f'{out[len(REPO):]} {b/1e3:.0f} KB (pictures {pics/1e3:.0f} KB; without the shared ones {alone/1e3:.0f} KB)')
if alone>lim: print(f'FAIL {alone} bytes without the shared pictures, at most {lim}'); sys.exit(1)
