import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Three wide bamboo tubes tied side by side, stood in the sand; over them long broad leaves laid in a hoop, foot down, so the rain runs along their ribs into a split cane and on into the tubes.
C0,R0,Z0,Z1=.030,.5,.775,1.125
def bigleaf(b,a,L,W,lift,col,tint,rng,nr,wave=1.):
    """a broad leaf lying along the funnel at the angle a, its foot in the neck, its tip over the hoop; nr rows"""
    u=V(math.cos(a),math.sin(a),0); s=V(-u[1],u[0],0); sl=unit(u*(R0-.02)+V(0,0,Z1-Z0)); up=unit(np.cross(s,sl)); up=up if up[2]>0 else -up; P=[];U=[];C=[]; ph=rng.uniform(0,6.28); tw=rng.uniform(-.05,.05)
    for i in range(nr+1):
        t=i/nr; w=W*(.30+.70*S(t,0,.38))*(1-S(t,.55,1.0)**1.5*.97); m=u*C0+[0,0,Z0+.004]+sl*L*t+s*tw*t*L; dr=S(t,.76,1.); m=m-V(0,0,1)*.075*dr*dr*(L/.6)-sl*.02*dr
        for q in((-1,-.52,0,.52,1) if nr>3 else (-1,0,1)):
            h=(.008*(q+1)+.004*abs(q))*(1-.3*t)+wave*.0025*abs(q)*math.sin(t*15+ph+q*1.5)*S(t,.2,.6); P.append(m+s*w*q*.5+up*(lift+h)); U.append([(col+.5+q*.46)/4,.02+.96*t]); C.append(np.asarray(tint)*(.62+.38*S(t,.0,.45))*(1-.10*abs(q))*(1+.10*nz(t*5+ph,q*2)))
    k=5 if nr>3 else 3; i,j=np.meshgrid(np.arange(nr),np.arange(k-1),indexing='ij'); g=(i*k+j).ravel(); f=np.stack([g,g+k,g+k+1,g+1],1); b.add(np.array(P),f[:,::-1],np.array(U),np.array(C))
