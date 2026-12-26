# A quarter of a coconut's husk: a boat of fibre two centimetres thick under a thin, wrinkled rind. Soaked it lies rind up; beaten it lies open, the fibre standing out of it lengthwise.
from helpers import *
RIND=dict(wet=np.array([.17,.21,.33]),dry=np.array([.52,.69,1.06])); INN=dict(wet=np.array([.26,.27,.40]),dry=np.array([.92,1.06,1.36])); LOOSE=dict(wet=np.array([.32,.36,.52]),dry=np.array([1.08,1.36,1.80]))
A=.1200; W0=.0520; TH=1.02
def wide(x): q=np.clip(np.abs(x/A),0,1); return W0*np.clip(1-q**2.5,0,1)**.62*(1-.05*np.sin(x*22))+.0040
def tall(x): q=np.clip(np.abs(x/A),0,1); return .0505*np.clip(1-q**2.3,0,1)**.55+.0035
def low(x): return .0150*np.clip(1-np.abs(x/A)**3,0,1)**.5+.003   # where the rind stops and the cut face begins
def rindz(x,th): return low(x)+(tall(x)-low(x))*(np.cos(th)-math.cos(TH))/(1-math.cos(TH))
def body(bag,st,lod):
    beaten,wet=st.startswith('beaten'),st.endswith('wet'); key='wet' if wet else 'dry'; near=lod=='near'; rows,no,ni=dict(near=(17,7,5 if beaten else 2),mid=(9,5,3),far=(4,3,1),shadow=(4,2,1))[lod]; s_=4 if beaten else 1; T=.64 if beaten else .56
    u=np.linspace(-1,1,rows); X=A*np.sign(u)*np.abs(u)**.80; th=np.linspace(-TH,TH,no+1); L=[];K=[];UV=[];N=[]
    wr=lambda x,t: (nz(x*70+s_,t*5,2)*.0011+nz(x*16,t*2.2,s_)*.0024) if near else nz(x*16,t*2.2,s_)*.0020*(lod=='mid')
    # rind: from one long edge over the back to the other
    out_=np.array([[(x,wide(x)*math.sin(t)/math.sin(TH),rindz(x,t)+wr(x,t)*(1 if abs(t)<TH*.99 else .3)+(.0016*math.sin(t*17+nz(x*20,1,2)*2)+.0022*math.exp(-(t/.10)**2))*(near)*(1-min(1,abs(x)/.118)**4)) for t in th] for x in X])
    # inside: the same arch, lower and narrower; torn fibre, ridged lengthwise. Near the tips it runs out
    ti=np.linspace(TH*.90,-TH*.90,ni+2)[1:-1] if ni>1 else np.array([0.]); k=T+(1-T)*.55*np.abs(X/A)**4
    rough=lambda x,t: .0030*nz(x*9+s_,t*11,7)+.0018*nz(x*30,t*23,1) if near else 0
    in_=np.array([[(x*.985,wide(x)*kk*.93*math.sin(t)/math.sin(TH),rindz(x,t)*kk-.001+(rough(x,t))) for t in ti] for x,kk in zip(X,k)])
    # the cut edge: fibre, a little eaten in
    jag=(lambda x,sg,q: .0042*nz(x*38+q*3,sg*3+s_,5)+.0022*nz(x*110,sg*5+q,1)) if near else lambda x,sg,q: 0
    def edge(sg):
        ks=(1.0,.90,.74) if near else (.97,.76) if lod=='mid' else (.80,); zs=(.62,.22,.0) if near else (.5,0) if lod=='mid' else (0,)
        e=np.array([[(x*.99,sg*(wide(x)*q+jag(x,sg,q)*.6),.0035+low(x)*z_*.8+abs(jag(x,sg,q+7))*(1.4 if beaten else .5)) for q,z_ in zip(ks,zs)] for x in X]); return e if sg>0 else e[:,::-1]
    # the ring round, in order: rind (its colour), edge, inside, edge
    R=np.concatenate([out_,edge(1),in_,edge(-1)],1); m=R.shape[1]; 
    def band(cols,colf,uvx,close=False):
        P=R[:,cols]; r,c=P.shape[:2]; n=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1)) if c>2 or True else None; n=unit(n); i,j=np.meshgrid(np.arange(r-1),np.arange(c-1),indexing='ij'); g=(i*c+j).ravel(); f=np.stack([g,g+1,g+c+1,g+c],1); cen=np.array([0,0,.018]); mid=P[r//2,c//2]; want=np.array([0,0,1.]) if cols[0]==0 and len(cols)==no+1 else np.array([0,0,-1.])
        if np.dot(n[r//2,c//2],want)<0: n=-n
        V_=P.reshape(-1,3); q=f[len(f)//2]; w=np.cross(V_[q[1]]-V_[q[0]],V_[q[3]]-V_[q[0]]); f=f if np.dot(w,n.reshape(-1,3)[q[0]])>0 else f[:,::-1]
        col=np.array([[colf(p,cj) for cj,p in enumerate(row)] for row in P]); uv=np.stack([(P[...,1]+(np.sign(P[...,1])*P[...,2]*-1.6 if len(cols)!=no+1 else 0))*uvx[0]+uvx[2],P[...,0]*uvx[1]+uvx[2]],-1); bag.add(V_,f,uv.reshape(-1,2),col.reshape(-1,3),n.reshape(-1,3))
    rc,ic=RIND[key],INN[key]
    def crind(p,j): e=min(j,no-j); b=nz(p[0]*17,p[1]*21,s_)+.6*nz(p[0]*50,p[1]*60,3); return rc*(1+.34*b*np.array([1,1,.8]))*(1.25 if e==0 and near else 1.)
    def cin(p,j): b=nz(p[0]*8,p[1]*90,5)+.5*nz(p[0]*30,p[1]*160,2); return ic*(1+.42*b)*(np.interp(p[2],[0,.012,.032],[1.10,.80,.36]) if near else .8)
    band(list(range(no+1)),crind,(4.6,2.6,.1)); a=no+1; band([no,*range(a,m),0],cin,(9,5.5,.4))
def fib(bag,P,w,col,up,rng,tip=.12):
    """one loose fibre through the points P"""
    P=np.asarray(P,float); m=len(P); D=unit(np.gradient(P,axis=0)); S=unit(np.cross(D,np.tile(up,(m,1)))); N=np.cross(S,D); al=rng.uniform(-.8,.8); S=S*math.cos(al)+N*math.sin(al); k=np.interp(np.linspace(0,1,m),[0,.2,1],[.8,1,tip])*w; i=np.arange(m-1); v=np.concatenate([P-S*k[:,None],P+S*k[:,None]]); f=np.stack([i,i+m,i+m+1,i+1],1); n=unit(np.concatenate([N,N])+.3*np.concatenate([-S,S])); wv=np.cross(v[f[0,1]]-v[f[0,0]],v[f[0,3]]-v[f[0,0]]); q=rng.uniform(.7,1.35); r=rng.random(2); s=np.linspace(0,.4,m); bag.add(v,f if np.dot(wv,n[0])>0 else f[:,::-1],np.concatenate([np.column_stack([s*0+r[0],s+r[1]]),np.column_stack([s*0+r[0]+.02,s+r[1]])]),np.outer(np.tile(np.linspace(.8,1.15,m),2)*q,col),n)
def loose(bag,st,lod,n_tri):
    """built rind up, as the body: the open side looks down (-z) until build() turns the beaten ones over"""
    beaten,wet=st.startswith('beaten'),st.endswith('wet'); rng=np.random.default_rng(11+beaten*2+wet); col=LOOSE['wet' if wet else 'dry']; near=lod=='near'; T=.44 if beaten else .56; k=0; big=1 if near else 2.2; start=bag.tris()
    while bag.tris()-start<n_tri:
        k+=1; sg=1 if rng.random()<.5 else -1; r_=rng.random()
        if beaten and r_<.66: # tufts lying lengthwise in the hollow, crossing, lifting out of it
            x0=rng.uniform(-.112,.02); L=rng.uniform(.06,.15); x=np.linspace(x0,min(x0+L,.122),6 if near else 4)[::sg]; t0,t1=rng.uniform(-1.1,1.1,2); e=np.linspace(0,1,len(x)); tt=t0+(t1-t0)*e*.6; y=wide(x)*.62*tt+np.sin(x*50+k)*(.0008 if wet else .0025); base=rindz(np.clip(x,-.115,.115),tt*.7)*.64-.001; lift=(.003+.012*rng.random()) if wet else rng.uniform(.006,.024)*e**1.3+.003+.010*rng.random(); z=np.maximum(base-lift,-.0085 if not wet else -.003); fat=k%2!=0; fib(bag,np.column_stack([x,y,z]),(.0021*rng.uniform(.6,1.3) if fat else .0009)*(big if not fat else 1.4 if not near else 1),col*(.72 if fat else 1.05),[0,0,-1],rng)
        elif beaten and r_<.92: # tufts hanging out over the cut face
            X0=rng.uniform(-.104,.104); AL=rng.uniform(.25,1.2); d=1 if rng.random()<.5 else -1; m=4; e=np.linspace(0,1,m); LL=rng.uniform(.026,.058); up=rng.uniform(.2,1.)
            for _ in range(6 if near else 2):
                x0=X0+rng.normal(0,.0022); al=AL+rng.normal(0,.22); L=LL*rng.uniform(.6,1.15); x=np.clip(x0+d*L*(e+.12*e*e)*math.cos(al),-.124,.124); q=wide(np.clip(x0,-A,A))*rng.uniform(.60,.80); y=sg*np.minimum(q+(L*math.sin(al))*e+.004*np.sin(e*5+al*9)*(not wet),.0655-.004*rng.random()); z0=.005+.003*rng.random(); z=z0-(.010*up*np.sin(e*2.3) if not wet else .003*np.sin(e*2.2))+e**2*(.010 if not wet else .026); fib(bag,np.column_stack([x,y,z]),.00085*(1 if near else 2.4)*rng.uniform(.7,1.5),col*(.95 if near else .85),[0,0,-1],rng,tip=.05)
        else: # peeling out of the cut edge
            x0=rng.uniform(-.104,.104); L=rng.uniform(.018,.050 if beaten else .036)*(1 if near else 1.2); d=1 if rng.random()<.5 else -1; m=5 if near else 3; e=np.linspace(0,1,m); x=np.clip(x0+d*L*e*rng.uniform(.6,1.),-.124,.124); o=rng.uniform(.0,.016 if not wet else .005)*(1.15 if beaten else .75); y=sg*(wide(x0)*(.60+.40*rng.random())+o*e**1.4); y=np.clip(y,-.0615,.0615); z=.0035+(rng.uniform(.0,.011) if not wet else .003)*(1-e)*1.0-(.0 if not beaten else (.012*rng.random() if not wet else .002)*e); fib(bag,np.column_stack([x,y,np.maximum(z,.0035) if not beaten else z]),(.0010 if wet else .0008)*big,col,[0,0,1.] if not beaten else [0,0,-1],rng)
def build(o):
    for st in o.states:
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod); b=Bag(); body(b,st,lod)
            if lod=='near': loose(b,st,lod,1960-b.tris() if st.startswith('beaten') else 620)
            if lod=='mid': loose(b,st,lod,170 if st.startswith('beaten') else 60)
            b.out(st+'_'+lod,'husk',smooth=180)
            if st.startswith('beaten'): o.move(st,lod,Matrix(((1,0,0,0),(0,-1,0,0),(0,0,-1,.0535),(0,0,0,1))))
