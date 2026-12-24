from helpers import *
# Flat stones that would really stand on one another: level above and below, all as thick, each with a character of its own. Shaped fine, then thinned.
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def cobble(half,seed,faces=(),holes=(),chips=(),rough=.05,sub=6,power=2.3,lines=None,soft=.028,tint=(.80,.80,.79)):
    """half: half sizes; faces: (direction, how far out 0..1): flats worn into it; holes: (direction, radius as a share of the stone, depth); chips: (direction, cut) sharper breaks"""
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); D=np.array([q.co[:] for q in bm.verts]); F=np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free()
    N=lambda f,o=0.: np.array([nz(*(p*f+seed+o)) for p in D]); r=(np.abs(D)**power).sum(1)**(-1/power); K=[r]
    for d,h in faces: q=D@unit(V(*d)); K.append(np.where(q>.05,h/np.maximum(q,.05),9.))
    K=np.minimum(np.array(K),1.6); m=K.min(0); r=m-soft*np.log(np.exp(-(K-m)/soft).sum(0)); r*=1+.09*N(1.1)+rough*N(2.6,5.)+rough*.35*N(6.5,9.); tone=np.ones(len(D))
    for d,h in chips:
        q=D@unit(V(*d)); c=np.where(q>.05,(h+.03*N(7.,31.))/np.maximum(q,.05),9.); hit=S01(r-c,-.004,.03); r=np.minimum(r,c); tone+=.22*hit
    P=.012*(1-S01(np.array([mn.voronoi(Vector((p*6.5+seed).tolist()))[0][0] for p in D]),.05,.30))*S01(N(1.6,17.),-.05,.25); r-=P; tone-=9.*P   # small pits in patches
    for d,w,dp in holes: a=np.linalg.norm(D-unit(V(*d)),axis=1); k=1-S01(a,w*.45,w); r-=dp*k; tone-=.62*k; tone+=.10*(1-S01(np.abs(a-w*1.15),0,w*.3))
    p=D*r[:,None]*np.asarray(half); z=np.abs(p[:,2]); L=np.quantile(z,.78); a=L*.84; p[:,2]=np.sign(p[:,2])*np.where(z>a,a+(L-a)*(1-np.exp(-(z-a)/(L-a))),z);   # worn level where they lie
    tone+=.10*N(1.8,41.)+.05*N(8.,43.); warm=S01(N(1.5,51.),-.25,.45)[:,None]
    col=np.clip(tone,.25,1.35)[:,None]*(warm*np.array([1.02,.95,.84])+(1-warm)*np.array([.84,.86,.86]))
    col=col*np.asarray(tint)
    if lines is not None: col=lines(D,p,col)
    return p,F,col
def stone(o,st,lv,**k):
    """fine once, then every level by thinning; onto the frozen box"""
    o.shape(st,'near'); p,F,col=cobble(**k); full=wear(add(st+'_full',p,F,'rock',uv=p[:,:2],col=col,smooth=180),edge=.45,dirt=.5,grain=.05,scale=22.,seed=k['seed'])
    for l,n in lv: o.shape(st,l); lighter(full,n,f'{st}_{l}',smooth=180)
    bpy.data.objects.remove(full); o.fit(st); tuck(o,st)
LV=(('near',790),('mid',240),('far',40),('shadow',30))
def build(o):
    # broad and round-shouldered, each thickest in another place; worn hollows, no holes: at this many triangles a hole is a square
    stone(o,'a',LV,half=(.170,.158,.150),seed=2.1,power=2.05,soft=.045,rough=.045,faces=[((0,0,-1),.70),((.06,.03,1),.70),((-1,.35,.25),.90),((.5,.9,-.3),.92)],chips=[((.80,-.42,.50),.93)],tint=(.74,.74,.72))
    stone(o,'b',LV,half=(.172,.150,.150),seed=9.7,power=2.0,soft=.040,rough=.055,faces=[((0,.02,-1),.66),((-.05,0,1),.66),((.95,.2,-.45),.90),((-.55,-.8,.45),.88)],chips=[((-.62,.62,.52),.92)],tint=(.62,.63,.66))
    stone(o,'c',LV,half=(.166,.164,.150),seed=15.2,power=2.1,soft=.055,rough=.035,faces=[((.03,0,-1),.72),((0,-.05,1),.70),((.3,-1,.35),.92)],tint=(.84,.77,.67))
