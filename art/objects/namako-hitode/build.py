"""namako-hitode: a black sea cucumber dusted with sand, and a blue star with long round arms. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *; import mats
mats.extra('atra',d='sango-eda/atra_d.png',n='sango-eda/atra_n.png',rough=.62,nstr=1.,spec=.5,px=256)
mats.extra('linckia',d='sango-eda/linckia_d.png',n='sango-eda/linckia_n.png',rough=.6,nstr=.55,spec=.45,px=256,mul=(1.3,1.3,1.3))
def cucumber(lod):
    n,m=(21,14) if lod=='near' else (7,8); b=Soup(); u=np.linspace(0,1,n+2)[1:-1]; u=.5-.5*np.cos(np.pi*(u*.93+.035)); x=(u-.5)*.33; a=np.linspace(0,2*np.pi,m+1); V=[];U=[];C=[]
    k_=lambda x:.012*np.sin(x*17+.6)+.010*np.sin(x*9)   # it lies in a slack curve
    prof=lambda u:np.clip(1-np.abs(2*u-1)**3.2,0,1)**.5*(1+.10*(u-.5))
    for i,(q,xx) in enumerate(zip(u,x)):
        r=(.0335 if lod=='near' else .0375)*prof(q)*(1+(.035*math.sin(q*24)+.02*math.sin(q*41+1) if lod=='near' else 0)); y=np.cos(a)*r*1.10; z=np.sin(a)*r*.98; w=np.array([nz(xx*42,math.cos(t)*1.6,math.sin(t)*1.6) for t in a[:-1]]+[0]); w[-1]=w[0]; g=1+.055*w*(lod=='near'); y,z=y*g,z*g; z=np.where(z<0,z*.62,z*1.18)+.027
        V.append(np.stack([np.full(m+1,xx),y+k_(xx),z],1)); U.append(np.stack([np.full(m+1,xx/.13),a/(2*np.pi)*1.6],1)); up=np.sin(a); s=.55+.45*np.clip(up*.8+.6,0,1); C.append(np.stack([s,s,s],1)*(1-.10*np.clip(w,0,1))[:,None])
    F=[(i*(m+1)+j,i*(m+1)+j+1,(i+1)*(m+1)+j+1,(i+1)*(m+1)+j) for i in range(n-1) for j in range(m)]; b.add(np.concatenate(V),F,np.concatenate(U),np.concatenate(C),0)
    for e,i,o_ in((-.1652,0,1),(.1652,n-1,0)):   # the two ends
        v=np.concatenate([V[i],[[e,float(k_(e)),.024]]]); f=[(j+1,j,m+1) if o_ else (j,j+1,m+1) for j in range(m)]; b.add(v,f,np.concatenate([U[i],[[e/.13,.4]]]),np.concatenate([C[i],[[.55]*3]]),0)
    return b
def star(lod):
    b=Soup(); rng=np.random.default_rng(5); nr=lod=='near'; LN=[.120,.121,.119,.119,.121]; BL,TI=np.array([.03,.13,.66]),np.array([.13,.36,1.05])
    for k in range(5):
        a=k*2*np.pi/5; d=np.array([math.cos(a),math.sin(a),0]); s=np.array([-d[1],d[0],0]); L=LN[k]; q=np.linspace(0,1,7 if nr else 3); bend=[.010,-.013,.008,.012,-.010][k]
        C=np.outer(.004+q*L,d)+np.outer(np.sin(q*2.7)*bend,s)+np.outer(.0135-.0035*q+(.0035*np.sin(q*4+k)*q if nr else 0),[0,0,1]); r=np.interp(q,[0,.15,.5,1],[.0165,.0150,.0128,.0098]); c=mix(BL,TI,q)*rng.uniform(.95,1.05)
        finger(b,C,r,0,7 if nr else 4,c,tile=.048,round_=2 if nr else 1,knob=.03 if nr else 0,rng=rng,uv0=rng.random(2),reps=1)
    b.t=[t*0 for t in b.t]; m=8 if nr else 5; a=np.arange(m)*2*np.pi/m+(0 if nr else .63); rr=np.where(np.arange(m)%2,.0245,.022) if nr else np.full(m,.022)   # the disc fills the middle
    v=np.concatenate([np.stack([np.cos(a)*rr,np.sin(a)*rr,np.full(m,.016)],1),np.stack([np.cos(a)*rr*.6,np.sin(a)*rr*.6,np.full(m,.0262)],1),[[0,0,.0275]]]); f=[(i,(i+1)%m,m+(i+1)%m) for i in range(m)]+[(i,m+(i+1)%m,m+i) for i in range(m)]+[(m+i,m+(i+1)%m,2*m) for i in range(m)]; b.add(v,f,v[:,:2]/.048,BL,0); return b
def build(o):
    for l in('near','mid'):
        for st,fn,m in(('cucumber',cucumber,'atra'),('star',star,'linckia')):
            o.shape(st,l); b=fn(l); V_,F,u,c,t=b.all(); add(f'{st}_{l}',V_,F,m,uv=u,col=c,smooth=180,normals=welded(V_,F)); print(st,l,b.tris())
    for st in o.states: o.fit(st,('near','mid'))
