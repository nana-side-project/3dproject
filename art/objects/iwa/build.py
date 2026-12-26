from helpers import *
# Raised reef limestone: broken faces, beds that stand out here and there as ledges, a foot eaten back by sand and spray on some sides, and a sharp, pitted top.
# Shaped fine once, then thinned: the pits and edges keep the points, the plain faces lose them.
LO,HI=np.array([-1.0444,-.8801,-.2]),np.array([1.0885,.9321,.6097])   # today's box, Blender axes
KIND=dict(a=dict(seed=3,beds=.030,foot=.14,lump=.17,pits=1.),b=dict(seed=12,beds=.045,foot=.08,lump=.20,pits=.8),c=dict(seed=29,beds=.018,foot=.18,lump=.15,pits=1.2),d=dict(seed=37,beds=.040,foot=.10,lump=.22,pits=.9))
def stone(k,sub=6):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); D=np.array([q.co[:] for q in bm.verts]); F=np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free()
    s=k['seed']; rng=np.random.default_rng(s); az=np.arange(9)*2.399+s; pl=unit(np.stack([np.cos(az),np.sin(az),np.tile([.15,.75,1.6],3)],1)+rng.normal(0,.25,(9,3))); of=rng.uniform(.66,.94,9)
    q=pl@D.T; r=np.where(q>.05,of[:,None]/np.maximum(q,.05),9.); m=np.minimum(r.min(0),1.12); r=np.minimum(r,1.12); r=m-.045*np.log(np.exp(-(r-m)/.045).sum(0)); r=np.maximum(r,.45)   # broken faces, edges a little worn
    N=lambda f,z=1.,o=0.: np.array([nz(*(p*[f,f,f*z]+s+o)) for p in D]); S=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    big,mid_,fine=N(1.4),N(3.4),N(8.); r=r+k['lump']*big+.075*mid_+.03*fine; z=r*D[:,2]
    bed=np.sin((z+.10*N(1.3,o=9))*17+s); r+=k['beds']*S(np.abs(bed),.2,.8)*np.sign(bed)*S(N(1.7,o=5),-.1,.35)*(1-S(D[:,2],.6,.95))   # beds, not all the way round
    r-=k['foot']*(1-S(z,-.02,.30))*(.35+1.3*S(N(1.2,o=17),-.3,.4))   # the foot
    top=S(D[:,2],-.15,.55); ridge=np.abs(N(3.1,o=31)); ridge2=np.abs(N(6.5,o=41)); here=S(N(1.5,o=23),-.35,.15)
    P=(.075*(1-S(ridge,0,.28))+.018*(1-S(ridge2,0,.22)))*top*here   # runnels between sharp crests
    for f,dp in((4.4,.075),(9.,.022)): v=np.array([mn.voronoi(Vector((p*f+s).tolist()))[0][0] for p in D]); P+=dp*(1-S(v,.08,.46))*(.25+.75*top)*(.3+.7*here)   # round pits
    P*=k['pits']; r-=P; p=D*r[:,None]*[1,.85,.62]; p[:,:2]*=(1-.20*S(-p[:,2],-.10,.20))[:,None]; p[:,2]=np.maximum(p[:,2],-.24+.02*mid_)
    c=(1.0-3.2*P+.16*big+.12*fine)*(.74+.26*S(p[:,2],-.12,.12)); grey=np.clip(top*.75+.6*N(2.7),0,1)[:,None]; col=np.clip(c,.36,1.25)[:,None]*((1-grey)*[.98,.89,.75]+grey*[.72,.75,.76]); return p,F,col   # weathered grey above, stained by sand below
def build(o):
    for st,k in KIND.items():
        o.shape(st,'near'); p,F,col=stone(k); a,b=p.min(0),p.max(0); p=(p-a)/(b-a)*(HI-LO)+LO; full=wear(add(st+'_full',p,F,'rock',uv=p[:,:2],col=col,smooth=180),edge=.5,dirt=.6,grain=.06,seed=k['seed'])
        for l,n in(('near',2980),('mid',590),('far',118),('shadow',98)): o.shape(st,l); lighter(full,n,f'{st}_{l}',smooth=180)
        bpy.data.objects.remove(full); o.fit(st); tuck(o,st)
