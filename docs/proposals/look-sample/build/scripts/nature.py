from lib import *
def materials():
    mat('bark','ffffff',d=PH+'japanese_camphor_bark_diff.jpg',n=PH+'japanese_camphor_bark_nor_gl.jpg',rough=.86,nstr=1.0,tint=(.86,.86,.85),spec=.3)
    mat('calo',d=T+'calo_d.png',n=T+'calo_n.png',rough=.40,nstr=.45,trans=.26,spec=.28)
    mat('scae',d=T+'scae_d.png',n=T+'scae_n.png',rough=.36,nstr=.5,trans=.30); mat('vine',d=T+'vine_d.png',n=T+'vine_n.png',rough=.40,nstr=.5,trans=.28)
    mat('stem','ffffff',rough=.6); mat('grass','ffffff',rough=.5,trans=.30); mat('petal','ffffff',rough=.6,trans=.35)
    mat('sand',d=T+'sand_d.png',n=T+'sand_n.png',rough=.93,nstr=.95,spec=.25); mat('rock','ffffff',tint=(1.25,1.2,1.12),d=T+'rock_d.png',n=T+'rock_n.png',rough=.88,nstr=.8,spec=.3)
    mat('wood',d=T+'wood_d.png',n=T+'wood_n.png',rough=.62,nstr=.8,spec=.35); mat('end',d=T+'end_d.png',n=T+'end_n.png',rough=.7,nstr=.7,spec=.3)
    mat('drift',d=T+'drift_d.png',n=T+'drift_n.png',rough=.85,nstr=.9,spec=.25); mat('husk',d=T+'husk_d.png',n=T+'husk_n.png',rough=.75,nstr=.9)
    mat('coral','ffffff',rough=.85); mat('water','ffffff',n=T+'water_n.png',rough=.09,nstr=.30,alpha_vcol=True,spec=.20); mat('foam','ffffff',rough=.8,alpha_vcol=True)
nz=lambda x,y,z=0.:mn.noise(Vector((x,y,z)))
WATER=-.30
BUMPS=[]   # (x,y,r,h): sand heaped round what stands in it
PRINTS=[]  # (x,y,yaw,length,width,depth)
def ground(x,y):
    h=.045*nz(x*.45+3,y*.45)+.018*nz(x*1.3,y*1.3+5)
    flat=1-math.exp(-((x-.1)**2+(y+.05)**2)/1.1); h*=flat
    shore=3.1+.35*math.sin(x*.5+.6)+.25*nz(x*.35,9.)
    d=y-shore; h-= .36*(1/(1+math.exp(-d*1.9))) + max(0,d-1.2)*.10
    left=max(0,-x-2.0); h+=.10*(1-math.exp(-left*.8))*(1/(1+math.exp((y-shore+1.0)*2)))
    for bx,by,r,k in BUMPS:
        q=math.hypot(x-bx,y-by)/r
        if q<2.4: h+=k*math.exp(-((q-.95)/.42)**2)
    for px,py,a,L,W,k in PRINTS:
        dx,dy=x-px,y-py; u=dx*math.sin(a)-dy*math.cos(a); v=dx*math.cos(a)+dy*math.sin(a); q=math.hypot(u/L,v/W)
        if q<2: h+=-k*(1/(1+math.exp((q-1)*12)))+k*.45*math.exp(-((q-1.22)/.2)**2)
    return h
def terrain():
    def axis(a,b,fine0,fine1,s,g=1.12):
        P=list(np.arange(fine0,fine1+1e-6,s)); st=s
        while P[-1]<b: st*=g; P.append(P[-1]+st)
        st=s
        while P[0]>a: st*=g; P.insert(0,P[0]-st)
        return np.array(P)
    X=axis(-14,14,-1.5,2.3,.0245); Y=axis(-3.4,9,-1.35,.75,.0245,1.13)
    nx,ny=len(X),len(Y); vs=[];col=[]
    for y in Y:
        for x in X:
            z=ground(x,y); rip=.0075*math.sin((y*30+x*7)+3.2*nz(x*1.6,y*1.6,2.))*max(0,nz(x*.8,y*.8,7.)+.25); z+=rip+.006*nz(x*7,y*7)+.003*nz(x*17,y*17)
            vs.append((x,y,z)); wet=1/(1+math.exp((z-(WATER+.075))*55)); damp=1-.42*wet; w=1+.05*nz(x*1.1,y*1.1,4.)
            fl=max(0,min(1,(-x-1.1+.5*nz(x*2,y*2,3.))*.6))*.22   # litter-stained near the forest
            pr=1-.30*min(1,sum(math.exp(-((x-px)/.07)**2-((y-py)/.05)**2) for px,py,*_ in PRINTS)); w*=pr*(1-.18*max(0,min(1,nz(x*8,y*8,11.)*2)))
            col.append((damp*w*(1-fl*.6),damp*w*(1-fl*.8)*(.985),damp*w*(1-fl)*(.96+.03*wet)))
    vs=np.array(vs); i,j=np.meshgrid(np.arange(ny-1),np.arange(nx-1),indexing='ij'); a=(i*nx+j).ravel(); f=np.stack([a,a+1,a+nx+1,a+nx],1)
    return add('Sand',vs,f,'sand',uv=vs[:,:2]/1.2,col=col,smooth=180)
