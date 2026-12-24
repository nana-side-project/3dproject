"""umi-iwa: the rocks of the reef. Each stands on today's own surface (today.json), so a coral that was seated on the old rock sits on the new one: on the upper sides it stays .6 to 1.4 cm from it on average (near level; worst 2 to 6.5 cm, at sharp edges; build prints it), below and at the sides it may bite in deeper. (Blender axes: z up)"""
import os,json; from helpers import *
import mats
from mathutils.bvhtree import BVHTree
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; OLD=json.load(open(HERE+'today.json'))
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def old(st): q=OLD[st]; v=np.array(q['v']); return np.stack([v[:,0],-v[:,2],v[:,1]],1),np.array(q['f'])
KIND=dict(boulder=dict(lump=1.,pits=.8,bed=.3),angular=dict(lump=.5,pits=.5,bed=.8),slab=dict(lump=.5,pits=.7,bed=1.),pinnacle=dict(lump=.8,pits=.8,bed=.9),pitted=dict(lump=1.,pits=2.2,bed=0.),rubble=dict(lump=.6,pits=.4,bed=.3))
def rock(st):
    v,f=old(st); k=KIND[st[:-2]]; seed=sum(map(ord,st))%50; sub=3 if len(f)>100 else 4
    bm=bmesh.new(); V_=[bm.verts.new(p) for p in v]; [bm.faces.new([V_[i] for i in t]) for t in f]; bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=2**sub-1,use_grid_fill=True); bmesh.ops.triangulate(bm,faces=bm.faces)
    for _ in range(2): bmesh.ops.smooth_vert(bm,verts=bm.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)   # the edges a little worn
    bm.normal_update(); bm.verts.index_update(); P=np.array([q.co[:] for q in bm.verts]); N=np.array([q.normal[:] for q in bm.verts]); F=np.array([[q.index for q in t.verts] for t in bm.faces]); bm.free()
    nn=lambda f_,o=0.,z=1.: np.array([nz(*(p*[f_,f_,f_*z]+seed+o)) for p in P])
    up=S(-.02,.34,N[:,2]); side=1-up; big,mid_,fine=nn(2.3),nn(5.5,3),nn(13.,7)
    d=(.004*mid_+.004*fine)*up+side*k['lump']*(.030*(big-.35)+.022*mid_+.010*fine)
    bed=np.sin((P[:,2]+.06*nn(1.5,9))*21+seed); d-=side*k['bed']*.032*S(.25,.75,bed)*S(-.2,.3,nn(1.6,5))   # softer beds eaten back
    hole=np.zeros(len(P))
    for f_,dp in((3.6,.060),(7.5,.030),(15.,.012)):
        c=np.array([mn.voronoi(Vector((p*f_+seed).tolist()))[0][0] for p in P]); hole+=dp*(1-S(.10,.44,c))*S(-.25,.25,nn(2.,f_))
    crack=np.abs(nn(1.9,51)+.25*nn(5.,53)); cr=(1-S(.0,.13,crack))*S(-.25,.25,nn(1.3,57)); d-=cr*(.020*up+.075*side)   # deep cracks that part the block
    hole*=k['pits']; d-=np.minimum(hole,.075)*(side+up*.12)
    d=np.clip(d,-.085,.014); P=P+N*d[:,None]
    T=BVHTree.FromPolygons([Vector(p) for p in v],[tuple(map(int,t)) for t in f])   # and where a coral can sit, never more than 1 cm from today's face
    for i,p in enumerate(P):
        q,n,_,e=T.find_nearest(Vector(p))
        if e>.010 and n[2]>.3: P[i]=np.array(q)+(p-np.array(q))*.010/e
    # what grows on it: weed turf where light falls, pink crust on the shoulders, sponge and shade under the edge
    h=S(-.25,.45,P[:,2]); t=nn(1.7,21); u=nn(4.6,27); w=nn(3.1,33)
    c=np.ones((len(P),3))*(1.04+.07*mid_+.05*fine)[:,None]; M=lambda c,q,a:c*(1+(np.array(q)-1)*a[:,None])   # the picture has the crusts and the turf: here only where each thrives
    # every rock has its own: one lies under turf, the next is grazed bare, a third wears broad plates of pink crust
    r_=np.random.default_rng(seed*7+3); gt,gp=r_.uniform(.15,1.0),r_.uniform(.0,1.0); W=nn(1.15,61); Q_=nn(1.5,67)
    c=M(c,[.70,.76,.46],np.clip(up*(.25+gt*.75)*S(-.45,.30,t+W*.7),0,.85)); c=M(c,[1.12,.74,.80],S(.12,.34,w*.6+Q_)*S(-.5,.2,N[:,2])*gp*.85); c=M(c,[.80,.74,.62],S(.05,.5,-W)*.45); c=M(c,[1.18,1.14,1.06],S(.05,.45,u-.2*w)*.6)
    c=M(c,[1.0,.62,.42],S(.30,.52,nn(3.9,45))*(1-S(-.35,.05,N[:,2]))*.7); c=M(c,[.62,.64,.72],(1-S(-.7,.1,N[:,2]))*.6)
    if 'pitted' in st: c=M(c,[1.10,1.08,1.05],np.ones(len(P))*.6)
    c*=((1-3.6*np.minimum(hole,.11)*(side*.8+.45))*(1-.55*cr))[:,None]*(.50+.50*h)[:,None]; return P,F,np.clip(c,.04,1.3)
