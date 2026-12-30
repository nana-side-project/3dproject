# The forest floor's growth: a, a sword fern (every leaflet a leaf of its own, two triangles, cut round by the shader); b, seedlings of the forest's own trees; c, a young クワズイモ with small ferns at its foot.
from helpers import *
from leaf import held
def frond(b,o,az,L,el,droop,pairs,wid,rng,col,tint,rank,roll=0.):
    """an arching rib with a leaflet of its own at every place on both sides, each round at the end, hanging a little and lying over the next; far off (pairs < 8) one band, its leaflets cut by the shader"""
    n=(pairs if pairs>7 else 3)+1; t=np.linspace(0,1,n); C=[np.array(o,float)]; e=el; az+=0.; tw=rng.normal(0,.35)
    for k in range(n-1): m=(k+.5)/(n-1); e=el-droop*(.4*m+.6*m*m); a=az+tw*m*m; C.append(C[-1]+L/(n-1)*V(math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
    C=np.array(C); C[:,2]=np.maximum(C[:,2],.012); D=unit(np.gradient(C,axis=0)); S=unit(np.cross(D,[0,0,1.])); U=np.cross(S,D); ph=rng.random(); u0=(col+.5)/4; env=lambda m: np.interp(m,[0,.05,.16,.42,.72,.92,1],[.30,.55,.86,1.,.74,.34,.12])
    if pairs<8:
        w=(wid*L*env(np.clip(t,.04,.97)))[:,None]; Z=np.concatenate([C-S*w-U*w*.38,C,C+S*w-U*w*.38]); Z[:,2]=np.maximum(Z[:,2],.004); q=np.interp(t,[0,.25,1],[.55,.9,1.1])[:,None]*tint; F=[f for i in range(n-1) for c in (0,1) for a in [i+c*n] for f in ([a,a+n,a+n+1],[a,a+n+1,a+1])]
        b.add(Z,F,np.concatenate([np.stack([np.full(n,u0+x*.115),9.01+t*.98],1) for x in (-1,0,1)]),np.tile(q,(3,1)),np.concatenate([unit(U-S*.5+[0,0,.3]),unit(U+[0,0,.3]),unit(U+S*.5+[0,0,.3])]),np.tile(np.stack([t*.8,np.full(n,ph),np.zeros(n),np.full(n,rank)],1),(3,1))); return
    j=np.array([0,n//4,n//2,3*n//4,n-1]); r=np.array([.0080,.0066,.0052,.0038,.0010])[:,None]*(L/.8); Z=np.concatenate([C[j]-S[j]*r-U[j]*r,C[j]+S[j]*r-U[j]*r,C[j]+U[j]*r]); F=[f for i in range(4) for a,c in((0,10),(10,5)) for f in([a+i,c+i,c+i+1],[a+i,c+i+1,a+i+1])]; e=np.linspace(0,1,5)
    b.add(Z,F,np.stack([np.full(15,u0),np.tile(.2+.6*e,3)],1),np.tile(np.array([.70,.62,.38])*tint,(15,1)),np.concatenate([unit(-S[j]+[0,0,.4]),unit(S[j]+[0,0,.4]),unit(U[j])]),np.tile(np.stack([e*.8,np.full(5,ph),0*e,np.full(5,rank)],1),(3,1)))
    P=[];Dr=[];Up=[];Le=[];Wi=[];T=[]; gap=L/(n-1)
    for k in range(n-1):
        m=(k+.62)/(n-1); w=wid*L*env(m); p=C[k]*.4+C[k+1]*.6
        for s in(-1,1):
            q=S[k]*s; P.append(p+q*.002+D[k]*gap*.25*s); hang=.10+.34*m+roll*s+rng.normal(0,.07); d=unit(q+D[k]*(.16+.30*m)-U[k]*hang); Dr.append(d); Up.append(unit(U[k]+q*.25+rng.normal(0,.10,3))); Le.append(w*rng.uniform(.93,1.06)); Wi.append(min(gap*1.16,w*.50)); T.append(tint*np.interp(m,[0,.2,1],[.66,.92,1.14])*rng.uniform(.90,1.10))
    h=len(P); g0=b.n; held(b,P,Dr,Up,Le,Wi,np.full(h,.55),np.full(h,-.20),np.full(h,col),np.array(T),'pinna',2,np.tile([0,0,1.],(h,1)),.35,np.full(h,rank),base=.70)
    sw=b.sw[-1]; sw[:,1]=ph; sw[:,0]=sw[:,0]*.25+np.repeat((np.arange(h)//2+.5)/(n-1)*.75,len(sw)//h)
def fern(b,rng,n,pairs,L,wid,at=(0,0),col=(0,0,1,2),spread=(.75,1.50),turn=0.):
    seed=int(rng.integers(1<<30))
    for i in range(n):
        rng=np.random.default_rng(seed+i)   # each frond its own dice, so that near and mid grow the same ones
        f=(i+.5)/n; az=i*2.39996+turn+rng.normal(0,.16); el=np.interp(f,[0,1],spread)+rng.normal(0,.06); l=L*np.interp(f,[0,.5,1],[.92,1.08,.70])*rng.uniform(.86,1.10); c=int(rng.choice(col)); c=2 if f>.86 else c
        frond(b,V(*at,.0)+V(math.cos(az),math.sin(az),0)*.02,az,l,el,np.interp(f,[0,1],[1.55,1.05])*rng.uniform(.85,1.2),pairs,wid,rng,c,np.array([.84,1.,.74])*rng.uniform(.82,1.08),(i*.618)%1,rng.normal(0,.10))
def taro(b,o,az,H,R,rng,near,col,tint,rank):
    """one arrow-heart leaf on its stalk, the blade hung from the notch and drooping to its tip"""
    u=V(math.cos(az),math.sin(az),0); top=V(*o,0)+u*H*.42+[0,0,H]; u0=(col+.5)/4; ph=rng.random(); sw=lambda x:[x,ph,0,rank]
    P=np.array([V(*o,0),V(*o,0)+u*H*.10+[0,0,H*.55],top]); s=np.cross(u,[0,0,1.]); r=[.014,.010,.006]
    if near: v,f,uv,c=tube(P,r,3,3); uv=np.stack([np.full(len(v),u0),np.repeat([.1,.4,.7],4)],1); b.add(v,f,uv,np.repeat([[.45,.52,.42],[.62,.72,.52],[.85,.95,.65]],4,0),unit(v-np.repeat(P,4,0)+[0,0,.004]),np.array([sw(x) for x in np.repeat([0,.2,.4],4)]))
    else: b.add([P[0]-s*.014,P[0]+s*.014,top],[[0,1,2]],[[u0,.1],[u0,.1],[u0,.7]],[[.6,.7,.5]]*3,np.tile(u*.5+[0,0,.8],(3,1)),np.array([sw(0),sw(0),sw(.4)]))
    d=unit(u*.9+[0,0,-.22]); n=unit(np.cross(s,d)); n=n if n[2]>0 else -n
    held(b,[top],[d],[n],[R*1.14],[R*.98],[.75],[.30],[col],[np.asarray(tint)*1.02],'hau',12 if near else 4,[[0,0,1.]],.15,[rank],twist=rng.normal(0,.12),base=.86); b.sw[-1][:,:2]=[.7,ph]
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
        held(b,P,D,U,L,W,rng.uniform(.3,.8,m),np.full(m,.3),K,np.array(T_),'calo',4 if near else 2,so,.35,np.full(m,i/7)); b.sw[-1][:,1]=ph
def build(o):
    for lod,near in(('near',True),('mid',False)):
        o.shape('a',lod); b=Bag(); rng=np.random.default_rng(3); fern(b,rng,8,21 if near else 5,.86,.150,(0,0),(0,0,1),(.50,1.36)); b.out('fern_'+lod,'hau',smooth=180)
        o.shape('b',lod); b=Bag(); seedlings(b,np.random.default_rng(5),near); b.out('seedlings_'+lod,'calo',smooth=180)
        o.shape('c',lod); b=Bag(); rng=np.random.default_rng(8)
        for i,(az,H,R) in enumerate([(.3,.60,.30),(1.75,.47,.27),(2.9,.56,.28),(4.15,.42,.26),(5.3,.50,.29)]+([(3.6,.20,.13)] if near else [])): taro(b,(.03*math.cos(az),.03*math.sin(az)),az,H,R,rng,near,2 if i==5 else i%2,np.array([.86,.98,.74])*(1.05-.04*i),i/6)
        for k,(x,y) in enumerate([(.30,.24),(-.32,-.20)]): fern(b,rng,4 if near else 3,14 if near else 3,.38,.17,(x,y),spread=(.5,1.1),turn=k*2.)
        b.out('taro_'+lod,'hau',smooth=180)

    for s in 'abc': o.fit(s,('near','mid'))
