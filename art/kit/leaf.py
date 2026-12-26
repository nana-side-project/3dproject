# Leaves for the nearest level: a true curved outline, a midrib that bends as an arc, blades cupped to both sides of it, and the
# surface's own smooth normals, so that a leaf seen from a hand's breadth has no straight cut and no fold. No alpha, no cards.
#   (k,r): k points down each side, r on the midrib between foot and tip: 2(k+r) triangles, 2k+r+2 points
from lib import *
# half outlines, foot to tip: (along the leaf 0..1, half width; .5 = the full width W). Below 0: the ears of a heart, behind its foot
EDGE=dict(
 scae=[(0,.035),(.10,.065),(.24,.14),(.40,.265),(.56,.40),(.70,.485),(.81,.495),(.90,.42),(.965,.26),(1.0,.0)],   # naupaka: a spoon, broad and round at the end
 hau=[(0,0),(-.045,.10),(-.10,.19),(-.115,.30),(-.07,.41),(.03,.49),(.16,.525),(.30,.505),(.45,.435),(.60,.33),(.74,.21),(.86,.105),(1.0,.0)],   # yuuna: a heart, nearly as wide as long, a short drawn-out point
 helio=[(0,.05),(.12,.09),(.28,.20),(.45,.34),(.60,.445),(.72,.475),(.83,.42),(.93,.25),(1.0,.0)],   # tree heliotrope: long spoon, blunt
 calo=[(0,.04),(.06,.20),(.18,.36),(.34,.46),(.50,.495),(.66,.47),(.81,.37),(.93,.20),(1.0,.0)])
FOOT=dict(hau=.13)   # where the foot stands in the picture, if not at its lower edge
def picv(shape,v): f=FOOT.get(shape,0); return (np.asarray(v)+f)/(1+f)*.98+.01
_cut={}
def cut(shape,k,r):
    """the flat leaf: points (u,v) and triangles. The k side points stand where the outline turns most"""
    if (shape,k,r) in _cut: return _cut[shape,k,r]
    C=catmull([(b,a) for a,b in EDGE[shape]],400); C[:,0]=np.maximum(C[:,0],0); C[0,0]=0 if FOOT.get(shape)==.13 and shape=='hau' else C[0,0]; d=np.diff(C,axis=0); s=np.linalg.norm(d,axis=1); th=np.unwrap(np.arctan2(d[:,1],d[:,0])); w=np.concatenate([[0],np.cumsum(s+.16*np.abs(np.diff(th,prepend=th[0])))]); w/=w[-1]
    e=[C[np.searchsorted(w,(i+(.75 if EDGE[shape][0][1]>0 else 1))/(k+(.75 if EDGE[shape][0][1]>0 else 1)))] for i in range(k)]; e=np.array(e)
    # (what the chords cut off is given back: the leaf keeps its size however few its points)
    e[:,0]*=1+.55/k**1.5
    R=[(0,(j+1)/(r+1)*.94) for j in range(r)]; P=[(0.,0.)]+R+[(0.,1.)]; n0=len(P); right=list(range(n0,n0+k)); left=list(range(n0+k,n0+2*k)); P+=[(x,y) for x,y in e]+[(-x,y) for x,y in e]; P=np.array(P,float); F=[]
    for side,flip in((right,False),(left,True)):
        a=[0,*side,n0-1]; b=list(range(n0)); i=j=0
        while i<len(a)-1 or j<len(b)-1:
            if i<len(a)-2 and (j==len(b)-1 or P[a[i+1]][1]<=(P[b[j]][1]+P[b[j+1]][1])/2+(.0 if r else .02)): t=[b[j],a[i],a[i+1]]; i+=1
            elif j<len(b)-1: t=[b[j],a[i],b[j+1]]; j+=1
            else: i+=1; continue
            if len(set(t))==3: F.append(t[::-1] if flip else t)
    F=np.array(F); _cut[shape,k,r]=(P,F); return P,F
