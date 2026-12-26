# Cut アダン leaves: long keeled blades with spines along both edges, laid with their cut ends even; split into strips; the spiny edges as scrap.
from helpers import *
def ribbon(bag,C,w,fold,col,cc,v,roll=0.,hw=.47,N=None,lift=None):
    """a leaf or strip along C (n,3): w half width (n), fold: how far the edges stand up over the keel (n, as a share of w; 0: one flat ribbon), roll: turned about its own line (n)"""
    C=np.asarray(C,float); n=len(C); D=unit(np.gradient(C,axis=0)); up=np.tile([0,0,1.],(n,1)) if N is None else np.asarray(N,float); S=unit(np.cross(D,up)); U=np.cross(S,D); roll=np.broadcast_to(roll,n); S,U=S*np.cos(roll)[:,None]+U*np.sin(roll)[:,None],U*np.cos(roll)[:,None]-S*np.sin(roll)[:,None]
    w=np.broadcast_to(w,n); fold=np.broadcast_to(fold,n); mu=(col+.5)/4; e=hw/4; i=np.arange(n-1); cc=np.broadcast_to(cc,(n,3))
    if not np.any(fold):
        P=np.concatenate([C-S*w[:,None],C+S*w[:,None]]); bag.add(P,np.stack([i,i+n,i+n+1,i+1],1),np.concatenate([np.column_stack([np.full(n,mu-e),v]),np.column_stack([np.full(n,mu+e),v])]),np.tile(cc,(2,1)),np.concatenate([unit(U-S*.3),unit(U+S*.3)])); return
    c_=np.cos(np.arctan(fold)); s_=np.sin(np.arctan(fold)); a=(w*c_)[:,None]*S; h=(w*s_)[:,None]*U; P=np.concatenate([C-a+h,C,C,C+a+h]); nl=unit(U*c_[:,None]+S*s_[:,None]); nr=unit(U*c_[:,None]-S*s_[:,None])
    bag.add(P,np.concatenate([np.stack([i,i+n,i+n+1,i+1],1),np.stack([i+2*n,i+3*n,i+3*n+1,i+2*n+1],1)]),np.concatenate([np.column_stack([np.full(n,mu+q*e),v]) for q in(-1,0,0,1)]),np.concatenate([cc*.94,cc*1.10,cc*1.10,cc*.94]),np.concatenate([nl,nl,nr,nr]))
    return C-a+h,C+a+h,D,S,nl,nr
def spines(bag,edge,D,out,nrm,n,size,rng,col,cc):
    """the teeth of the edge: small, pale, leaning towards the tip"""
    m=len(edge); at=np.sort(rng.uniform(.4,m-1.6,n)); 
    for q in at:
        i=int(q); p=edge[i]+(edge[i+1]-edge[i])*(q-i); s=size*rng.uniform(.75,1.2); d=D[i]; o=out[i]
        bag.add([p-d*s*.75-o*.001,p+d*s*.45-o*.001,p+o*s*.85+d*s*1.2],[[0,1,2] if np.dot(np.cross(d,o),nrm[i])>0 else [0,2,1]],np.full((3,2),[(col+.5)/4,.5]),np.outer([1,1,1.25],cc),np.tile(nrm[i],(3,1)))
