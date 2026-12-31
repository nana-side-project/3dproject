# What lies on the forest's floor. Everything is low, and dark and mossy where it has lain long.
#   ne-a ne-b  the roots round a tree's foot: they come up out of the soil under the trunk as ridges, run out along the ground, fork, and go thin and under it at their ends
#   eda        a bough that came down some years ago: crooked, forked, its bark gone in places, the ends torn
#   marota     a length of dead trunk, soft with rot, moss along its back, shelves of fungus on one side
#   kuzu       twigs and plates of bark under an old tree
from helpers import *
from nature import bark_disp
BD=bark_disp(.012,2.4)
MOSS=np.array([.62,1.02,.40]); WET=np.array([.46,.42,.40]); DRY=np.array([1.,.98,.95])
def wood(b,P,r,n,seg,disp=True,moss=0.,seed=0,uv=.62,low=.05,tone=1.):
    """a round piece of wood through P; the colour: dark and earthy low down, green along its back as far as moss says"""
    P=np.asarray(P,float); v,f,u,c=tube(P,r,n,seg,uvs=(uv*.55,uv),disp=(lambda t,s,R,p: BD(t,s+seed*3.7,R,p)) if disp else None)
    C=catmull(P,n); axis=np.repeat(C,seg+1,0); up=unit(v-axis)[:,2]; k=np.array([nz(p[0]*4+seed,p[1]*4,p[2]*4) for p in v]); g=S01(up*.9+k*.9,.25,.85)*moss; e=1-S01(v[:,2]+k*.02,.0,low)
    col=np.clip(c.mean(1),.3,1.25)[:,None]*tone*DRY; col=col*(1-g[:,None])+col*MOSS*1.05*g[:,None]; col=col*(1-e[:,None]*.72)+WET*.42*e[:,None]*.72; b.add(v,f,u+[.13*seed,.29*seed],col); return v.reshape(n,seg+1,3)
