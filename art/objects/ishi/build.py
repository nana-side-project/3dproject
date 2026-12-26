from helpers import *
# A cobble of old reef: rolled smooth by the sea, three broken faces worn soft, a nest of holes where shells once bored into it, one fresh chip. Shaped fine, then thinned.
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
    p=D*r[:,None]*np.asarray(half); tone+=.10*N(1.8,41.)+.05*N(8.,43.); warm=S01(N(1.5,51.),-.25,.45)[:,None]
    col=np.clip(tone,.25,1.35)[:,None]*(warm*np.array([1.02,.95,.84])+(1-warm)*np.array([.84,.86,.86]))
    col=col*np.asarray(tint)
    if lines is not None: col=lines(D,p,col)
    return p,F,col
def stone(o,st,lv,**k):
    """fine once, then every level by thinning; onto the frozen box"""
    o.shape(st,'near'); p,F,col=cobble(**k); full=wear(add(st+'_full',p,F,'rock',uv=p[:,:2],col=col,smooth=180),edge=.45,dirt=.5,grain=.05,scale=22.,seed=k['seed'])
    for l,n in lv: o.shape(st,l); lighter(full,n,f'{st}_{l}',smooth=180)
    bpy.data.objects.remove(full); o.fit(st); tuck(o,st)
def build(o):
    stone(o,'whole',(('near',1980),('mid',480),('far',98),('shadow',78)),half=(.135,.115,.072),seed=4.3,faces=[((.1,.0,-1),.80),((-.85,-.45,.40),.82),((.75,-.25,.75),.86),((.2,.9,.35),.84),((-.25,.35,1),.88),((.45,-.9,.15),.88),((-.6,.8,-.2),.90)],
          holes=[((-.35,-.80,.62),.115,.085),((-.12,-.88,.55),.075,.06),((-.50,-.62,.72),.065,.05),((-.20,-.70,.80),.05,.04),((.62,.55,.60),.08,.055),((.76,.42,.55),.05,.04)],chips=[((.80,-.75,-.05),.90)])
