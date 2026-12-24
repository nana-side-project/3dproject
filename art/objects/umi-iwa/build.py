"""umi-iwa: the rocks of the reef. Each stands on today's own surface (today.json), so a coral that was seated on the old rock sits on the new one: on the upper sides it stays .6 to 1.4 cm from it on average (near level; worst 2 to 6.5 cm, at sharp edges; build prints it), below and at the sides it may bite in deeper. The pinnacles leave today's cone on purpose from half height up. (Blender axes: z up)"""
import os,json; from helpers import *
import mats
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; OLD=json.load(open(HERE+'today.json'))
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def old(st): q=OLD[st]; v=np.array(q['v']); return np.stack([v[:,0],-v[:,2],v[:,1]],1),np.array(q['f'])
KIND=dict(boulder=dict(lump=1.3,pits=1.1,bed=.7),angular=dict(lump=.8,pits=.8,bed=1.1),slab=dict(lump=.7,pits=1.,bed=1.2),pinnacle=dict(lump=1.5,pits=1.,bed=1.6),pitted=dict(lump=1.,pits=2.2,bed=0.),rubble=dict(lump=.6,pits=.4,bed=.3))
def rock(st):
    v,f=old(st); k=KIND[st[:-2]]; seed=sum(map(ord,st))%50; sub=3 if len(f)>100 else 4
    bm=bmesh.new(); V_=[bm.verts.new(p) for p in v]; [bm.faces.new([V_[i] for i in t]) for t in f]; bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=2**sub-1,use_grid_fill=True); bmesh.ops.triangulate(bm,faces=bm.faces)
    for _ in range(2): bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)   # the edges a little worn
    bm.normal_update(); bm.verts.index_update(); P=np.array([q.co[:] for q in bm.verts]); N=np.array([q.normal[:] for q in bm.verts]); F=np.array([[q.index for q in t.verts] for t in bm.faces]); bm.free()
    nn=lambda f_,o=0.,z=1.: np.array([nz(*(p*[f_,f_,f_*z]+seed+o)) for p in P])
    up=S(-.02,.34,N[:,2]); side=1-up; big,mid_,fine=nn(2.3),nn(5.5,3),nn(13.,7)
    d=(.004*mid_+.004*fine)*up+side*k['lump']*(.030*(big-.35)+.022*mid_+.010*fine)
    bed=np.sin((P[:,2]+.06*nn(1.5,9))*21+seed); d-=side*k['bed']*.032*S(.25,.75,bed)*S(-.2,.3,nn(1.6,5))   # softer beds eaten back
    knob=np.array([mn.voronoi(Vector((p*7.+seed+3).tolist()))[0][0] for p in P]); kn=(1-S(.0,.52,knob))*S(-.15,.35,nn(1.7,71)); d+=kn*(.030*side+.006*up)   # small colonies long grown over: knobs in clusters
    if st.startswith('pinnacle'):   # not a cone: buttresses with bays between them, a few ledges, a blunt broken head
        zr=(P[:,2]-P[:,2].min())/np.ptp(P[:,2]); th=np.arctan2(P[:,1],P[:,0]); d+=side*(.045*np.sin(th*3+seed+2.*zr)*S(-.05,.25,zr)+.020*np.sin(th*5+seed*2-3*zr)*S(-.05,.25,zr))*(1-S(.75,.95,zr)); led=(zr*4.3+.35*nn(1.2,73)+seed*.3)%1; d+=side*(.045*S(.55,.9,led)*(1-S(.93,1.,led))-.040*S(.05,.35,led)*(1-S(.35,.7,led)))
    hole=np.zeros(len(P))
    for f_,dp in((3.6,.060),(7.5,.030),(15.,.012)):
        c=np.array([mn.voronoi(Vector((p*f_+seed).tolist()))[0][0] for p in P]); hole+=dp*(1-S(.10,.44,c))*S(-.25,.25,nn(2.,f_))
    crack=np.abs(nn(1.9,51)+.25*nn(5.,53)); cr=(1-S(.0,.13,crack))*S(-.25,.25,nn(1.3,57)); d-=cr*(.020*up+.075*side)   # deep cracks that part the block
    hole*=k['pits']; d-=np.minimum(hole,.075)*(side+up*.12)
    if st.startswith('pinnacle'): d*=1-.6*S(.30,.05,zr)   # a sound foot
    d=np.clip(d,-.125,.055 if st.startswith('pinnacle') else .024); P=P+N*d[:,None]
    if st.startswith('pinnacle'):
        z0,h_=P[:,2].min(),np.ptp(P[:,2]); at=lambda z:P[np.abs(zr-z)<.05][:,:2].mean(0); c0,c1=at(.35),at(.85); C=c0+(c1-c0)*np.clip((zr-.35)/.5,-.3,1.1)[:,None]; q=P[:,:2]-C; th=np.arctan2(q[:,1],q[:,0])
        m=1-.03*np.exp(-((zr-.30)/.16)**2)*(1+np.sin(th*2+seed))+S(.38,.78,zr)*(.20+.34*np.sin(th+seed*1.7)+.15*np.sin(th*3+seed+4*zr)); q*=m[:,None]   # a waist the waves have cut, heavy shoulders, more to one side
        r0=np.hypot(*q.T)+1e-6; want=(.13+.03*nn(6.,75))*S(.70,.90,zr); q*=(np.maximum(r0,want*S(0,.05,r0))/r0)[:,None]; P[:,:2]=C+q
        t_=np.clip((zr-.80)/.20,0,1); P[:,2]=z0+h_*(np.minimum(zr,.80)+.20*t_*(1-.55*t_))+.05*nn(4.,77)*S(.6,.9,zr)   # the head broken off, not drawn to a point
    T=BVHTree.FromPolygons([Vector(p) for p in v],[tuple(map(int,t)) for t in f])   # and where a coral can sit, never more than 1 cm from today's face
    for i,p in enumerate(P):
        q,n,_,e=T.find_nearest(Vector(p))
        if e>.010 and n[2]>.3 and not(st.startswith('pinnacle') and zr[i]>.45): P[i]=np.array(q)+(p-np.array(q))*.010/e
    # what grows on it: weed turf where light falls, pink crust on the shoulders, sponge and shade under the edge
    h=S(-.25,.45,P[:,2]); t=nn(1.7,21); u=nn(4.6,27); w=nn(3.1,33)
    c=np.ones((len(P),3))*(1.04+.07*mid_+.05*fine)[:,None]; M=lambda c,q,a:c*(1+(np.array(q)-1)*a[:,None])   # the picture has the crusts and the turf: here only where each thrives
    # every rock has its own: one lies under turf, the next is grazed bare, a third wears broad plates of pink crust
    r_=np.random.default_rng(seed*7+3); gt,gp=r_.uniform(.15,1.0),r_.uniform(.0,1.0); W=nn(1.15,61); Q_=nn(1.5,67)
    c=M(c,[.62,.70,.34],np.clip(S(.15,.75,N[:,2])*(.40+gt*.60)*S(-.45,.15,t+W*.7),0,.95)); pk=S(.02,.20,w*.5+Q_*.9-.55*S(.35,.85,N[:,2]))*S(-.75,-.2,N[:,2])*(.45+gp*.55); c=M(c,[1.12,.72,.92],pk*.8); c=M(c,[.70,.62,.48],S(.05,.5,-W)*.5); c=M(c,[1.34,1.27,1.12],S(.10,.36,u-.2*w)*.8*(1-pk)); c=M(c,[1.30,1.20,.92],kn*.6)
    c=M(c,[1.0,.60,.40],S(.26,.46,nn(3.9,45))*(1-S(-.35,.10,N[:,2]))*.85); c=M(c,[.55,.58,.70],(1-S(-.7,.1,N[:,2]))*.6)
    if 'pitted' in st: c=M(c,[1.10,1.08,1.05],np.ones(len(P))*.6)
    c*=((1-5.0*np.minimum(hole,.11)*(side*.8+.45))*(1-.70*cr)*(1-.30*S(.02,.10,-d)))[:,None]*(.50+.50*h)[:,None]; return P,F,np.clip(c,.04,1.3)