def build(o):
    for l in('near','mid','far','shadow'):
        o.shape('whole',l); N,Mi=l=='near',l=='mid'; big=N or Mi
        for k in range(3):   # the tubes; each cut just over a joint
            x=-.16+.16*k; e=[.008,-.006,.004][k]; bam(f'tube{k}_{l}',[(x+e*.3,0,-.03),(x+e,.003*(k-1),.35),(x,0,[.700,.688,.696][k])] if N else [(x,0,-.02),(x,0,.695)],[.0695,.066,.0700][k]*(1.12 if l=='far' else 1),seed=k+81,seg={'near':11,'mid':7,'far':4,'shadow':4}[l],gap=[.29,.33,.26][k],nodes=2 if N else 0,col=[(.80,.95,.60),(.92,.98,.72),(.74,.90,.54)][k],r1=[.066,.064,.0665][k]*(1.12 if l=='far' else 1),cut='open' if N or Mi else 'flat',wall=.13)
        if big:
            for q,z in enumerate((.20,.53)): tieround(f'tie{q}_{l}',[(-.16,0),(0,0),(.16,0)],.0725,(1,0,0),(0,1,0),(0,0,z),r=.006 if N else .010,turns=2 if N else 1,per=8 if N else 7,seg=4 if N else 3,seed=q+2)
            t=np.linspace(math.pi*1.02,math.pi*1.98,6 if N else 4); g=[]   # the split cane across the mouths
            for x,k in((-.185,1),(0,.99),(.185,.97)): g+=[[x,.030*k*math.cos(a),.7275+.030*k*math.sin(a)-abs(x)*.02] for a in t]+[[x,.0245*k*math.cos(a),.7285+.0245*k*math.sin(a)-abs(x)*.02] for a in t[::-1]]
            m=len(t)*2; f=[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(2) for j in range(m)]+[(0,m//2-1-j-0,0,0) for j in()]; P=np.array(g); F=np.array(f); caps=[]
            for s,o0 in((-1,0),(1,2*m)):
                for j in range(m//2-1): q=(o0+j,o0+j+1,o0+m-2-j,o0+m-1-j); caps.append(q if s<0 else q[::-1])
            F=np.vstack([F,caps]); c=np.tile(np.concatenate([np.full(m//2,1.),np.full(m//2,.72)]),3)[:,None]*np.array([1.,.96,.78]); add('gutter_'+l,P,F,'bamboo',uv=np.column_stack([P[:,1]*4,P[:,0]*1.3]),col=c,smooth=40)
        for k in range(3):   # the poles that carry the hoop
            a=math.pi/2+k*2.0944+.12; u=V(math.cos(a),math.sin(a),0); p0,p1=u*.405+V(0,0,-.09),u*.470+V(0,0,1.118); bam(f'pole{k}_{l}',[p0,(p0+p1)/2+u*[.012,-.010,.008][k],p1] if big else [p0,p1],.0150*(1.5 if l=='far' else 1),seed=k+91,seg={'near':6,'mid':4}.get(l,3),gap=.26,nodes=1 if N else 0,col=(.95,.92,.72),r1=.0115*(1.5 if l=='far' else 1),cut='open' if N else 'flat')
            if N: c=u*.4655+V(0,0,1.052); tieround(f'ht{k}',[(0,0),(-.024,0)],[.013,.010],u,(0,0,1) if False else np.cross(V(0,0,1),u),c,r=.0045,turns=1.4,per=6,seg=4,seed=k)
        if big: nh=18 if N else 10; t=np.linspace(0,2*np.pi,nh+1); P=np.column_stack([np.cos(t)*.4425*(1+.008*np.sin(3*t)),np.sin(t)*.4425*(1+.008*np.sin(3*t)),1.052+.004*np.sin(2*t+1)]); cord('hoop_'+l,P,.0085 if N else .012,nh+1,4 if N else 3,m='bamboo',colour=lambda v,h:np.full((len(v),3),1.)*np.array([.80,.72,.50]))
        if big:   # the feet of the leaves rolled together and tied: the spout, its mouth in the split cane
            revolve('spout_'+l,np.array([(.047,.808),(.0335,.779),(.0250,.752),(.0215,.722),(.0180,.722),(.0205,.752)]) if N else np.array([(.045,.80),(.025,.755),(.0215,.722)]),9 if N else 7,'pand',None,lambda p,t,s:np.array([.78,.85,.70])*(1+.14*np.sin(t*7+p[:,2]*30))[:,None],smooth=60)
            if N: tieround('spt',[(0,0)],.0275,(1,0,0),(0,1,0),(0,0,.764),r=.0042,turns=1.5,per=6,seg=4,seed=5)
        rng=np.random.default_rng(21)
        if big:
            b=Bag(); n=11 if N else 8
            for r in range(2):
                for i in range(n):
                    a=(i+.5*r)/n*6.2832+rng.uniform(-.05,.05); old=rng.random(); col=3 if old<.13 else 1 if old<.45 else 0; g=rng.uniform(.82,1.12); bigleaf(b,a,rng.uniform(.545,.59),rng.uniform(.235,.29)*(1 if N else 1.25),.002+.017*r,col,np.array([.92,1.,.88])*g,rng,5 if N else 3,1. if N else 0)
            b.v=[np.column_stack([v[:,:2]*np.minimum(1,.4995/np.maximum(np.hypot(v[:,0],v[:,1]),1e-6))[:,None],np.minimum(v[:,2],1.1255)]) for v in b.v]; b.out('leaves_'+l,'pand',smooth=75)
        else:
            n=9 if l=='far' else 8; t=np.arange(n)/n*6.2832; k=.985 if l=='far' else .93; P=np.vstack([np.column_stack([np.cos(t)*R0*k,np.sin(t)*R0*k,np.full(n,1.110 if l=='far' else 1.08)]),[[0,0,.785]]]); F=np.array([(j,n,(j+1)%n) for j in range(n)]); 
            if l=='shadow': F=np.vstack([F,F[:,::-1]])
            add('fun_'+l,P,F,'pand',uv=np.vstack([np.column_stack([np.full(n,.125)+.06*np.cos(t*3),np.full(n,.9)]),[[.125,.05]]]),col=np.vstack([np.where((np.arange(n)%4==1)[:,None],[[.62,.50,.34]],np.array([[.55,.66,.46]])*(1+.25*np.cos(np.arange(n)*2.6))[:,None]),[[.35,.40,.28]]]),smooth=20)
    o.fit('whole',('near','mid')); tuck(o,'whole',most=.03)
