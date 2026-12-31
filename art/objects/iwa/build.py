from helpers import *
# Raised reef limestone: broken faces, beds that stand out here and there as ledges, a foot eaten back by sand and spray on some sides, and a sharp, pitted top.
# An upright notch where the sea stood, upright joints, blades and pits on top (karst). Shaped fine once, then thinned: the pits and edges keep the points, the plain faces lose them.
LO,HI=np.array([-1.0444,-.8801,-.2]),np.array([1.0885,.9321,.6097])   # today's box, Blender axes
KIND=dict(a=dict(seed=3,beds=.040,foot=.20,lump=.09,pits=1.),b=dict(seed=12,beds=.055,foot=.16,lump=.11,pits=.9),c=dict(seed=29,beds=.030,foot=.24,lump=.08,pits=1.15),d=dict(seed=37,beds=.050,foot=.18,lump=.12,pits=1.))
def stone(k,sub=6):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); D=np.array([q.co[:] for q in bm.verts]); F=np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free()
    s=k['seed']; rng=np.random.default_rng(s); az=np.arange(13)*2.399+s; pl=unit(np.stack([np.cos(az),np.sin(az),np.tile([.05,.55,1.7,.2],4)[:13]],1)+rng.normal(0,.22,(13,3))); of=rng.uniform(.60,.95,13)
    q=pl@D.T; r=np.where(q>.05,of[:,None]/np.maximum(q,.05),9.); m=np.minimum(r.min(0),1.14); r=np.minimum(r,1.14); r=m-.007*np.log(np.exp(-(r-m)/.007).sum(0)); r=np.maximum(r,.42)   # broken faces that meet in an edge
    N=lambda f,z=1.,o=0.: np.array([nz(*(p*[f,f,f*z]+s+o)) for p in D]); S=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    big,mid_,fine=N(1.4),N(3.8),N(11.); r=r+k['lump']*big+.035*mid_+.012*fine; z=r*D[:,2]
    bed=np.mod((z+.07*N(1.2,o=9))*4.6+s*.37,1.); step=S(bed,.0,.10)*(1-.55*S(bed,.55,1.)); r+=k['beds']*(step-.45)*S(N(1.6,o=5),-.35,.10)*(1-S(D[:,2],.70,.95))   # beds: each stands out over the one below it with a lip
    crack=np.abs(N(1.9,z=.35,o=61)); r-=.085*(1-S(crack,0,.055))*S(z,-.05,.15)   # upright joints it splits along
    r-=.62*k['foot']*S(z,-.20,-.02)*(1-S(z,.10,.24))*(.25+1.2*S(N(1.0,o=17),-.35,.35))   # the notch the sea has eaten in round it, under an overhanging lip
    top=S(D[:,2],-.02,.60); here=S(N(1.3,o=23),-.45,.05); ridge=1-np.abs(N(3.6,o=31))*2.3; ridge2=1-np.abs(N(8.,o=41))*2.2
    P=(.085*(1-np.clip(ridge,0,1)**1.6)+.026*(1-np.clip(ridge2,0,1)**1.5))*top*(.35+.65*here)   # between the runnels crests like blades
    for f,dp in((4.8,.095),(9.,.022)): v=np.array([mn.voronoi(Vector((p*f+s).tolist()))[0][0] for p in D]); P+=dp*(1-S(v,.10,.40))*(.22+.78*top)*(.35+.65*here)   # round pits with sharp rims
    P*=k['pits']; r-=P; p=D*r[:,None]*[1,.85,.66]; p[:,:2]*=(1-.20*S(-p[:,2],-.05,.12))[:,None]; p[:,2]=np.maximum(p[:,2],-.24+.02*mid_)
    hol=np.clip(1.06-3.4*P-.30*(1-S(crack,0,.07))*S(z,-.05,.15)+.10*big+.10*fine,.30,1.22)*(.78+.22*S(p[:,2],-.12,.10)); grey=np.clip(top*.95+.75*N(2.3,o=3)-.05,0,1)[:,None]; stain=(S(N(2.8,o=77),.05,.4)*top)[:,None]
    warm=np.array([1.0,.90,.74]); cold=np.array([.60,.615,.61]); col=hol[:,None]*((1-grey)*warm+grey*cold)*(1-.30*stain); return p,F,col   # a dark grey crust above, pale where it breaks and where the sand rubs it
def build(o):
    for st,k in KIND.items():
        o.shape(st,'near'); p,F,col=stone(k); a,b=p.min(0),p.max(0); p=(p-a)/(b-a)*(HI-LO)+LO; full=wear(add(st+'_full',p,F,'rock',uv=p[:,:2],col=col,smooth=180),edge=.8,dirt=.5,grain=.06,seed=k['seed'])
        for l,n in(('near',4300),('mid',560),('far',118),('shadow',98)): o.shape(st,l); lighter(full,n,f'{st}_{l}',smooth=108 if l in('near','mid') else 180)   # (a fold at every pit's wall read as cut paper: only the razor rims stay hard)
        bpy.data.objects.remove(full); o.fit(st); tuck(o,st)
