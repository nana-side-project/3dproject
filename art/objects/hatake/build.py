import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
import mats
MAT=mats.extra('fieldsoil',d='hatake/soil_d.png',n='hatake/soil_n.png',rough=.95,nstr=2.0,spec=.3,px=512,tri=2.6)
# A small bed worked with a digging stick: five uneven ridges, dark damp soil turned up in the furrows, drying crumbs on the crests, sand trodden in at the edge.
SP=[(x,y) for x in(-.275,.275) for y in(-.275,.275)]
def height(P,st):
    x,y=P[:,0],P[:,1]; Q=np.column_stack([x,y,0*x]); n1,n2,n3=NZ(Q,3.,2.),NZ(Q,9.,5.),NZ(Q,22.,1.); w=y+.018*np.sin(x*4+1)+.010*n1; c=.5+.5*np.cos(w/.275*2*math.pi); c=np.clip(c*1.15-.05,0,1)
    if st=='tilled': h=.019+.027*c**.8+.010*n1+(.011+.004*c)*n2+.010*n3
    else: h=.019+.021*np.clip(c*1.5,0,1)**.9+.006*n1+.005*n2+.005*n3
    d=np.min([np.hypot(x-a,y-b) for a,b in SP],0); k=S(d,.13,.05)
    h=h*(1-k)+(.044+.0025*n2)*k if st=='tilled' else h*(1-k)+(.046-.007*S(d,.055,.02)+.002*n2)*k; h=np.maximum(h,.0155+.0015*np.clip(n3,-1,2)); return h,c,d,n1,n2,n3
def bed(name,nx,ny,st,l):
    u=np.linspace(-1,1,nx); v=np.linspace(-1,1,ny)
    if l=='far': u=np.array([-1,-.88,.88,1]); v=np.array([-1,-.88,-.3,.3,.88,1])
    X,Y=np.meshgrid(u,v,indexing='ij'); X,Y=X.ravel(),Y.ravel(); k=np.maximum(np.abs(X),np.abs(Y)); r=np.hypot(X,Y); R=.570; a=np.arctan2(Y,X); q=(np.abs(X)**7+np.abs(Y)**7)**(1/7.); f=np.where(q>0,k/np.maximum(q,1e-9),1); wob=1+(.030*NZ(np.column_stack([np.cos(a),np.sin(a),0*a]),2.4,3.)+.022*NZ(np.column_stack([np.cos(a),np.sin(a),0*a]),8.,1.)*(l=='near')-.012)*k**3; P=np.column_stack([X*f*R*wob,Y*f*R*wob]); h,c,d,n1,n2,n3=height(P,st); e=S(k,.86,1.); h=h*(1-e)-.020*e
    i,j=np.meshgrid(np.arange(nx-1),np.arange(ny-1),indexing='ij'); g=(i*ny+j).ravel(); alt=((i+j)%2).ravel(); A,B,C,D=g,g+ny,g+ny+1,g+1; F=np.concatenate([np.where(alt[:,None],np.stack([A,B,C],1),np.stack([A,B,D],1)),np.where(alt[:,None],np.stack([A,C,D],1),np.stack([B,C,D],1))])
    dry=np.clip(.55*c+.35*n1+.20*n3-.05,0,1)[:,None]; col=np.array([.42,.49,.56])*(1-dry)+np.array([.88,1.05,1.22])*dry
    if st=='sown': col=col*(.95-.58*S(d+.012*n2,.115,.07))[:,None]
    sand=S(k+.07*n2+.05*n3,.93,1.03)[:,None]; col=col*(1-sand)+np.array([1.7,2.1,2.5])*sand; h=h-(.08*(k>.99) if l=='far' else 0); V_=np.column_stack([P,h])
    # the edge goes on down into the ground, so a slope shows no gap
    ed=[iy for iy in range(ny)]+[ix*ny+ny-1 for ix in range(1,nx)]+[(nx-1)*ny+iy for iy in range(ny-2,-1,-1)]+[ix*ny for ix in range(nx-2,0,-1)]; E=len(V_); m=len(ed); lo=V_[ed]*[1.0,1.0,0]+[0,0,-.10]; j=np.arange(m); jn=(j+1)%m; ed=np.array(ed); V_=np.vstack([V_,lo]); F=np.vstack([F,np.stack([ed[j],ed[jn],E+jn],1),np.stack([ed[j],E+jn,E+j],1)]) if l!='far' else F; V_=V_ if l!='far' else V_[:E]; col=np.vstack([col,col[ed]]) if l!='far' else col
    F=F if np.cross(V_[F[0,1]]-V_[F[0,0]],V_[F[0,2]]-V_[F[0,0]])[2]>0 else F[:,::-1]; add(name,V_,F,MAT,uv=V_[:,:2],col=col,smooth=180)
def clods(st,n,seed):
    r=np.random.default_rng(seed); L=[]
    for i in range(n):
        x,y=r.uniform(-.50,.50,2); out=i%3==0; a=r.uniform(0,6.283); m=max(abs(math.cos(a)),abs(math.sin(a))); (x,y)=(.553*math.cos(a)/m**.8,.553*math.sin(a)/m**.8) if out else (x,y); x,y=np.clip([x,y],-.56,.56); s=r.uniform(.008,.021)*(1 if st=='tilled' else .62)
        if min(math.hypot(x-a,y-b) for a,b in SP)<.10: x*=.5; y=y*.3+.12
        z=.008 if out else height(np.array([[x,y]]),st)[0][0]; p,F,c=pebble(200+i+seed,(s*1.25,s,s*.62),1,facets=9,soft=.02,lump=.15,cut=(.5,.9)); p=turn(p,0,0,r.uniform(0,360))+[x,y,z+s*.12]; L.append((p,F,np.array([.95,1.10,1.24])*(r.uniform(.75,1.2)*np.clip(c.mean(1),.6,1.2))[:,None]))
    return L
def build(o):
    for st in('tilled','sown'):
        for l,(nx,ny) in dict(near=(19,32),mid=(7,17),far=(4,6)).items(): o.shape(st,l); bed(f'{st}_{l}',nx,ny,st,l)
        n=46; put(o,f'clod_{st}',clods(st,n,7 if st=='tilled' else 9),MAT,{(st,'near'):13}); o.fit(st,('near','mid'))
