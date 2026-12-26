import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Four bamboo posts dug in, a beam lashed across each pair, three rafters lying down the slope on them, split bamboo across, long leaves, half dry, laid as thatch in three courses.
T=math.tan(.12); RL=lambda x,h=0: 1.232+h+x*T          # the rafters' middle line; h higher
RP,RB,RR=.034,.024,.019; STRAW=(1.0,.95,.80); GREY=(.86,.82,.70)
def build(o):
    for l in('near','mid','far','shadow'):
        o.shape('whole',l); N,Mi=l=='near',l=='mid'; sg={'near':8,'mid':5,'far':3,'shadow':3}[l]; nd={'near':2,'mid':1}.get(l,0); cut='open' if N else 'flat'; w=lambda q:q*(1.15 if sg==3 else 1)
        for i,(x,y) in enumerate(((-.6,-.4),(.6,-.4),(-.6,.4),(.6,.4))):
            d=[.010,-.008,.012,-.011][i]; top=RL(x)-RR*.9; P=[(x+d*.6,y-d*.4,-.09),(x+d,y+d,.55),(x,y,top)] if N or Mi else [(x,y,-.05),(x,y,top)]; bam(f'post{i}_{l}',P,w(RP+.002),seed=i+5,seg=sg,gap=.33,nodes=nd,col=np.array(STRAW)*[1,.93,.9,1.04][i],r1=w(.030),cut=cut)
        for i,sx in enumerate((-1,1)):   # beams on the outer side, under the rafters
            xb=sx*(.6+.0305+RB*.96); zb=RL(xb)-RR-RB*.97; bam(f'beam{i}_{l}',[(xb,-.515,zb),(xb+sx*.003,0,zb-.003),(xb,.52,zb)] if N or Mi else [(xb,-.5,zb),(xb,.5,zb)],w(RB),seed=i+20,seg={'near':8,'mid':5}.get(l,3),gap=.30,nodes=1 if N else 0,col=GREY,r1=w(.021),cut=cut)
            if l in('near','mid'):   # a rail low down keeps the stack from sliding out
                xr=sx*(.6+.033+.017); bam(f'rail{i}_{l}',[(xr,-.47,.335),(xr,.46,.35)],.017,seed=i+30,seg=5 if N else 4,gap=.30,nodes=1 if N else 0,col=STRAW,r1=.0145,cut=cut)
            if N:
                for j,y in enumerate((-.4,.4)):
                    for z,R2,q in ((zb,RB,0),(.3375+.012*j,.017,1)): lash(f'xl{i}{j}{q}',(sx*(.6+.031),y+(.003 if q else 0),z),(0,0,1),.031 if q==0 else .0335,(0,sx,0),R2,r=.0056,turns=2 if q==0 else 1,seg=4,seed=i*3+j+q*9,side=-1)
        if l in('near','mid'):
            for i,y in enumerate((-.42,.005,.425)): bam(f'raft{i}_{l}',[(-.725,y,RL(-.725)),(0,y+.006,RL(0,.002)),(.722,y,RL(.722))],RR,seed=i+40,seg=6 if N else 4,gap=.30,nodes=1 if N else 0,col=GREY,r1=.0165,cut=cut)
            for i,x in enumerate((-.62,-.31,.0,.31,.62) if N else (-.6,0,.6)): z=RL(x)+RR; v,f=rbox(.024,1.04,.007,.002,k=1,ck=1) if False else (np.array([(sx*.012,sy*.52,sz*.0035) for sz in(-1,1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]),np.array([(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])); add(f'bat{i}_{l}',v@np.array(RY(-math.degrees(.12)).to_3x3()).T+[x,0,z+.0035],f,'bamboo',uv=v[:,:2]*[3,1.2]+i*.37,col=np.full((8,3),.62)*np.array(STRAW),smooth=30)
            # the body of the thatch: a close mat lying on the battens, dark from below, its edges seen between the leaf tips
            a,h=.728,.535; v=np.array([(x,y,RL(x)+RR+z) for z in(.0045,.034) for x,y in((-a,-h),(a,-h),(a,h),(-a,h))]); v[4:,2]+=np.where(v[4:,0]>0,.012,0); f=np.array([(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); vv=v[f].reshape(-1,3); nrm=np.repeat(np.arange(6),4); uv=np.column_stack([np.where((nrm==2)|(nrm==4),vv[:,2]*3,vv[:,1])*1.4+.13*nrm,vv[:,0]*1.4+(nrm==3)*vv[:,2]*3+(nrm==5)*vv[:,2]*3]); add('mat_'+l,vv,np.arange(24).reshape(-1,4),'thatch',uv=uv,col=np.array([.60,.62,.42])*np.where((nrm==0),.62,.8)[:,None],smooth=20)
            rng=np.random.default_rng(12); b=Bag(); dn=V(-math.cos(.12),0,-math.sin(.12)); n=9 if N else 6
            for k,(s,L,h) in enumerate(((.905,.60,.014),(.455,.66,.020),(.0,.70,.026))): u=V(.742,-.545,RL(.742)+RR+.010+h)+dn*s; thatch(b,u,dn,(0,1,0),L,1.09,n+5*(k==0),rng,thick=.022,lift=-.010 if k else 0,shag=.045,col=[(.62,.68,.48),(.62,.70,.46),(.66,.76,.46)][k])
            if l in('near','mid'):   # single leaves over the courses, their points hanging past each edge
                for k,(s,m) in enumerate(((1.00,40),(.70,34),(.36,34),(.0,36)) if N else ((.98,14),(.45,12),(.0,12))):
                    y=-.545+1.09*(np.arange(m)+.5)/m+rng.normal(0,.008,m); L=rng.uniform(.40,.56,m)*(1.0 if N else 1.2); W=rng.uniform(.030,.050,m)*(1 if N else 1.9); a=rng.normal(0,.075,m); s0=s+rng.uniform(-.02,.03,m); lf=rng.uniform(.0,.012,m)+[.022,.028,.034,.036][k]
                    for i in range(m):
                        o0=V(.742,y[i],RL(.742)+RR+.012)+dn*s0[i]; d=unit(dn+V(0,math.sin(a[i]),0)); up=V(-dn[2],0,dn[0])*-1; sd=V(0,1,0)*W[i]; e=lambda t,h,w: o0+d*L[i]*t+up*(lf[i]+h)+sd*w
                        P=np.array([e(0,.0,-.35),e(0,.0,.35),e(.55,.006,-.5),e(.55,.006,.5),e(1.,-.016+rng.uniform(-.006,.006),rng.uniform(-.2,.2))]); g=rng.uniform(.62,1.2); t=g*np.array([.82,1.,.66] if rng.random()<.62 else [1.02,.95,.74]); u=rng.random(); b.add(P,np.array([(0,2,1),(1,2,3),(2,4,3)])[:,::-1],np.column_stack([u+np.array([0,.03,0,.05,.025]),np.array([0,0,.55,.55,1])*L[i]*1.4+rng.random()]),np.array([.6,.6,1.,1.,1.1])[:,None]*t)
            b.v=[np.column_stack([np.clip(v[:,0],-.752,.748),np.clip(v[:,1],-.552,.552),np.minimum(v[:,2],1.392)]) for v in b.v]; b.out('thatch_'+l,'thatch',smooth=60)
            if N:   # two thin poles tied down over the reeds against the wind
                for i,x in enumerate((-.42,.30)): z=RL(x)+RR+.052; bam(f'hold{i}',[(x,-.535,z),(x+.01,0,z+.004),(x,.54,z)],.0085,seed=60+i,seg=4,gap=.2,nodes=0,col=GREY,cut='flat')
        else:
            k=1. if l=='far' else .965; a,h=.75*k,.55*k; t=.026 if l=='far' else .018; v=np.array([(x,y,RL(x)+RR+.022+z) for z in(-t,t) for x,y in((-a,-h),(a,-h),(a,h),(-a,h))]); add('roof_'+l,v,np.array([(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]),'thatch',uv=np.column_stack([v[:,1]*1.4,v[:,0]*1.4+v[:,2]]),col=np.full((8,3),1.)*[.62,.60,.40],smooth=30)
    tuck(o,'whole',most=.02)