def off(a,b,F):
    """how far the points a stand from the surface b,F"""
    T=BVHTree.FromPolygons([Vector(p) for p in b],[tuple(map(int,t)) for t in F]); return np.array([T.find_nearest(Vector(p))[3] for p in a]),np.array([T.find_nearest(Vector(p))[1][2] for p in a])
mats.extra('reefrock',d='sango-eda/crust_d.png',n='sango-eda/crust_n.png',rough=.92,nstr=1.0,spec=.25,px=512,mul=(1.0,.99,.96))
DIR=np.array([(x,y,z) for x in(-1,0,1) for y in(-1,0,1) for z in(-1,0,1) if (x,y,z)!=(0,0,0)],float); DIR/=np.linalg.norm(DIR,axis=1)[:,None]
def laid(q,seed,k=.92):
    """the picture laid on from twenty-six sides, each face from the side it looks to most, so that nothing is drawn out on a slope"""
    me=q.data; vn=np.array([v.normal[:] for v in me.vertices]); co=np.array([v.co[:] for v in me.vertices]); uv=me.uv_layers[0].data
    n=np.array([vn[list(t.vertices)].mean(0)*.6+np.array(t.normal[:]) for t in me.polygons]); n/=np.linalg.norm(n,axis=1)[:,None]; W=n@DIR.T; lab=W.argmax(1); E={}
    for i,t in enumerate(me.polygons):
        for k_ in t.edge_keys: E.setdefault(k_,[]).append(i)
    nb=[[] for _ in n]
    for q_ in E.values():
        if len(q_)==2: nb[q_[0]].append(q_[1]); nb[q_[1]].append(q_[0])
    for _ in range(10):   # few and broad patches: a face joins its neighbours when it can without being drawn out more than a quarter
        for i in range(len(n)):
            c=[lab[j] for j in nb[i]]+[lab[i]]; c=[x for x in c if W[i,x]>.75]
            if c: lab[i]=max(sorted(set(c)),key=lambda x:(c.count(x),W[i,x]))
    for t,a in zip(me.polygons,lab):
        a=int(a); d=DIR[a]; e=np.cross([0,0,1.],d) if abs(d[2])<.9 else np.array([1.,0,0]); e/=np.linalg.norm(e); g=np.cross(d,e)
        for l,vi in zip(t.loop_indices,t.vertices): uv[l].uv=(co[vi]@e*k+seed*.13+(a%5)*.21,co[vi]@g*k+(a%7)*.17)
def build(o):
    for st in o.states:
        P,F,c=rock(st); o.shape(st,'near'); full=wear(add(st+'_full',P,F,'reefrock',uv=P[:,:2],col=c,smooth=180),edge=.35,dirt=.45,grain=.05,seed=3); lim=o.spec['states'][st]['triangles']
        for l in('near','mid','far','shadow'): o.shape(st,l); laid(lighter(full,min(lim.get(l,o.spec["triangles"][l]),1240)-1,f'{st}_{l}',smooth=180),len(st)+ord(st[-1]))
        bpy.data.objects.remove(full); F0=o.frozen(st)
        o.fit(st); tuck(o,st); v,f=old(st); r=[]
        for l in('near','mid','far'):
            q=o.points(st,l); q=np.stack([q[:,0],-q[:,2],q[:,1]],1); d,n=off(q,v,f); hi=(n>.35); r.append(f'{l} top {d[hi].max():.3f} (mean {d[hi].mean():.3f}) side {d[~hi].max():.3f}')
        print(' ',st,'from today:',' | '.join(r))