def fine(bag,P,Dr,Up,L,W,bend,cup,colm,tint,shape,kr=(6,2),soft=None,lean=.2,rank=None,wave=.0,rng=None,twist=0.):
    """n leaves at once. bend: how far round the midrib turns from foot to tip (radians, down); cup: how high the edges stand, in half widths (down: below 0); wave: the edge's own rise and fall; twist: about the midrib (radians at the tip)"""
    P,Dr,Up,L,W,colm,tint=[np.asarray(q,float) for q in(P,Dr,Up,L,W,colm,tint)]; n=len(P)
    if n==0: return
    full=lambda q: np.broadcast_to(np.asarray(q,float),(n,)).copy()[:,None]; b=full(bend); b=np.where(np.abs(b)<.02,.02,b); cu,tw=full(cup),full(twist); ph=((np.arange(n)*.7548777)%1*6.283)[:,None]; A,F=cut(shape,*kr); u,v=A[:,0][None],A[:,1][None]; L_,W_=L[:,None],W[:,None]
    Dr=unit(Dr); Up=unit(Up-Dr*(Up*Dr).sum(1,keepdims=True)); S=np.cross(Dr,Up)
    def at(u,v):
        q=b*v; x=np.sin(q)/b*L_; z=-(1-np.cos(q))/b*L_; w=u*W_; h=cu*W_*.5*(2*u)**2*np.clip(v*4+.6,.2,1)+wave*W_*np.sin(v*8.5+ph+np.sign(u)*1.3)*(2*np.abs(u))**2+tw*w*v
        return (P[:,None]+Dr[:,None]*(x+h*np.sin(q))[...,None]+Up[:,None]*(z+h*np.cos(q))[...,None]+S[:,None]*(w*(1-.35*np.abs(cu)*(2*np.abs(u))**2))[...,None])
    e=2e-3; vs=at(u,v); nr=np.cross(at(u+e,v)-at(u-e,v),at(u,v+e)-at(u,v-e)); nr=unit(nr); nr*=np.where((nr*Up[:,None]).sum(-1).mean(1)<0,-1,1)[:,None,None]
    if soft is not None: nr=unit(nr*(1-lean)+unit(soft)[:,None]*lean)
    m=len(A); uv=np.stack([(colm[:,None]+.5+np.clip(u,-.5,.5)*.92)/4,np.repeat(picv(shape,v),n,0)],-1); f=(np.arange(n)[:,None,None]*m+F[None]).reshape(-1,3); a=vs.reshape(-1,3); k=f[:len(F)]; g=np.cross(a[k[:,1]]-a[k[:,0]],a[k[:,2]]-a[k[:,0]]).sum(0)
    if g@nr[0].sum(0)<0: f=f[:,::-1]
    r=(np.arange(n)+bag.n)*.6180339%1; s=np.clip(v,0,1); sw=np.stack([np.repeat(s,n,0),np.repeat(r[:,None],m,1),np.zeros((n,m)),np.repeat((r if rank is None else np.asarray(rank,float))[:,None],m,1)],-1)
    t=np.repeat(tint[:,None],m,1)*(1-.10*np.exp(-(u/.10)**2)*(1-v))[...,None]; bag.add(a,f,uv.reshape(-1,2),t.reshape(-1,3),nr.reshape(-1,3),sw.reshape(-1,4))
# ---- leaves whose outline is cut by the shader (src/render/leaf-edge.ts has the same numbers: change both). The points only carry the bend and the hollow of the
# blade; they lie just outside the outline, so a leaf of two triangles is as round as one of twelve, and its shadow is still a leaf's.
LE=dict(scae=(1,1.526,1.55,.5,.030),calo=(2,1.232,.65,.65,.035),helio=(3,1.686,1.45,.65,.030),hern=(4,1.03,.40,.70,.0),fig=(5,1.192,.6,.75,.035),hau=(6,.95,.33,.67,.0),pinna=(7,.782,.25,.45,.0))
def half(shape,t): _,k,a,b,s=LE[shape]; t=np.asarray(t,float); return k*np.maximum(t,1e-4)**a*np.maximum(1-t,1e-4)**b+s*(1-t)**6
_hull={}
def hull(shape,rows):
    """rows across the leaf: [(how far along, half width)], the least area that holds the whole outline"""
    if (shape,rows) in _hull: return _hull[shape,rows]
    T=np.linspace(0,1,81); H=half(shape,T)*1.02; best=(9,)
    def side(a,b,wa):   # least width at b, given the one at a, that holds the outline between them
        m=(T>=min(a,b))&(T<=max(a,b)); f=(T[m]-a)/(b-a); return max(.012,((H[m]-wa*(1-f))/np.maximum(f,1e-3))[f>1e-3].max(initial=0)) if (H[m][f<=1e-3]<=wa+1e-6).all() else 9
    ar=lambda q: sum((b[0]-a[0])*(a[1]+b[1]) for a,b in zip(q,q[1:]))
    if rows==2:
        for w in np.arange(.02,.62,.01): e=side(0,1,w); q=[(0,w),(1,e)]; best=min(best,(ar(q)+(9 if max(w,e)>.6 else 0),q))
    else:
        g=np.arange(.15,.92,.05)
        for m in ([(a,) for a in g] if rows==3 else [(a,b) for a in g for b in g if b-a>.18]):
            for w in np.arange(max(H)*.8,.60,.012):
                if rows==3: q=[(0,side(m[0],0,w)),(m[0],w),(1,side(m[0],1,w))]
                else: e=side(m[0],m[1],w); q=[(0,side(m[0],0,w)),(m[0],w),(m[1],e),(1,side(m[1],1,e))]
                if max(x for _,x in q)<=.6: best=min(best,(ar(q),q))
    _hull[shape,rows]=best[1]; return best[1]