def lagoon():
    X=np.linspace(-1,1,70); X=np.sign(X)*np.abs(X)**1.6*260; Y=3.0+np.linspace(0,1,150)**3.2*520; vs=[];c=[]
    shallow,turq,deep,far=map(np.array,(lin('b8ece0'),lin('28c9c0'),lin('1093b4'),lin('07688f')))
    for y in Y:
        for x in X:
            d=WATER-ground(x,y) if y<9 else .6; w=y
            k=[4,8,20,46,90]; t=np.array([np.interp(w,k,np.array([shallow,turq,turq*.9+deep*.1,deep,far])[:,q]) for q in range(3)])
            pch=nz(x*.05+2,w*.12,1.)+.5*nz(x*.16,w*.3,6.); t=t*(1-.42*max(0,min(1,(pch-.12)*3))*min(1,max(0,(w-8)/6)))   # coral heads darken the shallows
            vs.append((x,y,WATER)); c.append((*t,min(1,max(0,(d+.01)/.22))**.6*.94))
    vs=np.array(vs); nx=len(X); i,j=np.meshgrid(np.arange(len(Y)-1),np.arange(nx-1),indexing='ij'); a=(i*nx+j).ravel(); f=np.stack([a,a+1,a+nx+1,a+nx],1)
    add('Lagoon',vs,f,'water',uv=vs[:,:2]/2.6,col=c,smooth=180)
    # foam: two thin lace lines that follow the shore
    xs=np.linspace(-9,9,260); 
    for k,(lev,wd,al) in enumerate(((WATER+.004,.10,.95),(WATER-.045,.07,.6))):
        b=[];cc=[]
        for x in xs:
            lo,hi=2.,9.
            for _ in range(24): m=(lo+hi)/2; lo,hi=(m,hi) if ground(x,m)>lev else (lo,m)
            w=wd*(1+.9*nz(x*2.2,k*3.)+.5*nz(x*7,k)); 
            for q,aa in((-1,0),(-.45,1),(.2,.8),(1.6,0)): b.append((x,lo+q*w,WATER+.006+.003*k)); cc.append((1,1,1,al*aa*min(1,max(.15,.7+1.2*nz(x*5,q*2,k)))))
        n=len(xs); i,j=np.meshgrid(np.arange(n-1),np.arange(3),indexing='ij'); a=(i*4+j).ravel(); add(f'Foam{k}',b,np.stack([a,a+4,a+5,a+1],1),'foam',col=cc,smooth=180)
    # low islands on the horizon
    for x0,y0,w,h,sd in((46,240,58,6.2,1),(-70,300,80,5.0,5)):
        P=[];cc=[]; n=90
        for i in range(n+1):
            u=i/n*2-1; e=max(0,1-u*u)**.55; z=max(.3,h*e*(.62+.30*nz(u*3,sd)+.20*nz(u*14,sd)+.10*nz(u*40,sd))); q=.9+.25*nz(u*22,sd)
            P+=[(x0+u*w,y0,WATER),(x0+u*w,y0,WATER+.45*e),(x0+u*w,y0,WATER+.45*e),(x0+u*w,y0,WATER+z)]
            cc+=[lin('dcd6c2')]*2+[tuple(np.array(lin('4f8f8c'))*q),tuple(np.array(lin('679f9a'))*q)]
        f=[]
        for i in range(n): a=i*4; f+=[(a,a+4,a+5,a+1),(a+2,a+6,a+7,a+3)]
        # flat colour per band
        add(f'Islet{sd}',P,np.array(f),'stem',col=cc,smooth=180)
