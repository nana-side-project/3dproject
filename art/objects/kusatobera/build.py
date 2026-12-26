from helpers import *
from leaf import spirals,petal
A_=np.array
def flowers(bag,pos,ax,d,rng,n,full=True):
    """white half-flowers in the axils of the top leaves, the five petals all to one side like a hand"""
    for q in rng.choice(np.nonzero(d[:,2]>.05)[0],n,replace=False):
        for _ in range(3 if full else 1):
            o=pos[q]+ax[q]*.040+d[q]*.012+rng.normal(0,.016,3); F=np.array(frame(o,unit(d[q]+[0,-.3,.3])))[:3,:3]
            if not full: r=F[:,0]*.022; s=F[:,1]*.020; bag.add([o-r,o+s*.7-r*.3,o+s+r*.5,o+r*1.1,o-s*.8+r*.4],[[0,1,2],[0,2,3],[0,3,4]],np.zeros((5,2)),np.full((5,3),.95)); continue
            for k in range(5):
                a=math.radians(-150+k*30)+rng.normal(0,.08); r=F[:,0]*math.cos(a)+F[:,1]*math.sin(a); petal(bag,o,r,F[:,2],.030,.0115,.55+rng.normal(0,.12),A_([.80,.78,.36]),A_([1.,.98,.95]),tip=.45,cup=.35)
def shoots(n,seed,deep=.34,low=.02):
    rng=np.random.default_rng(seed); d=mound(n,rng,low); lum=1+.20*np.array([nz(*(q*2.2+5)) for q in d]); dep=1-deep*rng.random(n)**2; pos=d*[.665,.63,.53]*(lum*dep)[:,None]+[0,0,.06]; ax=unit(d*[1,1,.7]+[0,0,.5]+rng.normal(0,.12,(n,3)))
    return rng,d,lum*(.6+.4*dep),pos,ax,dep
def lump(c,r,sub,seed):
    """a closed mound for far away: every face its own clump of leaves, lighter or darker, turned a little its own way"""
    b=blob('tmp','scae',c,r,sub,seed,rough=.22,flat=-.02); me=b.data; me.calc_loop_triangles(); v=np.array([q.co[:] for q in me.vertices]); f=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(b); rng=np.random.default_rng(seed)
    m=len(f); n=unit((v-c)/r)[f].reshape(-1,3); n=unit(n+np.repeat(rng.normal(0,.45,(m,3)),3,0)); k=rng.choice([.38,.7,1.0,1.3],m,p=[.3,.3,.25,.15]); up=.55+.6*np.clip(unit((v-c)/r)[f].reshape(-1,3)[:,2],0,1)
    uv=np.array([[.04,.2],[.21,.3],[.12,.85]])+0; uv=np.tile(uv,(m,1)); uv[:,0]+=np.repeat(rng.integers(0,3,m)*.25,3); return v[f].reshape(-1,3),np.arange(m*3).reshape(-1,3),uv,(np.repeat(k,3)*up)[:,None]*np.array([[1.,1.,.85]]),n
def build(o):
    # near: every shoot a full rosette on its own stem; between the outer ones, others stand deeper, so that one looks into leaves and not into a hollow
    o.shape('whole','near'); sh=shoots(150,5,.52); rng,d,lum,pos,ax,dep=sh; lb,st,fl=Bag(),Bag(),Bag()
    for q in range(len(pos)): b=V(rng.normal(0,.06),rng.normal(0,.06),-.05); m=pos[q]*[.62,.62,.38]+rng.normal(0,.02,3); v,f,uv,c=tube([b,m,pos[q]],[.014,.010,.006],4,4) if q%3==0 else tube([m,pos[q]],[.008,.006],2,4); st.add(v,f,uv,c*hexv('8f9458')*(.7+.4*rng.random()))
    spirals(lb,sh,.112,14,((6,2),(5,1),(3,1)),dark=(.86,.30)); flowers(fl,pos,ax,d*dep[:,None]**3,rng,14)
    st.out('stems','stem',smooth=180); lb.out('leaves','scae',smooth=180); fl.out('flowers','petal',smooth=180)
    # mid: fewer, larger leaves, still round at the end, about a dark heart
    o.shape('whole','mid'); sh=shoots(92,5,.22,-.04); rng,d,lum,pos,ax,dep=sh; lb,fl=Bag(),Bag(); spirals(lb,sh,.158,6,((3,0),(2,0),(2,0)),width=.60,young=.62,el=(-.10,1.15),dark=(.80,.30),bend=(.3,.7)); H=lump((0,0,.08),(.47,.44,.35),1,3); lb.add(H[0],H[1],H[2],H[3]*.42,H[4]); lb.out('leaves_m','scae',smooth=180); flowers(fl,pos,ax,d,rng,14,False); fl.out('flowers_m','petal',smooth=180)
    # far: the mass itself is leaf, broken at the edge by a few large leaves
    o.shape('whole','far'); rng,d,lum,pos,ax,_=shoots(40,5); lb=Bag(); rosettes(lb,pos*.74,unit(ax*.6+d*[1,1,.8]),d,.25,2,rng,width=.80,detail=(2,),young=.5,old=0,el=(.35,.75),size=(1,-.05),dark=(.7,.4)); lb.add(*lump((0,0,.07),(.63,.60,.45),1,3)); lb.out('leaves_f','scae',smooth=180)
    o.shape('whole','shadow'); rng,d,lum,pos,ax,_=shoots(48,5); lb=Bag(); rosettes(lb,pos*.95,unit(ax+d*3),d,.30,1,rng,width=.8,detail=(2,),el=(.1,.1),size=(1,0)); lb.add(*lump((0,0,.08),(.66,.63,.47),1,3)); lb.out('leaves_s','scae')
    o.fit('whole')
