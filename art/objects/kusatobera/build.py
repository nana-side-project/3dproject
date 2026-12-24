from helpers import *
def flowers(bag,pos,ax,d,rng,n,full=True):
    """white half-flowers, the five petals all to one side"""
    for q in rng.choice(np.nonzero(d[:,2]>.05)[0],n,replace=False):
        for _ in range(3 if full else 1):
            o=pos[q]+ax[q]*.050+d[q]*.012+rng.normal(0,.018,3); F=np.array(frame(o,unit(d[q]+[0,-.3,.3])))[:3,:3]
            if not full: r=F[:,0]*.030; s=F[:,1]*.026; bag.add([o-r-s,o+r-s*.6,o+s],[[0,1,2]],np.zeros((3,2)),np.full((3,3),.95)); continue
            for k in range(5):
                a=math.radians(-150+k*30)+rng.normal(0,.08); r=F[:,0]*math.cos(a)+F[:,1]*math.sin(a); s=np.cross(F[:,2],r); bag.add([o,o+r*.018-s*.0065,o+r*.018+s*.0065,o+r*.034+F[:,2]*.004],[[0,1,2],[1,3,2]],np.zeros((4,2)),[[.95,.85,.45],[1,1,1],[1,1,1],[1,.97,1]])
def shoots(n,seed):
    rng=np.random.default_rng(seed); d=mound(n,rng); lum=1+.20*np.array([nz(*(q*2.2+5)) for q in d]); dep=1-.34*rng.random(n)**2; pos=d*[.655,.62,.52]*(lum*dep)[:,None]+[0,0,.06]; ax=unit(d*[1,1,.7]+[0,0,.5]+rng.normal(0,.12,(n,3)))
    return rng,d,lum*(.6+.4*dep),pos,ax
def lump(c,r,sub,seed):
    """a closed mound for far away: every face its own clump of leaves, lighter or darker, turned a little its own way"""
    b=blob('tmp','scae',c,r,sub,seed,rough=.22,flat=-.02); me=b.data; me.calc_loop_triangles(); v=np.array([q.co[:] for q in me.vertices]); f=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(b); rng=np.random.default_rng(seed)
    m=len(f); n=unit((v-c)/r)[f].reshape(-1,3); n=unit(n+np.repeat(rng.normal(0,.45,(m,3)),3,0)); k=rng.choice([.38,.7,1.0,1.3],m,p=[.3,.3,.25,.15]); up=.55+.6*np.clip(unit((v-c)/r)[f].reshape(-1,3)[:,2],0,1)
    uv=np.array([[.04,.2],[.21,.3],[.12,.85]])+0; uv=np.tile(uv,(m,1)); uv[:,0]+=np.repeat(rng.integers(0,3,m)*.25,3); return v[f].reshape(-1,3),np.arange(m*3).reshape(-1,3),uv,(np.repeat(k,3)*up)[:,None]*np.array([[1.,1.,.85]]),n
def build(o):
    # near: every shoot a full rosette on its own stem
    o.shape('whole','near'); rng,d,lum,pos,ax=shoots(100,5); lb,st,fl=Bag(),Bag(),Bag()
    for q in range(len(pos)): b=V(rng.normal(0,.06),rng.normal(0,.06),-.05); m=pos[q]*[.62,.62,.38]+rng.normal(0,.02,3); v,f,uv,c=tube([b,m,pos[q]],[.017,.012,.007],3,3) if q%2 else tube([m,pos[q]],[.010,.007],2,3); st.add(v,f,uv,c*hexv('9a8f62')*(.8+.4*rng.random()))
    rosettes(lb,pos,ax,d,.128,12,rng,width=.52,detail=(8,4,2),young=.7,size=(1.05,-.5)); flowers(fl,pos,ax,d,rng,11)
    st.out('stems','stem',smooth=180); lb.out('leaves','scae',smooth=180); fl.out('flowers','petal',smooth=0)
    # mid: fewer, larger leaves round a dark heart
    o.shape('whole','mid'); rng,d,lum,pos,ax=shoots(48,5); lb,fl=Bag(),Bag(); rosettes(lb,pos,ax,d,.205,10,rng,detail=(4,2,2),young=.6); lb.out('leaves_m','scae',smooth=180); flowers(fl,pos,ax,d,rng,18,False); fl.out('flowers_m','petal',smooth=0)
    blob('heart_m','stem',(0,0,.16),(.50,.47,.34),1,col=hexv('2c4a1c'),flat=-.02)
    # far: the mass itself is leaf, broken at the edge by a few large leaves
    o.shape('whole','far'); rng,d,lum,pos,ax=shoots(40,5); lb=Bag(); rosettes(lb,pos*.74,unit(ax*.6+d*[1,1,.8]),d,.25,2,rng,width=.80,detail=(2,),young=.5,old=0,el=(.35,.75),size=(1,-.05),dark=(.7,.4)); lb.add(*lump((0,0,.07),(.63,.60,.45),1,3)); lb.out('leaves_f','scae',smooth=180)
    o.shape('whole','shadow'); rng,d,lum,pos,ax=shoots(48,5); lb=Bag(); rosettes(lb,pos*.95,unit(ax+d*3),d,.30,1,rng,width=.8,detail=(2,),el=(.1,.1),size=(1,0)); lb.add(*lump((0,0,.08),(.66,.63,.47),1,3)); lb.out('leaves_s','scae')
    o.fit('whole')
