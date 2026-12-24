from helpers import *
# Limbs of felled trees cut to length with an axe: bark in plates with grey cracks, a scar where a twig sat, and ends hewn from two sides. No saw on this island.
def hewn(t,r,seed):
    """how far an axe-cut end stands out, across the face (unit circle points): a ridge left between two rows of blows"""
    c,s=math.cos(seed*2.4),math.sin(seed*2.4); x=t[:,0]*c+t[:,1]*s; y=-t[:,0]*s+t[:,1]*c; return r*(-np.where(x>0,.36,.20)*np.abs(x)+.05*np.sin(y*3+seed)-.05*math.sin(seed)+.05*y)
def log(name,L,r0,r1,seg,n,seed,bend=.35,tw=0.,M=None,plain=False,ell=.06,knot=None):
    """along +Z, foot (r0) down. Returns bark and cut ends"""
    t=np.linspace(0,1,n); t=.5-.5*np.cos(t*np.pi)*(1-.0) if n>4 else t; t=.6*t+.4*np.linspace(0,1,n); th=np.arange(seg+1)/seg*2*np.pi; r=r0+(r1-r0)*t; cx=bend*r0*np.sin(t*np.pi*1.15+seed)*.8; cy=bend*r0*np.sin(t*np.pi*.8+seed*2)*.8; cx-=np.interp(t,[0,1],[cx[0],cx[-1]]); cy-=np.interp(t,[0,1],[cy[0],cy[-1]])
    U=np.stack([np.cos(th),np.sin(th)],1); vs=[];cc=[];uv=[]; f=bark_disp(.075,2.3); tile=max(1,round(2*np.pi*r0/.46))
    for i in range(n):
        for j in range(seg+1):
            jj=j%seg; a=th[jj]; z=t[i]*L-L/2; R=r[i]*(1+ell*math.cos(2*a+seed)); d,sh=(0,.64) if plain else f(a,z,r[i],(math.cos(a)*.3+seed,math.sin(a)*.3,z*1.2)); k=0
            if knot: q=((z-knot[0])/.035)**2+(((a-knot[1]+np.pi)%(2*np.pi)-np.pi)*r[i]/.026)**2; k=math.exp(-q); d+=.010*k-.012*math.exp(-q*7); sh*=1-.5*math.exp(-q*5)
            d*=min(1,(r0/.07)**1.4); sh=.84+(sh-.84)*(.42 if not plain else 1); rr=R+max(-.012,min(.010,d)); e=min(i,n-1-i); p=U[jj]*rr*(1 if e else .965)+[cx[i],cy[i]]; z+=hewn(U[jj:jj+1],r[-1],seed+3)[0]*max(0,(t[i]-.75)/.25)-hewn(U[jj:jj+1],r[0],seed)[0]*max(0,(.25-t[i])/.25)
            vs.append((p[0],p[1],z)); g=.9+.25*nz(a,z*4+seed,seed); cc.append((sh*g*1.0,sh*g*.98,sh*g*.95)); uv.append((j/seg*tile+seed*.37,(z+tw*a)/.46+seed*.21))
    vs=np.array(vs); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); a=(i*(seg+1)+j).ravel(); F=np.stack([a,a+1,a+seg+2,a+seg+1],1); out=[(vs,F,np.array(uv),np.array(cc),'bark')]
    for e,sg in((0,-1),(n-1,1)):
        ring=vs[e*(seg+1):e*(seg+1)+seg]; cen=ring.mean(0); T=(ring-cen)[:,:2]/max(r[e],1e-6); half=not plain and seg>9; base=cen[2]-0; z0=t[e]*L-L/2
        rows=[ring]; tt=[T]
        if half:
            H=T*.88; hh=hewn(H,r[e],seed+(3 if e else 0))*sg; rows.append(np.column_stack([H*r[e]+cen[:2],z0+hh])); tt.append(H)
        top=hewn(np.zeros((1,2)),r[e],seed+(3 if e else 0))[0]*sg; v=np.vstack(rows+[[cen[0],cen[1],z0+top]]); T2=np.vstack(tt+[np.zeros((1,2))]); q=np.arange(seg); p=(q+1)%seg; m=len(rows); ap=len(v)-1; fs=[np.array([[0,k,k+1] for k in range(1,seg-1)])] if plain and seg<6 else [np.stack([(m-1)*seg+q,(m-1)*seg+p,np.full(seg,ap)],1)]
        if half: fs+=[np.stack([q,p,seg+p],1),np.stack([q,seg+p,seg+q],1)]
        fs=np.concatenate(fs); fs=fs if sg>0 else fs[:,::-1]; sh=np.concatenate([np.full(seg*1,.24 if half else .72)]+([np.full(seg,1.)] if half else [])+[np.array([.95])])*(1+.10*np.sin(T2[:,0]*3+seed)); out.append((v,fs,T2*.44+.5+[.004*seed,0],sh[:,None]*np.array([1.0,.97,.90]),'end'))
    return out
def box_(x,y,z,c):
    q=np.array([(a,b,d) for a in(-.5,.5) for b in(-.5,.5) for d in(-.5,.5)])*[x,y,z]+c; return q,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def put(o,name,L,M=None):
    for m in('bark','end'):
        b=Bag()
        for parts,X in L:
            for v,f,uv,c,mm in parts:
                if mm==m: A=np.array(X); b.add(v@A[:3,:3].T+A[:3,3],f,uv,c)
        b.out(f'{name}_{m}',m,smooth=180 if m=='bark' else 28)
def build(o):
    I=Matrix.Identity(4)
    for l,seg,n,pl in(('near',18,19,0),('mid',10,9,0),('far',5,2,1),('shadow',5,2,1)): o.shape('log',l); put(o,'log_'+l,[(log('l',1.,.0700,.0600,seg,n,1.7,plain=pl,knot=None if pl else (.16,2.2)),I)])
    P=[(k,.04+k//3*.06,-.08+k%3*.07) for k in range(5)]   # today's places: three below, two above
    for l,seg,n,pl in(('near',13,4,0),('mid',7,3,0),('far',3,2,1),('shadow',3,2,1)):
        o.shape('bundle',l); L=[]
        for k,y,z in P:
            up=.0535 if k>2 else 0; zz=z if k<3 else -.047+(k-3)*.066; X=MT((.012*(k%2)-.006*(k%3),-zz-.005,(.040 if k<3 else .097)))@RZ((-1.6,1.2,-.6,2.2,-1.8)[k])@RY(-90 if k%2 else 90)@RZ(k*77)
            L.append((log('b',.885-.012*(k%3),.0350,.0300,seg,n,k*1.3+.4,bend=.30 if n>2 else 0,plain=pl),X))
        if l=='shadow': L=L[3:]; add('bundle_s_low',*box_(.86,.185,.045,(0,.0,.036)),'bark',uv=np.zeros((8,2)),col=np.ones((8,3)))
        put(o,'bundle_'+l,L)
    o.fit('log'); tuck(o,'log'); o.fit('bundle',lods=('near','mid','far'))
