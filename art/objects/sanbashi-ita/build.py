import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Seven split boards tied across two poles; no two of one width, worn pale down the middle where the four walk.
RYZ=Matrix.Rotation(math.pi/2,4,'Z')
def build(o):
    for si,s in enumerate('ab'):
        rng=np.random.default_rng(30+si); w=rng.uniform(.145,.185,7); gap=.011; w=w/w.sum()*(1.2-7*gap); y=-.6; B=[]
        for k in range(7): B.append((y+gap/2+w[k]/2,w[k],rng.uniform(1.10,1.15),rng.uniform(-.012,.012),rng.uniform(-.7,.7),rng.uniform(.80,1.15),rng.random())); y+=w[k]+gap
        px=.385 if s=='a' else .315
        for l in('near','mid','far','shadow'):
            o.shape(s,l)
            if l in('far','shadow'):
                add(f'deck_{l}',*(lambda b:(b[0],b[1]))((np.array([(x,yy,z) for z in(-.012,.028) for yy in(-.6,.6) for x in(-.57,.57)]),np.array([(4,5,7,6),(0,2,3,1),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)]))),'drift',uv=np.array([(x,yy) for z in(0,1) for yy in(0,1.2) for x in(0,1.15)]),col=np.full((8,3),1.)*[.78,.71,.62],smooth=20); continue
            N=l=='near'
            for k,(c,wd,L,dx,ang,tone,t) in enumerate(B):
                M=Matrix.Translation((dx,c,.0145+(.002 if k%2 else 0)))@Matrix.Rotation(math.radians(ang),4,'Z')@Matrix.Rotation(math.radians(rng.uniform(-.6,.6)),4,'X'); col=np.array([.84,.75,.64] if t<.6 else [.74,.71,.67])*tone
                for ob in board(f'b{k}_{l}',L,wd,.026,seed=k*7+si*50,nx=4 if N else 2,k=1 if N else 0,col=col,ends=np.array([.40,.45,.52])*tone,live=.045 if N else 0,r=.006,M=M,bump=.0016): 
                    if N and '_e' not in ob.name:
                        a=ob.data.attributes['Col']; n=len(ob.data.vertices); q=np.empty(n*4,np.float32); a.data.foreach_get('color',q); q=q.reshape(-1,4); p=np.array([(M@v.co)[:] for v in ob.data.vertices]); q[:,:3]*=(1+.16*S(np.abs(p[:,0]),.42,.10)-.12*S(np.abs(p[:,0]),.44,.56))[:,None]; a.data.foreach_set('color',q.ravel())
            for e in(-1,1): stick(f'pole{e}_{l}',[[e*px,-.648,-.0145],[e*px+.006*e,0,-.0145],[e*px,.648,-.0145]] if N else [[e*px,-.645,-.0145],[e*px,.645,-.0145]],[.0155,.0150,.0145] if N else .0150,seed=e+5+si*9,seg=5 if N else 4,n=3 if N else 2,m='bark',col=(.95,.85,.72),ends=(.66,.74,.84),knots=0,rough=.05)
            if N:
                for k in(0,6):
                    c,wd=B[k][0],B[k][1]
                    for e in(-1,1):   # one rope: under the pole, up through the gap, over the board, down and under the pole again
                        X=e*px+.004*e*(1-k/6); y0,y1=c-wd/2-.0055,c+wd/2+.0055; H=[(0,y0,-.0325),(-.019,y0,-.016),(-.019,y0+.005,.0300),(-.019,y1-.005,.0300),(-.019,y1,-.016),(0,y1,-.0325),(.019,y1,-.016),(.019,y1-.005,.0300),(.019,y0+.005,.0300),(.019,y0,-.016),(.001,y0+.001,-.0325)]; cord(f'c{k}{e}',np.array(H)+[X,0,0],.0044,11,3,colour=lambda v,h:np.full((len(v),3),1.)*[.92,.84,.72])
        o.fit(s,('near','mid')); tuck(o,s,most=.02)
