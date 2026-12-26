from sculpt import *
# A whole small tree the sea has carried for years: bark gone, spiral grain opened into long cracks, branches worn to stubs, the root plate a fist of polished roots.
# Shaped at the size it is seen (3 m long, the island's stretch of .45 undone at the end), Blender axes.
S=3.; K=np.array([S,S*.45,S*.45]); W=lambda *p: np.array(p,float)*K   # unit box, Blender axes -> metres as seen
LO,HI=np.array([-.5566,-.1235,-.0488]),np.array([.5018,.1146,.1875])
def limbs():
    L=[Limb([W(-.505,0,.045),W(-.45,.004,.047),W(-.36,.018,.050),W(-.20,.026,.036),W(-.04,-.004,.050),W(.12,-.026,.052),W(.27,-.008,.030),W(.40,.020,.034),W(.497,.010,.046)],[.098,.092,.080,.073,.079,.067,.063,.050,.043],twist=1.1)]
    R=[  # roots: they leave the trunk early as buttresses, bend back, and are worn to blunt points
     ([W(-.30,.020,.052),W(-.40,.044,.088),W(-.500,.060,.146),W(-.546,.038,.185)],[.030,.047,.034,.013]),
     ([W(-.32,.026,.046),W(-.43,.074,.056),W(-.508,.106,.090),W(-.500,.117,.134)],[.030,.044,.028,.012]),
     ([W(-.34,.020,.036),W(-.46,.066,.008),W(-.526,.094,-.012),W(-.550,.104,-.040)],[.030,.039,.028,.017]),
     ([W(-.27,.004,.046),W(-.40,-.044,.082),W(-.490,-.090,.108),W(-.508,-.110,.156)],[.028,.048,.031,.013]),
     ([W(-.33,-.004,.040),W(-.45,-.072,.034),W(-.530,-.102,.012)],[.028,.040,.022]),
     ([W(-.36,.0,.026),W(-.48,-.024,-.010),W(-.542,-.050,-.040)],[.028,.036,.016]),
     ([W(-.42,-.004,.056),W(-.515,-.022,.102),W(-.555,-.036,.126)],[.034,.028,.012]),
     ([W(-.44,.010,.045),W(-.525,.020,.046),W(-.555,.034,.052)],[.040,.029,.017])]
    B=[  # branch stubs, kept low: the solid is only the line
     ([W(-.20,.02,.045),W(-.180,.060,.078),W(-.145,.090,.094),W(-.112,.098,.122)],[.046,.036,.025,.013]),
     ([W(.08,-.02,.055),W(.112,-.055,.084),W(.128,-.084,.118)],[.044,.031,.018]),
     ([W(.27,.0,.035),W(.292,.034,.064),W(.302,.050,.086)],[.036,.028,.019])]
    return L+[Limb(p,r,twist=.4*(-1)**i) for i,(p,r) in enumerate(R)]+[Limb(p,r,twist=.7) for p,r in B]
def body(L):
    def f(p):
        A=[l.at(p) for l in L]; D=np.stack([a[0] for a in A],1); d=smin(D,.024)
        end=S*(.4985)-.24*np.abs(noise(p*[.0,1,1],22.,4))-.07*np.abs(noise(p*[.0,1,1],55.,9)) if (p[:,0]>S*.44).any() else 9.   # the far end snapped off long ago: fibres of many lengths, rounded since
        d=np.maximum(d,(p[:,0]-end)*.6); return d
    return f
def skin(P,N,L):
    """long grain: soft swells, ridges, a few open cracks; returns push and shade"""
    A=[l.at(P) for l in L]; D=np.stack([a[0] for a in A],1); k=D.argmin(1); s=np.stack([a[1] for a in A],1)[np.arange(len(P)),k]; th=np.stack([a[2] for a in A],1)[np.arange(len(P)),k]; r=np.stack([a[3] for a in A],1)[np.arange(len(P)),k]
    c=np.stack([np.cos(th),np.sin(th),0*th],1); u=lambda f,g,o: c*f+np.stack([k*5.+o,0*s+o,s*g],1); big=np.clip(r/.07,.25,1)
    swell=noise(u(1.3,2.2,1.),1.); ridge=noise(u(3.6,1.5,4.),1.)+.45*noise(u(8.,2.6,9.),1.); dep=np.zeros(len(P)); ins=np.zeros(len(P)); on=k==0
    for q in CRACKS: a,b=crack(s,th,r,*q); dep=np.maximum(dep,a*on); ins=np.maximum(ins,b*on)
    push=(.013*swell+.0065*ridge)*big-dep; shade=(1+.16*ridge+.10*swell)*(1-.80*ins); return push,shade,s,k
CRACKS=[(.55,1.55,1.2,.026,.040,1),(1.25,2.35,2.9,.022,.034,2),(.35,1.05,4.4,.024,.034,3),(1.75,2.85,.2,.019,.030,4),(1.9,2.6,5.3,.018,.028,5),(.9,1.5,-.6,.013,.018,6)]   # from, to (m along the grain), side, half width, depth, seed
def build(o):
    L=limbs(); f=body(L); lo=np.min([l.C.min(0)-l.R.max() for l in L],0); hi=np.max([l.C.max(0)+l.R.max() for l in L],0)
    P,F=net(f,lo,hi,.0095); N=grad(f,P,.004); push,shade,s,k=skin(P,N,L); P=P+N*push[:,None]
    up=N[:,2]; col=np.clip(shade,.22,1.3)[:,None]*np.array([1.02,.985,.93]); col=col*(1-.30*S01(-P[:,2],-.03,.05))[:,None]*(1+.06*np.clip(up,0,1))[:,None]   # bleached above, damp and sand-stained below
    root=S01(-P[:,0],S*.455,S*.52)[:,None]; col=col*(1-root*[.10,.15,.20])
    o.shape('whole','near'); full=wear(add('full',P,F,'drift',uv=np.zeros((len(P),2)),col=col,smooth=180),edge=.35,dirt=.55,grain=.05,scale=3.); print('fine net',len(F)*2)
    for l,n in(('near',3960),('mid',980)): o.shape('whole',l); grainuv(cleanup(lighter(full,n,'log_'+l,smooth=180)),L,along=.9,around=.42,lead=.030)
    for l in('far','shadow'): o.shape('whole',l); grainuv(crude(L,[5]+[3]*8+[3,3,0],[4]+[2,1,1,2,1,1,1,1]+[1,1,0],flare=1.55 if l=='far' else 1.),L,along=.9,around=.42)
    bpy.data.objects.remove(full)
    for l in('near','mid','far','shadow'): o.move('whole',l,Matrix.Diagonal((1/K[0],1/K[1],1/K[2],1)))
    o.fit('whole'); tuck(o,'whole')