def cap(b,ring,col=(.75,.62,.46),pull=.0):
    """a torn end: a low cone of splinters over the last ring"""
    R=ring[:-1]; m=R.mean(0); k=len(R); rng=np.random.default_rng(k); ax=unit(np.cross(R[1]-R[0],R[k//2]-R[0])); q=R*.55+m*.45; q=q+ax*rng.uniform(-1,1,(k,1))*np.linalg.norm(R[0]-m)*pull; vs=np.vstack([R,q,m[None]]); i=np.arange(k); j=(i+1)%k
    fs=np.concatenate([np.stack([i,j,k+j],1),np.stack([i,k+j,k+i],1),np.stack([k+i,k+j,np.full(k,2*k)],1)]); a=vs-m; e1=unit(a[0]); e2=unit(np.cross(ax,e1)); w=np.linalg.norm(a,axis=1).max()
    b.add(vs,fs,np.stack([a@e1,a@e2],1)/w*.46+.5,np.tile(col,(len(vs),1))*np.concatenate([np.full(k,.6),np.full(k+1,1.)])[:,None]); return fs
def roots(o,st,seed,n,turn):
    rng=np.random.default_rng(seed); L=[]
    for i in range(n):
        a=turn+i/n*2*math.pi+rng.normal(0,.16); big=rng.uniform(.75,1.2); reach=rng.uniform(1.0,2.1)*big; w=rng.normal(0,.25); K=8; P=[]; r=[]; x=V(math.cos(a),math.sin(a),0)*.10; h0=rng.uniform(.26,.40)*big*.8; dive=rng.uniform(.45,.8)
        for k in range(K+1):
            t=k/K; r0=.074*big*(1-t)**.80+.003; y=h0*math.exp(-t*9)+.020*big*(1-t)-.012*max(0,math.sin((t-dive+.12)/.24*math.pi) if abs(t-dive)<.12 else 0)-.26*S01(np.array(t),.70,1.06); P.append(V(x[0],x[1],y)); r.append(r0*(1.15 if k==0 else 1)); w+=rng.normal(0,.22)-w*.2; x=x+V(math.cos(a+w),math.sin(a+w),0)*reach/K
        d=V(math.cos(a),math.sin(a),0); P=[V(0,0,-.55)-d*.02,V(0,0,-.30)+d*.03]+P; r=[.04,.055]+r; r[2]*=.86   # (from well under the soil: the island lays them as flat as a fifth under trees whose trunks part at the ground, and on a beach that falls away the cut end stood out of it)
        L.append((np.array(P),np.array(r),i))
        if rng.random()<.75:
            j=rng.integers(4,6); b2=a+w+rng.choice([-1,1])*rng.uniform(.5,.9); Q=[P[j+1]]; q=[r[j+1]*.8]; x=P[j+1].copy()
            for k in range(4): b2+=rng.normal(0,.2); x=x+V(math.cos(b2),math.sin(b2),0)*reach*.13; Q.append(V(x[0],x[1],.016*(1-k/3)-.05*(k==2)-.24*(k==3))); q.append(max(.003,r[j+1]*(.62-.20*k)))
            L.append((np.array(Q),np.array(q),i+.5))
    for l,(k,seg) in dict(near=(14,7),mid=(6,4)).items():
        o.shape(st,l); b=Bag()
        for P,r,i in L:
            side=i%1>0
            if side and l!='near': continue
            wood(b,P,r,(8 if side else k+2),5 if side else seg,disp=l=='near',moss=.75 if (int(i)+seed)%3 else .2,seed=int(i*2)+seed,low=.07,tone=.95)
        b.out(st+'_'+l,'bark',smooth=180)
def bough(o):
    M=[V(-1.05,.10,.05),V(-.70,.02,.075),V(-.30,-.06,.06),V(.12,.03,.085),V(.52,.0,.10),V(.86,.14,.075),V(1.16,.20,.05)]; R=[.052,.050,.046,.041,.034,.024,.012]
    S=[([V(-.28,-.06,.06),V(-.10,-.24,.10),V(.16,-.42,.085),V(.36,-.50,.04)],[.032,.026,.018,.008]),([V(.14,.03,.085),V(.30,.22,.12),V(.42,.46,.10),V(.62,.62,.03)],[.028,.022,.015,.006]),([V(.54,.0,.10),V(.74,-.14,.13),V(.98,-.20,.10),V(1.12,-.30,.05)],[.020,.015,.010,.004]),([V(-.66,.02,.075),V(-.60,.18,.11),V(-.52,.28,.13)],[.022,.016,.010]),([V(.17,-.42,.085),V(.22,-.56,.05),V(.34,-.66,.02)],[.012,.008,.004])]
    for l,(k,seg,s) in dict(near=(22,8,5),mid=(8,5,3),shadow=(4,3,2)).items():
        o.shape('eda',l); b=Bag(); e=Bag(); sh=.92 if l=='shadow' else 1; v=wood(b,M,np.array(R)*sh,k,seg,disp=l=='near',moss=.35,seed=4)
        for i,(P,r) in enumerate(S[:s]): w=wood(b,P,np.array(r)*sh,8 if l=='near' else 4 if l=='mid' else 3,6 if l=='near' else 3,disp=l=='near',moss=.2,seed=5+i)
        if l=='near': cap(e,v[0][::-1],pull=.5); e.out('eda_end','end',smooth=50)
        b.out('eda_'+l,'bark',smooth=180)
def log(o):
    M=[V(-.78,.03,.075),V(-.40,-.01,.085),V(.05,.02,.080),V(.45,.0,.085),V(.80,-.04,.070)]; R=[.100,.108,.100,.104,.088]
    for l,(k,seg) in dict(near=(22,14),mid=(7,8),shadow=(3,5)).items():
        o.shape('marota',l); b=Bag(); e=Bag(); sh=.93 if l=='shadow' else 1; v=wood(b,M,np.array(R)*sh,k,seg,disp=l=='near',moss=1.,seed=9,low=.06,tone=.82)
        if l!='shadow':
            for ring in(v[0][::-1],v[-1]): cap(e,ring,(.50,.40,.29),pull=.35)
            f=Bag(); rng=np.random.default_rng(4)
            for i in range(7 if l=='near' else 3):   # shelves of fungus, one over the other
                x=-.52+i*(.15 if l=='near' else .36)+rng.normal(0,.03); w=rng.uniform(.030,.058); z=rng.uniform(.075,.125); a=np.linspace(-1.35,1.35,7); y0=-.098; ed=np.stack([x+np.sin(a)*w,y0-np.cos(a)*w*.8,np.full(7,z)],1); top=V(x,y0+.012,z+w*.34); bot=V(x,y0+.012,z-w*.22)
                vs=np.vstack([ed,top,bot]); fs=[[j,j+1,7] for j in range(6)]+[[j+1,j,8] for j in range(6)]; f.add(vs,fs,np.zeros((9,2)),np.vstack([np.tile([.72,.60,.42],(7,1)),[[.34,.24,.15]],[[.55,.47,.36]]]))
            f.out('marota_f_'+l,'stem',smooth=60)
            e.out('marota_e_'+l,'end',smooth=50)
        b.out('marota_'+l,'bark',smooth=180)
def bits(o):
    rng=np.random.default_rng(12); T=[]
    for i in range(15): a=rng.uniform(0,6.28); c=rng.normal(0,.22,2); L=rng.uniform(.14,.42); d=V(math.cos(a),math.sin(a),0); k=rng.normal(0,.05); s=V(-d[1],d[0],0); z=rng.uniform(.012,.045); T.append(([V(*c,z)-d*L,V(*c,z+rng.uniform(0,.02))+s*k,V(*c,max(.010,z-.01))+d*L],np.array([1,.8,.4])*rng.uniform(.006,.014)))
    B=[(rng.normal(0,.26,2),rng.uniform(.05,.13),rng.uniform(.025,.05),rng.uniform(0,6.28),rng.normal(0,.12)) for _ in range(9)]
    for l in('near','mid'):
        o.shape('kuzu',l); b=Bag()
        for i,(P,r) in enumerate(T if l=='near' else T[::2]): wood(b,P,r*(1 if l=='near' else 1.3),5 if l=='near' else 3,5 if l=='near' else 3,disp=False,moss=.1,seed=i,low=.012,tone=rng.uniform(.7,1.05) if l=='near' else .85)
        for (c,L,W,a,t) in (B if l=='near' else B[::2]):   # plates of bark, curled
            u=np.linspace(-1,1,4); v=np.linspace(-1,1,4); X,Y=np.meshgrid(u,v,indexing='ij'); d=V(math.cos(a),math.sin(a),0); s=V(-d[1],d[0],0); w=W*(1-.25*np.abs(X)**3); Z=.010+W*.55*(1-Y**2)+t*X*L*.4+.01; vs=V(*c,0)+d*(X*L)[...,None]+s*(Y*w)[...,None]+V(0,0,1)*np.maximum(Z,.006)[...,None]; vs=vs.reshape(-1,3); i,j=np.meshgrid(range(3),range(3),indexing='ij'); q=(i*4+j).ravel(); fs=np.stack([q,q+4,q+5,q+1],1); th=np.array([0,0,-.006])
            uv=np.stack([Y.ravel()*W/.34+c[0]*3,X.ravel()*L/.62+c[1]*3],1); cc=np.tile(rng.uniform(.7,1.05),(16,3)); b.add(vs,fs,uv,cc); b.add(vs+th,fs[:,::-1],uv,cc*.5)
        b.out('kuzu_'+l,'bark',smooth=180)
def S01(x,a,b): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def build(o):
    roots(o,'ne-a',3,7,.3); roots(o,'ne-b',11,6,1.1); bough(o); log(o); bits(o)
