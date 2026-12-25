# Joints, markers and skin of Kamemaru. Body axes as in shape.py: x his left, y up, z the way he looks; metres.
# The skin is a FIELD: how much of a point belongs to a limb depends on where it is at rest, not on which piece it is in. So where the arm comes out of the flank
# both surfaces move by the same amount at the same place, and the line where they meet never opens or creases.
import numpy as np, math
from shape import NECK,HEADJ,FL,BL,EYES,EYES_Y,EYE,SUNK,SP,stem,sm,unit,shell,RY
LIFT=.108                                              # belly on the sand: the root is on the ground
HEAD=NECK+HEADJ; m_=lambda v:np.array([-v[0],v[1],v[2]])
J={}                                                   # name -> (parent, place at rest in the body's own space, limits in radians, extras)
def joint(n,parent,at,lo=(0,0,0),hi=(0,0,0),**x): J[n]=dict(parent=parent,at=np.array(at,float),lim=dict(min=list(map(float,lo)),max=list(map(float,hi))),x=x)
joint('JBody',None,(0,0,0),(-.6,-.35,-.6),(.6,.35,.6))
joint('JNeck','JBody',(0,.018,.400),(-1.0,-.7,-.3),(.7,.7,.3),slide=dict(min=[0,-.02,-.04],max=[0,.03,.10]))
joint('JNeckB','JNeck',(0,.046,.466),(-1.1,-.7,-.3),(.9,.7,.3),slide=dict(min=[0,-.03,-.04],max=[0,.05,.08]))
joint('JNeckC','JNeckB',(0,.090,.535),(-1.1,-.7,-.3),(.9,.7,.3),slide=dict(min=[0,-.03,-.04],max=[0,.08,.08]))
joint('JThroat','JNeck',(0,-.012,.500),slide=dict(min=[0,-.018,0],max=[0,0,.004]))
joint('JHead','JNeckC',HEAD,(-1.1,-.9,-.45),(1.1,.9,.45),slide=dict(min=[0,-.03,-.03],max=[0,.14,.06]))
for s,t in((1,'L'),(-1,'R')):
    f=lambda v: np.array([s*v[0],v[1],v[2]]); mm=lambda lo,hi:(lo,hi) if s>0 else ((lo[0],-hi[1],-hi[2]),(hi[0],-lo[1],-lo[2]))
    joint('JEye'+t,'JHead',HEAD+EYES[t]); joint('JLid'+t,'JEye'+t,HEAD+EYES[t],(0,0,0),(1.64,0,0)); joint('JLow'+t,'JEye'+t,HEAD+EYES[t],(-1.57,0,0),(0,0,0)); joint('JRim'+t,'JEye'+t,HEAD+EYES[t],slide=dict(min=[-.004,-.004,-.004],max=[.004,.004,.004]))
    joint('JFront'+t,'JBody',f(FL),*mm((-.9,-1.65,-.85),(.9,1.15,.85)),slide=dict(min=[-.06,-.03,-.03],max=[.06,.02,.03]),pole=[0,1,0])
    joint('JWrist'+t,'JFront'+t,f(FL+[.148,-.006,-.004]),*mm((-.8,-1.4,-.9),(.8,1.4,.9)),pole=[0,1,0])
    joint('JTip'+t,'JWrist'+t,f(FL+[.232,-.0145,-.040]),*mm((-.5,-.35,-.7),(.5,.35,.7)))
    joint('JBack'+t,'JBody',f(BL),*mm((-.8,-.90,-.6),(.8,.90,.6)))
    joint('JTipBack'+t,'JBack'+t,f(BL+[.088,-.003,-.055]),*mm((-.5,-.5,-.7),(.5,.5,.7)))