GRID={12:(4,3),8:(3,3),4:(3,2),2:(2,2),1:(1,1)}   # triangles a leaf: rows along it, points across
def held(bag,P,Dr,Up,L,W,bend,cup,colm,tint,shape,tris=4,soft=None,lean=.2,rank=None,twist=0.,base=.80):
    """n leaves at once, cut to their outline by the shader. bend: how far the midrib turns from foot to tip (radians, down); cup: how high the edges stand, in half widths (below 0: they hang); base: how light the foot is beside the tip"""
    P,Dr,Up,L,W,colm,tint=[np.asarray(q,float) for q in(P,Dr,Up,L,W,colm,tint)]; n=len(P)
    if n==0: return
    full=lambda q: np.broadcast_to(np.asarray(q,float),(n,)).copy()[:,None]; b=full(bend); b=np.where(np.abs(b)<.02,.02,b); cu,tw=full(cup),full(twist); L_,W_=L[:,None],W[:,None]; rows,cols=GRID[tris]; ft=FOOT.get(shape,0)
    Dr=unit(Dr); Up=unit(Up-Dr*(Up*Dr).sum(1,keepdims=True)); S=np.cross(Dr,Up)
    def at(u,v):
        q=b*v; x=np.sin(q)/b*L_; z=-(1-np.cos(q))/b*L_; w=u*W_; h=cu*W_*.5*(2*u)**2*np.clip(v*3+.4,.15,1)+tw*w*v
        return (P[:,None]+Dr[:,None]*(x+h*np.sin(q))[...,None]+Up[:,None]*(z+h*np.cos(q))[...,None]+S[:,None]*(w*(1-.3*np.abs(cu)*(2*np.abs(u))**2))[...,None])
    if rows==1:   # one triangle, its corners cut off
        k=8; t=np.array([0,0,1.]); u=np.array([-.5,.5,0]); v=np.array([-.22,-.22,1.36]); wide=np.array([-.93,.93,0]); F=np.array([[0,1,2]])
    else:
        k=LE[shape][0]; H=hull(shape,rows); t=np.repeat([q[0] for q in H],cols); u=np.concatenate([np.array([-1,1] if cols==2 else [-1,0,1])*q[1] for q in H]); v=t*(1+ft)-ft; wide=u
        F=np.array([f for r in range(rows-1) for c in range(cols-1) for a in [r*cols+c] for f in ([[a,a+1,a+cols+1],[a,a+cols+1,a+cols]] if (c==0)==(cols==3) or cols==2 and r%2 else [[a,a+1,a+cols],[a+1,a+cols+1,a+cols]])])
    m=len(t); e=2e-3; vs=at(wide[None],v[None]); nr=np.cross(at(wide[None]+e,v[None])-at(wide[None]-e,v[None]),at(wide[None],v[None]+e)-at(wide[None],v[None]-e)); nr=unit(nr); nr*=np.where((nr*Up[:,None]).sum(-1).mean(1)<0,-1,1)[:,None,None]
    if soft is not None: nr=unit(nr*(1-lean)+unit(soft)[:,None]*lean)
    uv=np.stack([(colm[:,None]+.5+u[None]*.92)/4,np.repeat((k+t*.98+.01)[None],n,0)],-1); f=(np.arange(n)[:,None,None]*m+F[None]).reshape(-1,3); a=vs.reshape(-1,3); g=np.cross(a[F[:,1]]-a[F[:,0]],a[F[:,2]]-a[F[:,0]]).sum(0)
    if g@nr[0].sum(0)<0: f=f[:,::-1]
    r=(np.arange(n)+bag.n)*.6180339%1; s=np.clip(v,0,1); sw=np.stack([np.repeat(s[None],n,0),np.repeat(r[:,None],m,1),np.zeros((n,m)),np.repeat((r if rank is None else np.asarray(rank,float))[:,None],m,1)],-1)
    bag.add(a,f,uv.reshape(-1,2),(tint[:,None]*(base+(1-base)*np.clip(s*1.6,0,1))[None,:,None]).reshape(-1,3),nr.reshape(-1,3),sw.reshape(-1,4))
