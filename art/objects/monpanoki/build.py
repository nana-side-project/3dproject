# モンパノキ: a thick, crooked, corrugated trunk, limbs spreading like an umbrella, and at every twig's end a whorl of silver, silky, spoon-shaped leaves;
# here and there a flat spray of small white flowers curled like a scorpion's tail.
from helpers import *
from leaf import spirals
PADS=[((-.02,.00,.665),(.27,.27,.225),17),((.32,.06,.575),(.24,.24,.20),13),((.12,.35,.560),(.25,.22,.20),13),((-.26,.30,.560),(.23,.23,.19),12),((-.38,-.05,.555),(.23,.24,.20),13),((-.17,-.36,.530),(.24,.22,.19),12),((.20,-.32,.545),(.24,.23,.19),12)]
SHAPES['monpa']=[(.28,.30),(.70,.52),(.80,.37)]   # spoon-shaped, widest well out, round at the end (the kit's helio outline ends square at six triangles)
FORK=V(.03,.02,.225)
def bark(A,f):
    """corrugated: ridges running up the stem, broken and joined, deep between"""
    def g(th,s,R,p):
        w=.6*nz(p[0]*9,p[1]*9,p[2]*7); n=nz(math.cos(th)*f+w,math.sin(th)*f+w,s*7+p[0]*3); v=min(1,abs(n)/.24); v=v*v*(3-2*v); return R*A*(v-.6)+R*.10*nz(p[0]*14,p[1]*14,p[2]*9),(.42+.62*v)*(1+.25*nz(p[0]*20,p[1]*20,p[2]*20))
    return g
def shoots(o_rng,share,low=-.25):
    """tips over every pad: thick above, a few hanging round the rim"""
    pos=[];d=[];pad=[]
    for k,(c,r,n) in enumerate(PADS):
        n=max(1,round(n*share)); q=mound(n,o_rng,low,.12); dep=1-.22*o_rng.random(n)**2; p=np.array(c)+q*np.array(r)*dep[:,None]; pos.append(p); d.append(q); pad+=[k]*n
    pos,d,pad=np.concatenate(pos),np.concatenate(d),np.array(pad); out=unit((pos-[0,0,.42])*[1,1,1.1]); ax=unit(d*.55+out*.6+[0,0,.35]+o_rng.normal(0,.10,pos.shape)); lum=.80+.28*np.clip((pos[:,2]-.42)/.42,0,1)+.10*np.array([nz(*(q*5)) for q in pos]); return pos,ax,unit(d+out),lum,pad
def limbs(b,lod):
    nr,sg,ns,ss_=dict(near=(18,12,8,7),mid=(4,6,3,4),far=(2,4,2,3),shadow=(2,4,2,3))[lod]; near=lod=='near'; col=np.array([1.35,1.50,1.72]); ends=[]
    v,f,uv,c=tube([(0,0,-.012),(.012,-.004,.05),(-.018,.012,.14),FORK],[.074,.056,.050,.052],nr,sg,uvs=(.11,.13),disp=bark(.24,3.2) if near else None); b.add(v,f,uv,c*col*(1 if near else .75))
    for k,(c0,r,_) in enumerate(PADS):
        c0=V(*c0); u=unit(c0*[1,1,0]+[1e-3,0,0]); e=c0-[0,0,r[2]*.55]; m=FORK+(e-FORK)*.5+[0,0,-.030 if k else 0]+np.cross(u,[0,0,1])*(.03 if k%2 else -.03); P=[FORK-[0,0,.03]+u*.004,FORK+(m-FORK)*.45+[0,0,-.005],m,e]
        if lod in('far','shadow'): P=[P[0],P[0]+(e-P[0])*.8]
        v,f,uv,c=tube(P,np.array([.036,.031,.023,.005])[:len(P)] if len(P)>2 else [.033,.015],ns,ss_,uvs=(.11,.16),disp=bark(.18,2.2) if near else None); b.add(v,f,uv,c*col*(.95 if near else .75)); ends.append((m,e))
    return ends
def flowers(b,pos,ax,rng,n,near):
    """a forked spray above the leaves: each arm curls over at its tip and carries two rows of white bells"""
    for q in rng.choice(np.nonzero(pos[:,2]>.60)[0],n,replace=False):
        o,a=pos[q]+ax[q]*.02,unit(ax[q]+[0,0,.4]); F=np.array(frame(o,a))[:3,:3]
        for k in range(4 if near else 2):
            t=k*1.571+rng.random(); u=F[:,0]*math.cos(t)+F[:,1]*math.sin(t); s=np.linspace(0,1,6 if near else 3); L=.085; C=o+a*.045+np.outer(s**.9*L*.62,u)+np.outer((s-.95*s**2.6)*L*.75,a); w=np.cross(u,a)
            if not near: b.add([C[0]-w*.006,C[0]+w*.006,C[2]+a*.014,C[1]+a*.02],[[0,1,2],[0,2,3]],np.tile([[.60,.5]],(4,1)),np.full((4,3),2.2),np.tile(a,(4,1))); continue
            i=np.arange(5); b.add(np.concatenate([C-w*.0022,C+w*.0022]),np.stack([i,i+6,i+7,i+1],1),np.tile([[.60,.3]],(12,1)),np.tile([[1.3,1.4,1.1]],(12,1)),np.tile(a,(12,1)))
            for j in range(1,6):
                for sg in(-1,1):
                    c=C[j]+w*sg*.0055+a*.005; r=.0062*(1.15-.08*j); r*=1.25; b.add([c+u*r,c+w*r+a*r*.4,c-u*r,c-w*r+a*r*.4],[[0,1,2],[0,2,3]],np.tile([[.60,.5]],(4,1)),np.array([[2.6,2.5,2.7],[2.3,2.2,2.2]]*2),np.tile(unit(a+u*.2),(4,1)))