joint('JTail','JBody',(0,-.040,-.440),(-.5,-.6,-.2),(.5,.6,.2))
joint('JSprout','JBody',SP,(-.7,-.4,-.7),(.7,.4,.7)); joint('JStem','JSprout',SP+stem[4],(-.6,-.4,-.6),(.6,.4,.6))
for s,t in((1,'L'),(-1,'R')): joint('JLeaf'+t,'JStem',SP+stem[-1]+[s*.002,0,0],(-.6,-.5,-.9),(.6,.5,.9))
NAMES=list(J); IX={n:i for i,n in enumerate(NAMES)}
# the eye's own frame: x the hinge of the lids, z the way it looks. SHUT: how far each lid turns from open (hidden in the head) to where the two meet
SHUT=dict(JLid=1.64,JLow=-1.08)
def eye_frame(t):
    s=1 if t=='L' else -1; d=unit(np.array([s*EYE[0],EYE[1],EYE[2]])); x=unit(np.cross([0,1,0],d)); return np.column_stack([x,np.cross(d,x),d])
# ---------- skin
def path_at(P,C):
    """share of the way along a broken line nearest to each point, in metres from its start"""
    best=np.full(len(P),9.); at=np.zeros(len(P)); L=0
    for a,b in zip(C[:-1],C[1:]):
        d=b-a; l=np.linalg.norm(d); t=np.clip(((P-a)@d)/(l*l),0,1); q=np.linalg.norm(P-a-t[:,None]*d,axis=1); k=q<best-1e-9; best[k]=q[k]; at[k]=(L+t*l)[k]; L+=l
    return at
def front(P,s,flank):
    """share of shoulder, wrist, tip at points P (one side), of what the flank would keep"""
    q=(P-np.array([s*FL[0],FL[1],FL[2]]))*[s,1,1]; x=q[:,0]; a=sm(.004,.112,x)
    if flank: z=q[:,2]+.004; e=np.hypot(z/np.where(z>0,.150,.105),(P[:,1]+.045)/.085); a=a*(1-sm(.40,1.45,e))*(1-sm(-.032,-.010,P[:,1]))
    return a,sm(.100,.190,x),sm(.195,.275,x)
def back(P,s,flank):
    q=(P-np.array([s*BL[0],BL[1],BL[2]]))*[s,1,1]; x=q[:,0]; a=sm(-.012,.070,x-.25*q[:,2])
    if flank: e=np.hypot(np.hypot(q[:,0]-.075,q[:,2]+.010)/.085,(P[:,1]+.036)/.050); a=a*(1-sm(.60,1.25,e))*(1-sm(-.026,-.008,P[:,1]))
    return a,sm(.060,.120,np.hypot(x,np.minimum(q[:,2],0)))