def petal(bag,o,out,up,L,W,curl,c0,c1,rows=2,cup=.25,tip=.55,notch=0.,sw=.3):
    """one petal from o: narrow foot, broad rounded end; out, up: the way it runs, its inner side; c0,c1 colours at foot and end"""
    out=unit(out); up=unit(up-out*np.dot(up,out)); s=np.cross(out,up); vs=[o]; cc=[c0]; w=[.72,1.,.9] if rows>2 else [.80,1.]; h=[.34,.64,.90] if rows>2 else [.45,.86]
    for q,(a,b) in enumerate(zip(h,w)):
        t=curl*a; c=o+out*L*math.sin(t+1e-6)/(curl+1e-6)+up*L*(1-math.cos(t))/(curl+1e-6)
        for x in(-1,0,1): vs.append(c+s*x*b*W/2+up*abs(x)*cup*W/2-(out*notch*L*(x==0) if q==rows-1 else 0)); cc.append(c0+(c1-c0)*min(1,a*1.25))
    t=curl; c=o+out*L*math.sin(t)/(curl+1e-6)+up*L*(1-math.cos(t))/(curl+1e-6); last=len(vs)-3; f=[[0,1,2],[0,2,3]]
    for q in range(rows-1): a=1+3*q; f+=[[a,a+3,a+4],[a,a+4,a+1],[a+1,a+4,a+5],[a+1,a+5,a+2]]
    vs+=[c-s*W*.5*tip+up*cup*W*.2,c+s*W*.5*tip+up*cup*W*.2]; cc+=[c1,c1]; e=len(vs); f+=[[last,e-2,last+1],[last+1,e-2,e-1],[last+1,e-1,last+2]]
    vs=np.array(vs); bag.add(vs,np.array(f)[:,::-1],np.zeros((len(vs),2)),np.array(cc),sw=np.tile([sw,.3,0,0],(len(vs),1)))
def spirals(bag,sh,leaf,per,kr,width=.50,el=(-.35,1.25),size=(1.03,.42),dark=(.74,.30),young=.72,old=.05,lean=.2,shape='scae',bend=(.45,.95),cup=(.22,.42),tint=(1,1,.94)):
    """leaves crowded in a spiral at the end of every shoot (naupaka, tree heliotrope), the lower ones spread and arched down, the young ones upright, hollow to the middle. sh: rng, way out of the plant, brightness, tips, shoot axes, how far out (n each). kr: points a leaf, by how much of it is seen: out in the open, half hidden, small or inside; a plain number: triangles of a leaf cut by the shader (held)"""
    rng,d,lum,pos,ax,dep=sh; n=len(pos); t1=unit(np.cross(ax,rng.normal(0,1,(n,3)))); t2=np.cross(ax,t1)
    for j in range(per):
        f=j/max(1,per-1); a=j*2.39996+rng.normal(0,.10,n); e=el[0]+(el[1]-el[0])*f**1.25+rng.normal(0,.10,n); s=leaf*(size[0]+(size[1]-size[0])*f**1.8)*rng.uniform(.86,1.12,n)*(.8+.2*lum); side=t1*np.cos(a)[:,None]+t2*np.sin(a)[:,None]; dd=side*np.cos(e)[:,None]+ax*np.sin(e)[:,None]; up=ax*np.cos(e)[:,None]-side*np.sin(e)[:,None]
        q=(dark[0]+dark[1]*np.clip(d[:,2],0,1))*lum*rng.uniform(.88,1.1,n)*(1-.12*(1-f)); c=np.where(rng.random(n)<.6,0,1); c=np.where(f>young,2,c); c=np.where((f<.15)&(rng.random(n)<old),3,c); tn=np.stack([q*tint[0]*rng.uniform(.95,1.06,n),q*tint[1],q*tint[2]],1)
        open_=(side*d).sum(1)*(1-f)+dep*1.2-.9; g=np.where(f>.78,2,np.where(open_>.22,0,np.where(open_>-.25,1,2))); g=np.where(dep<.80,2,g); b=rng.uniform(*bend,n)*(1-.45*f); cu=rng.uniform(*cup,n)*(1+.5*f)
        for G in range(3): m=g==G; (held if np.isscalar(kr[G]) else fine)(bag,(pos-ax*(.030*(1-f))+side*.045*leaf)[m],dd[m],up[m],s[m],(s*width*rng.uniform(.92,1.08,n))[m],b[m],cu[m],c[m],tn[m],shape,kr[G],unit(d*[1,1,1.1]+[0,0,.1])[m],lean,twist=rng.normal(0,.12,n)[m])