def off(a,b,F):
    """how far the points a stand from the surface b,F"""
    T=BVHTree.FromPolygons([Vector(p) for p in b],[tuple(map(int,t)) for t in F]); return np.array([T.find_nearest(Vector(p))[3] for p in a]),np.array([T.find_nearest(Vector(p))[1][2] for p in a])
mats.extra('reefrock',d='sango-eda/crust_d.png',n='sango-eda/crust_n.png',rough=.92,nstr=1.0,spec=.25,px=512,mul=(1.0,.99,.96))
def three(q,seed,k=.92):
    """the picture laid on from three sides, each face from the side it looks to most"""
    me=q.data; vn=np.array([v.normal[:] for v in me.vertices]); co=np.array([v.co[:] for v in me.vertices]); uv=me.uv_layers[0].data
    for t in me.polygons:
        n=np.abs(vn[list(t.vertices)].mean(0)+np.array(t.normal[:])*.5)*[1,1,1.25]; a=int(n.argmax()); i,j=[(1,2),(0,2),(0,1)][a]
        for l,vi in zip(t.loop_indices,t.vertices): uv[l].uv=(co[vi][i]*k+a*.37+seed*.13,co[vi][j]*k+a*.21)
def build(o):
    for st in o.states:
        P,F,c=rock(st); o.shape(st,'near'); full=wear(add(st+'_full',P,F,'reefrock',uv=P[:,:2],col=c,smooth=180),edge=.35,dirt=.45,grain=.05,seed=3); lim=o.spec['states'][st]['triangles']
        for l in('near','mid','far','shadow'): o.shape(st,l); three(lighter(full,lim.get(l,o.spec['triangles'][l])-1,f'{st}_{l}',smooth=180),len(st)+ord(st[-1]))
        bpy.data.objects.remove(full); F0=o.frozen(st)
        o.fit(st); tuck(o,st); v,f=old(st); r=[]
        for l in('near','mid','far'):
            q=o.points(st,l); q=np.stack([q[:,0],-q[:,2],q[:,1]],1); d,n=off(q,v,f); hi=(n>.35); r.append(f'{l} top {d[hi].max():.3f} (mean {d[hi].mean():.3f}) side {d[~hi].max():.3f}')
        print(' ',st,'from today:',' | '.join(r))