def bark_disp(A,F,fade=None):
    """old Calophyllum bark: long plates parted by narrow, forking fissures; grey plates, dark warm cracks"""
    def f(th,s,R,p):
        c,q=math.cos(th),math.sin(th); w=.35*nz(p[0]*3,p[1]*3,p[2]*2.2); u=F
        n=mn.noise(Vector((c*u+w,q*u+w,s*1.55)))+.42*mn.noise(Vector((c*u*2.0,q*u*2.0+7,s*3.4)))
        g=abs(n); v=min(1,g/.20); v=v*v*(3-2*v); amp=A*min(1,R/.2)*(1 if fade is None else 1-.62*max(0,min(1,(p[2]-fade[0])/(fade[1]-fade[0]))))
        w2=.16*nz(p[0]*7+3,p[1]*7,p[2]*5); m=mn.noise(Vector((c*u*2.7+w2+9,q*u*2.7+w2,s*4.4+w2*2)))+.35*mn.noise(Vector((c*u*5.5,q*u*5.5+3,s*8.5))); k=min(1,abs(m)/.17); k=k*k*(3-2*k)
        li=max(0,min(1,(nz(p[0]*5,p[1]*5,p[2]*3.2)-.10)*4))
        sh=(.26+.74*v)*(.40+.66*k)*(1+.22*li)*(1+.16*nz(p[0]*11,p[1]*11,p[2]*3)); top=0 if fade is None else max(0,min(1,(p[2]-fade[0])/(fade[1]-fade[0]))); return (v-.72)*amp*.86+(k-.8)*amp*.40-.026*top*top*(3-2*top),sh
    return f
