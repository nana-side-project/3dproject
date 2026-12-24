"""shako: a small giant clam as it sits in the reef: two deeply ribbed valves whose wavy lips fit each other, and the soft mantle spilling over them, with its slit and its spout. (Blender axes: z up, long axis x)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *; import mats
mats.extra('reefrock',d='sango-eda/crust_d.png',n='sango-eda/crust_n.png',rough=.9,nstr=.9,spec=.3,px=256,mul=(1.25,1.25,1.25))
mats.extra('mantle',d='sango-eda/mantle_d.png',n='sango-eda/mantle_n.png',rough=.5,nstr=.6,spec=.5,px=256,mul=(1.3,1.3,1.3))
SM=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
#        mantle: rim, body, throat
COL={'whole':([.03,.06,.30],[.05,.34,1.0],[.02,.10,.42]),'whole-teal':([.03,.12,.14],[.10,.85,.72],[.03,.30,.30]),'whole-violet':([.10,.03,.22],[.46,.24,.98],[.16,.06,.42]),'whole-green':([.10,.12,.03],[.46,.72,.20],[.13,.24,.06])}
def lip(a):
    """the lip seen from above and its height: waves that fit those of the other valve"""
    c,s=np.cos(a),np.sin(a); w=np.cos(c*np.pi*3.1+np.where(s>0,0,np.pi)+.3)*SM(.05,.6,np.abs(s)); x=.5*c; y=.232*np.sign(s)*np.abs(s)**1.22; return x,y*(1+.24*w),.170-.060*c**2+.034*w,w
def ring(b,a,fx,fy,z,u,c,t):
    x,y,h,w=lip(a); v=np.stack([x*fx,y*fy,z(h,w) if callable(z) else np.full(len(a),z)],1); n0=b.n; return v
def bands(b,R,uv,col,t):
    """rings of (angles, points) sewn one to the next"""
    V=[];C=[];T=[];F=[];n=0; at=[]
    for i,(a,v) in enumerate(R): V.append(v); C.append(np.broadcast_to(col[i],(len(a),3))); T.append(np.full(len(a),t)); at.append(n); n+=len(a)
    for (a,_),(b_,_),i,j in zip(R,R[1:],at,at[1:]): F.append(np.array(zip_([(j+k,q) for k,q in enumerate(b_)],[(i+k,q) for k,q in enumerate(a)])))
    V=np.concatenate(V); b.add(V,np.concatenate(F),uv(V),np.concatenate(C),np.concatenate(T))
def clam(st,lod):
    N=dict(near=(18,0,56,56),mid=(0,12,24,24),far=(0,0,8,10),shadow=(0,10,0,16))[lod]; A=lambda n,o=0.: (lambda t:t+(.17*np.sin(2*t) if n>8 else 0))((np.arange(n)+o)*2*np.pi/n);   # (closer together along the long sides, where the waves are)
    rim,body,throat=map(np.array,COL[st]); shell=Soup(); m=Soup()
    def L(n,fx,fy,z,wave=1.):
        a=A(n); x,y,h,w=lip(a); y0=y/(1+.24*w); return a,np.stack([x*fx,(y0+(y-y0)*wave)*fy,z(h,w) if callable(z) else np.full(n,z)],1)
    R=[]; C=[]; w_=np.array([1.0,.93,.80])
    for n,fx,fy,z,wv,c in((N[0],.50,.50,-.09,.4,.42),(N[1],.86,.90,.0,1.3,.70),(N[2],.90,.86,lambda h,w:h*.42,1.55,.62),(N[3],1.0,1.03,lambda h,w:h+.004,1.12,1.45)):
        if n: R.append(L(n,fx,fy,z,wv)); C.append(np.array([1.,.95,.88])*c)
    if lod=='shadow': R=[L(10,.5,.5,-.09),L(16,.95,1.04,lambda h,w:h-.02),L(6,.3,.15,.215)]; C=[w_]*3
    if len(R)>1 and lod!='shadow' and not N[0]: R[0][1][:,2]=-.09; R[0][1][:,:2]*=.75
    bands(shell,R,lambda v:np.stack([1.45*np.arctan2(np.abs(v[:,1])*2.,v[:,0])/np.pi,v[:,2]*1.5+np.hypot(v[:,0],v[:,1]*2)*.5],1),C,0.)
    if lod=='shadow': return shell,None
    Q=dict(near=((56,.975,.98,lambda h,w:h+.001,1.12),(56,.90,.86,lambda h,w:h+.020,1.05),(26,.66,.55,lambda h,w:np.maximum(h,.17)+.044,.45),(14,.58,.12,.196,0),(14,.52,.0,.135,0)),mid=((24,1.045,1.075,lambda h,w:h-.018,1.05),(20,.93,.92,lambda h,w:h+.028,.8),(12,.62,.40,.212,.2),(6,.5,.0,.150,0)),far=((10,1.04,1.07,lambda h,w:h+.0,1.),(6,.55,.35,.215,.2),(4,.3,.0,.16,0)))[lod]
    R=[L(*q) for q in Q]; C=dict(near=[rim,body*.75+rim*.25,body,body*.9,throat*.06],mid=[rim,body*.8+rim*.2,body,throat*.35],far=[rim*.4+body*.6,body,throat*.5])[lod]
    uv=lambda v:np.stack([v[:,0]*2.3+.2,v[:,1]*2.3+v[:,2]*.9],1); bands(m,R,uv,C,1.)
    if lod!='far':   # the spout through which it breathes out
        k=7 if lod=='near' else 5; a=A(k); P=[np.stack([-.135+np.cos(a)*r*1.15,np.sin(a)*r,np.full(k,z)],1) for r,z in((.066,.186),(.034,.238),(.020,.240),(.0,.200))[::1 if lod=='near' else 3]]
        bands(m,[(a,p) for p in P],uv,[body*.9,body*1.15,throat*.5,throat*.12][:len(P)] if lod=='near' else [body*.9,throat*.25],1.)
    return shell,m
def build(o):
    for st in o.states:
        for l in('near','mid','far','shadow'):
            o.shape(st,l); s,m=clam(st,l); s.out(f'{st}_{l}_shell','reefrock')
            if m: m.out(f'{st}_{l}_mantle','mantle')
            print(st,l,s.tris()+(m.tris() if m else 0))
        o.fit(st,('near','mid','far')); tuck(o,st,most=.018)
        if st=='whole': report(o,st,'clam 0')
