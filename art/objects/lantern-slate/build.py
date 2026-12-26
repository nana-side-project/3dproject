from helpers import *
from mats import PAINT
# The slate Lantern draws its star chart on, held out on the open tray: a thin plate of dark stone in a slim frame, its corners shod in orange as the feet are.
# Origin in its middle, top at +.006. The six stars and five lines are chalk, each a node of its own, so that the drawing can grow (MARKS: lantern-jobs.ts).
W,D,T=.27,.235,.012; MARKS=[(.085,.045),(.043,.09),(-.018,.068),(-.077,.128),(-.035,.175),(.056,.152)]; Z0=.11
SLATE=np.array(lin('343b41')); JOINT=np.array(lin('23282c')); ORANGE=np.array(lin('ee8a2a')); CHALK=np.array(lin('f2eee4'))
def box(n,w,d,h,r,col,x,y,z,pbr,k=2,ck=3,rough=0):
    v,f=rbox(w,d,h,r,k=k,ck=ck)[:2]; v=np.asarray(v,float); c=np.tile(col,(len(v),1))
    if rough: c=c*(1+rough*np.array([nz(p[0]*30,p[1]*30,2.)+.5*nz(p[0]*9,p[1]*60,5.) for p in v]))[:,None]
    add(n,v,f,'dot',uv=boxuv(v,f,2.2),col=c,M=MT((x,y,z)),pbr=pbr,smooth=40)
def plate(l):
    k,ck={'near':(1,3),'mid':(1,1),'far':(1,1),'shadow':(1,1)}[l]
    if l in('far','shadow'): box('p',W,D,T,.004,SLATE,0,0,0,(.8,0,0,0),1,1); return
    # the stone, a hair lower than its frame; it is cut into squares so that its clouds of colour show
    nx,ny=(11,9) if l=='near' else (3,3); w,d=W-.012,D-.012; g=np.array([(x,y,.0052) for y in np.linspace(-d/2,d/2,ny) for x in np.linspace(-w/2,w/2,nx)]); f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    c=SLATE*(1+np.array([.22*nz(p[0]*13,p[1]*13,1.)+.14*nz(p[0]*40,p[1]*8,3.) for p in g]))[:,None]; rub=np.array([max(0,nz(p[0]*8,p[1]*11,7.)-.05) for p in g])[:,None]; c=c*(1-.35*rub)+CHALK*.10*rub   # (old chalk rubbed out)
    add('face',g,f,'dot',uv=g[:,:2]*2.2,col=c,pbr=(1.0,0,0,.4),smooth=60)
    box('back',W-.004,D-.004,T*.7,.003,JOINT,0,0,-T*.15,(1.1,0,0,0),1,ck)
    for s in(-1,1): box(f'fx{s}',W,.007,T,.002,JOINT,0,s*(D/2-.0035),0,(1.1,0,0,1),k,1) if l=='near' else None; box(f'fy{s}',.007,D-.012,T,.002,JOINT,s*(W/2-.0035),0,0,(1.1,0,0,1),k,1) if l=='near' else None
    for a in(-1,1):
        for b in(-1,1): box(f'c{a}{b}',.024,.024,T+.0024,.004,ORANGE,a*(W/2-.0105),b*(D/2-.0105),0,(1,0,.3,1),k,ck)
def star(i):
    x,z=MARKS[i]; rng=np.random.default_rng(i); n=14; t=np.linspace(0,2*math.pi,n,endpoint=False); r=.0052*(1+.16*rng.normal(size=n)); v=np.vstack([np.column_stack([np.cos(t)*r,np.sin(t)*r,np.full(n,.0054)]),[[0,0,.0068]]])+[x,-(z-Z0),0]
    add('s',v,[(j,(j+1)%n,n) for j in range(n)],'dot',uv=v[:,:2]*2.2,col=np.tile(CHALK,(n+1,1)),pbr=(1.2,0,0,0),smooth=70)
def line(i):
    a,b=np.array(MARKS[i],float),np.array(MARKS[i+1],float); d=(b-a)/np.hypot(*(b-a)); a=a+d*.009; b=b-d*.009; s=np.array([-d[1],d[0]]); n=10; v=[]; c=[]   # chalk: uneven in width, paler where the petal pressed
    for j in range(n):
        q=j/(n-1); p=a+(b-a)*q+s*.0006*nz(i*3,q*5,1.); w=.0011*(1+.35*nz(i*7.,q*9,4.))*(.6 if j in(0,n-1) else 1); v+=[(*(p+s*w),.0060),(*(p-s*w),.0060)]; c+=[CHALK*(.86+.2*nz(i,q*12,9.))]*2
    v=np.array([(x,-(z-Z0),h) for x,z,h in v]); f=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(n-1)]; nrm=np.cross(v[f[0][1]]-v[f[0][0]],v[f[0][2]]-v[f[0][0]]); f=f if nrm[2]>0 else [q[::-1] for q in f]
    add('l',v,f,'dot',uv=v[:,:2]*2.2,col=np.array(c),pbr=(1.2,0,0,0),smooth=70)
def build(o):
    for l in('near','mid','far','shadow'): o.shape('slate',l); plate(l)
    for i in range(6): o.shape(f's{i}','near'); star(i)
    for i in range(5): o.shape(f'l{i}','near'); line(i)
