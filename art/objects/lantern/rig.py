# Writes the body with its joints: one skin for all, every vertex on one joint, one mesh a level and material. Called from build.py; it takes the place of the kit's own writer
# (which knows neither joints nor skins) and ends the run. In the file:
#   JBody > ... : the joints, at rest = standing, all channels zero; extras: limit {min, max} (radians, x y z), pole (joint's own axes)
#   at_* : markers, children of their joints; y along a held bar towards the thumb, z out of the palm; extras of soles: len, wid (metres)
#   whole > whole__<level> > whole__<level>__<material> : skinned meshes, in the space of the rest pose
#   _AO, _NB, _PBR as in RULES.md, also in the space of the rest pose (to be turned with the joint, as normals are)
#   _RING on 'glow': angle (0 up, + towards the body's left, half turns), height (-1..1), radius (1 = the ring), part (1 ring, 2 dot). COLOR_0's alpha: 1 less how much the face behind the ring may glow
import json,os,subprocess,sys,math,numpy as np,bpy
import lib,export as X,mats
from lib import Matrix
from paths import KIT,CACHE,OUT,REPO
C=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1))); G=lambda m: C@m@C.inverted()   # Blender's frame to the island's
LEGS=dict(FL=0,FR=-90,HL=90,HR=180)   # turn (degrees, Blender's z) from the front left leg, on which all four are built: +x is the body's left
r3=lambda v:[round(float(x),5) for x in v]
LIM=dict(Body=((-.35,-.3,-.35),(.35,.3,.35)),Top=((-.30,-.5,-.28),(.30,.5,.28)),HandleBack=((-.5,0,0),(.6,0,0)),Tray=((-.12,0,-.10),(.12,0,.10)),Hip=((0,-1.9,0),(0,1.9,0)),Thigh=((-2.9,0,0),(.35,0,0)),Turn=((0,-1.7,0),(0,1.7,0)),Shin=((0,0,0),(2.75,0,0)),Foot=((-1.7,-3.15,-1.2),(1.7,3.15,1.2)),Toe=((-1.25,0,0),(.12,0,0)))
def table(REST):
    """name -> (part, parent, rest in the world)"""
    J={'JBody':('Body',None,REST['Body']),'JTop':('Top','JBody',REST['Top']),'JDot':('Dot','JTop',REST['Dot']),'JHandleBack':('HandleBack','JTop',REST['HandleBack']),'JTray':('Tray','JBody',REST['Tray'])}
    for k in 'ABC': J['JLeaf'+k]=('Leaf'+k,'JTray',REST['Leaf'+k])
    for q,a in LEGS.items():
        T=Matrix.Rotation(math.radians(a),4,'Z'); up='JBody'
        for k in('Hip','Thigh','Turn','Shin','Foot'): J['J'+k+q]=(k,up,T@REST[k]); up='J'+k+q
        for k in 'ABC':
            if q[0]=='F': J['JToe'+k+q]=('Toe'+k,'JFoot'+q,T@REST['Toe'+k])   # (the hind feet have the same shape and stay shut: their petals hang on the foot)
    return J
def legs_of(part): return part in('Hip','Thigh','Turn','Shin','Foot') or part[:3]=='Toe'
def light(o,occ,rays):
    """as the approved body had it: every corner asks for itself, 4 mm off the surface (the kit's own mending of buried corners draws dark streaks over these flat plates)"""
    co,li,nr,uv,c,lt,_=X.arr(o); A=X.mw(o); key=np.column_stack([li,np.round(nr*60).astype(int)]); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); p=(co@A[:3,:3].T+A[:3,3])[li][ix]; n=(nr@np.linalg.inv(A[:3,:3]))[ix]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    D=X.trace(occ,np.column_stack([p,n,np.zeros(len(p))]),rays,.004)[:,:8].copy(); b=D[:,:3]; D[:,:3]=b/np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-6)@X.AX.T*.5+.5; return D[inv.ravel()]
