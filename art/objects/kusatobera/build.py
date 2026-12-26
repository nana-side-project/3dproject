from helpers import *
from leaf import held,spirals,petal
A_=np.array
TINT=(1.42,1.24,.88)
def flowers(bag,pos,ax,d,rng,n,full=True):
    """white half-flowers in the axils of the top leaves, the five petals all to one side like a hand"""
    for q in rng.choice(np.nonzero(d[:,2]>.05)[0],n,replace=False):
        for _ in range(3 if full else 1):
            o=pos[q]+ax[q]*.040+d[q]*.012+rng.normal(0,.016,3); F=np.array(frame(o,unit(d[q]+[0,-.3,.3])))[:3,:3]
            if not full: r=F[:,0]*.022; s=F[:,1]*.020; bag.add([o-r,o+s*.7-r*.3,o+s+r*.5,o+r*1.1,o-s*.8+r*.4],[[0,1,2],[0,2,3],[0,3,4]],np.zeros((5,2)),np.full((5,3),.95)); continue
            for k in range(5):
                a=math.radians(-150+k*30)+rng.normal(0,.08); r=F[:,0]*math.cos(a)+F[:,1]*math.sin(a); petal(bag,o,r,F[:,2],.030,.0115,.55+rng.normal(0,.12),A_([.80,.78,.36]),A_([1.,.98,.95]),tip=.45,cup=.35)
def inside(b,n,L,rng,tris=2,k=.72):
    """the leaves in the shade inside, seen between the outer ones: large, dark, turned every way"""
    d=mound(n,rng,-.02); P=d*[.665*k,.63*k,.53*k]+[0,0,.05]; a=unit(np.cross(d,rng.normal(0,1,(n,3)))); held(b,P-a*L*.5,a,unit(d+rng.normal(0,.35,(n,3))),np.full(n,L)*rng.uniform(.8,1.15,n),np.full(n,L*.62),np.full(n,.5),np.full(n,.3),rng.integers(0,2,n),(rng.uniform(.14,.26,n)[:,None])*[1.,1.,.8],'scae',tris,d,.6)
def shoots(n,seed,deep=.34,low=.02,K=17,flat=.0):
    """shoots over the skin of a mound that is itself made of round heads, each a branch's own, with shade between them: K heads"""
    rng=np.random.default_rng(seed); H=mound(K,np.random.default_rng(77),.08); big=np.random.default_rng(78).uniform(.90,1.08,K); d=mound(n,rng,low); a=d@H.T-.10*(1-big); h=a.argmax(1); a=a.max(1); t=np.clip((1-a)/.16,0,1)
    lum=1+.10*np.array([nz(*(q*2.2+5)) for q in d]); dep=1-deep*rng.random(n)**2; r=big[h]*(1.05-.24*t*t*(1-flat)); pos=d*[.665,.63,.53]*(lum*dep*r)[:,None]+[0,0,.06]; ax=unit(d*[1,1,.7]*.62+H[h]*[1,1,.7]*-.25+[0,0,.42]+rng.normal(0,.12,(n,3)))
    return rng,d,(1.10-.42*t)*(.55+.45*dep)*lum,pos,ax,dep*(1-.10*t)
def lump(c,r,sub,seed):
    """a closed mound for far away: every face its own clump of leaves, lighter or darker, turned a little its own way"""
    b=blob('tmp','scae',c,r,sub,seed,rough=.22,flat=-.02); me=b.data; me.calc_loop_triangles(); v=np.array([q.co[:] for q in me.vertices]); f=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(b); rng=np.random.default_rng(seed)
    m=len(f); n=unit((v-c)/r)[f].reshape(-1,3); n=unit(n+np.repeat(rng.normal(0,.45,(m,3)),3,0)); k=rng.choice([.38,.7,1.0,1.3],m,p=[.3,.3,.25,.15]); up=.55+.6*np.clip(unit((v-c)/r)[f].reshape(-1,3)[:,2],0,1)
    uv=np.array([[.04,.2],[.21,.3],[.12,.85]])+0; uv=np.tile(uv,(m,1)); uv[:,0]+=np.repeat(rng.integers(0,3,m)*.25,3); return v[f].reshape(-1,3),np.arange(m*3).reshape(-1,3),uv,(np.repeat(k,3)*up)[:,None]*np.array([[1.,1.,.85]]),n
def build(o):
    # near: every shoot a full rosette on its own stem; between the outer ones, others stand deeper, so that one looks into leaves and not into a hollow
    o.shape('whole','near'); sh=shoots(500,5,.50); rng,d,lum,pos,ax,dep=sh; lb,st,fl=Bag(),Bag(),Bag()
    for q in range(0,len(pos),2): b=V(rng.normal(0,.06),rng.normal(0,.06),-.05); m=pos[q]*[.62,.62,.38]+rng.normal(0,.02,3); v,f,uv,c=tube([b,m,pos[q]],[.014,.010,.006],4,4) if q%16==0 else tube([m,pos[q]],[.007,.005],2,3); st.add(v,f,uv,c*hexv('8f9458')*(.6+.4*rng.random()))
    inside(lb,150,.15,np.random.default_rng(9)); spirals(lb,sh,.080,11,(8,4,2),width=.50,dark=(.80,.36),tint=TINT,bend=(.5,1.1),cup=(.25,.55)); flowers(fl,pos,ax,d*dep[:,None]**3,rng,14)
    st.out('stems','stem',smooth=180); lb.out('leaves','scae',smooth=180); fl.out('flowers','petal',smooth=180)
    # mid: the same leaves, fewer and larger, two and four triangles each
    o.shape('whole','mid'); sh=shoots(230,5,.24,-.02); rng,d,lum,pos,ax,dep=sh; lb,fl=Bag(),Bag(); spirals(lb,sh,.100,6,(2,2,2),width=.54,young=.70,el=(-.20,1.15),dark=(.74,.36),tint=TINT,bend=(.4,.8),cup=(.3,.5)); inside(lb,90,.21,np.random.default_rng(9)); lb.out('leaves_m','scae',smooth=180); flowers(fl,pos,ax,d,rng,14,False); fl.out('flowers_m','petal',smooth=180)
    # far: every triangle a leaf, over the same heads
    o.shape('whole','far'); sh=shoots(56,5,.16,-.02); lb=Bag(); inside(lb,44,.30,np.random.default_rng(9),1,.80); spirals(lb,sh,.170,3,(1,1,1),width=.70,young=.75,el=(-.1,1.1),dark=(.62,.42),tint=TINT); lb.out('leaves_f','scae',smooth=180)
    o.shape('whole','shadow'); rng,d,lum,pos,ax,_=shoots(48,5); lb=Bag(); rosettes(lb,pos*.95,unit(ax+d*3),d,.30,1,rng,width=.8,detail=(2,),el=(.1,.1),size=(1,0)); lb.add(*lump((0,0,.08),(.66,.63,.47),1,3)); lb.out('leaves_s','scae')
    o.fit('whole')
