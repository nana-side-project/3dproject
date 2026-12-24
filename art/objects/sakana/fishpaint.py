# The skins: every kind's colours and markings painted in its own lengths (never in pixels), then laid out in one picture for all.
import numpy as np
from PIL import Image
from fishlib import *
F32=np.float32
rng0=np.random.default_rng(5); _LAT=rng0.random((256,256)).astype(F32)
def vn(x,y):
    """smooth value noise 0..1"""
    xi,yi=np.floor(x).astype(int),np.floor(y).astype(int); a,b=(x-xi).astype(F32),(y-yi).astype(F32); a=a*a*(3-2*a); b=b*b*(3-2*b); g=lambda i,j:_LAT[(yi+j)&255,(xi+i)&255]
    return (g(0,0)*(1-a)+g(1,0)*a)*(1-b)+(g(0,1)*(1-a)+g(1,1)*a)*b
def fbm(x,y,n=4): r=0;w=.5;t=0
def fbm(x,y,n=4):
    r=0.;t=0.
    for i in range(n): w=.55**i; r=r+w*vn(x*2**i+17.3*i,y*2**i+9.1*i); t+=w
    return r/t
def hsh(i,j): return _LAT[(j.astype(int)*7+13)&255,(i.astype(int)*3+j.astype(int)*11)&255]
def mix(a,b,k): k=np.asarray(k)[...,None]; return a*(1-k)+np.asarray(b,F32)*k
def hx(h): return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],F32)
def scales(a,b,r=.70):
    """roof-tile scales in rows; a along, b round, one unit a scale. -> height 0..1 (each rises to its free hind edge), how near that edge 0..1, a number for each scale, offset from its middle"""
    fx=np.full(a.shape,1e9,F32); H=np.zeros(a.shape,F32); E=np.ones(a.shape,F32); I=np.zeros(a.shape,F32); DX=np.zeros(a.shape,F32); DY=np.zeros(a.shape,F32); j0=np.floor(b*2)
    for dj in (-1,0,1,2):
        j=j0+dj; o=.5*np.mod(j,2)
        for di in (-1,0,1):
            i=np.floor(a-o)+di; cx,cy=i+o+.12,j*.5; dx,dy=a-cx,b-cy; q=np.hypot(dx*np.where(dx>0,1.,.9),dy*1.12)/r; k=(q<1)&(cx<fx)
            fx=np.where(k,cx,fx); H=np.where(k,np.clip(dx/r*.5+.5,0,1),H); E=np.where(k,1-q,E); I=np.where(k,hsh(i,j),I); DX=np.where(k,dx/r,DX); DY=np.where(k,dy/r,DY)
    return H,E,I,DX,DY
class Atlas:
    """gathers what every kind needs, packs it, and hands each kind its uv"""
    def __init__(A,px,pad=5): A.px=px; A.pad=pad; A.R={}; A.T={}; A.k=None; A.pos=None
    def kind(A,k): A.k=k; return A
    dens=dict(eye=1.9)
    def __call__(A,name,Q):
        key=(A.k,name); Q=np.asarray(Q,float)
        if name=='eye': Q=Q*A.eyer[A.k]
        if A.pos is None: r=A.R.get(key); lo,hi=Q.min(0),Q.max(0); A.R[key]=(lo,hi) if r is None else (np.minimum(r[0],lo),np.maximum(r[1],hi)); return Q
        x,y,d,lo=A.pos[key]; p=np.array([x,y])+(Q-lo)*d+A.pad; return p/A.px   # (v up)
    eyer={}
    def tri(A,name,Q,F,B):
        if A.pos is None: A.T.setdefault((A.k,name),[]).append((Q,F,B))
    def scale(A,key): return A.dens.get(key[1],1.)*A.big.get(key[0],1.)
    big={}
    def pack(A):
        ks=sorted(A.R,key=lambda k:-(A.R[k][1]-A.R[k][0])[1]*A.scale(k)); lo,hi=50.,6000.
        def lay(d):
            """rows of falling height; what is left above a short piece is filled too"""
            P={}; free=[(0,0,A.px,A.px)]
            for k in ks:
                w,h=np.ceil((A.R[k][1]-A.R[k][0])*d*A.scale(k)).astype(int)+2*A.pad+1; best=None
                for i,(x,y,W,H) in enumerate(free):
                    if w<=W and h<=H and (best is None or (y,x)<best[1]): best=(i,(y,x))
                if best is None: return None
                x,y,W,H=free.pop(best[0]); P[k]=(x,y,d*A.scale(k),A.R[k][0]); free+=[(x+w,y,W-w,h),(x,y+h,W,H-h)]
            return P
        for _ in range(18):
            m=(lo+hi)/2
            if lay(m): lo=m
            else: hi=m
        A.pos=lay(lo); A.d=lo; return lo
