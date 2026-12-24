import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Six trunks laid side by side, no two alike, butt ends cut with the axe; tied log to log in three places, a figure of eight between each two.
def build(o):
    for k in range(6):
        s=f'log{k}'; y=.35-.14*k; r=np.random.default_rng(60+k); flip=-1 if k%2 else 1; a,b=.70-r.uniform(0,.018),.70-r.uniform(0,.018); R0,R1=(.078,.070) if flip>0 else (.070,.078); tone=np.array([[.80,.70,.58],[.62,.58,.53],[.90,.78,.62],[.70,.60,.48],[.60,.58,.55],[.84,.72,.58]][k])
        for l in('near','mid','far','shadow'):
            o.shape(s,l); N=l=='near'; P=[[-a,y,.078],[-.25,y+r.uniform(-.009,.009),.079],[.3,y+r.uniform(-.009,.009),.081],[b,y,.080]] if l in('near','mid') else [[-a,y,.08],[b,y,.08]]
            if l in('far','shadow'): revolve('log_'+l,np.array([(0,-.695),(R0,-.695),(R1,.695),(0,.695)])*([1,1] if l=='far' else [.94,.99]),7 if l=='far' else 5,'drift',None,lambda p,t,q:np.full((len(p),3),1.)*tone*(.62+.38*S(np.cos(t-math.pi),-.7,.6))[:,None],M=Matrix.Translation((0,y,.08))@Matrix.Rotation(math.pi/2,4,'Y'),smooth=60); ob=[x for x in bpy.data.objects if x.name.startswith('log_'+l)][-1]; uv=ob.data.uv_layers.active.data; q=np.empty(len(uv)*2,np.float32); uv.foreach_get('uv',q); q=q.reshape(-1,2)[:,::-1]*[1.6,.5]; uv.foreach_set('uv',q.ravel()); continue
            stick('log_'+l,P,[R0,.0755,.0745,R1] if l in('near','mid') else (.0775 if l=='far' else .072),seed=k*3+1,seg={'near':18,'mid':10,'far':4,'shadow':4}[l],n={'near':17,'mid':5,'far':2,'shadow':2}[l],m='drift',col=tone*.84,ends=np.array([.66,.74,.84])*1.05,knots=5 if N else 0,rough=.17 if N else .11,uv=(.45,.9),slant=.22)
            if N or l=='mid':   # what the sun has not reached: darker towards the sides, patches of bark left on
                q=None; 
                for ob in [x for x in bpy.data.objects if x.name.startswith('log_'+l)]:
                    if 'Col' not in ob.data.attributes or len(ob.data.vertices)<30: continue
                    at=ob.data.attributes['Col']; m_=len(ob.data.vertices); c=np.empty(m_*4,np.float32); at.data.foreach_get('color',c); c=c.reshape(-1,4); p=np.array([v.co[:] for v in ob.data.vertices]); h=(p[:,2]-.08)/.08; n1=NZ(p*[1.4,7,7],1.6,k*5.); n2=NZ(p*[2.,9,9],3.,k*3.+1); b_=S(n1+.4*n2-.35*h,.45,.85)[:,None]; c[:,:3]=c[:,:3]*((.86+.20*S(h,-.6,.8))*(1+.12*n2))[:,None]*(1-b_)+c[:,:3]*np.array([.42,.33,.26])*b_; at.data.foreach_set('color',c.ravel())
            if k and l in('near','mid'):
                for q,x in enumerate((-.46,.02,.47)):   # over this one, down between, under the one before, and back
                    ya,yb=y+.14,y; rr=.0062 if N else .008; m=34 if N else 12; pts=[]
                    for i in range(m+1):
                        t=i/m*2*math.pi*(1 if not N else 1); c=math.cos(t); left=c>0; cy=ya if left else yb; turns=t*2-0 if True else t
                    # around both logs: straight above and below, round the outside, two turns side by side
                    Ro=.0810+rr*.8; H=[]; nt=2 if N else 1; na=6 if N else 4
                    for w in range(nt):
                        X=x+(w-.5*(nt-1))*rr*2.3
                        for i in range(na): t=-math.pi/2+math.pi*i/(na-1); H.append([X,ya+Ro*math.cos(t),.08+Ro*math.sin(t)])
                        for i in range(na): t=math.pi/2+math.pi*i/(na-1); H.append([X+(rr*1.0 if nt>1 else 0),yb+Ro*math.cos(t),.08+Ro*math.sin(t)])
                    H.append(H[0] if nt==1 else [x+rr*2.3,ya,.08-Ro]); 
                    cord(f'r{q}_{l}',np.array(H),rr,len(H)+(1 if N else 0),4 if N else 3)
        o.fit(s,('near','mid')); tuck(o,s,most=.02)