def tree(seed=3,scale=1.,at=(0,0,0),spec=None,leafs=5200,name='Tree',seg=84,rings=74):
    rng=np.random.default_rng(seed); S=spec; caps=[]; limbs=S['limbs']
    for gi,(P,r) in enumerate(limbs+S['roots']):
        C=catmull(P,max(8,len(P)*4)); rr=np.interp(np.linspace(0,len(P)-1,len(C)),np.arange(len(P)),r); caps+=[(C[i],C[i+1],rr[i],rr[i+1],gi) for i in range(len(C)-1)]
    bark=Bag(); b_uv=(.62,.62)
    for i,(P,r) in enumerate(limbs):
        big=i==0; n=rings if big else 22; sg=seg if big else (min(seg,26) if r[0]>.11 else min(seg,14))
        v,f,uv,c=tube(P,r,n,sg,caps,.055 if big else .04,bark_disp(.046 if big else .026,4.4 if big else 2.4,(.34,.70) if big else None),shrink=1 if big else .985,uvs=b_uv,dive=.14 if big else .06,dive0=0 if big else .16); bark.add(v,f,uv,c)
    for P,r in S['roots']: v,f,uv,c=tube(P,r,15,18,caps,.05,bark_disp(.024,2.2),shrink=.985,uvs=b_uv); bark.add(v,f,uv,c)
    # pads of foliage; each fed by a branch from the nearest limb end
    lb=Bag(); ends=[(np.asarray(P[-1],float),np.asarray(P[-1],float)-np.asarray(P[-2],float),r[-1]) for P,r in limbs]
    per=leafs/sum(p[3] for p in S['pads']); base=S.get('dark',1.)
    for c0,rad,feed,wt in S['pads']:
        c0=np.array(c0,float); rad=np.array(rad,float); e,dr,r0=ends[feed]; mid=(e+c0)/2+unit(dr)*.10; root=c0-[0,0,rad[2]*.45]
        if np.linalg.norm(root-e)>.05: v,f,uv,c=tube([e-unit(dr)*.16,e,mid,root],[r0*.8,r0*.86,r0*.66,r0*.42],9,9,uvs=b_uv); bark.add(v,f,uv,c*.75)
        nr=int(per*wt/9); k=0
        # rosettes spread over the pad by a golden spiral, denser on top, few underneath
        g=np.arange(nr)+.5; zc=1-1.62*g/nr; ph=g*2.39996+rng.random()*6; hr=np.sqrt(np.maximum(0,1-zc**2))
        dirs=np.stack([np.cos(ph)*hr,np.sin(ph)*hr,zc],1)+rng.normal(0,.10,(nr,3)); dirs=unit(dirs); dep=1-.42*rng.random(nr)**2.2
        bumps=1+.16*np.sin(dirs[:,0]*5+c0[0]*7)*np.sin(dirs[:,1]*5+c0[1]*5)
        pos=c0+dirs*rad*(dep*bumps)[:,None]
        if 'clear' in S:
            keep=np.ones(nr,bool)
            for o,rd in S['clear']: t=(pos-o)@S['sun']; dd=np.linalg.norm(pos-o-t[:,None]*S['sun'],axis=1); keep&=~((dd<rd)&(rng.random(nr)<.93))
            pos,dirs,dep=pos[keep],dirs[keep],dep[keep]; nr=len(pos)
            if nr==0: continue
        for q in range(0,nr,3):
            o=root+(pos[q]-root)*.25; v,f,uv,c=tube([root,o+[0,0,.03],pos[q]],[r0*.13,r0*.085,.0035],4,4,uvs=b_uv); bark.add(v,f,uv,c*.36)
        axis=unit(dirs*[1,1,.8]+[0,0,.55]+rng.normal(0,.18,(nr,3)))
        n=9; t1=unit(np.cross(axis,rng.normal(0,1,(nr,3)))); t2=np.cross(axis,t1); P=[];D=[];U=[];L=[];W=[];B=[];K=[];C=[];So=[]
        for j in range(n):
            pr=j//2; a=j%2*math.pi+pr*math.pi/2+rng.normal(0,.22,nr); el=[-.10,.18,.50,.85,1.35][pr]+rng.normal(0,.14,nr); s=[1.,.98,.86,.66,.42][pr]*rng.uniform(.85,1.12,nr)
            side=t1*np.cos(a)[:,None]+t2*np.sin(a)[:,None]; d=side*np.cos(el)[:,None]+axis*np.sin(el)[:,None]; d[:,2]-=.12
            P.append(pos+axis*(.012*pr)+side*.012); D.append(d); U.append(axis*np.cos(el)[:,None]-side*np.sin(el)[:,None]); L.append(S['leaf']*s); W.append(S['leaf']*.52*s*rng.uniform(.9,1.1,nr)); B.append(rng.uniform(.05,.24,nr)); 
            col=np.where(rng.random(nr)<.5,0,1); col=np.where((pr>=3)|((pr==2)&(rng.random(nr)<.3)),2,col); col=np.where((pr==0)&(rng.random(nr)<.035),3,col); K.append(col)
            q=(.80+.22*np.clip(dirs[:,2]*.5+.5,0,1))*(.62+.38*dep)*rng.uniform(.88,1.1,nr)*base; C.append(np.stack([q*rng.uniform(.94,1.08,nr),q,q*.95],1)); So.append(dirs*[1,1,1.1])
        leaves(lb,*map(np.concatenate,(P,D,U,L,W,B)),np.concatenate([rng.uniform(.04,.10,nr) for _ in range(n)]),np.concatenate(K),np.concatenate(C),'calo',np.concatenate(So))
    M=Matrix.Translation(at)@Matrix.Scale(scale,4)
    a=bark.out(name+'_wood','bark',M=M,smooth=180); b=lb.out(name+'_leaves','calo',M=M,smooth=180); return a,b
