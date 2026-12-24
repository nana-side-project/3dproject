from helpers import *
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
# Shell wider before than behind with toothed edges and grooves, eyes on stalks, two unequal claws with black tips, eight jointed legs folded close.
import mats
CRAB=mats.extra('crab',d='kani-esa/crab_d.png',n='kani-esa/crab_n.png',rough=.46,nstr=.9,spec=.8,px=384,tri=13.,note='grainy crab shell, own pictures, colour by vertex')
RED=np.array(lin('a83e22')); DARK=np.array(lin('64200f')); CREAM=np.array(lin('e3b894')); BLACK=np.array(lin('231613'))
N=lambda p,f,o=0.: np.array([nz(*(np.asarray(q)*f+o)) for q in p])
def carapace(name,seg,rows):
    """rows: (share of the outline, height above the rim, 1 above -1 below)"""
    t=np.arange(seg)/seg*2*math.pi; c,s=np.cos(t),np.sin(t); X=.0395*np.sign(c)*np.abs(c)**.80*(1+.10*-s-.10*np.clip(s,0,1)); Y=.0315*np.sign(s)*np.abs(s)**.86; side=S01(np.abs(c),.35,.8)*S01(-s,-.35,.05); teeth=(.0021*side*np.where(np.arange(seg)%2==0,1,-1)) if seg>=32 else 0*t
    out=np.stack([X,Y],1); out*= (1+teeth/np.linalg.norm(out,axis=1))[:,None]; P=[];C=[];U=[]
    for k,z in rows:
        p=np.column_stack([out*k,np.full(seg,z)]); q=p*[1/.04,1/.032,0]; up=z>0
        if up:
            gro=np.exp(-((np.abs(q[:,0])-.30-.12*q[:,1])/.07)**2)*S01(-np.abs(q[:,1]),-.62,-.2)+.8*np.exp(-((q[:,1]-.12-.5*np.abs(q[:,0]))/.08)**2)*S01(-np.abs(q[:,0]),-.75,-.3); p[:,2]-=.0015*gro*(k<.93); p[:,2]+=.0008*N(p,170)*(k<.9)
        else: gro=0*k
        n1=N(p,60,3); n2=N(p,190,7); m=S01(n1+.5*n2,.12,.45)[:,None]; cc=RED*(1+.30*n1+.18*n2)[:,None]; cc=cc*(1-.40*m)+DARK*.40*m; sp=S01(N(p,330,1),.22,.40)[:,None]; cc=cc*(1-.25*sp)+CREAM*.25*sp
        if up: cc=cc*(1-.5*np.asarray(gro))[:,None]; e=S01(k,.90,1.); cc=cc*(1-.4*e)+CREAM*.4*e
        else: cc=cc*.35+CREAM*.65*(1+.1*n1)[:,None]
        P.append(p); C.append(cc); U.append(np.stack([p[:,1]*3.1+.2,p[:,0]*3.1+.4],1))
    v=np.vstack([*P,[0,P[0][:,1].mean(),P[0][:,2].mean()],[0,P[-1][:,1].mean(),P[-1][:,2].mean()]]); n=len(P); e=n*seg; f=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]+[(e,(j+1)%seg,j) for j in range(seg)]+[(e+1,(n-1)*seg+j,(n-1)*seg+(j+1)%seg) for j in range(seg)]
    add(name,v,f,CRAB,uv=np.vstack([*U,[0,0],[0,0]]),col=np.vstack([*C,C[0][:1],C[-1][:1]]),smooth=60)
def limb(b,P,R,C,seg,flat=.7,up=(0,0,1)):
    """a jointed bar: rings at P, half sizes R (across) and R*flat (along up), pointed at the end if R ends near 0"""
    P=np.asarray(P,float); n=len(P); T_=unit(np.gradient(P,axis=0)); t=np.arange(seg)/seg*2*math.pi; V_=[]; K=[]
    for i in range(n): x=unit(np.cross(T_[i],up)); y=np.cross(x,T_[i]); V_.append(P[i]+R[i]*(np.cos(t)[:,None]*x+flat*np.sin(t)[:,None]*y)); K.append(np.tile(C[i],(seg,1))*(1+.16*N(V_[-1],240,i)+.22*np.sin(t))[:,None])
    v=np.vstack([*V_,P[0],P[-1]]); e=n*seg; j=np.arange(seg); k=(j+1)%seg; F=[np.stack([i*seg+j,i*seg+k,(i+1)*seg+k,(i+1)*seg+j],1) for i in range(n-1)]; F=np.concatenate(F); F=np.concatenate([F[:,[0,1,2]],F[:,[0,2,3]],np.stack([np.full(seg,e),k,j],1),np.stack([np.full(seg,e+1),(n-1)*seg+j,(n-1)*seg+k],1)])
    b.add(v,F,np.stack([v[:,0]*3.3+.1,(v[:,1]+v[:,2])*3.3],1),np.vstack([*K,C[0],C[-1]]))
