# The forest floor's growth at 300 triangles a clump: a, a sword fern (every leaflet one triangle); b, seedlings of the forest's own trees; c, a young クワズイモ with small ferns at its foot.
from helpers import *
def frond(b,o,az,L,el,droop,pairs,wid,rng,col,tint,rank,roll=0.):
    """a feather of triangles on an arching rib"""
    n=pairs+1; t=np.linspace(0,1,n); C=[np.array(o,float)]; e=el
    for k in range(pairs): m=(k+.5)/pairs; e=el-droop*(.4*m+.6*m*m); C.append(C[-1]+L/pairs*V(math.cos(az)*math.cos(e),math.sin(az)*math.cos(e),math.sin(e)))
    C=np.array(C); C[:,2]=np.maximum(C[:,2],.012); D=unit(np.gradient(C,axis=0)); S=unit(np.cross(D,[0,0,1.])); U=np.cross(S,D); ph=rng.random(); u0=(col+.5)/4
    if pairs<8: # farther off: one lance-shaped band
        w=wid*L*np.interp(t,[0,.15,.42,.78,1],[.20,.42,.50,.36,.02]); wl=wr=w; P=np.concatenate([C-S*wl[:,None]-U*w[:,None]*.2,C+S*wr[:,None]-U*w[:,None]*.2]); P[:,2]=np.maximum(P[:,2],.004); q=np.interp(t,[0,.25,1],[.55,.9,1.1])[:,None]*tint; F=[[i,i+n,i+n+1] for i in range(pairs)]+[[i,i+n+1,i+1] for i in range(pairs-1)]
        b.add(P,F,np.concatenate([np.stack([np.full(n,u0+.035),.40+t*.12],1),np.stack([np.full(n,u0+.075),.40+t*.12],1)]),np.tile(q,(2,1)),np.concatenate([unit(U-S*.3+[0,0,.3]),unit(U+S*.3+[0,0,.3])]),np.tile(np.stack([t*.8,np.full(n,ph),np.zeros(n),np.full(n,rank)],1),(2,1))); return
    if pairs>12: # the rib, a thin blade on edge: it holds the leaflets together when the frond is seen from the side
        j=np.array([0,pairs//3,2*pairs//3,pairs]); r=np.array([.0075,.006,.0045])[:,None]; P=np.concatenate([C[j][:3]-U[j][:3]*r,C[j][:3]+U[j][:3]*r*.5,C[j][3:]]); P[:,2]=np.maximum(P[:,2],.002); e=np.array([0,1/3,2/3,0,1/3,2/3,1]); b.add(P,[[0,1,4],[0,4,3],[1,2,5],[1,5,4],[2,6,5]],np.stack([np.full(7,u0),.2+.6*e],1),np.tile(np.array([.62,.60,.40])*tint,(7,1)),np.tile(unit(S[0]+[0,0,.8]),(7,1)),np.stack([e*.8,np.full(7,ph),0*e,np.full(7,rank)],1))
    for k in range(pairs):
        m=(k+.5)/pairs; w=wid*L*np.interp(m,[0,.12,.38,.75,1],[.45,.80,1.,.66,.22])*rng.uniform(.9,1.1)
        for s in(-1,1):
            a,c=C[k],C[k+1]; T=(a+c)/2+D[k]*w*.18+S[k]*s*w-U[k]*w*(.22+roll*s)+U[k]*.004; T[2]=max(T[2],.004); q=tint*np.interp(m,[0,.2,1],[.62,.92,1.12])*rng.uniform(.9,1.1); N=unit(U[k]*1.+S[k]*s*.35+[0,0,.35]); f=[0,1,2] if s>0 else [1,0,2]
            if np.dot(np.cross(c-a,T-a) if s>0 else np.cross(a-c,T-c),N)<0: f=f[::-1]
            b.add([a,c,T],[f],[[u0-.015*s,.12],[u0+.10*s,.30],[u0+.02*s,.97]],np.outer([.78,.85,1.1],q),np.tile(N,(3,1)),np.array([[m*.6,ph,0,rank],[m*.7,ph,0,rank],[m*.7+.3,ph,0,rank]]))
def fern(b,rng,n,pairs,L,wid,at=(0,0),col=(0,0,1,2),spread=(.75,1.50),turn=0.):
    seed=int(rng.integers(1<<30))
    for i in range(n):
        rng=np.random.default_rng(seed+i)   # each frond its own dice, so that near and mid grow the same ones
        f=(i+.5)/n; az=i*2.39996+turn+rng.normal(0,.12); el=np.interp(f,[0,1],spread)+rng.normal(0,.05); l=L*np.interp(f,[0,.5,1],[.92,1.05,.80])*rng.uniform(.9,1.08); c=int(rng.choice(col)); c=2 if f>.86 else c
        frond(b,V(*at,.0)+V(math.cos(az),math.sin(az),0)*.02,az,l,el,np.interp(f,[0,1],[1.45,1.15])*rng.uniform(.85,1.15),pairs,wid,rng,c,np.array([.92,1.,.80])*rng.uniform(.85,1.1),(i*.618)%1,rng.normal(0,.12))
def taro(b,o,az,H,R,rng,near,col,tint,rank):
    """one arrow-heart leaf on its stalk, the blade hung from the notch and drooping to its tip"""
    u=V(math.cos(az),math.sin(az),0); top=V(*o,0)+u*H*.42+[0,0,H]; u0=(col+.5)/4; ph=rng.random(); sw=lambda x:[x,ph,0,rank]
    P=np.array([V(*o,0),V(*o,0)+u*H*.10+[0,0,H*.55],top]); s=np.cross(u,[0,0,1.]); r=[.014,.010,.006]
    if near: v,f,uv,c=tube(P,r,3,3); uv=np.stack([np.full(len(v),u0),np.repeat([.1,.4,.7],4)],1); b.add(v,f,uv,np.repeat([[.45,.52,.42],[.62,.72,.52],[.85,.95,.65]],4,0),unit(v-np.repeat(P,4,0)+[0,0,.004]),np.array([sw(x) for x in np.repeat([0,.2,.4],4)]))
    else: b.add([P[0]-s*.014,P[0]+s*.014,top],[[0,1,2]],[[u0,.1],[u0,.1],[u0,.7]],[[.6,.7,.5]]*3,np.tile(u*.5+[0,0,.8],(3,1)),np.array([sw(0),sw(0),sw(.4)]))
    d=unit(u*.9+[0,0,-.30]); n=unit(np.cross(s,d)); n=n if n[2]>0 else -n
    half=[(.0,-.05),(.16,-.30),(.33,-.26),(.45,-.02),(.44,.24),(.30,.60),(.13,.88)] if near else [(.20,-.28),(.46,.05),(.30,.58)]; rib=[(0,0),(0,.34),(0,.70),(0,1.12)] if near else [(0,0),(0,1.12)]
    pt=lambda x,y: top+s*x*R+d*y*R+n*R*(abs(x)*.30-.75*x*x-.10*max(y,0)-.34*max(y,0)**2+.05*math.sin(y*9+x*4))
    for sg in(-1,1):
        q=[pt(*c) for c in rib]+[pt(sg*x,y) for x,y in half]; e=[(0,c[1]) for c in rib]+[(sg*c[0],c[1]) for c in half]
        F=[[0,4,5],[0,5,6],[0,6,7],[0,7,1],[1,7,8],[1,8,9],[1,9,2],[2,9,10],[2,10,3]] if near else [[0,2,3],[0,3,4],[0,4,1]]; N=[]
        for (x,y),p in zip(e,q): N.append(unit(n*1.+s*sg*(.25 if x==0 else -.15)+d*(.35*max(y,0))))
        F=[f if np.dot(np.cross(q[f[1]]-q[f[0]],q[f[2]]-q[f[0]]),n)>0 else f[::-1] for f in F]; b.add(q,F,[[u0+x*.235,.10+.80*(y+.3)/1.42] for x,y in e],np.array([(1.02 if x==0 else .92 if y<.3 else 1.05)*np.asarray(tint) for x,y in e]),np.array(N),np.array([sw(.4+.5*max(y,0)) for x,y in e]))
def seedlings(b,rng,near):
    S=[(0,.02,.616),(.21,.15,.44),(-.21,.15,.50),(-.13,-.21,.40),(.22,-.15,.52),(-.36,-.06,.28)]
    for i,(x,y,H) in enumerate(S):
        lean=V(x,y,0)*.22+[rng.normal(0,.02),rng.normal(0,.02),0]; o=V(x,y,0); top=o+lean+[0,0,H*.84]; ph=rng.random()
        if near: v,f,uv,c=tube([o,top],[.011,.006],2,3); b.add(v,f,np.stack([np.full(len(v),.625),np.repeat([.1,.6],4)],1),np.repeat([[.42,.30,.40],[.62,.55,.55]],4,0),nr=unit(v-np.repeat([o,top],4,0)+[0,0,.003]),sw=np.array([[z,ph,0,i/7] for z in np.repeat([0,.4],4)]))
        else: s=V(.012,0,0); b.add([o-s,o+s,top],[[0,1,2]],[[.625,.1]]*3,[[.42,.32,.40]]*3,np.tile([0,-.6,.6],(3,1)),np.array([[0,ph,0,i/7]]*2+[[.4,ph,0,i/7]]))
        n=(6 if H>.47 else 5 if H>.3 else 3) if near else 3 if H>.42 else 2; P=[];D=[];U=[];L=[];K=[];T_=[];so=[]; turn=rng.random()*3
        for k in range(n):
            f=(k+1)/n; p=o+(top-o)*(.36+.64*f); last=k==n-1
            for sg in(0,1):
                a=turn+k*math.pi/2+sg*math.pi+rng.normal(0,.12); e=np.interp(f,[.2,.8,1],[.02,.30,.85])+rng.normal(0,.08); h=V(math.cos(a),math.sin(a),0); P.append(p); D.append(h*math.cos(e)+[0,0,math.sin(e)]); U.append(V(0,0,1)*math.cos(e)-h*math.sin(e)); L.append((.25 if not last else .17)*(1.18 if not near else 1)*(.75+.5*H)*rng.uniform(.9,1.1)); K.append(2 if last else rng.choice([0,1])); q=np.interp(f,[.2,1],[.74,1.06])*rng.uniform(.9,1.1); T_.append([q,q,q*.92]); so.append(unit(h*.5+[0,0,1]))
        m=len(P); W=np.array(L)*(.50 if near else .60)
        for k in range(m):   # an oval in four triangles (two farther off), a little arched
            d=unit(D[k]); u=unit(U[k]); sd=np.cross(d,u); q=lambda x,v: P[k]+d*L[k]*v+sd*x*W[k]-u*L[k]*(.20*v*v-.10*abs(x)); E=[(0,0),(-.40,.24),(.40,.24),(-.43,.64),(.43,.64),(0,1.02)] if near else [(0,0),(-.5,.45),(.5,.45),(0,1.02)]; F=[[0,2,1],[1,2,4],[1,4,3],[3,4,5]] if near else [[0,2,1],[1,2,3]]
            Q=np.array([q(*e) for e in E]); g=np.cross(Q[2]-Q[0],Q[1]-Q[0]); F=F if np.dot(g,u)>0 else [f[::-1] for f in F]; b.add(Q,F,[[(K[k]+.5+x*.9)/4,v*.96+.01] for x,v in E],np.tile(T_[k],(len(E),1))*np.array([[.85 if v<.1 else 1.] for x,v in E]),unit(np.array([u*.8+so[k]*.4-sd*x*.7+d*v*.3 for x,v in E])),np.array([[.4+.5*v,ph,0,i/7] for x,v in E]))
def build(o):
    for lod,near in(('near',True),('mid',False)):
        o.shape('a',lod); b=Bag(); rng=np.random.default_rng(3); fern(b,rng,7,18 if near else 5,.86,.195 if near else .150,(0,0),(0,0,1),(.62,1.42)); b.out('fern_'+lod,'hau',smooth=180)
        o.shape('b',lod); b=Bag(); seedlings(b,np.random.default_rng(5),near); b.out('seedlings_'+lod,'calo',smooth=180)
        o.shape('c',lod); b=Bag(); rng=np.random.default_rng(8)
        for i,(az,H,R) in enumerate([(.3,.60,.30),(1.75,.47,.27),(2.9,.56,.28),(4.15,.42,.26),(5.3,.50,.29)]+([(3.6,.20,.13)] if near else [])): taro(b,(.03*math.cos(az),.03*math.sin(az)),az,H,R,rng,near,2 if i==5 else i%2,np.array([.86,.98,.74])*(1.05-.04*i),i/6)
        for k,(x,y) in enumerate([(.30,.24),(-.32,-.20)]): fern(b,rng,3,8 if near else 3,.38,.21 if near else .19,(x,y),spread=(.5,.9),turn=k*2.)
        b.out('taro_'+lod,'hau',smooth=180)

    for s in 'abc': o.fit(s,('near','mid'))
