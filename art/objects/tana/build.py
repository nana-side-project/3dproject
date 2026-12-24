import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Two driftwood posts dug in, a crosspiece lashed to the outer side of each, two split boards tied down on them. The sea dressed the wood; only the ends were cut.
SIDE=-1; RB=.0175; ZB=.525-RB; W=np.array([1.0,.93,.83])
def build(o):
    for l in('near','mid','far','shadow'):
        o.shape('whole',l); g={'near':(9,8),'mid':(6,5),'far':(3,2),'shadow':(3,2)}[l]
        for i,sx in enumerate((-1,1)):
            x=sx*.4; w=[.012,-.016][i]; P=[(x+sx*.006,.004,-.10),(x-w*.4,w,.13),(x+w*.5,-w*.5,.34),(x,0,.526)] if g[1]>2 else [(x,0,-.09),(x,0,.52)]
            stick(f'post{i}_{l}',P,[.0355,.032,.0300,.0285],seed=21+i*7,seg=g[0],n=g[1],m='drift',col=W*[.74,.82][i]*[1,.95,.88],ends=(.66,.74,.84),knots=3,rough=.15,uv=(.19,.62))
            if l=='shadow': continue
            xb=x+sx*(.0290+RB); a=[-.142,-.139][i]; stick(f'bear{i}_{l}',[(xb,a,ZB+.001),(xb+sx*.003,0,ZB-.002),(xb,.141,ZB)] if l!='far' else [(xb,a,ZB),(xb,.14,ZB)],[RB*1.02,RB*.94,RB*.98],seed=40+i,seg={'near':7,'mid':5,'far':3}[l],n={'near':5,'mid':3,'far':2}[l],m='drift',col=W*.92,ends=(.80,.86,.95),knots=2,rough=.08,uv=(.12,.5))
            if l=='near': lash(f'xl{i}',(x+sx*.0295,0,ZB),(0,0,1),.0295,(0,sx,0),RB,r=.0044,turns=3,seed=i+3,side=SIDE)
        # the boards: one broad, one narrow, a finger's gap between them
        for j,(y,w,sd,le,x0) in enumerate(((-.0655,.166,5,.900,0.),(.0895,.118,9,.872,.010))):
            h=.048 if j==0 else .044; board(f'top{j}_{l}',le,w,h,sd,nx={'near':12,'mid':6,'far':2,'shadow':2}[l],k={'near':2,'mid':1,'far':0,'shadow':0}[l],col=W*[1.05,.93][j],ends=(.66,.74,.84),M=Matrix.Translation((x0,y,.575-h/2))@Matrix.Rotation([.004,-.010][j],4,'Z'),live=[.045,.07][j],r=.011)
        if l=='near':   # held by pegs driven through into the crosspieces
            for i,(x,y) in enumerate([(-.4445,-.115),(-.4430,-.020),(.4300,-.110),(.4320,-.025),(-.4130,.085),(.4300,.095)]):
                t=np.arange(7)/7*6.2832+i; c=np.stack([np.cos(t),np.sin(t)],1); v,f=loft([np.column_stack([c*r+[x*.985,y],np.full(7,z)]) for r,z in ((.0082,.566),(.0082,.5752),(.0062,.5770))],False,True); add(f'peg{i}',np.array(v),f,'end',uv=np.vstack([c*.3+.5,c*.3+.5,c*.2+.5]),col=np.vstack([np.full((7,3),.5),np.tile([.62,.62,.62],(14,1))])*(.9+.1*(i%3)),smooth=50)
    o.fit('whole',('near','mid')); tuck(o,'whole',most=.02)