def scaevola(at,R=.55,nros=88,seed=5,name='Scaevola',leaf=.125,scale=1,rot=0):
    rng=np.random.default_rng(seed); lb=Bag(); st=Bag(); fl=Bag(); g=np.arange(nros)+.5; zc=1-.98*g/nros; ph=g*2.39996; hr=np.sqrt(1-zc**2); d=unit(np.stack([np.cos(ph)*hr,np.sin(ph)*hr,zc],1)+rng.normal(0,.09,(nros,3)))
    lum=1+.20*np.array([nz(*(q*2.2+seed)) for q in d]); dep=1-.36*rng.random(nros)**2; pos=d*[R,R*.92,R*.86]*(lum*dep)[:,None]+[0,0,.05]
    for q in range(nros):
        b=V(rng.normal(0,.05),rng.normal(0,.05),-.03); m=pos[q]*[.62,.62,.38]+rng.normal(0,.02,3)
        v,f,uv,c=tube([b,m,pos[q]],[.016,.011,.008],5,5); st.add(v,f,uv,c*np.array(lin('9a8f62'))*(.8+.4*rng.random()))
    ax=unit(d*[1,1,.7]+[0,0,.5]+rng.normal(0,.12,(nros,3))); t1=unit(np.cross(ax,rng.normal(0,1,(nros,3)))); t2=np.cross(ax,t1); n=15; A=[[] for _ in range(9)]
    for j in range(n):
        f=j/(n-1); a=j*2.39996+rng.normal(0,.12,nros); el=-.25+1.55*f**1.3+rng.normal(0,.10,nros); s=(1.02-.55*f**2)*rng.uniform(.88,1.1,nros)*(.8+.2*lum); side=t1*np.cos(a)[:,None]+t2*np.sin(a)[:,None]
        dd=side*np.cos(el)[:,None]+ax*np.sin(el)[:,None]; q=(.70+.32*np.clip(d[:,2],0,1))*(.6+.4*dep)*rng.uniform(.9,1.1,nros)
        col=np.where(rng.random(nros)<.6,0,1); col=np.where(f>.68,2,col); col=np.where((f<.12)&(rng.random(nros)<.10),3,col)
        for l,x in zip(A,(pos+ax*(.018*f)+side*.006,dd,ax*np.cos(el)[:,None]-side*np.sin(el)[:,None],leaf*s,leaf*.50*s,rng.uniform(.10,.26,nros)*(1-.5*f),rng.uniform(.05,.10,nros),col,np.stack([q,q,q*.92],1))): l.append(x)
    A=[np.concatenate(x) for x in A]; leaves(lb,*A,shape='scae',soft=np.tile(d,(n,1)))
    # white half-flowers, all five petals to one side
    for q in rng.choice(nros,34,replace=False):
        if d[q][2]<.05: continue
        for _ in range(2):
            o=pos[q]+ax[q]*.05+rng.normal(0,.02,3)+d[q]*.02; F=np.array(frame(o,unit(d[q]+[0,-.5,.3])))[:3,:3]
            for k in range(5):
                a=math.radians(-150+k*30); r=F[:,0]*math.cos(a)+F[:,1]*math.sin(a); s_=np.cross(F[:,2],r); vv=np.array([o,o+r*.020-s_*.0065,o+r*.020+s_*.0065,o+r*.036+F[:,2]*.004]); fl.add(vv,np.array([[0,1,2],[1,3,2]]),np.zeros((4,2)),np.array([[.95,.85,.45],[1,1,1],[1,1,1],[1,.97,1]]))
    M=Matrix.Translation(at)@Matrix.Rotation(rot,4,'Z')@Matrix.Scale(scale,4)
    return st.out(name+'_stems','stem',M=M,smooth=180,group=name),lb.out(name+'_leaves','scae',M=M,smooth=180,group=name),fl.out(name+'_flowers','petal',M=M,smooth=0,group=name)
def vine(paths,seed=2,name='Vine'):
    rng=np.random.default_rng(seed); st=Bag(); lb=Bag(); fl=Bag()
    for P in paths:
        C=catmull([(x,y,0) for x,y in P],70); 
        for q in C: q[2]=ground(q[0],q[1])+.008+.010*abs(nz(q[0]*6,q[1]*6))
        v,f,uv,c=tube(C[::3],[.0062]*len(C[::3]),40,6); st.add(v,f,uv,c*np.array(lin('8a5a3c')))
        T_=unit(np.gradient(C,axis=0)); 
        for i in range(2,69,2):
            sd=1 if i%4 else -1; side=np.cross([0,0,1.],T_[i])*sd; h=rng.uniform(.045,.095); b=C[i]; tip=b+side*rng.uniform(.03,.07)+T_[i]*rng.normal(0,.02)+[0,0,h]
            v,f,uv,c=tube([b,b+(tip-b)*[.3,.3,.65],tip],[.0034,.003,.0024],4,4); st.add(v,f,uv,c*np.array(lin('9fae5a')))
            d=side*.8+T_[i]*rng.normal(0,.45)+[0,0,rng.uniform(-.1,.45)]; s=rng.uniform(.070,.102)*(1 if i<58 else .6); q=rng.uniform(.85,1.12)
            leaves(lb,tip[None],d[None],V(rng.normal(0,.2),rng.normal(-.25,.2),1)[None],V(s),V(s*.98),V(rng.uniform(.0,.16)),V(rng.uniform(.06,.16)),V(rng.choice([0,0,1,1,2]) if i<58 else 2),np.array([[q,q,q*.95]]),'vine',None,notch=.13)
        for i in (rng.choice(np.arange(10,60),2,replace=False)):
            b=C[i]; tip=b+[rng.normal(0,.02),-.02,.085]; v,f,uv,c=tube([b,tip],[.003,.003],3,4); st.add(v,f,uv,c*np.array(lin('9fae5a')))
            F=np.array(frame(tip,V(rng.normal(0,.3),-.75,.65))); n=20; rs=[]; cc=[]
            for r,z,co in((.004,0,'e9c6e6'),(.007,.018,'c25fae'),(.013,.032,'c65cb4'),(.027,.041,'dd7fcb'),(.036,.040,'e79ad8')):
                t=np.linspace(0,2*np.pi,n+1); w=1+(.07*np.cos(5*t) if r>.02 else 0); p=np.stack([r*w*np.cos(t),r*w*np.sin(t),np.full(n+1,z)],1)@F[:3,:3].T+F[:3,3]; rs.append(p); cc.append(np.repeat(np.array(lin(co))[None],n+1,0))
            i_,j_=np.meshgrid(np.arange(4),np.arange(n),indexing='ij'); a=(i_*(n+1)+j_).ravel(); fl.add(np.concatenate(rs),np.stack([a,a+1,a+n+2,a+n+1],1),np.zeros((5*(n+1),2)),np.concatenate(cc))
    st.out(name+'_stems','stem',smooth=180,group=name); lb.out(name+'_leaves','vine',smooth=180,group=name); fl.out(name+'_flowers','petal',smooth=180,group=name)
