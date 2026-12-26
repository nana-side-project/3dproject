from helpers import *
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
import mats
SKIN=mats.extra('urchin',d='uni/test_d.png',n='uni/test_n.png',rough=.62,nstr=1.,spec=.6,px=256,tri=30.,note='knobs and rings, own pictures, colour by vertex')
# A dark test and some hundred spines, long ones and short ones between, each a thin three-sided needle that leans a little.
DEEP=np.array(lin('34142f')); TIP=np.array(lin('6a3a6c')); ROOT=np.array(lin('1c0a1c'))
def test(name,sub,r,uvk=4,col=DEEP):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); v=np.array([q.co[:] for q in bm.verts]); f=np.array([[q.index for q in p.verts] for p in bm.faces]); bm.free(); a=np.arctan2(v[:,1],v[:,0]); return add(name,v*[r,r,r*.78]*(1+.03*np.cos(5*a)*np.sqrt(np.clip(1-v[:,2]**2,0,1)))[:,None],f,SKIN,uv=np.stack([a,v[:,2]*uvk],1),col=((.75+.25*np.cos(10*a))*np.random.default_rng(4).uniform(.65,1.45,len(v)))[:,None]*col*1.45,smooth=180)
def spines(name,n,w,seed=5,short=.0,sides=3,D=None,root=.0196):
    rng=np.random.default_rng(seed); g=np.arange(n)+.5; z=1-2*g/n; p=g*2.39996+rng.normal(0,.10,n); h=np.sqrt(1-z*z); D=unit(np.array(D,float)) if D is not None else unit(np.stack([np.cos(p)*h,np.sin(p)*h,z],1)+rng.normal(0,.05,(n,3))); b=Bag()
    for i,d in enumerate(D):
        sh=rng.random()<short; L=(.0500-root)*(rng.uniform(.42,.62) if sh else rng.uniform(.80,1.02)); sq=np.array([1,1,.80]); lean=unit(d+rng.normal(0,.16,3)+[0,0,.10]); x=unit(np.cross(lean,[.3,.5,.81])); y=np.cross(lean,x); o=d*root*sq*[1,1,.98]; ww=w*(.8 if sh else rng.uniform(.9,1.2)); k=np.arange(sides)*2*math.pi/sides+rng.random()*6; ring=o+(np.cos(k)[:,None]*x+np.sin(k)[:,None]*y)*ww
        tip=o+lean*L*np.array([1,1,.84])/np.linalg.norm(lean*[1,1,1]); t=rng.uniform(.75,1.25); j=np.arange(sides); pale=rng.random()<.10
        b.add(np.vstack([ring,tip]),np.stack([j,(j+1)%sides,np.full(sides,sides)],1),np.vstack([np.stack([j*.1,np.full(sides,i*.13)],1),[.15,i*.13+.10]]),np.vstack([np.tile((ROOT*.4+DEEP*.6)*t,(sides,1)),(TIP*(1.9 if pale else 1.))*t]))
    return b.out(name,'shell',smooth=180)
def build(o):
    o.shape('whole','near'); test('test',3,.0245); spines('spines',556,.00135,short=.55)
    o.shape('whole','mid'); test('test_m',1,.0262,col=DEEP*1.35); spines('spines_m',106,.0025,seed=8,short=.35)
    o.shape('whole','far'); test('test_f',1,.0250); spines('spines_f',13,.0095,seed=2,root=.0225); o.shape('whole','shadow'); test('test_s',1,.0235); spines('spines_s',6,.012,root=.0225,D=[(1,.1,.1),(-1,-.1,.1),(.1,1,0),(-.1,-1,.1),(0,.1,1),(.1,0,-1)])
    o.fit('whole')