def raster(tris,lo,d,pad,w,h):
    """numbers of a fin's corners spread over its texels, then drawn out past its rim"""
    V=np.zeros((h,w,2),F32); Z=np.zeros((h,w),bool)
    for Q,F,B in tris:
        p=(Q-lo)*d+pad
        for t in F:
            a,b,c=p[t]; x0,y0=np.maximum(np.floor(np.minimum(np.minimum(a,b),c)-1),0).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int); x1,y1=min(x1,w-1),min(y1,h-1); D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
            if abs(D)<1e-9 or x1<x0 or y1<y0: continue
            X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); u=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/D; v=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/D; k=(u>-.02)&(v>-.02)&(u+v<1.02)
            val=B[t[0],None,None,:2]*(1-u-v)[...,None]+B[t[1],None,None,:2]*u[...,None]+B[t[2],None,None,:2]*v[...,None]; s=(slice(y0,y1+1),slice(x0,x1+1)); V[s]=np.where(k[...,None],val,V[s]); Z[s]|=k
    for _ in range(max(w,h)):
        if Z.all(): break
        n=np.zeros((h,w),F32); q=np.zeros_like(V)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0)): z=np.roll(Z,(dy,dx),(0,1)); n+=z; q+=np.roll(V,(dy,dx),(0,1))*z[...,None]
        k=(~Z)&(n>0); V[k]=q[k]/n[k][:,None]; Z=Z|k
    return V[...,0],V[...,1],Z
def bump(h,d,k):
    """height in lengths -> tangent normals; d texels a length, k how much it is overdone"""
    gy,gx=np.gradient(h*d*k); n=np.dstack([-gx,-gy,np.ones_like(h)]); return n/np.linalg.norm(n,axis=2,keepdims=True)
def _cell(j):
    key,at,rect,tris,px,pad,er,f,fn=j; kind,name=key; x,y,d,lo=at; hi=rect[1]; w,h=np.ceil((hi-lo)*d).astype(int)+2*pad+1; U=(np.arange(w)+.5-pad)/d+lo[0]; W=(np.arange(h)+.5-pad)/d+lo[1]; p=dict(part=name,d=d,f=f)
    if name=='body':
        s,t,a0,a1=f.skin(np.clip(U,0,None),W); ss=np.repeat(s[None],h,0); yy,xx=f.sect(ss,t); p.update(s=ss+np.minimum(U,0)[None],t=t,y=yy,x=xx,u=np.repeat(U[None],h,0),v=np.repeat(W[:,None],w,1)); c,hg=fn(p)
    elif name=='eye': X,Y=np.meshgrid(U/er,W/er); c,hg=eyepaint(dict(ex=X,ey=Y,r=np.hypot(X,Y)),f.k['eye'])
    elif name=='tooth': c,hg=np.full((h,w,3),.88,F32),np.zeros((h,w),F32)
    else: X,Y=np.meshgrid(U,W); r,o,_=raster(tris,lo,d,pad,w,h); p.update(s=X,y=Y,ray=r,out=np.clip(o,0,1)); c,hg=fn(p)
    if name=='tail':   # the skin runs out over the roots of the tail's rays
        n=161; yy=np.repeat(np.linspace(-.11,.11,n)[:,None],3,1); ss=np.full_like(yy,f.end-.014); ss[:,0]-=.004; ss[:,2]+=.004; t=f.tof(ss,yy); u,v=f.aru(ss,t); b=dict(part='body',d=d,f=f,s=ss,y=f.sect(ss,t)[0],t=t,x=ss*0,u=u,v=v); bc=fn(b)[0].mean(1); o=p['out']; st=np.stack([np.interp(p['y'],yy[:,0],bc[:,q]) for q in range(3)],-1); k=1-S(.03,.20+.05*np.cos(p['ray']*6.283),o); c=mix(c,st,k); hg=hg*(1-k*.7)
    nm=bump(hg,d,1.)
    if name=='body': k=S(.012,.036,p['s'])[...,None]; nm=nm*k+np.array([0,0,1.])*(1-k); nm/=np.linalg.norm(nm,axis=2,keepdims=True)   # smooth round the lips' front, where the picture is squeezed
    return key,c.astype(F32),nm.astype(F32)