def grass(spots,seed=4,name='Grass'):
    rng=np.random.default_rng(seed); g=Bag()
    for x,y,n,H in spots:
        for _ in range(n):
            a=rng.uniform(0,6.28); r=rng.random()**.7*.07*H/.3; o=V(x+r*math.cos(a),y+r*math.sin(a)); o=np.append(o,ground(*o)-.01); ln=H*rng.uniform(.55,1.1); out=V(math.cos(a),math.sin(a),0)*rng.uniform(.15,.65)
            t=np.linspace(0,1,5); C=o+np.outer(t,[0,0,ln])*(1-.25*t[:,None]**2)+np.outer(t**2.1,out*ln); s=V(-math.sin(a),math.cos(a),0); w=.0062*(1-t**1.8)+.0004; vs=np.concatenate([C-s*w[:,None],C+s*w[:,None]]); i=np.arange(4); f=np.stack([i,i+5,i+6,i+1],1)
            c0,c1=np.array(lin('6d8f3a')),np.array(lin(rng.choice(['a9bf5c','c3bd74','8fb24e']))); c=c0+(c1-c0)*t[:,None]; c=c*rng.uniform(.8,1.1); g.add(vs,f,np.zeros((10,2)),np.concatenate([c,c]))
    g.out(name,'grass',smooth=180)
def rock(at,s,seed,rot=0,sink=.3,sub=4,name='Rock'):
    import bmesh; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); vs=np.array([v.co[:] for v in bm.verts]); fs=[tuple(v.index for v in f.verts) for f in bm.faces]; bm.free()
    rng=np.random.default_rng(seed); pl=unit(rng.normal(0,1,(13,3))); of=rng.uniform(.70,.92,13); out=[];cc=[]
    for v in vs:
        q=of/np.maximum(pl@v,1e-3); q=q[(pl@v)>.05]; r=-.06*math.log(sum(math.exp(-(a-q.min())/.06) for a in q))+q.min(); r=min(r,1.05)   # softened facets
        n=.055*nz(*(v*2.1+seed))+.03*nz(*(v*5+seed)); c=mn.cell(Vector(v*5)); pit=mn.voronoi(Vector(v*4.2+Vector((seed,)*3).to_tuple()) if False else Vector((v*4.2+seed).tolist()))[0][0]; p=max(0,.24-pit)*.30
        out.append(v*(r+n-p)); k=1-min(1,p*9); cc.append((.72+.28*k,)*3)
    out=np.array(out)*np.array(s); z=out[:,2]; cc=np.array(cc)*(1+.10*np.clip(z/s[2],-1,1))[:,None]; M=Matrix.Translation((at[0],at[1],ground(*at)+s[2]*(1-sink*2)*.5))@Matrix.Rotation(rot,4,'Z')
    return add(name,out,fs,'rock',uv=boxuv(out,fs,1.9),col=cc,M=M,smooth=60)
