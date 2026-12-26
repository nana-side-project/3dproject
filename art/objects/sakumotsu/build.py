# One plant of the field: a low clump of heart-shaped leaves, each on its own stalk from the crown, young and upright in the middle, old and hanging at the rim; ripe, three round lobed orange fruits lie against its foot.
from helpers import *
def stalks(n,seed):
    rng=np.random.default_rng(seed); out=[]
    for i in range(n):
        f=(i+.5)/n; az=i*2.39996+rng.normal(0,.15); el=np.interp(f,[0,.55,1],[.42,.80,1.38])+rng.normal(0,.05); L=np.interp(f,[0,.6,1],[.135,.150,.175])*rng.uniform(.9,1.1); h=V(math.cos(az),math.sin(az),0); t=h*math.cos(el)*L+[0,0,math.sin(el)*L]; out.append((h,t,f,rng.uniform(.88,1.12),rng.random()))
    return out
def plant(n,detail,near,big=1.):
    lb,st=Bag(),Bag(); P=[];D=[];U=[];L=[];W=[];K=[];T=[];so=[]
    for h,t,f,q,ph in stalks(n,11):
        foot=h*.012; mid=foot*.4+t*.55+[0,0,.022]; P.append(t); el=np.interp(f,[0,.6,1],[-.55,-.18,.55]); D.append(h*math.cos(el)+[0,0,math.sin(el)]); U.append([0,0,1.]-h*.35*(1-f)+h*(-.6 if f>.8 else 0)); l=np.interp(f,[0,.45,1],[.112,.120,.070])*q*big; L.append(l); W.append(l*.98); K.append(3 if f<.06 else 2 if f>.80 else 0 if ph<.6 else 1); g=np.interp(f,[0,.5,1],[.62,.92,1.12])*q; T.append([g*.96,g,g*.80]); so.append(unit(h*(1-f)+[0,0,.8]))
        if near: v,F,uv,c=tube([foot,mid,t],[.0050,.0042,.0028],4,4); z=np.repeat(np.linspace(0,.5,4),5); st.add(v,F,uv,c*np.array([.34,.50,.13])*np.interp(np.repeat(np.linspace(0,1,4),5),[0,1],[.65,1.15])[:,None],sw=np.stack([z,np.full(20,ph),0*z,np.full(20,f)],1))
    n=len(P); leaves(lb,P,D,U,L,W,np.full(n,.30),np.full(n,.13),K,T,'hau',so,notch=.02,detail=detail); return lb,st
FRUIT=[(-.95,.155,.043),(1.25,.145,.036),(3.45,.150,.031)]   # azimuth, distance, radius
def fruits(b,seg,ring):
    for k,(a,d,r) in enumerate(FRUIT):
        c=V(math.cos(a)*d,math.sin(a)*d,r*.80); th=np.linspace(0,2*np.pi,seg+1); la=np.linspace(-np.pi/2,np.pi/2,ring); tilt=.35
        q=[];col=[]
        for p in la:
            for t in th:
                lobe=1-.055*(.5+.5*math.cos(t*7))**3*math.cos(p)**.5 if seg>12 else 1; dip=1-.16*max(0,(math.sin(p)-.75)/.25)**2
                q.append([math.cos(p)*math.cos(t)*r*lobe,math.cos(p)*math.sin(t)*r*lobe,math.sin(p)*r*.88*dip]); w=.5+.5*math.sin(p); g=max(0,(math.sin(p)-.82)/.18); o=np.array([.86,.24,.025])*(.62+.42*w)*(1 if lobe>.97 else .82); col.append(o*(1-g*.55)+np.array([.30,.32,.05])*g*.55)
        q=np.array(q); h=V(math.cos(a),math.sin(a),0); y=np.cross([0,0,1.],h); u=q@np.array([h,y,[0,0,1.]]); u=u-np.outer(q@h*0+q[:,2],h)*math.sin(tilt)*-.0; i,j=np.meshgrid(np.arange(ring-1),np.arange(seg),indexing='ij'); A=(i*(seg+1)+j).ravel(); F=np.stack([A,A+1,A+seg+2,A+seg+1],1)
        b.add(u+c,F,np.zeros((len(u),2)),np.array(col))
        if seg>12: v,F,uv,cc=tube([c+[0,0,r*.72],c+[0,0,r*1.05]-h*.012,c*[.35,.35,1]+[0,0,r*.9]],[.0055,.004,.003],4,5); b.add(v,F,uv,cc*np.array([.28,.36,.10]))
def build(o):
    for s in('green','ripe'):
        ripe=s=='ripe'
        o.shape(s,'near'); lb,st=plant(17,8,True); lb.out('leaves','hau',smooth=180)
        if ripe: fruits(st,21,9)
        st.out('stems','stem',smooth=180)
        o.shape(s,'mid'); lb,st=plant(17,4,False,1.04); lb.out('leaves_m','hau',smooth=180)
        if ripe: fruits(st,8,5); st.out('fruit_m','stem',smooth=180)
        o.shape(s,'far'); lb,st=plant(12,2,False,1.18); lb.out('leaves_f','hau',smooth=180)
        if ripe: fruits(st,5,3); st.out('fruit_f','stem',smooth=180)
        o.shape(s,'shadow'); lb,st=plant(17,2,False,1.); lb.out('leaves_s','hau')
        o.fit(s)
