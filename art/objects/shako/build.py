"""shako: a small giant clam as it sits in the reef: two deeply ribbed valves whose wavy lips fit each other, and the soft mantle spilling over them, with its slit and its spout. (Blender axes: z up, long axis x)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *; import mats
mats.extra('scute',d='sango-eda/scute_d.png',n='sango-eda/scute_n.png',rough=.8,nstr=1.,spec=.35,px=256,mul=(1.3,1.3,1.3))
mats.extra('mantle',d='sango-eda/mantle_d.png',n='sango-eda/mantle_n.png',rough=.5,nstr=.6,spec=.5,px=256,mul=(1.3,1.3,1.3))
SM=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
#        mantle: rim, body, throat
COL={'whole':([.03,.06,.30],[.05,.34,1.0],[.02,.10,.42]),'whole-teal':([.03,.12,.14],[.10,.85,.72],[.03,.30,.30]),'whole-violet':([.10,.03,.22],[.46,.24,.98],[.16,.06,.42]),'whole-green':([.10,.12,.03],[.46,.72,.20],[.13,.24,.06])}
def lip(a):
    """the lip seen from above and its height: waves that fit those of the other valve"""
    c,s=np.cos(a),np.sin(a); w=np.cos(c*np.pi*3.1+np.where(s>0,0,np.pi)+.3)*SM(.05,.6,np.abs(s)); x=.5*c; y=.232*np.sign(s)*np.abs(s)**1.02; w=np.sign(w)*np.abs(w)**.85; return x,y*(1+.27*w),.166-.052*c**2+.050*w,w
def ring(b,a,fx,fy,z,u,c,t):
    x,y,h,w=lip(a); v=np.stack([x*fx,y*fy,z(h,w) if callable(z) else np.full(len(a),z)],1); n0=b.n; return v
def bands(b,R,uv,col,t):
    """rings of (angles, points) sewn one to the next"""
    V=[];C=[];T=[];F=[];n=0; at=[]
    for i,(a,v) in enumerate(R): V.append(v); C.append(np.broadcast_to(col[i],(len(a),3))); T.append(np.full(len(a),t)); at.append(n); n+=len(a)
    for (a,_),(b_,_),i,j in zip(R,R[1:],at,at[1:]): F.append(np.array(zip_([(j+k,q) for k,q in enumerate(b_)],[(i+k,q) for k,q in enumerate(a)])))
    V=np.concatenate(V); b.add(V,np.concatenate(F),uv(V),np.concatenate(C),np.concatenate(T))
def clam(st,lod):
    A=lambda n,o=0.: (lambda t:t+(.17*np.sin(2*t) if n>8 else 0))((np.arange(n)+o)*2*np.pi/n);   # (closer together along the long sides, where the waves are)
    rim,body,throat=map(np.array,COL[st]); shell=Soup(); m=Soup()
    def L(n,fx,fy,z,wave=1.):
        a=A(n); x,y,h,w=lip(a); y0=y/(1+.27*w); return a,np.stack([x*fx,(y0+(y-y0)*wave)*fy,z(h,w) if callable(z) else np.full(n,z)],1)
    # the shell: a narrow foot, deep folds, an ivory lip that stands out under the hem of the mantle and turns in beneath it, so that no gap can open
    Z={'near':((12,.52,.52,-.09,.4,.62,0),(48,.86,.86,lambda h,w:h*.32,1.5,.85,.42),(48,.985,1.0,lambda h,w:h-.030,1.12,1.25,.9),(48,.935,.93,lambda h,w:h+.001,1.08,.55,1.05)),
     'mid':((9,.50,.50,-.09,.4,.80,0),(24,.90,.90,lambda h,w:h*.42,1.4,1.10,.5),(24,.965,.97,lambda h,w:h-.012,1.10,1.2,.9)),'far':((8,.62,.62,-.09,.4,1.05,0),(10,1.01,1.03,lambda h,w:h+.002,1.0,1.6,.9))}.get(lod)
    if lod=='shadow': R=[L(10,.5,.5,-.09),L(16,.95,1.04,lambda h,w:h-.02),L(6,.3,.15,.215)]; bands(shell,R,lambda v:v[:,:2],[np.ones(3)]*3,0.)
    else:
        R=[L(*q[:5]) for q in Z]; vv=np.concatenate([np.full(q[0],q[6]) for q in Z]); bands(shell,R,lambda v:np.stack([np.arctan2(np.abs(v[:,1])*1.8,v[:,0])/np.pi*4.67+.17,vv*1.1],1),[np.array([1.,.95,.86])*q[5]*(.80 if q[6]==.42 else 1) for q in Z],0.)
    if lod=='shadow': return shell,None
    Q=dict(near=((48,1.0,1.03,lambda h,w:h-.012,1.12),(48,.91,.89,lambda h,w:h+.018,1.05),(24,.68,.56,lambda h,w:np.maximum(h,.17)+.044,.45),(13,.585,.085,.200,0),(13,.55,-.01,.140,0)),mid=((24,1.02,1.05,lambda h,w:h-.014,1.12),(24,.90,.88,lambda h,w:h+.028,.95),(12,.62,.40,.212,.2),(6,.5,-.03,.150,0)),far=((10,1.04,1.07,lambda h,w:h+.0,1.),(6,.55,.35,.215,.2),(4,.3,.02,.16,0)))[lod]
    R=[L(*q) for q in Q]; C=dict(near=[rim*.35,body*1.30+.10,body*.95,rim*.9+body*.12,throat*.02],mid=[rim*.6,body*1.2+.07,body*.9,throat*.35],far=[rim*.4+body*.6,body,throat*.5])[lod]
    uv=lambda v:np.stack([v[:,0]*2.3+.2,v[:,1]*2.3-(v[:,2]-.17)*1.3*np.tanh(v[:,1]/.05)],1); bands(m,R,uv,C,1.)
    if lod!='far':   # the spout through which it breathes out
        k=7 if lod=='near' else 5; a=A(k); P=[np.stack([-.135+np.cos(a)*r*1.15,np.sin(a)*r,np.full(k,z)],1) for r,z in((.066,.186),(.034,.238),(.020,.240),(.004,.200))[::1 if lod=='near' else 3]]
        bands(m,[(a,p) for p in P],uv,[body*.9,body*1.15,throat*.5,throat*.12][:len(P)] if lod=='near' else [body*.9,throat*.25],1.)
    return shell,m
def build(o):
    for st in o.states:
        for l in('near','mid','far','shadow'):
            o.shape(st,l); s,m=clam(st,l); s.out(f'{st}_{l}_shell','scute')
            if m: m.out(f'{st}_{l}_mantle','mantle')
            print(st,l,s.tris()+(m.tris() if m else 0))
        o.fit(st,('near','mid','far')); tuck(o,st,most=.018)
        if st=='whole': report(o,st,'clam 0')