def coconut(at,seed=1,rot=(0,0,0),r=.105):
    seg,n=40,22; vs=[];uv=[];cc=[]
    for i in range(n):
        t=.02+.96*i/(n-1); ph=t*math.pi; z=-math.cos(ph)*1.22; rr=math.sin(ph)**.86*(1+.10*math.cos(ph))
        for j in range(seg+1): a=j/seg*2*math.pi; k=1+.115*math.cos(3*a)*math.sin(ph)**1.3+.02*nz(math.cos(a)*2,math.sin(a)*2,t*4+seed); vs.append((rr*k*math.cos(a)*r,rr*k*math.sin(a)*r,z*r)); uv.append((j/seg*2,t)); d=.55+.45*min(1,(1-t)*9); d*=1+.25*nz(math.cos(a),t*3,math.sin(a)+seed); g_=max(0,t-.45)/.55; cc.append((d*(1+.75*g_),d*(1+.95*g_),d*(1+.70*g_)))
    i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); a=(i*(seg+1)+j).ravel(); f=np.stack([a,a+1,a+seg+2,a+seg+1],1)
    M=Matrix.Translation((at[0],at[1],ground(*at)+r*.80))@Matrix.Rotation(rot[2],4,'Z')@Matrix.Rotation(rot[0],4,'X'); add('Coconut',vs,f,'husk',uv=uv,col=cc,M=M,smooth=180)
    v,f_,c=lathe([(.040,1.10*r),(.047,1.18*r),(.041,1.25*r),(.022,1.27*r,.6),(.011,1.28*r,.8),(.010,1.44*r),(.003,1.45*r,.6)],18); add('Coconut_cap',v,f_,'husk',uv=boxuv(v,f_,6),col=c*[1.9,1.75,1.4],M=M)
def driftwood(limbs,at,rot=0,name='Driftwood'):
    caps=[]; b=Bag()
    for gi,(P,r) in enumerate(limbs): C=catmull(P,len(P)*4); rr=np.interp(np.linspace(0,len(P)-1,len(C)),np.arange(len(P)),r); caps+=[(C[i],C[i+1],rr[i],rr[i+1],gi) for i in range(len(C)-1)]
    def dsp(th,s,R,p): n=nz(math.cos(th)*2.6,math.sin(th)*2.6,s*1.5)+.4*nz(math.cos(th)*6,math.sin(th)*6,s*3); g=min(1,abs(n)/.15); return (g-.8)*.017*min(1,R/.05),.34+.70*g
    for i,(P,r) in enumerate(limbs): v,f,uv,c=tube(P,r,54 if i==0 else 22,28 if i==0 else 16,caps,.02,dsp,shrink=1 if i==0 else .985,uvs=(.5,.9)); b.add(v,f,uv[:,::-1],c)
    M=Matrix.Translation((at[0],at[1],at[2]))@Matrix.Rotation(rot,4,'Z'); b.out(name,'drift',M=M,smooth=180)
def bits(seed=9):
    """coral rubble, shell pieces and fallen leaves"""
    import bmesh; rng=np.random.default_rng(seed); b=Bag(); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); iv=np.array([v.co[:] for v in bm.verts]); jf=np.array([[v.index for v in f.verts] for f in bm.faces]); bm.free()
    for i in range(420):
        x,y=(rng.uniform(-2.2,2.6),rng.uniform(-2.1,2.8)); 
        if rng.random()<.5: x,y=rng.normal(1.35,.45),rng.normal(-.9,.5)
        s=rng.gamma(2.2,.0050)+.0045; e=rng.uniform(.5,1.4,3)*s; e[2]*=.6
        if rng.random()<.22: e=V(s*2.6,s*.6,s*.6)
        a=rng.uniform(0,6.28); v=iv*e*(1+rng.normal(0,.10,(len(iv),1))); v=v@np.array([[math.cos(a),math.sin(a),0],[-math.sin(a),math.cos(a),0],[0,0,1]]); c=np.array(lin(rng.choice(['fbf6ea','f4e4d2','eec9b4','e6dccb','cfc4b0','f6d9cc']))); b.add(v+[x,y,ground(x,y)+e[2]*.35],jf,np.zeros((len(iv),2)),np.repeat(c[None],len(iv),0))
    b.out('Rubble','coral',smooth=60); l=Bag(); n=46; P=[];
    x=np.concatenate([rng.normal(-1.2,.55,n-12),rng.uniform(-.6,1.6,12)]); y=np.concatenate([rng.normal(-.35,.55,n-12),rng.uniform(-1.5,.6,12)]); P=np.stack([x,y,[ground(a,b_)+.010 for a,b_ in zip(x,y)]],1)
    a=rng.uniform(0,6.28,n); leaves(l,P,np.stack([np.cos(a),np.sin(a),rng.uniform(0,.12,n)],1),np.stack([rng.normal(0,.22,n),rng.normal(0,.22,n),np.ones(n)],1),rng.uniform(.10,.15,n),rng.uniform(.05,.075,n),rng.uniform(-.12,.15,n),rng.uniform(.04,.16,n),np.where(rng.random(n)<.8,3,1),np.stack([rng.uniform(.6,1.05,n)]*3,1)*[1,.92,.85],'calo'); l.out('Litter','calo',smooth=180)