def paint(A,fish):
    """fish: {kind: (Fish, painter)}. painter(p) gives colour and height for a part p. Kinds are painted side by side"""
    import multiprocessing as mp
    N=A.px; C=np.full((N,N,3),.5,F32); M=np.tile(np.array([0,0,1],F32),(N,N,1)); global _J
    _J=[(k,A.pos[k],A.R[k],A.T.get(k,[]),N,A.pad,A.eyer[k[0]],*fish[k[0]]) for k in A.pos]
    with mp.get_context('fork').Pool(4) as q:
        for key,c,n in q.imap_unordered(_run,range(len(_J)),2): x,y=A.pos[key][:2]; sl=(slice(y,y+c.shape[0]),slice(x,x+c.shape[1])); C[sl]=c; M[sl]=n
    return C[::-1],M[::-1]
def _run(i): return _cell(_J[i])
def eyepaint(p,E):
    """pupil, iris with its bright inner ring, dark rim, then the skin round it"""
    r,X,Y=p['r'],p['ex'],p['ey']; a=np.arctan2(Y,X); ir=np.asarray(E.get('iris',(.72,.62,.36)),F32); pu=E.get('pupil',.46); n=vn(a*9+40,r*3)
    c=np.ones(r.shape+(3,),F32)*ir*(.80+.35*n)[...,None]; c=mix(c,ir*1.25+.05,(1-S(.0,.07,abs(r-pu-.05)))*.8); c=mix(c,np.asarray(E.get('rim',ir*.45),F32),S(.66,.92,r))
    if 'top' in E: c=mix(c,E['top'],S(.05,.5,Y)*S(pu,pu+.1,r)*.8)
    if 'bar' in E: c=mix(c,E['bar'],(1-S(.42,.60,abs(X+E.get('barx',0))))*S(pu-.02,pu+.04,r)*.92)
    if 'band' in E: c=mix(c,E['band'],(1-S(.25,.4,abs(Y)))*S(pu-.02,pu+.04,r)*.9)
    c=mix(c,(.012,.014,.02),1-S(pu-.03,pu+.03,np.hypot((X-.05*(1 if 'slit' not in E else 0))*E.get('slit',1.),Y))); return np.clip(c,0,1),np.zeros_like(r)