def skin(part,name,P,ch):
    """weights of points of one piece: (n, joints)"""
    W=np.zeros((len(P),len(NAMES))); b=W[:,0]
    def give(n,w): W[:,IX[n]]=w
    if part=='Body' and name=='flank':   # (undersheet: still)
        b[:]=1
        for s,t in((1,'L'),(-1,'R')):
            on=P[:,0]*s>0; f,_,_=front(P,s,True); h,_=back(P,s,True); f=f*on*(P[:,2]>-.09); h=h*on*(P[:,2]<-.10); W[:,IX['JFront'+t]]+=f; W[:,IX['JBack'+t]]+=h; b[:]-=f+h
        e=np.hypot(P[:,0]/.06,(P[:,1]+.034)/.032); k=.55*(1-sm(.5,1.4,e))*(P[:,2]<-.40)*(1-sm(-.024,-.008,P[:,1])); k=np.minimum(k,b); W[:,IX['JTail']]+=k; b[:]-=k
        e=np.hypot(P[:,0]/.10,(P[:,1]+.03)/.05); k=.35*(1-sm(.4,1.3,e))*(P[:,2]>.38)*(1-sm(-.020,-.004,P[:,1])); W[:,IX['JThroat']]+=k; b[:]-=k
    elif name=='tail': k=.55+.45*sm(-.44,-.50,P[:,2]); give('JTail',k); b[:]=1-k
    elif part=='Body': b[:]=1
    elif part[:5]=='Front':
        t=part[5]; a,w,p=front(P,1 if t=='L' else -1,False); b[:]=1-a; give('JFront'+t,a*(1-w)); give('JWrist'+t,a*w*(1-p)); give('JTip'+t,a*w*p)
    elif part[:4]=='Back': t=part[4]; a,p=back(P,1 if t=='L' else -1,False); b[:]=1-a; give('JBack'+t,a*(1-p)); give('JTipBack'+t,a*p)
    elif part=='Neck':
        C=np.array([(0,.010,.310),(0,.014,.370),(0,.028,.430),(0,.058,.485),(0,.090,.535),(0,.112,.580)]); s=path_at(P,C); a=sm(.030,.115,s); c=sm(.085,.170,s); d=sm(.140,.235,s); h=sm(.205,.285,s); th=.55*np.exp(-((s-.175)/.05)**2)*sm(.02,-.05,P[:,1]-np.interp(s,np.linspace(0,.2935,6),C[:,1]))
        b[:]=1-a; W[:,IX['JNeck']]=a*(1-c); W[:,IX['JNeckB']]=a*c*(1-d); W[:,IX['JNeckC']]=a*c*d*(1-h); W[:,IX['JHead']]=a*c*d*h; W*=(1-th)[:,None]; give('JThroat',th)
    elif part=='Head' and name in('lidL','lidR'): give('JRim'+name[3],1)      # the rim of the open eye: it sinks into the face as the lids shut
    elif part=='Head': give('JHead',1)
    elif part[:3]=='Eye': give('JEye'+part[3],1)
    elif part[:3]=='Lid': n=dict(upper='JLid',lower='JLow')[name]+part[3]; give(n,ch[:,3]); give('JHead',1-ch[:,3])
    elif part=='Sprout':
        if name=='stem': y=P[:,1]-SP[1]; k=sm(.02,.07,y); r=sm(-.004,.012,y); b[:]=1-r; give('JSprout',r*(1-k)); give('JStem',r*k)
        else: t=name[4]; k=sm(.0,.018,np.abs(P[:,0]-SP[0])); give('JLeaf'+t,k); give('JStem',1-k)
    else: raise SystemExit(f'no skin for {part} {name}')
    W=np.maximum(W,0); o=np.argsort(-W,1); W[np.arange(len(W))[:,None],o[:,4:]]=0; return W/W.sum(1,keepdims=True)
# ---------- the pose in the file: standing. The arm comes down from the shoulder and the blade lies flat on the sand
def rot(x=0,y=0,z=0):
    cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    return np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
STAND={'JFrontL':rot(0,.10,-.375),'JWristL':rot(0,0,.40),'JTipL':rot(0,0,.17),'JBackL':rot(0,.05,-.62),'JTipBackL':rot(0,0,.60)}
F=np.diag([-1.,1,1]); STAND.update({k[:-1]+'R':F@v@F for k,v in list(STAND.items())})
def world(pose):
    """matrices that carry rest to pose, and where the joints then are"""
    M={}
    for n,j in J.items():
        L=np.eye(4); p=j['parent']; L[:3,:3]=pose.get(n,np.eye(3)); L[:3,3]=j['at']-(J[p]['at'] if p else 0); M[n]=(M[p] if p else np.eye(4))@L
    D={n:M[n]@np.block([[np.eye(3),-J[n]['at'][:,None]],[np.zeros((1,3)),1]]) for n in M}; return np.stack([D[n] for n in NAMES]),{n:M[n][:3,3] for n in NAMES}
def carry(P,N,W,D):
    A=np.einsum('vj,jab->vab',W,D); return np.einsum('vab,vb->va',A[:,:3,:3],P)+A[:,:3,3],unit(np.einsum('vab,vb->va',A[:,:3,:3],N))