def leg(b,s,k,l):
    z0=(-.010,.001,.012,.022)[k]; fan=(-.10,.02,.14,.26)[k]; L=(.95,1.,1.,.90)[k]; o=np.array([.029,z0,-.005]); d=np.array([math.cos(fan),math.sin(fan),0]); at=lambda u,h: (o+d*u*L*.0425+[0,0,h])*[s,1,1]
    J=[(.0,.0,.0034,RED),(.10,.002,.0040,RED),(.40,.0088,.0044,RED*1.05),(.50,.0100,.0032,CREAM*.8),(.58,.0078,.0036,RED),(.76,-.0005,.0024,CREAM*.8),(.80,-.0025,.0026,RED*.9),(.92,-.0068,.0016,DARK),(1.,-.0095,.0004,BLACK)]
    if l=='mid': J=[J[i] for i in(0,2,8)]
    if l=='far': J=[J[i] for i in(0,2,8)]
    limb(b,[at(u,h) for u,h,_,_ in J],[r for *_,r,_ in J],[c for *_,c in J],{'near':5,'mid':3}.get(l,3),1.35)
def claw(b,s,l,big):
    # arm, then the palm swelling forward, a fixed finger and a moving one above it, black at the tips
    c=np.array([.0375,-.030,0]); g=1.06 if big else .92; f=lambda x,y,z: (c+np.array([x,y,z])*g)*[s,1,1]
    J=[((-.012,.018,-.003),.0050,RED),((-.002,.0155,-.001),.0062,RED),((.006,.0135,0),.0050,CREAM*.8),((.0065,.0095,0),.0072,RED),((.004,.001,0),.0112,RED*1.08),((-.001,-.006,0),.0108,RED*1.05),((-.0045,-.0105,-.0016),.0062,RED*.8),((-.0085,-.0165,-.0026),.0036,BLACK*1.5),((-.0125,-.0205,-.0022),.0008,BLACK)]
    K=[((.0035,-.006,.0030),.0050,RED),((.0030,-.0115,.0050),.0044,RED*.8),((-.0030,-.0180,.0040),.0032,BLACK*1.5),((-.0105,-.0212,.0010),.0007,BLACK)]
    if l=='mid': J=[J[i] for i in(0,3,4,5,7,8)]; K=[K[i] for i in(0,2,3)]
    if l=='far': J=[J[i] for i in(0,4,8)]; K=[]
    n={'near':9,'mid':4}.get(l,3)
    limb(b,[f(*p) for p,_,_ in J],[r*g for _,r,_ in J],[c for *_,c in J],n,.84)
    if K: limb(b,[f(*p) for p,_,_ in K],[r*g for _,r,_ in K],[c for *_,c in K],6 if l=='near' else 3,.9)
def build(o):
    TOP=[(.12,.0160),(.32,.0157),(.50,.0149),(.66,.0137),(.80,.0112),(.93,.0064),(1.,.0014)]; LOW=[(.985,-.0008),(.90,-.0080),(.70,-.0135),(.35,-.0158)]
    for l,seg,rows in(('near',32,TOP+LOW),('mid',14,[TOP[1],TOP[4],TOP[6],LOW[2]]),('far',6,[(.45,.0155),(1.,.0005),(.5,-.0155)]),('shadow',6,[(.80,.0145),(.80,-.0145)])):
        o.shape('whole',l); carapace('shell_'+l,seg,rows)
        b=Bag()
        if l in('near','mid'):
            for s in(1,-1):
                claw(b,s,l,s>0)
                for k in range(4): leg(b,s,k,l)
                if l=='near':
                    P=[(s*.0090,-.0285,.0040),(s*.0105,-.0325,.0068),(s*.0112,-.0340,.0084),(s*.0114,-.0347,.0098)]; limb(b,P,[.0016,.0017,.0023,.0010],[RED,RED,BLACK*.5,BLACK*.5],6,1.)
            for s in(1,-1):   # mouth plates
                if l=='near': limb(b,[(s*.0052,-.0278,-.0030),(s*.0048,-.0296,-.0060),(s*.0044,-.0262,-.0105)],[.0036,.0044,.0030],[RED*.8,RED*.75,CREAM*.6],5,.6)
        elif l=='far':
            for s in(1,-1):
                b.add([(s*.028,.024,-.003),(s*.028,-.012,-.003),(s*.0718,.004,-.012),(s*.05,.004,.006),(s*.030,-.0515,0),(s*.0525,-.032,-.006),(s*.040,-.020,.008)],[[0,1,3],[1,2,3],[2,0,3],[0,2,1],[4,5,6],[1,6,5],[1,4,6]],np.random.default_rng(1).random((7,2)),np.tile(RED*.8,(7,1)))
        else:
            for s in(1,-1): b.add([(s*.028,.024,-.003),(s*.028,-.012,-.003),(s*.070,.004,-.010),(s*.05,.004,.005),(s*.034,-.050,0),(s*.048,-.030,-.006),(s*.036,-.020,.006)],[[0,1,3],[1,2,3],[2,0,3],[0,2,1],[4,5,6],[1,6,5],[1,4,6]],np.random.default_rng(1).random((7,2)),np.tile(RED,(7,1)))
        b.out('limbs_'+l,CRAB,smooth=60)
    o.fit('whole',lods=('near','mid','far')); o.fit('whole',lods=('shadow',)); tuck(o,'whole')
    for q in o.meshes('whole','near')+o.meshes('whole','mid')+o.meshes('whole','far')+o.meshes('whole','shadow'):
        bm=bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(q.data); bm.free()