def skin(p,c,*,rows=(34,14),scale=.10,edge=.16,rim=None,rimk=0,head=.0,lips=None,gill=.45,lateral=.25,relief=1.,cheek=None,nost=True,soft=1.,cover=1.):
    """what all bony fish have, laid over a kind's own colours: scales, gill cover, lateral line, lips and gape, nostrils"""
    f=p['f']; s,y,t=p['s'],p['y'],p['t']; M=f.M; k=f.k; h=np.zeros_like(s); u,v=p['u'],p['v']; ge=f.edge(s,y); E=k['eye']
    girth=(f.ahi-f.alo); H_,Ed,Id,dx,dy=scales(u/f.ulen*rows[0],v/girth*rows[1]*2.0*.5+100.,.70)
    on=S(-.012,.012,ge)*S(k.get('mouth')['s'],k['mouth']['s']*1.4,s); on=np.maximum(on,head*S(E['s']+E['r']*.8,E['s']+E['r']*1.8,s)*(1-S(-.02,-.006,ge))*.8+head*.6*S(.02,.05,y-E['y'])*S(E['s']-.02,E['s']+.02,s)); on=on*(1-S(f.end-.012,f.end+.01,s))
    rk=1-S(.0,.22,Ed); c=c*(1+on[...,None]*(scale*(Id-.5)[...,None]+edge*.55*(S(.1,.75,Ed)-.45)[...,None]-edge*rk[...,None]))
    if rim is not None: c=mix(c,rim,on*rimk*S(.30,.02,Ed)*(dx>-.35))
    h+=on*relief*.0040*soft*H_*(34/rows[0])
    # the gill cover: its edge a step with a dark line under it, the cheek plate in front of it a softer one
    top,bot,_=f.at(np.full_like(s,f.gill)); up=(y-(top+bot)/2)/((top-bot)/2); inv=S(-.90,-.62,up)*(1-S(.22,.55,up)); inv=inv*cover; gl=np.exp(-(ge/.0032)**2)*inv; c=c*(1-gill*gl)[...,None]; h+=.0055*(1-S(-.001,.003,ge))*inv*S(-.10,-.02,ge)
    pe=s-(f.gill-.052)+.10*np.clip(up+.25,-1,1)**2; pin=S(-.80,-.6,up)*(1-S(.05,.25,up))*cover; c=c*(1-.20*gill*np.exp(-(pe/.0035)**2)*pin)[...,None]; h+=.0020*(1-S(-.003,.004,pe))*pin*S(-.06,-.01,pe)
    # lateral line: a row of pored scales along the upper flank
    if lateral:
        tp,bt,_=f.at(s); ll=k.get('ll',[.42,.05]); q=(ll[0]+(ll[1]-ll[0])*S(.35,.95,(s-f.gill)/(f.end-f.gill))); yl=(tp+bt)/2+q*(tp-bt)/2; g=np.exp(-((y-yl)/.0028)**2)*S(0,.02,ge)*(1-S(f.end-.01,f.end,s))*(1-S(.10,.32,abs((u/f.ulen*rows[0]*1.0)%1-.5))); c=c*(1-lateral*g)[...,None]; h-=.0012*g
    # the mouth
    gy=f.gape(s); w=1-S(M['s']*.92,M['s']*1.08,s); lw=M.get('lip',.006)*1.5; li=np.exp(-((y-gy)/lw)**2)*(1-S(M['s']*.95,M['s']*1.35,s))
    if lips is not None: c=mix(c,lips,li*.85)
    ln=M.get('line',.0025)*(1-.5*S(M['s']*.35,M['s']*1.05,s)); c=mix(c,(.05,.03,.03),np.exp(-(np.abs(y-gy)/(ln*1.05))**2.6)*w*.92); h+=.003*li
    if nost:
        for q in ((.62,.55),(.50,.62)): nx,ny=E['s']*q[0]+.004,E['y']*q[1]+E.get('nosy',.0); tp,bt,_=f.at(nx); g=np.hypot(s-nx,(y-min(ny,float(tp)*.8)))/.0034; c=c*(1-.75*np.exp(-g**4))[...,None]; h-=.002*np.exp(-g**2)
    # round the eye: a fleshy ring; and the eye itself, for the shapes that have no dome
    er=np.hypot(s-E['s'],y-E['y'])/E['r']; h+=.0035*np.exp(-((er-1.12)/.12)**2); c=c*(1-.28*np.exp(-((er-1.05)/.10)**2))[...,None]
    e,_=eyepaint(dict(ex=(s-E['s'])/E['r'],ey=(y-E['y'])/E['r'],r=er),E); c=mix(c,e,S(1.06,.94,er))
    c=c*(1+.05*(fbm(u*40,v*40,3)-.5)*2)[...,None]; return np.clip(c,0,1),h
def rays(p,c,n=1.,dark=.18,web=None,webk=0.,branch=True,relief=1.,edge=None,edgek=0.,edgew=.08):
    """a fin's own: rays standing out, forked towards the rim, skin between them"""
    r,o=p['ray']*n,p['out']; fr=abs((r+.5)%1-.5); a=np.exp(-(fr/(.13-.04*o))**2)
    if branch: g=abs((r*2+.5)%1-.5); a=np.maximum(a*(1-.45*S(.45,.8,o)),np.exp(-(abs(fr-.16*S(.40,1.,o))/.07)**2)*S(.40,.55,o)*.8)
    if web is not None: c=mix(c,web,webk*(1-a)*S(.02,.25,o))
    c=c*(1-dark*(1-a)*.6+dark*.25*a)[...,None]; seg=np.exp(-(((o*26)%1-.5)/.2)**2)*S(.3,.5,o); c=c*(1-.05*a*seg)[...,None]
    if edge is not None: c=mix(c,edge,S(1-edgew*1.25,1-edgew*.75,o)*edgek)
    c=c*(1+.10*(vn(p['s']*70,p['y']*70)-.5))[...,None]; return np.clip(c,0,1),a*.0026*relief*(1-.6*o)
