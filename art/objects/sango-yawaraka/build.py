"""sango-yawaraka: soft corals. fan-a, fan-b: sea fans, a real net of strands in one plane. leather: Sarcophyton, a folded cap on a stalk. finger: Sinularia, a crowd of soft lobes. tree: Dendronephthya, a glassy trunk hung with polyps. (Blender axes: z up; a fan stands in x and z)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *
sm=lambda a,b,x:S(a,b,x)
# ---- the sea fans
FAN={'fan-a':dict(seed=5,spread=1.42,lob=(.3,.7),base=np.array([.72,.09,.07]),end=np.array([1.0,.36,.20])),'fan-b':dict(seed=9,spread=1.50,lob=(2.1,4.0),base=np.array([.82,.36,.05]),end=np.array([1.0,.78,.26]))}
def net(K,step,gap,links,seed):
    """strands that run outwards and fork wherever there is room, in polar coordinates round the top of the stalk: never crossing, as they grow in one plane. Gives segments (r, a, r, a, how thick)"""
    rng=np.random.default_rng(seed); edge=lambda a:1+.09*np.sin(a*3+K['lob'][0]*6)+.055*np.sin(a*7+K['lob'][1]*6)+.02*np.sin(a*19); sp=K['spread']
    T_=[dict(a=x,w=1.,r=.02,home=x) for x in np.linspace(-sp*.62,sp*.62,5)+rng.normal(0,.04,5)]; seg=[]; r=.02; row=0
    for t in T_: t['w']=1.
    while T_ and r<1.2:
        r1=r+step*(1+.0*row); n=len(T_); new=[]; pos=[t['a'] for t in T_]
        for i,t in enumerate(T_):
            lo=pos[i-1] if i else -sp-(.6*gap/r1); hi=pos[i+1] if i<n-1 else sp+(.6*gap/r1); a=t['a']; reach_=1.6*gap/r1; lo=max(lo,a-reach_); hi=min(hi,a+reach_); mid=(lo+hi)/2; room=(hi-lo)/2*r1; lim=edge(a)*(1 if abs(a)<sp*.9 else .86)
            if r1>lim*rng.uniform(.965,1.02): seg.append((r,a,max(r+.25*step,min(lim,r+step*rng.uniform(.4,.9))),a+rng.normal(0,.3)*step/r1,t['w'],t['w']*.6,i)); continue
            j=rng.normal(0,.24)*gap/r1
            if room>gap*1.45:
                d=room*.26/r1+.10*gap/r1
                big=1 if rng.random()<.5 else -1
                for s_ in(-1,1):
                    w=t['w']*(.96 if s_==big else .66); b=a+(mid-a)*.35+s_*d+j; new.append(dict(a=b,w=w,pa=a)); seg.append((r,a,r1,b,t['w'],w,i))
            else: b=a+(mid-a)*.45+j; w=t['w']*.985; new.append(dict(a=b,w=w,pa=a)); seg.append((r,a,r1,b,t['w'],w,i))
        new.sort(key=lambda t:t['a'])
        for p,q in zip(new,new[1:]):   # links between neighbours: the net
            if rng.random()<links and (q['a']-p['a'])*r1<gap*1.9 and r1>.16: p_,q_=(p,q) if rng.random()<.5 else (q,p); g=rng.uniform(.15,.65); seg.append((r1,p_['a'],r+(r1-r)*g,q_['pa']+(q_['a']-q_['pa'])*g,.36,.36,-1))   # from a joint of one to the middle of the other
        T_=new; r=r1; row+=1
    return seg
def fan(st,lod):
    K=FAN[st]; s=Soup(); P=dict(near=(.047,.0300,.45,.0058,.016),mid=(.106,.0635,.34,.0112,.021),far=(.36,.255,0,.034,.03),shadow=(.17,.11,.1,.018,.024))[lod]; seg=net(K,P[0],P[1]*(1.07 if st=='fan-b' else 1),P[2],K['seed']); rng=np.random.default_rng(4)
    lim_=lambda a:max(-1.53,min(1.53,a)); at=lambda r,a:np.array([math.sin(lim_(a))*r,0,math.cos(lim_(a))*r+.2]); bow=lambda p,r:np.array([p[0],-(.10*p[0]**2-.045*r*r+.018*math.sin(p[0]*5+K['seed'])*r),p[2]]); W=lambda w,r:P[3]*(1+.0*r)+(P[4]-P[3])*max(0,w-.36)/.64*(1-.55*r)
    if lod=='far':   # from afar: thin blades that run out like its ribs, long ones and short ones between
        seg=[]; e_=lambda a:1+.09*math.sin(a*3+K['lob'][0]*6)+.055*math.sin(a*7+K['lob'][1]*6)
        for i in range(50): a=(-1+2*(i+.5)/50)*1.5; r0=[.02,.55,.30,.62][i%4]; seg.append((r0,a*(.93 if r0<.1 else 1),e_(a)*rng.uniform(.93,1.0),a+rng.normal(0,.01),0,1,int(r0<.1)))
    for r0,a0,r1,a1,w0,w1,i in seg:
        A,B=bow(at(r0,a0),r0),bow(at(r1,a1),r1); d=unit(B-A); x=unit(np.cross(d,[0,1.,0])); q0,q1=W(w0,r0)*(1.35 if lod=='far' else 1),W(w1,r1); L=np.linalg.norm(B-A)
        if lod=='far': g=.021; c=[K['base'],K['end'],K['end']]; s.add([B,A+x*.017-d*.01,A-x*.017-d*.01] if i else [A,B+x*g,B-x*g],[(0,1,2)],[[.5,0],[.8,5],[.2,5]],np.array(c)*rng.uniform(.8,1.05),[min(r1,1),r0,r0] if i else [r0,min(r1,1),min(r1,1)]); continue
        else: v=[A-d*q0*.4-x*q0,A-d*q0*.4+x*q0,B+d*q1*.4+x*q1,B+d*q1*.4-x*q1]
        t=[r0,r0,r1,r1]; c=[mix(K['base'],K['end'],sm(.12,.95,q)) for q in t]; k=1+.07*math.sin(a0*23)+.05*math.sin(r0*31+a0*9); v0=rng.random(); s.add(v,[(0,1,2),(0,2,3)],[[0,v0],[1,v0],[1,v0+L/.16],[0,v0+L/.16]],np.array(c)*k,np.minimum(t,1))
    sg=dict(near=8,mid=5,far=3,shadow=3)[lod]; C=[[0,0,0],[.004,0,.10],[0,0,.20],[0,0,.235]] if lod in('near','mid') else [[0,0,0],[0,0,.22]]; R=[.040,.028,.024,.018] if len(C)>2 else [.040,.022]
    finger(s,C,R,0,sg,np.array([K['base']*.75]*len(C)),tile=.10,round_=1); s.t[-1][:]=0; return [('twig',s)]
# ---- leather coral
def leather(lod):
    """a stalk that opens into a cap; the cap is wider than its place, so its margin lies in folds"""
    n,rows=dict(near=(96,13),mid=(36,8),far=(9,3),shadow=(18,5))[lod]; s=Soup(); a=np.arange(n)/n*2*np.pi; A=[];r_=[]
    prof=np.array([[.17,0,0],[.135,.05,0],[.115,.15,0],[.120,.25,0],[.17,.34,.1],[.33,.405,.5],[.505,.455,1.],[.535,.500,1.],[.50,.530,.92],[.40,.535,.62],[.28,.525,.34],[.15,.510,.12],[.03,.500,0]]); pick=dict(near=range(13),mid=[0,2,4,5,6,8,9,11],far=[0,4,7],shadow=[0,3,5,7,10])[lod]
    F=lambda a:(np.sin(a*7+1.1*np.sin(a*2+.4))*.62+np.sin(a*13+2+1.2*np.sin(a*3))*.34); amp=.45 if lod=='far' else 1; F0=F; F=lambda a:F0(a)*amp; O_=lambda a:1+.075*np.sin(a*3+1)+.05*np.sin(a*5+.3)
    V=[]; q=[]
    for k in pick:
        r,z,w=prof[k]; rr=r*(1+w*(O_(a)-1))*(1+.10*w*F(a+.3)); zz=z+w*w*(.088*F(a)+.016*np.sin(a*21+np.sin(a*4)*2))-(.02*w); V.append(np.stack([rr*np.cos(a),rr*np.sin(a),zz],1)); q.append(np.full(n,k))
    V.append(np.array([[0,0,.497 if lod!='far' else .52]])); q.append([12.5]); v=np.concatenate(V); k_=np.concatenate(q); m=len(pick); f=[t for i in range(m-1) for j in range(n) for t in((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n),(i*n+j,(i+1)*n+(j+1)%n,(i+1)*n+j))]+[((m-1)*n+j,(m-1)*n+(j+1)%n,m*n) for j in range(n)]
    top=k_>=6.5; an=np.arctan2(v[:,1],v[:,0]); rr=np.hypot(v[:,0],v[:,1]); R=np.where(top,rr,1.06-rr+np.maximum(.35-v[:,2],0)); u=np.stack([R*np.cos(an),R*np.sin(an)],1)/.27   # laid out flat from the middle of the cap, over the margin and down the stalk
    h=v[:,2]; fold=F(an)*sm(.25,.5,rr); b=NZ(v,5.,3); c=np.array([.95,.80,.46])*(1+.10*b+.10*fold)[:,None]; under=np.array([.96,.86,.66])*(.92+.08*b)[:,None]; c=np.where(top[:,None],c,under); c=mix(c,np.array([1.0,.96,.74]),np.exp(-((k_-7)/.9)**2)*.5)
    s.add(v,f,u,c,sm(.36,.46,h))
    if False:   # polyps that stand open on the cap, a fuzz against the light
        rng=np.random.default_rng(5)
        for i in range(330):
            a_=i*2.39996; r=.52*math.sqrt((i+.5)/330)*rng.uniform(.96,1.0); w=np.interp(r,[0,.15,.28,.40,.50],[0,.12,.34,.62,.92]); q=r*(1+w*(O_(a_)-1))*(1+.10*w*F(a_+.3)); z=np.interp(r,[.03,.15,.28,.40,.50],[.5,.51,.525,.535,.53])+w*w*(.088*F(a_)+.02*np.sin(a_*17))-.02*w; p=np.array([q*math.cos(a_),q*math.sin(a_),z-.004]); d=unit(np.array([math.cos(a_)*r*1.2+rng.normal(0,.2),math.sin(a_)*r*1.2+rng.normal(0,.2),1.])); L=rng.uniform(.014,.024)
            star(s,p,d,L,.0085,np.array([.80,.70,.46]),np.array([.97,.93,.76]),1.,rng,3)
    return [('softskin',s)]
STARS=scatter_=None
def star(s,p,d,L,w,c0,c1,t,rng,k=4):
    """an open polyp: a little cup, narrow below, its arms the rim; its picture is one star of the skin"""
    x=unit(np.cross(d,[.3,.9,.1])); y=np.cross(d,x); a=np.arange(k)/k*2*np.pi+rng.uniform(0,6); q=STARS[rng.integers(len(STARS))]; rim=[p+d*L*(1+rng.uniform(-.1,.15))+(x*math.cos(b)+y*math.sin(b))*w for b in a]
    v=[p-d*.004]+rim; s.add(v,[(0,1+i,1+(i+1)%k)[::1] for i in range(k)]+([(1,2,3)] if k==3 else [(1,2,3),(1,3,4)]),[q+[.012,0]]+[q+np.array([math.cos(b),math.sin(b)])*.024 for b in a],[c0]+[c1]*k,t)
# ---- finger leather coral
def lobes(lod):
    s=Soup(); rng=np.random.default_rng(8); n=36; sg,rows,ro=dict(near=(6,3,3),mid=(4,2,1),far=(3,2,1),shadow=(3,2,1))[lod]; cb,ce=np.array([.58,.54,.32]),np.array([.97,.93,.66])
    m=dict(near=16,mid=9,far=5,shadow=6)[lod]; D,T_,A,tri=dome([m//2,m] if lod in('near','mid') else [m]); v=D*[.385,.405,.135]; v[:,:2]*=(1+.05*np.sin(A*3))[:,None]; s.add(v,tri,v[:,:2]/.36,cb*.8,.3)
    pts=[]
    for i in range(n): pts.append((.345*math.sqrt((i+.4)/n)*rng.uniform(.94,1.05),i*2.39996+rng.normal(0,.16),rng.uniform(.72,1.12),rng.uniform(.85,1.2),rng.normal(0,.15,3),rng.random(2),rng.integers(0,3)))
    use=range(n) if lod in('near','mid') else sorted(range(n),key=lambda i:-pts[i][2]*(1+pts[i][0]))[:dict(far=15,shadow=20)[lod]]
    for i in use:
        r,a,h,w,j,uv,kn=pts[i]; o_=np.array([math.cos(a),math.sin(a),0]); y=.135*math.sqrt(max(0,1-(r/.40)**2)); b=o_*r+[0,0,y-.03]; d=unit(o_*r*2.2+j+[0,0,1.]); L=(.27-.36*r*r*1.6)*h+.03; e=b+d*L; mid_=(b+e)/2-o_*.02*rng.uniform(0,1)+j*.05; q=np.linspace(0,1,rows)[:,None]; C=(1-q)**2*b+2*q*(1-q)*mid_+q*q*e; R=.043*w*np.interp(q[:,0],[0,.35,.75,1],[1.12,.96,1.10,.92])*dict(near=1,mid=1.05,far=1.75,shadow=1.15)[lod]
        t=.4+.5*q[:,0]; c=mix(cb,ce,q[:,0]**1.4)*rng.uniform(.88,1.08); finger(s,C,R,t,sg,c,tile=.20,round_=ro,spike=lod=='far',knob=.07 if lod=='near' else 0,rng=rng,uv0=uv,reps=1)
        if lod=='near':   # side knobs: a lobe buds as it grows
            for k in range(kn if i%3 else 1): g=rng.uniform(.45,.8); p=(1-g)**2*b+2*g*(1-g)*mid_+g*g*e; x=unit(np.cross(d,rng.normal(0,1,3))); finger(s,[p,p+unit(x+d*.7)*.062*w],[.027*w,.025*w],[.4+.5*g,.9],5,[mix(cb,ce,g),ce],tile=.20,round_=2,uv0=rng.random(2),reps=1)
    return [('softskin',s)]
# ---- tree coral
def tree(lod):
    s=Soup(); g=Soup(); rng=np.random.default_rng(31); B=[]
    # today's tree leans to +x and -y(front) of its foot: the crown fills the same box
    trunk=catmull([[0,0,0],[.012,-.010,.13],[.045,-.035,.28],[.10,-.075,.44],[.155,-.115,.60],[.165,-.125,.70]],16); TR=np.interp(np.linspace(0,1,16),[0,.12,.5,.8,1],[.070,.047,.042,.028,.014])
    ends=[]; q=17
    for i in range(q):
        u=.60+.40*(i+.5)/q; p=np.array([np.interp(u,np.linspace(0,1,16),trunk[:,k]) for k in range(3)]); a=i*2.39996+rng.normal(0,.2); L=(.225-.14*max(0,u-.5)/.5)*rng.uniform(.85,1.1)*1.; d=unit(np.array([math.cos(a),math.sin(a)*.98,-.02+1.3*(u-.45)])); e=p+d*L; e[0]=np.clip(e[0],-.055,.372); e[1]=np.clip(e[1],-.342,.092); e[2]=np.clip(e[2],.475,.765); m=(p+e)/2-[0,0,.022]; B.append(([p,m,e],[.024*(1.15-.5*u),.016,.010],1)); ends.append((e,d,.062,1))
        for k in range(2 if lod=="near" else 1):
            f_=.42+.30*k; pp=(1-f_)**2*p+2*f_*(1-f_)*m+f_*f_*e; dd=unit(d*.6+rng.normal(0,.75,3)+[0,0,.35]); ee=pp+dd*rng.uniform(.055,.085); ee[0]=np.clip(ee[0],-.06,.38); ee[1]=np.clip(ee[1],-.35,.10); ee[2]=np.clip(ee[2],.45,.775); B.append(([pp,ee],[.011,.007],2)); ends.append((ee,dd,.052 if lod=='near' else .046,2))
    sg=dict(near=8,mid=5,far=4,shadow=4)[lod]; W=np.array([.96,.86,.80]); PK=np.array([.90,.34,.42]); C0=np.array([1.0,.20,.34]); C1=np.array([1.0,.56,.60])
    i=dict(near=np.linspace(0,15,9),mid=np.linspace(0,15,4),far=[0,15],shadow=[0,8,15])[lod]; ip=lambda A:np.interp(i,np.arange(16),A); C=np.stack([ip(trunk[:,k]) for k in range(3)],1); h=np.linspace(0,1,len(C)); finger(g,C,ip(TR),.2,sg,mix(np.array([.86,.52,.48]),W,h)*np.array([1,.86,.86]),tile=.2,round_=1,knob=.05 if lod=='near' else 0,rng=rng); g.t[-1][:]=.2
    if lod in('near','mid'):
        for P,R,dp in B:
            if lod=='mid' and dp==2: continue
            C=np.array(P)
            if dp==2: d_=unit(C[1]-C[0]); C=np.array([C[0]+d_*.017,C[1]-d_*.034])   # from the skin of the twig to the mouth of the bunch: a foot buried in either would be traced black
            else: n=3 if lod=='near' else 2; w=np.linspace(0,1,n)[:,None]; l_=max(np.linalg.norm(C[2]-C[0]),.1); a_=float(np.interp(np.linalg.norm(trunk-C[0],axis=1).argmin(),np.arange(16),TR))*.95/l_; w=a_+w*(1-a_-.047/l_); C=(1-w)**2*C[0]+2*w*(1-w)*C[1]+w*w*C[2]
            w=np.linspace(0,1,len(C)); finger(g,C,np.interp(w,np.linspace(0,1,len(R)),R)*(1 if lod=='near' else 1.2),.2+dp*.15,4 if dp==1 and lod=='near' else 3,mix(W,PK,w*.7),tile=.2,round_=1); g.t[-1][:]=.2+dp*.15
    # polyps in round bunches at the ends of the twigs
    
    if lod in('far','shadow'):   # from afar the whole crown is one lumpy cloud
        E=np.array([e for e,_,_,dp in ends]); a,b=E.min(0)-.045,E.max(0)+.045; D,T_,A,f=dome((6,8,6),2.62); n=len(D); q=(np.where(np.arange(n)%2,1.10,.84)+rng.normal(0,.05,n))*(1 if lod=='far' else .90); q[0]=.95; v=(a+b)/2+D*q[:,None]*(b-a)/2; f=np.concatenate([f,[(n-6,n-6+k+1,n-6+k) for k in range(1,5)]]); s.add(v,f,np.stack([np.cos(A),np.sin(A)],1)*(T_*.7)[:,None]+.3,mix(C0*.8,C1,S(2.3,.3,T_)*.5+(np.arange(n)%2)*.35),1.); ends=[]
    for e,d,R,dp in ends:   # a bunch: a soft, lumpy, almost closed ball, its picture the open polyps
        k_=dict(near=2 if dp==1 else 1).get(lod,1); K_=dict(near=(6,9,8,5) if dp==1 else (5,6,4),mid=(4,4) if dp==1 else (4,3))[lod]
        for k in range(k_):
            if k: K_=(5,6,4)
            c=e if k==0 else e+unit(np.cross(d,rng.normal(0,1,3)))*R*.75-d*R*.30; r=R*rng.uniform(.92,1.15)*dict(near=.98 if k==0 else .82,mid=1.12)[lod]; D,T_,A,f=dome(K_,dict(near=2.65,mid=2.45)[lod]); x=unit(np.cross(d,[.2,.3,1.])); y=np.cross(d,x); sd=rng.uniform(0,50)
            q=1+(.30*NZ(D,2.1,sd) if lod=='near' else .15*NZ(D,1.6,sd)); P=D*q[:,None]*r*[1,1,.92]; v=c+np.outer(P[:,0],x)+np.outer(P[:,1],y)+np.outer(P[:,2],d)
            out=S(.72,1.22,q)*.55+S(2.3,.3,T_)*.45; col=mix(C0,C1,out)*rng.uniform(.90,1.10); s.add(v,f,rng.random(2)+np.stack([np.cos(A),np.sin(A)],1)*(T_*R/.145)[:,None],np.minimum(col,1),1.)
    return [('flesh',g),('softskin',s)]
def build(o):
    global STARS
    from pictures import scatter; STARS=scatter(18,16,.20,17)
    for st,f,key in(('fan-a',lambda l:fan('fan-a',l),'fan 0'),('fan-b',lambda l:fan('fan-b',l),'fan 1'),('leather',leather,'mushroom 0'),('finger',lobes,'mushroom 1'),('tree',tree,'mushroom 2')):
        if st not in o.states: continue
        F=o.frozen(st)
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod); L=f(lod); V_=[q.all()[0] for _,q in L]; n=np.cumsum([0]+[len(v) for v in V_]); v,k=inbox(np.concatenate(V_),F); 
            if st=='leather' and lod=='shadow': v[:,2]-=np.where(v[:,2]>.42,.055,0)   # under the skin, or it would darken it
            print(st,lod,sum(q.tris() for _,q in L),'tri, stretched',np.round(k,3))
            for i,(m,q) in enumerate(L): q.out(f'{st}_{lod}_{m}',m,v[n[i]:n[i+1]])
        report(o,st,key)
mats.extra('softskin',d='sango-eda/soft_d.png',n='sango-eda/soft_n.png',rough=.72,nstr=.7,spec=.4,px=448,mul=(1.35,1.35,1.35))
mats.extra('twig',d='sango-eda/twig_d.png',n='sango-eda/twig_n.png',rough=.75,nstr=1.0,spec=.4,px=256,trans=.18,mul=(1.25,1.25,1.25))
mats.extra('flesh',rough=.35,spec=.8,trans=.40)
