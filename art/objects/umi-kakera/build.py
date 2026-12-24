"""umi-kakera: what lies on the sand beside a reef: a snapped branch of staghorn, a chip of a table coral, half a cockle, a cone shell. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *; import mats
mats.extra('rubble',d='sango-eda/rubble_d.png',n='sango-eda/rubble_n.png',rough=.9,nstr=1.,spec=.3,px=256,mul=(1.25,1.23,1.18))
mats.extra('shell',d='sango-eda/shell_d.png',n='sango-eda/shell_n.png',rough=.45,nstr=.7,spec=.5,px=128,trans=.12,mul=(1.15,1.15,1.15))
PALE,WORN,CUT=np.array([.98,.92,.82]),np.array([.50,.50,.36]),np.array([1.15,1.10,1.0])
def limb(b,C,r,seg,wear_,rng,cut=True):
    """a piece of branch, worn round or snapped across at its end"""
    c=np.array([mix(PALE,WORN,np.clip(wear_+.5*nz(*(p*30)),0,1)) for p in np.asarray(C)]); finger(b,C,r,0,seg,c,tile=.075,round_=1,rng=rng,uv0=rng.random(2),dimple=cut); 
    if cut: k=len(b.v)-1; b.v[k][-seg:]=np.asarray(C)[-1]+unit(np.asarray(C)[-1]-np.asarray(C)[-2])*np.broadcast_to(r,len(C))[-1]*.12; b.c[k]=b.c[k].copy(); b.c[k][-seg:]=CUT
def stick(lod):
    b=Soup(); rng=np.random.default_rng(4); n=lod=='near'
    M=np.array([[.123,.012,.018],[.06,.004,.0135],[.0,-.004,.0165],[-.055,.002,.013],[-.098,.012,.020]]); R=np.array([.0165,.0155,.0145,.013,.0105])
    limb(b,M if n else M[[0,2,4]],R if n else R[[0,2,4]]*1.05,6 if n else 4,.35,rng); 
    v=np.concatenate([b.v[0][:6 if n else 4],[M[0]+[.003,0,0]]]); m=len(v)-1; b.add(v,[((i+1)%m,i,m) for i in range(m)],v[:,1:]*8,CUT,0)   # the other end, snapped
    P=[([.045,.004,.018],[.028,.020,.047],[.012,.030,.0785],.0125,.0070),([-.012,-.003,.016],[-.030,-.015,.030],[-.050,-.016,.044],.0120,.0062),([-.050,.002,.016],[-.064,.018,.024],[-.072,.036,.030],.0110,.0050),([.085,.008,.020],[.094,.022,.034],[.098,.030,.050],.0115,.0058)]
    for i,(p,q,e,r0,r1) in enumerate(P[:4 if n else 3]): limb(b,[p,q,e] if n and i<2 else [p,e],[r0,(r0+r1)/2,r1] if n and i<2 else [r0,r1],5 if n else 3,.2,rng,cut=i!=2)
    return b,'rubble'
def plate(lod):
    b=Soup(); rng=np.random.default_rng(9); m=16 if lod=='near' else 9; a=np.arange(m)*2*np.pi/m; r=1+.10*np.sin(a*2+1)+rng.uniform(-.13,.13,m); r[[2,3,4,9] if m==16 else [2,5]]*=[.86,.66,.84,.80] if m==16 else [.76,.86]; out=np.stack([np.cos(a)*r*.107,np.sin(a)*r*.062],1); z=lambda p:.020+.09*np.abs(p[:,0])*(p[:,0]>0)+.05*p[:,1]+.0035*np.array([nz(*(q*38),3) for q in p])
    K=(14,9,4) if m==16 else (5,); rs=(.76,.50,.22) if m==16 else (.5,); top=[out]; A=[a]   # rings inside the edge, knuckled where branchlets stood
    for i,(k,g) in enumerate(zip(K,rs)): q=(np.arange(k)+.3+.37*i)*2*np.pi/k; R=np.interp(q%(2*np.pi),np.r_[a,2*np.pi],np.r_[r,r[0]])*g*rng.uniform(.92,1.08,k); A.append(q); top.append(np.stack([np.cos(q)*R*.107,np.sin(q)*R*.062],1))
    top=np.concatenate(top+[np.zeros((1,2))]); T=np.c_[top,z(top)]; n_=len(T)-m; up=np.where((np.arange(n_)*7+2)%3==0,rng.uniform(.75,1,n_),rng.uniform(-.25,.12,n_))*(.0125 if m==16 else .009); T[m:,2]+=up; c=np.array([mix(PALE,WORN,np.clip(.25+.9*nz(*(p*28)),0,.9)) for p in T]); c[m:]*=(.80+np.clip(up/.0125,-.3,1)*.42)[:,None]
    f=[]; at=np.cumsum([0,m,*K])
    for i in range(len(K)): f+=zip_([(at[i+1]+q,x) for q,x in enumerate(A[i+1])],[(at[i]+q,x) for q,x in enumerate(A[i])])
    f+=[(at[-2]+q,at[-2]+(q+1)%K[-1],at[-1]) for q in range(K[-1])]; b.add(T,f,top/.085,c,0)
    Lo=np.c_[out*1.03,z(out)-.0125+.004*np.sin(a*3)]; s=np.concatenate([T[:m],T[:1],Lo,Lo[:1]]); u=np.linspace(0,4,m+1); w=m+1; b.add(s,[q for i in range(m) for q in((i,w+i,w+i+1),(i,w+i+1,i+1))],np.concatenate([np.c_[u,np.zeros(w)],np.c_[u,np.full(w,.18)]]),np.concatenate([np.tile(CUT*.95,(w,1)),np.tile(CUT*.85,(w,1))]),0)   # the broken edge, fresh
    v=np.concatenate([Lo,[[0,0,.004]]]); b.add(v,[((i+1)%m,i,m) for i in range(m)],v[:,:2]/.085,PALE*.85,0)
    return b,'rubble'
def bivalve(lod):
    b=Soup(); n,m=(17,4) if lod=='near' else (9,3); th=np.linspace(-1.42,1.42,n); V=[];U=[];C=[]; um=np.array([0,.0185]); L=.0385*(1-.42*np.abs(th/1.42)**3.2)
    for j in range(1,m+1):
        q=(j/m)**.9; rib=np.where(np.arange(n)%2,1,-1)*(.0015 if lod=='near' else 0)*q; r=L*q*(1+(.012*np.where(np.arange(n)%2,1,-1) if j==m and lod=='near' else 0)); x=np.sin(th)*r*.86; y=um[1]-np.cos(th)*r; h=(.0097 if lod=='near' else .0135)*np.sqrt(np.clip(1-(np.hypot(x/.027,(y-.004)/.025))**2.2,0,1))+rib*(j<m); V.append(np.stack([x,y,np.maximum(h,0)],1)); U.append(np.stack([th*.9,np.full(n,q)],1)); C.append(np.tile(np.array([1.06,.93,.86])*(.70+.34*q)*(np.array([1,.86,.78]) if j==2 else 1),(n,1))*(1-.24*(np.arange(n)%2==0))[:,None])
    V=[np.array([[0,um[1]+.001,.0055]])]+V; U=[np.array([[0,0]])]+U; C=[np.array([[.9,.8,.72]])]+C; f=[(0,1+i,2+i) for i in range(n-1)]+[q for j in range(m-1) for i in range(n-1) for q in((1+j*n+i,1+(j+1)*n+i,1+(j+1)*n+i+1),(1+j*n+i,1+(j+1)*n+i+1,1+j*n+i+1))]; b.add(np.concatenate(V),f,np.concatenate(U),np.concatenate(C),0); return b,'shell'
def cone(lod):
    b=Soup(); n=lod=='near'; P=[(-.0215,.0072),(-.0165,.0150),(-.0120,.0176),(.004,.0128),(.0275,.0036)] if n else [(-.0185,.0130),(-.0120,.0178),(.0275,.0036)]; s=11 if n else 7; a=np.linspace(0,2*np.pi,s+1); V=[];U=[];C=[]
    for i,(x,r) in enumerate(P):
        k=r*(1+(.05*np.cos(a-2.2) if n else 0)); dark=np.exp(-((a-4.4)/.32)**2)*(x>-.014)*.85; V.append(np.stack([np.full(s+1,x),np.cos(a)*k,np.sin(a)*k+.016-(x+.0275)*.10],1)); U.append(np.stack([a/(2*np.pi)*2,np.full(s+1,x/.055+.5)],1)); C.append(np.array([1.02,.95,.84])*(1-dark)[:,None])
    f=[q for i in range(len(P)-1) for j in range(s) for q in((i*(s+1)+j,(i+1)*(s+1)+j,(i+1)*(s+1)+j+1),(i*(s+1)+j,(i+1)*(s+1)+j+1,i*(s+1)+j+1))]; b.add(np.concatenate(V),[(p,r,q) for p,q,r in f],np.concatenate(U),np.concatenate(C),0)
    for i,x,o_ in((0,-.0275,1),(len(P)-1,.0278,0)): v=np.concatenate([V[i],[[x,0,.016-(x+.0275)*.10]]]); b.add(v,[(j+1,j,s+1) if o_ else (j,j+1,s+1) for j in range(s)],np.concatenate([U[i],[[.5,x/.055+.5]]]),np.array([.95,.80,.66])*(1 if o_ else .5),0)
    return b,'shell'
def build(o):
    for l in('near','mid'):
        for st,fn in(('stick',stick),('plate',plate),('bivalve',bivalve),('cone',cone)):
            o.shape(st,l); b,m=fn(l); V_,F,u,c,t=b.all(); add(f'{st}_{l}',V_,F,m,uv=u,col=c,smooth=180,normals=welded(V_,F) if st in('cone','stick') else None); print(st,l,b.tris())
    for st in o.states: o.fit(st,('near','mid'))