LEN=dict(fresh=(-.55,.738),drying=(-.55,.848),dry=(-.55,.831)); WID=dict(fresh=(-.165,.168),drying=(-.174,.182),dry=(-.160,.161))
def leaf(bag,st,lod,k,n,rng):
    x0,x1=LEN[st]; z0,z1=WID[st]; near=lod=='near'; q=rng.random(9); p=(k*7)%n; layer=[0,1,2][p%3]
    W=(.0335 if st=='fresh' else .032 if st=='drying' else .030)*(.88+.24*q[0])*(1 if near else 1.15 if lod=='mid' else 2.0); m=dict(near=11,mid=6,far=3,shadow=3)[lod]; t=np.linspace(0,1,m)**.9
    L=(x1-x0)*(1 if k==n//2 else .78+.20*q[1]); y0=(z0+W+.004)+(z1-z0-2*W-.008)*(p+.5)/n; fan=(q[2]-.5)*(.24 if st=='fresh' else .34); bow=(q[3]-.5)*(.09 if st=='fresh' else .15 if st=='drying' else .19)
    y=y0*(1.14-.34*(1-t)**2)+fan*t*L*.5+bow*np.sin(t*math.pi)*.6; y=np.clip(y,z0+W*np.interp(t,[0,.5,1],[1.05,.95,.1]),z1-W*np.interp(t,[0,.5,1],[1.05,.95,.1]))
    # lying on what is under it, the tip coming down to the sand
    h=(.0022 if lod in('near','mid') else .010)+layer*.0078*np.interp(t,[0,.7,1],[1,1,.45])+.0018*np.sin(t*5+k); jt=rng.uniform(0,.075)*(k!=n//2); L=L-jt*.7; x=x0+jt+t*L
    f=dict(fresh=np.interp(t,[0,.12,.7,1],[.52,.42,.36,.3]),drying=np.interp(t,[0,.2,.6,1],[.40,.28,.36,.8]),dry=np.interp(t,[0,.3,.6,1],[.30,.20,.34,1.0]))[st]*(.85+.3*q[4]); w=W*np.interp(t,[0,.08,.45,.75,.92,1],[.92,.98,1.,.70,.32,.03])
    if lod in('far','shadow'): f=0
    roll=dict(fresh=.05,drying=.16,dry=.22)[st]*np.sin(t*4+q[5]*6)*np.interp(t,[0,.3,1],[.2,1,1]); g=(.76+.42*q[6])*[.66,.90,1.12][layer]
    if st=='fresh': col=0 if q[7]<.55 else 1; cc=np.outer(np.interp(t,[0,.10,.2,1],[1.25,1.1,1,.95])*g,[.98,1.0,1.02]); cc[:]*=np.stack([np.interp(t,[0,.12],[1.35,1]),np.interp(t,[0,.12],[1.2,1]),np.interp(t,[0,.12],[1.25,1])],1)
    elif st=='drying': # yellow from the tip back and along some whole leaves
        dead=q[7]<.33; col=3 if dead else 2; a=np.clip((t-.25-.3*q[8])/.45,0,1)[:,None]; cc=(np.array([.82,.95,1.15]) if dead else (1-a)*np.array([.62,.66,.80])+a*np.array([1.10,.72,.62]))*g*np.ones((m,1))
    else: col=3; cc=np.outer(np.interp(t,[0,.2,.8,1],[1.12,1,1,.86])*g,np.array([.94,1.08,1.42])*(1+(q[7]-.5)*np.array([.14,0,-.30])))
    r=ribbon(bag,np.column_stack([x,y,h]),w,f,col,cc,.02+.96*t,roll)
    if near:
        l,rr,D,S,nl,nr=r; tc=np.array([1.5,1.35,1.3] if st=='fresh' else [1.1,1.1,1.1]); c1=cc[m//2]*tc
        for e,o,nn in((l,-S,nl),(rr,S,nr)): spines(bag,e,D,o,nn,13,.0052,rng,3 if st=='dry' or st=='drying' and col==3 else 2,c1*(1 if st!='fresh' else .9))
def bundle(bag,st,lod):
    rng=np.random.default_rng(dict(fresh=3,drying=14,dry=25)[st]); n=dict(near=12,mid=11,far=8,shadow=8)[lod]
    for k in range(n): leaf(bag,st,lod,k,n,rng)
def strips(bag,lod):
    n=dict(near=30,mid=16,far=8,shadow=8)[lod]; rng=np.random.default_rng(5); m=dict(near=13,mid=8,far=4,shadow=4)[lod]
    for k in range(n):
        q=rng.random(8); e=(k+.5)/n*2-1; L=1.016*(1 if k in(n//2,1) else .86+.13*q[0]); t=np.linspace(-1,1,m); x=t*L/2+(q[1]-.5)*(1.016-L); s=np.abs(t); a=e*.052*(1-s**1.6)+(e*1.0+.25*(q[2]-.5)*2)*.225*s**1.6*(1 if k%2 else .8)*np.where(t<0,1,1-.3*q[3]); y=a+.010*np.sin(t*3.2+q[4]*6)*s
        lay=k%4; z=.0030+lay*.0042*(1-s*.75)+.004*(1-s)*(1-abs(e))+.0045*np.abs(np.sin(t*4.4+q[5]*6))*s*(1-s)*2; w=.0058*(.85+.35*q[6])*dict(near=1,mid=1.75,far=2.8,shadow=2.8)[lod]*np.interp(s,[0,.9,1],[1,1,.75]); g=(.72+.50*q[7])*[.70,.88,1.02,1.14][lay]
        P=np.column_stack([x,np.clip(y,-.211,.213),z]); cc=np.outer(np.full(m,g),np.array([.98,1.10,1.40])*(1+(q[2]-.5)*np.array([.14,0,-.30])))
        ribbon(bag,P,w,0,3,cc,(x+.5)*.9+q[5]*.05,.55*np.sin(t*2.6+q[4]*6)*s,hw=.07) if lod!='near' else ribbon(bag,P,w,0,3 if q[3]>.12 else 2,cc if q[3]>.12 else cc*[.60,.47,.55],(x+.5)*.9+q[5]*.05,.8*np.sin(t*2.6+q[4]*6)*s,hw=.09)
    if lod in('far','shadow'): return
    # one more strip round the middle, twice, its end tucked and sticking out
    for i,x0 in enumerate((-.012,.010) if lod=='near' else (0,)):
        a=np.linspace(-.12,math.pi+.12,9 if lod=='near' else 5); P=np.column_stack([np.full(len(a),x0)+np.linspace(-.006,.006,len(a))*(1-2*i),np.cos(a)*.066,np.maximum(np.sin(a),0)**.5*.0205+.001]); N=np.column_stack([a*0,np.cos(a)*.6,np.sin(a)+.05]); ribbon(bag,P,.0085 if lod=='near' else .015,0,3,np.array([.98,1.10,1.40])*(1-.12*i),np.linspace(.1,.4,len(a)),0,hw=.12,N=N)
    if lod=='near': ribbon(bag,np.array([[.006,-.02,.0235],[.030,-.045,.0265],[.055,-.085,.018],[.072,-.13,.004]]),.0065,0,3,[.98,1.10,1.40],np.linspace(.3,.6,4),0,hw=.09)
def scrap(bag,lod):
    n=dict(near=34,mid=20,far=9,shadow=9)[lod]; rng=np.random.default_rng(8); near=lod=='near'; m=dict(near=8,mid=5,far=3,shadow=3)[lod]; big=dict(near=1,mid=1.4,far=2.6,shadow=2.6)[lod]
    for k in range(n):
        q=rng.random(10); L=.16+.26*q[0]; r0=(.125 if n>12 else .165)*math.sqrt(q[1] if n>12 else .3+.7*k/n); a=k*2.39996; c=np.array([math.cos(a)*r0,math.sin(a)*r0*1.35]); d0=q[2]*6.283; kind='tip' if k%6==0 else 'base' if k%6==3 else 'edge'; bend=(q[3]-.5)*(3.6 if kind=='edge' else .8); t=np.linspace(0,1,m); an=d0+bend*(t-.5)*(1+.8*t); st=np.column_stack([np.cos(an),np.sin(an)])*L/(m-1); p=np.vstack([[0,0],np.cumsum((st[1:]+st[:-1])/2,0)]); p=p-p.mean(0)+c
        p=np.clip(p,[-.212,-.258],[.242,.277]); z=.0032+.0135*max(0,1-r0/.12)*q[5]+np.abs(np.sin(t*3.14*(1+q[6])+q[7]*3))*.0055*(kind=='edge')
        if kind=='tip': w=.013*np.interp(t,[0,.3,1],[1,.8,.05]); f=.5
        elif kind=='base': L*=.5; p=c+(p-c)*.45; w=.019*np.interp(t,[0,1],[1,.95]); f=.55
        else: w=.0042*(.8+.7*q[8])*np.interp(t,[0,.1,.85,1],[.5,1,.9,.3]); f=0
        g=(.72+.42*q[9])*(.78+.5*q[5]*max(0,1-r0/.14)+.15*q[5]); grn=q[4]<.14; col=2 if grn else 3; cc=np.outer(np.full(m,g),[.58,.52,.70] if grn else np.array([.94,1.05,1.35])*(1+(q[8]-.5)*np.array([.1,0,-.2])))
        P=np.column_stack([p,z]); ribbon(bag,P,w*big,f if near or lod=='mid' and kind!='edge' else 0,col,cc,.1+.8*t,(q[6]-.5)*2.2*np.sin(t*4+q[7]*6)*(kind=='edge'),hw=.12 if kind=='edge' else .45)
        if near and kind=='edge':
            D=unit(np.gradient(P,axis=0)); S=unit(np.cross(D,[0,0,1.]))*(1 if q[6]>.5 else -1); spines(bag,P+S*w[:,None]*.9,D,S,np.tile([0,0,1.],(m,1)),7,.0052,rng,3,np.array([1.25,1.25,1.2])*g)
def build(o):
    for st in o.states:
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod); b=Bag(); strips(b,lod) if st=='strips' else scrap(b,lod) if st=='scrap' else bundle(b,st,lod); b.out(st+'_'+lod,'pand',smooth=180)
            # the spread to today's box (across and along only; the height is what the leaves lie at)
            F=o.frozen(st); a,c=o.bounds(st,lod); k=[(F['max'][i]-F['min'][i])/(c[i]-a[i]) for i in(0,2)]
            assert all(abs(q-1)<(.25 if lod in('near','mid') else .5) for q in k),(st,lod,k); A=np.eye(4); A[0,0]=k[0]; A[0,3]=F['min'][0]-a[0]*k[0]; A[1,1]=k[1]; A[1,3]=-(F['min'][2]-a[2]*k[1]); o.move(st,lod,Matrix(A.tolist()))