def tufts(b,rng,n,L,W,sh,cutto=True):
    """far away: single triangles laid like shingles over the pads, each a handful of leaves, tips outward, shaded as the mass they belong to"""
    w=np.array([p[2]*(1.35 if k else 1) for k,p in enumerate(PADS)],float); w=np.round(w/w.sum()*n).astype(int)
    for (c,r,_),m in zip(PADS,w):
        q=mound(m,rng,-.50,.10); P=np.array(c)+q*np.array(r)*rng.uniform(.72,.98,m)[:,None]*sh; out=unit(q*.6+unit(P-[0,0,.42])*.6)
        for k in range(m):
            t=unit(np.cross(out[k],rng.normal(0,1,3))); d=unit(t+out[k]*rng.uniform(.25,.8)+[0,0,-.10]); s=unit(np.cross(d,out[k])); l=L*rng.uniform(.8,1.2); x=W*rng.uniform(.8,1.2); a=[P[k]-s*x/2-d*l*.35,P[k]+s*x/2-d*l*.35,P[k]+d*l*.65]
            if np.dot(np.cross(a[1]-a[0],a[2]-a[0]),out[k])<0: a[0],a[1]=a[1],a[0]
            c_=rng.choice([0,1,2],p=[.5,.25,.25]); up=np.clip((P[k][2]-.40)/.45,0,1); g=(.62+.48*up)*rng.uniform(.6,1.2); u=(c_+.5)/4; b.add(a,[[0,1,2]],[[u-.115,8.01],[u+.115,8.01],[u,8.99]] if cutto else [[u-.09,.25],[u+.09,.25],[u,.95]],np.outer([.72,.72,1.1],np.array([1.,1.04,1.16])*g),unit(out[k]+rng.normal(0,.22,(3,3))),np.array([[.1,rng.random(),0,k/m]]*3))
def build(o):
    # near
    o.shape('whole','near'); rng=np.random.default_rng(11); lb,w=Bag(),Bag(); pos,ax,out,lum,pad=shoots(rng,1.9,-.32); ends=limbs(w,'near')
    for q in range(len(pos)):
        m,e=ends[pad[q]]; s=m+(e-m)*rng.uniform(.55,1.0); mid=s+(pos[q]-s)*.5+[0,0,-.018]; v,f,uv,c=tube([s,mid,pos[q]],[.0080,.0070,.0058],2,3,uvs=(.05,.16)); w.add(v,f,uv,c*[1.55,1.80,2.0])
    spirals(lb,(rng,out,lum,pos,ax,np.ones(len(pos))),.090,12,(8,4,2),width=.40,el=(-.40,1.25),size=(1.05,.42),dark=(.90,.24),young=.70,old=.03,shape='helio',bend=(.45,1.1),cup=(.25,.55),tint=(1.0,1.04,1.16))
    flowers(lb,pos,ax,rng,8,True); w.out('wood','bark',smooth=180); lb.out('leaves','helio',smooth=180)
    # mid: fewer, larger leaves
    o.shape('whole','mid'); rng=np.random.default_rng(11); lb,w=Bag(),Bag(); pos,ax,out,lum,pad=shoots(rng,1.15,-.42); ends=limbs(w,'mid')
    for q in range(len(pos)): # one long triangle for each twig, so that no whorl hangs in the air
        m,e=ends[pad[q]]; a=m+(e-m)*.8; d=unit(pos[q]-a); s_=unit(np.cross(d,[.2,.3,1.])); g=unit(np.cross(s_,d)); g=g if g[2]>0 else -g; T=[a-s_*.013,a+s_*.013,pos[q]+ax[q]*.01]; T=T if np.dot(np.cross(T[1]-T[0],T[2]-T[0]),unit(V(*pos[q])*[1,1,0]+[0,0,-.4]))>0 else [T[1],T[0],T[2]]; w.add(T,[[0,1,2]],[[.05,.1],[.1,.1],[.07,.6]],np.tile([.95,1.08,1.2],(3,1)))
    spirals(lb,(rng,out,lum,pos,ax,np.ones(len(pos))),.122,8,(2,2,2),width=.46,el=(-.30,1.2),size=(1.05,.50),dark=(.80,.28),young=.66,old=.02,shape='helio',tint=(1.0,1.04,1.16)); flowers(lb,pos,ax,rng,8,False); w.out('wood_m','bark',smooth=180); lb.out('leaves_m','helio',smooth=180)
    for lod,sh in(('far',1),('shadow',.92)):
        o.shape('whole',lod); rng=np.random.default_rng(11); lb,w=Bag(),Bag(); limbs(w,lod); tufts(lb,rng,190,(.200 if lod=='far' else .165)*sh,(.165 if lod=='far' else .13)*sh,sh,lod=='far'); w.out('wood_'+lod,'bark',smooth=180); lb.out('leaves_'+lod,'helio',smooth=180)
    for l in('near','mid','far','shadow'): print(l,*[x.round(3) for x in o.bounds('whole',l)])
    o.fit('whole')