def bench(cx,cy,rot,top):
    # stump: bark tube with flared foot, cut face with rings
    b=Bag(); g=ground(cx,cy); H=top-.062-g; P=[(0,0,-.06),(0,0,H*.4),(.004,0,H-.012),(.004,0,H)]; caps=[(V(0,0,-.1),V(0,0,H+.3),.185,.165)]
    for a in np.linspace(0,6.28,6)[:-1]+.5: caps.append((V(0,0,.10),V(math.cos(a)*.24,math.sin(a)*.24,-.06),.07,.05))
    v,f,uv,c=tube(P,[.2,.18,.170,.162],30,64,caps,.04,bark_disp(.020,2.6),uvs=(.55,.55)); b.add(v,f,uv,c); M=Matrix.Translation((cx,cy,g)); b.out('Stump','bark',M=M,smooth=180)
    seg=64; ring=v.reshape(30,seg+1,3)[-1][:seg]; cen=ring.mean(0); add('Stump_top',np.vstack([ring,cen]),np.array([[i,(i+1)%seg,seg] for i in range(seg)]),'end',uv=np.vstack([(ring-cen)[:,:2]/.36+.5,[.5,.5]]),M=M,smooth=60)
    # the plank: live edges, softened corners, one split end
    L,W,h=1.12,.30,.062; nx=46; Mp=Matrix.Translation((cx,cy,top-h/2))@Matrix.Rotation(rot,4,'Z'); rs=[]
    for i in range(nx):
        x=-L/2+L*i/(nx-1); ww=W*(1+.045*nz(x*3,1.)+.03*nz(x*9,4.)); q=rrect(ww,h,.013,3); e=min(i,nx-1-i); sc=[.955,.988,1][min(e,2)]; xx=x+(0 if e else (0)); q=q*[1-(1-sc)*.35,sc] ; q[:,0]+=.012*nz(x*2.3,8.); 
        q[:,1]+=np.where(q[:,1]>0,.0022*np.array([nz(x*5,a*14,3.) for a in q[:,0]]),0); rs.append(np.column_stack([np.full(len(q),xx),q[:,0],q[:,1]]))
    v,f=loft(rs,False,False); n=len(rs[0]); add('Plank',v,f,'wood',uv=boxuv(v,f,1.)*[.62,1.35],M=Mp,smooth=50,group='Bench')
    for k in(0,nx-1): r=rs[k]; add('Plank_end',r,[tuple(range(n)) if k else tuple(range(n-1,-1,-1))],'end',uv=np.column_stack([r[:,1]*1.6+.5,r[:,2]*1.6+.78]),M=Mp,smooth=30,group='Bench')
    return Mp
def boxpiece(name,w,d,h,M,m='wood',r=.004,s=1.3,sh=1.,group='Props'): v,f=rbox(w,d,h,r,r*1.3,2,3); u=boxuv(v,f,1.); u=u*[s,s*1.7]; add(name,v,f,m,uv=u+[.37*w*10,.61*h*13],col=np.full((len(v),3),sh),M=M,smooth=40,group=group)

def shavings(spots,seed=6):
    rng=np.random.default_rng(seed); b=Bag()
    for x,y,z in spots:
        n=22; t=np.linspace(0,rng.uniform(1.2,2.6)*2*math.pi,n); r=rng.uniform(.006,.010)*(1+.10*t/3); w=rng.uniform(.007,.013); a=rng.uniform(0,6.28); adv=rng.uniform(0,.0022)
        p=np.stack([r*np.cos(t),adv*t*3,r*np.sin(t)+r.max()],1); q=p+[0,w,0]; Rz=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); v=np.concatenate([p,q])@Rz.T+[x,y,z]; i=np.arange(n-1); c=np.array(lin('f0cf9a'))*rng.uniform(.85,1.1)
        b.add(v,np.stack([i,i+1,i+n+1,i+n],1),np.zeros((2*n,2)),np.repeat(c[None],2*n,0))
    b.out('Shavings','petal',smooth=180)