def write(o,PIECES,REST,facts):
    S=o.spec; fast='--fast' in sys.argv; bpy.context.view_layer.update(); J=table(REST); names=list(J); at={n:i for i,n in enumerate(names)}; g=X.Glb(S.get('textures')); g.J['skins']=[]
    # the joints
    N={}; sn=g.node(root=True,name='whole',extras=dict(state='whole'))
    for n,(part,up,W) in J.items():
        L=G(W) if up is None else G(J[up][2]).inverted()@G(W); q=L.to_quaternion(); ex=dict(joint=part); l=LIM.get(part[:3] if part[:3]=='Toe' else part)
        if l: ex['limit']=dict(min=list(l[0]),max=list(l[1]))
        if part=='Shin': ex['pole']=[0,.35,1]
        N[n]=g.node(parent=sn if up is None else N[up],name=n,translation=r3(L.translation),rotation=[float(x) for x in(q.x,q.y,q.z,q.w)],extras=ex)
    def mark(name,up,p,turn=(0,0,0),**ex): e=Matrix.Rotation(turn[1],4,'Y')@Matrix.Rotation(turn[0],4,'X')@Matrix.Rotation(turn[2],4,'Z'); q=e.to_quaternion(); g.node(parent=N[up],name=name,translation=r3(p),rotation=[float(x) for x in(q.x,q.y,q.z,q.w)],extras=dict(marker=name[3:],**ex))
    D=math.pi/2
    mark('at_look','JTop',(0,.110,.222)); mark('at_eye','JTop',(0,.110,.222)); mark('at_chest','JTop',(0,-.02,.215)); mark('at_light','JTop',(0,-.172,0),(D,0,0)); mark('at_stow','JBody',(0,-.164,.238)); mark('at_seat','JBody',(0,-.2025,0))
    mark('at_tray','JLeafA',(0,.0044,-.002),(-D,0,0)); mark('at_carry','JLeafA',(0,.0044,-.002),(-D,0,0))
    for q in LEGS: mark('at_sole_'+q.lower(),'JFoot'+q,(0,-facts['ankle'],0),(D,0,0),len=.096,wid=.096)
    for q in('FL','FR'): mark('at_foot_'+q.lower(),'JFoot'+q,(0,-.046,0),(D,0,0))
    if os.environ.get('PIECES'): print(sorted(((sum(len(t.vertices)-2 for t in q.data.polygons)*(4 if legs_of(p) else 1),q.name) for p,q in PIECES),reverse=True)[:int(os.environ['PIECES'])])
    # the shapes: each part shaded by itself alone, legs put down four times
    TR={}; BO={}
    ib=np.array([[G(J[n][2]).inverted()[r][c] for c in range(4) for r in range(4)] for n in names],'<f4'); ibm=g.view(ib.tobytes()); g.J['accessors'].append(dict(bufferView=ibm,componentType=5126,count=len(names),type='MAT4')); g.J['skins'].append(dict(joints=[N[n] for n in names],skeleton=N['JBody'],inverseBindMatrices=len(g.J['accessors'])-1))
    bylod={}
    for p,q in PIECES: bylod.setdefault(q['lod'],[]).append((p,q))
    ref=None
    for lod in('near','mid','far','shadow'):
        if lod not in bylod: continue
        ln=g.node(parent=sn,name=f'whole__{lod}',extras=dict(state='whole',lod=lod)); OUTM={}; parts={}
        for p,q in bylod[lod]: parts.setdefault(p,[]).append(q)
        for p,L in parts.items():
            occ=None if lod=='shadow' else np.concatenate([X.tris(q) for q in L if X.mname(q) not in('glass','glow','warm')] or [np.zeros((0,13),'<f4')])
            for q in L:
                m=X.mname(q); r=X.pull(q,None if lod=='shadow' or m in('glass','glow','warm') else light(q,occ,48 if fast else S.get('rays',192))); 
                for leg in (LEGS if legs_of(p) else (None,)):
                    if leg is None: jn=next(n for n in names if J[n][0]==p); W=G(J[jn][2])
                    else: jn=('J'+p+leg) if ('J'+p+leg) in at else 'JFoot'+leg; W=G(Matrix.Rotation(math.radians(LEGS[leg]),4,'Z')@REST[p])
                    M=np.array(W); c=dict(r); c['p']=r['p']@M[:3,:3].T+M[:3,3]; c['n']=r['n']@M[:3,:3].T; k=r['L'].copy()
                    if m not in('glass','glow','warm'): k[:,:3]=((k[:,:3]*2-1)@M[:3,:3].T)*.5+.5
                    c['L']=k; c['j']=np.full(len(r['p']),at[jn],'u1'); OUTM.setdefault('shadow' if lod=='shadow' else m,[]).append(c)
        allp=np.concatenate([c['p'] for v in OUTM.values() for c in v]); BO[lod]=(allp.min(0),allp.max(0)); W={k:X.merge(v) for k,v in OUTM.items()}
        if lod in('near','mid','far'):
            look=X.looks(W)
            if ref is None: ref=look
            else: k=np.clip(ref/np.maximum(look,1e-5),.6,1.6); [r['c'].__setitem__((slice(None),slice(0,3)),r['c'][:,:3]*k) for r in W.values()]
        for m,r in W.items():
            j=r.pop('j'); g.mesh(f'whole__{lod}__{m}' if m!='shadow' else 'whole__shadow__cast',m,r,ln,bare=m=='shadow'); pr=g.J['meshes'][-1]['primitives'][0]['attributes']; g.J['nodes'][-1]['skin']=0
            n=len(j); a=np.zeros((n,4),'u1'); a[:,0]=j; w=np.zeros((n,4),'u1'); w[:,0]=255; pr['JOINTS_0']=g.acc(a,5121,'VEC4'); pr['WEIGHTS_0']=g.acc(w,5121,'VEC4',True)
        TR[lod]=sum(len(r['i'])//3 for r in W.values()); print(lod,TR[lod],{m:len(r['i'])//3 for m,r in W.items()},{p:sum(len(t.vertices)-2 for q in L for t in q.data.polygons) for p,L in parts.items()} if lod=='near' else '')
    own=sorted({m['name'] for m in g.J['materials']}); g.J['scenes'][0]['extras']=dict(id=o.id,states=['whole'],avg={k:[round(float(x),4) for x in mats.avg(k)] for k in own},rig=facts)
    os.makedirs(OUT,exist_ok=True); raw=f'{CACHE}{o.id}.raw.glb'; out=f'{OUT}{o.id}.glb'; g.write(raw); subprocess.run(['node',KIT+'pack.mjs',raw,out],check=True); os.remove(raw); b=os.path.getsize(out); pics=sum(p['bytes'] for p in g.pic.values())
    over=[f'{l}: {n} triangles, budget {S["triangles"][l]}' for l,n in TR.items() if n>S['triangles'][l]]
    E=dict(id=o.id,name=S['name'],lane=S['lane'],file=f'models/{o.id}.glb',stateNames=['whole'],bytes=b,pictureBytes=pics,pictures=g.pic,materials=own,joints=names,states={'whole':{l:dict(triangles=TR[l],draws=len({X.mname(q) for _,q in bylod[l]}) if l!='shadow' else 1,min=r3(BO[l][0]),max=r3(BO[l][1])) for l in TR}},upto=S.get('upto'),over=over,sources=S['sources'])
    json.dump(E,open(o.dir+'entry.json','w'),indent=1,ensure_ascii=False); open(o.dir+'entry.json','a').write('\n')
    print(f'{out[len(REPO):]} {b/1e3:.0f} KB (pictures {pics/1e3:.0f} KB), {len(names)} joints','| over the budget: '+'; '.join(over) if over else ''); sys.stdout.flush(); os._exit(0)
