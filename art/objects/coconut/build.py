from helpers import *
# Made standing along +Z (stalk up), then laid down along +x. Three soft ribs, fibres in the picture and a few standing off it, the cap of the stalk with its scales.
LAY=RY(90)
def husk(name,seg,n,seed,R,lobes=.115,point=.10,worn=0.,uvn=2,long=1.24):
    vs=[];uv=[];cc=[]; rng=np.random.default_rng(seed)
    for i in range(n):
        t=0. if i==0 else 1. if i==n-1 else .012+.976*i/(n-1); ph=t*math.pi; z=-math.cos(ph)*long; rr=math.sin(ph)**.86*(1+point*math.cos(ph))
        for j in range(seg+1):
            a=j%seg/seg*2*math.pi; c,s=math.cos(a),math.sin(a); big=nz(c*1.4+seed,s*1.4,t*3); k=1+lobes*math.cos(3*a+.5)*math.sin(ph)**1.3+.030*big+.010*nz(c*6,s*6,t*4+seed)
            w=worn*max(0,min(1,(nz(c*1.6,s*1.6+seed,t*3.4)-.02)*5)); k-=.035*w   # the skin gone: fibres show, pale
            vs.append((rr*k*c*R,rr*k*s*R,z*R)); uv.append((j/seg*uvn,t*1.0)); d=(.50+.50*min(1,(1-t)*9))*(.55+.45*min(1,t*22)); d*=1+.24*nz(c,t*3,s+seed)+.10*nz(c*5,t*9,s*5); g=max(0,t-.42)/.58*(1-worn)
            rib=.10*math.cos(3*a+.5)*math.sin(ph); d*=1+rib; col=np.array([d*(1+.75*g),d*(1+.95*g),d*(1+.70*g)]); col=col*(1-w)+np.array([1.75,1.70,1.62])*(.85+.3*nz(c*9,t*2,s*9))*w; cc.append(col)
    i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); a=(i*(seg+1)+j).ravel(); F=np.stack([a,a+1,a+seg+2,a+seg+1],1); return np.array(vs),np.concatenate([F[:seg][:,[0,2,3]],F[seg:-seg][:,[0,1,2]],F[seg:-seg][:,[0,2,3]],F[-seg:][:,[0,1,2]]]),np.array(uv),np.array(cc)   # closed at both ends
PH_=np.linspace(math.pi/2,math.pi,60)[::-1]; PR=np.sin(PH_)**.86*(1+.10*np.cos(PH_)); PZ=-np.cos(PH_)*1.24   # the husk's outline near the stalk: radius, height
def cap(b,R,seg,sepals=5):
    prof=[(.20*R,1.225*R,.75),(.17*R,1.262*R,1.),(.12*R,1.270*R,.7),(.10*R,1.272*R,.5),(.092*R,1.335*R,.95),(.075*R,1.348*R,1.1),(0,1.340*R,.6)]
    v,f,c=lathe(prof,seg); t=np.arctan2(v[:,1],v[:,0]); f=np.array([q for q in f if len(q)==4]); b.add(v,f,np.stack([t/6.283*2,v[:,2]*4],1),c*[1.55,1.42,1.10])
    if not sepals: return
    for k in range(6):   # two rings of three scales, dry, lying on the husk and curling a little at the lip
        a=k*math.pi/3+.2; inner=k%2; r1=(.47 if inner else .60)*R; c0=np.array([math.cos(a),math.sin(a)]); s0=np.array([-c0[1],c0[0]]); G=[];T=[];S=[]; nu,nq=sepals,sepals
        for i in range(nu):
            u=i/(nu-1); r=.09*R+(r1-.09*R)*u; h=np.interp(r/R,PR,PZ)+(.034 if inner else .016)+.022*max(0,u-.75)/.25
            for q in np.linspace(-1,1,nq):
                w=(.13+.27*math.sin(min(1,u*1.25)*math.pi/2)*(1-.72*max(0,u-.62)/.38))*R*(1+.06*nz(k,q*2,u*3)); p=c0*(r-.05*R*q*q*u)+s0*q*w; hh=h-.012*q*q+.008*nz(q*2+k,u*3,2)
                G.append((*p,hh*R)); T.append((.13*k+q*w*2.2,u*.16)); S.append(.62+.55*u+.25*nz(q*3,u*4,k)-.12*abs(q))
        i_,j_=np.meshgrid(np.arange(nu-1),np.arange(nq-1),indexing='ij'); e=(i_*nq+j_).ravel(); f=np.stack([e,e+nq,e+nq+1,e+1],1); b.add(np.array(G),f,np.array(T),np.array(S)[:,None]*np.array([1.75,1.52,1.12]))
def fluff(b,R,n,seed,v,lo,hi,L):
    """loose fibres: thin hairs that lift a little off the husk"""
    rng=np.random.default_rng(seed)
    for _ in range(n):
        p=v[rng.integers(int(len(v)*lo),int(len(v)*hi))]; o=unit(p*[1,1,.4]); d=np.array([0,0,rng.choice([-1.,1.])])+rng.normal(0,.22,3); d=unit(d-o*(d@o)); s=unit(np.cross(d,o)); l=L*rng.uniform(.5,1.2); c=s*l*rng.normal(0,.18)
        b.add([p-s*.00035,p+s*.00035,p+d*l*.55+o*l*.09+c,p+d*l+o*l*.12+c*2.6],[[0,1,2],[2,1,3]],[[0,0],[.01,0],[0,.1],[.01,.2]],np.full((4,3),1.45)*rng.uniform(.6,1.15))
def nut(o,state,seg,n,seed,R,hairs,scales=5,**k):
    b=Bag(); v,f,uv,c=husk('h',seg,n,seed,R,**k); b.add(v,f,uv,c)
    if state=='whole': cap(b,R,14 if hairs else 6,scales)
    if hairs: fluff(b,R,hairs,seed,v,.62 if state=='whole' else .2,.97 if state=='whole' else .8,.022)
    b.out(f'{state}_{seg}','husk',M=LAY,smooth=180)
def build(o):
    for l,seg,n,h in(('near',36,20,34),('mid',14,11,0),('far',8,6,0),('shadow',7,6,0)):
        o.shape('whole',l); nut(o,'whole',seg,n,1,.115,h,5 if l=='near' else 3) if l in('near','mid') else plain(o,'whole',seg,n,1)
        o.shape('find',l); nut(o,'find',seg,n+(2 if l=='near' else 0),7,.104,h*2,lobes=.05,point=.03,worn=1.,long=1.06) if l in('near','mid') else plain(o,'find',seg,n,7)
    o.fit('whole'); o.fit('find')
def plain(o,state,seg,n,seed):
    v,f,uv,c=husk('h',seg,n,seed,.11,lobes=.115 if state=='whole' else .05,worn=0. if state=='whole' else 1.,long=1.24 if state=='whole' else 1.06); b=Bag(); b.add(v,f,uv,c); b.out(state+'_p','husk',M=LAY,smooth=180)
