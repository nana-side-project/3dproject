from helpers import *
# The roof is one 45 degree hipped slope. A course is a closed band round it, worked out across the slope: t metres up the slope from the course's own foot, p metres out from the rafters' line.
# Each course lies on the one below and stands out over it at its foot; on the band lie loose blades, their tips making the ragged edge.
STEP=.23125; HX,HY,Y0=1.85,2.30,1.60; Q=math.sqrt(2)
def off(t,p): return (t-p)/Q,(t+p)/Q      # -> how far in from the eaves line, how far up
TOP=.532
UNDER=[(TOP,.062,.62),(.22,.062,.66)]      # (t, p, shade): seen from inside
FOOT=[(.112,.089,.45),(.098,.150,.55),(.092,.186,1.0)]      # the foot: cut square to the slope, a crisp lip
EAVE=[(-.020,-.080,.62),(-.115,-.050,.46),(-.045,.060,.72),(.028,.120,.95),(.085,.148,1.08)]   # the lowest course hangs past the rafters' ends and is trimmed leaning in
OVER=[(.23,.176,1.04),(.40,.140,.92),(TOP,.100,.80)]
CUT=[(TOP+.004,.066,.62)]                  # the upper edge, shut, for when the course above is not there
SCALE=2.1                                  # pictures of straw a metre
STRAW=np.array([1.04,1.0,.90])
def ring(k,D,R,cols):
    """points in plan of one level of the band; cols: (side 0-3 or corner 4-7, place)"""
    d=STEP*k+D; hx,hy=max(HX-d,0),max(HY-d,0); R=min(R,hx,hy); d0=STEP*k-.05; X0,X1=HX-d0-.24,HY-d0-.24; out=[]; lat=[]
    for s,q in cols:
        if s<4:
            ax=s%2; H0=(X1,X0)[ax]; H=(hy,hx)[ax]-R; W=min(.75,H0); a=abs(q)*H0; l=a if a<H0-W else (H0-W)+(a-H0+W)/max(W,1e-6)*(H-(H0-W)) if H>H0-W else a/H0*H; l=math.copysign(max(0,l),q); sg=1 if s<2 else -1
            p=(sg*hx,sg*l) if ax==0 else (-sg*l,sg*hy); out.append(p); lat.append(q*H0)
        else:
            a=(s-4)*math.pi/2+q*math.pi/2; cx=(hx-R)*(1 if s in(4,7) else -1); cy=(hy-R)*(1 if s in(4,5) else -1); out.append((cx+R*math.cos(a),cy+R*math.sin(a))); lat.append(.24*(q-.5)*math.pi/2)
    return np.array(out),np.array(lat)
def columns(k,width,arc):   # width: how wide a bundle is
    c=[]; d=STEP*k-.05; hy,hx=max(HY-d-.24,.05),max(HX-d-.24,.02)
    for s in range(4):
        n=max(1,round(2*(hy,hx)[s%2]/width)); c+=[(s,-1+2*i/n) for i in range(n+1)]; c+=[(4+s,(i+1)/(arc+1)) for i in range(arc)]
    return c
class Band:
    """the band as a grid: G[column, level]; at(j, r) reads it anywhere"""
    def __init__(s,k,cols,seed,prof=None,wob=1.,R0=None):
        s.k=k; s.cols=cols; s.prof=prof or ((UNDER+EAVE+OVER) if k==0 else UNDER+FOOT+OVER)+(CUT if k<7 else []); s.n=len(cols); G=[];L=[]
        for lv,(t,p,_) in enumerate(s.prof):
            D,Y=off(t,p); R=R0 or (.15 if k==0 else .12 if p<.09 and t>0 else .24); xy,l=ring(k,D,R,cols); xy0=xy; z=np.full(s.n,Y0+STEP*k+Y); up=max(0,min(1,(p-.05)/.1))*wob; foot=wob*max(0,1-abs(t-.09)/.12)*(p>.09)
            for i in range(s.n):
                x,y=xy[i]; e=up*(.010*nz(x*2.1+seed,y*2.1,k)+.007*nz(x*7,y*7,k+seed)); q=max(abs(x),abs(y),.2); xy0[i]=(x-e*.7*(x/q),y-e*.7*(y/q)); z[i]+=e*.7; g=foot*(.013*nz(x*4+seed,y*4,k*3.)+.010*((i*7+k)%3-1)+.012*nz(x*.9,y*.9,k+9.)); m=max(math.hypot(x,y),.1); nx,ny=(math.copysign(1,x),0) if s.cols[i][0] in(0,2) else (0,math.copysign(1,y)) if s.cols[i][0]<4 else (x/m,y/m); xy0[i]=(xy0[i][0]-nx*g*.7,xy0[i][1]-ny*g*.7); z[i]+=g*.7
            if k==0 and not R0 and t<.10:   # plumper over the hips, whose rafter's foot would come through
                for i in range(s.n):
                    c_,q_=cols[i]
                    if c_<4: f_=.034*max(0,1-(l[i]/.34)**2)*(.6 if t<-.08 else 1); xy0[i]=(xy0[i][0]+(1,0,-1,0)[c_]*f_,xy0[i][1]+(0,1,0,-1)[c_]*f_)
                    if c_>=4: a_=(c_-4+q_)*math.pi/2; f_=.122*math.sin(q_*math.pi)*(.75 if t<-.08 else 1); xy0[i]=(xy0[i][0]+math.cos(a_)*f_,xy0[i][1]+math.sin(a_)*f_)
            if k==7 and STEP*k+D>=HX-.012: z[:]=np.minimum(z,3.45+p*Q)
            G.append(np.column_stack([xy0,z])); L.append(l)
        s.G=np.array(G).transpose(1,0,2); s.L=np.array(L).T; s.v=np.concatenate([[0],np.cumsum([math.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(s.prof,s.prof[1:])])]); s.cols=cols
        s.w=np.linalg.norm(np.roll(s.G[:,-3],-1,0)-s.G[:,-3],axis=1); s.w/=s.w.sum()
    def at(s,j,r):
        i=int(j)%s.n; f=j-int(j); q=min(int(r),len(s.prof)-2); g=r-q; a,b=s.G[i],s.G[(i+1)%s.n]; return (a[q]*(1-g)+a[q+1]*g)*(1-f)+(b[q]*(1-g)+b[q+1]*g)*f
    def axes(s,j,r):
        e=.05; dn=s.at(j,r-e)-s.at(j,r+e); al=s.at(j+e,r)-s.at(j-e,r); dn,al=unit(dn),unit(al); n=unit(np.cross(al,dn)); return dn,al,(n if n@np.array([*s.at(j,r)[:2]*[.2,.2],1.])>0 else -n)
    def body(s,name,seed,shade=1.):
        rng=np.random.default_rng(seed); m=len(s.prof); b=Bag(); sh=np.array([q[2] for q in s.prof])
        for i in range(s.n):
            j=(i+1)%s.n; same=s.cols[i][0]==s.cols[j][0]; vs=np.concatenate([s.G[i],s.G[j]]); u0=rng.random(); la=s.L[i]; lb=s.L[j] if same else la+.24*math.pi/2/max(1,sum(1 for q in s.cols if q[0]==4)+1); uv=np.stack([np.concatenate([la,lb])*SCALE+u0,np.tile(s.v,2)*SCALE+rng.random()],1)
            z_=.45 if s.cols[i][0]>=4 or s.cols[j][0]>=4 else 1; t=1+z_*np.clip(rng.normal(0,.085),-.15,.15); g=z_*np.clip(rng.normal(0,.045),-.07,.07); hue=np.array([1+g*.2,1,1-g*1.6]); c=np.tile(sh,2)[:,None]*t*hue*STRAW*shade; c[[0,1,m,m+1]]*=np.array([1.0,.86,.66]); q=np.arange(m-1); f=np.stack([q,q+m,q+m+1,q+1],1); b.add(vs,f,uv,c)
        o=b.out(name,'thatch',smooth=180); me=o.data   # smooth across the bundles though each has a colour of its own
        N={}
        for p in me.polygons:
            for v in p.vertices: key=tuple(np.round(me.vertices[v].co,4)); N[key]=N.get(key,np.zeros(3))+np.array(p.normal)*p.area
        me.normals_split_custom_set_from_vertices([tuple(unit(N[tuple(np.round(v.co,4))])) for v in me.vertices]); return o
    def pick(s,rng): i=rng.choice(s.n,p=s.w); return i+rng.random()
def blades(name,B,rng,n,fr,out,w,rise=(.004,.012),drop=.0,skew=.02,tone=(.86,1.18),clip=None,rows=None):
    """loose straws, one triangle each: the root a point lying on the band at level fr, the other end cut aslant, standing free `out` metres further down the slope"""
    b=Bag(); N=[]
    for _ in range(n):
        j=B.pick(rng); r0=rng.uniform(*fr); A=B.at(j,r0); _,al,nn=B.axes(j,r0); r1=rows[1] if rows else r0; E_=B.at(j,r1); d1,_,n1=B.axes(j,min(r1+.15,len(B.prof)-1.2)); ww=rng.uniform(*w); T=E_+n1*rng.uniform(*rise)+al*rng.normal(0,skew)-np.array([0,0,drop*rng.random()]); lo=rng.uniform(*out); sl=rng.uniform(-.016,.016)
        P=[A+nn*.002,T-al*ww/2+d1*(lo+sl),T+al*ww/2+d1*(lo-sl)]; P=[clip(q) for q in P] if clip else P; L=np.linalg.norm(P[1]-A); u,v=rng.random(2); k=rng.uniform(*tone); g=np.clip(rng.normal(0,.05),-.08,.08); c=STRAW*np.array([1+g*.3,1,1-g*1.5])*k
        b.add(P,[[0,1,2]] if np.cross(P[1]-P[0],P[2]-P[0])@nn>0 else [[0,2,1]],np.array([[u+ww*SCALE*.5,v],[u,v+L*SCALE],[u+ww*SCALE,v+L*SCALE]]),np.stack([c*.98,c*1.04,c*1.0])); N+=[nn,unit(nn+n1),unit(nn+n1)]
    if b.v: return add(name,np.concatenate(b.v),np.concatenate(b.f),'thatch',uv=np.concatenate(b.uv),col=np.concatenate(b.c),normals=np.array(N))
def clip(k):
    lx,ly,lo=HX-STEP*k+.0825,HY-STEP*k+.0825,Y0+STEP*k-.1425
    return lambda p: np.array([np.clip(p[0],-lx,lx),np.clip(p[1],-ly,ly),max(p[2],lo)])
def rafters():
    """the eight rafters as the island sets them: foot, head (Blender axes)"""
    r=1.35; L=[]
    for sx,sy in((-1,1),(1,1),(1,-1),(-1,-1)): L.append((V(sx*1.85,sy*2.30,1.6),V(0,sy*.45,3.45)))
    return L+[(V(-1.85,0,1.6),V(0,0,3.45)),(V(1.85,0,1.6),V(0,0,3.45)),(V(0,2.30,1.6),V(0,.45,3.45)),(V(0,-2.30,1.6),V(0,-.45,3.45))]
def stick(name,P,r,seg,col,m='wood'):
    """a thin pole, ends closed in one piece"""
    P=np.asarray(P,float); T_,X,Y=frames(P); th=np.arange(seg)/seg*2*np.pi; R=[P[i]+r*(X[i]*np.cos(th)[:,None]+Y[i]*np.sin(th)[:,None]) for i in range(len(P))]; L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))])
    vs=np.concatenate(R); n=len(P); fs=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]+[tuple(range(seg))[::-1],tuple(range((n-1)*seg,n*seg))]
    uv=np.stack([np.repeat(L,seg)*1.1+P[0][1],np.tile(np.abs(np.arange(seg)/seg*2-1),n)*.12+P[0][0]],1); return add(name,vs,fs,m,uv=uv,col=np.tile(col,(len(vs),1)),smooth=70)
def battens(k,rng,seg,ties):
    """a thin pole along each side on top of the rafters, its ends crossing at the hips, tied down to every rafter"""
    t0=.08 if k else .26; D,Y=off(t0,.049); d=STEP*k+D; z=Y0+STEP*k+Y; hx,hy=HX-d,HY-d
    for s in range(4):
        l=max(.03,(hy,hx)[s%2]-.015); w=(hx,hy)[s%2]; e=rng.normal(0,.005); q=[(w,-l,z+(.012 if s%2 else 0)),(w+e,0,z+(.012 if s%2 else 0)+e*.5),(w,l,z+(.012 if s%2 else 0))]; a=s*math.pi/2; stick(f'bat{k}{s}',[(x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a),h) for x,y,h in q],.0135,seg,(.84,.90,.88))
    for i,(f,h) in enumerate(rafters()) if ties else []:
        ax=unit(h-f); s=(z-f[2])/(h[2]-f[2]); c=f+(h-f)*s; side=unit(np.cross(ax,[0,0,1.])); up=np.cross(side,ax); up=up if up[2]>0 else -up; P=[]
        for m in range(8): a=m/7*2*math.pi*1.1-.3; P.append(c+side*math.sin(a)*.047+up*(.010+math.cos(a)*(.056 if i>3 else .050))+ax*(-.022+.044*m/7))
        t=max(.03,P[-1][2]-(Y0+STEP*k-.143)-.006) if i%3==k%3 else .045; P+=[P[-1]-side*.012*(1 if i%2 else -1)-np.array([0,0,t*.6]),P[-1]+np.array([.01,.006,-t])]; rope(f'tie{k}{i}',P,.0062,n=ties,seg=3)
def wisps(k,rng,n):
    b=Bag(); f=rafters()
    for i in range(n if k else 0):
        a,h=f[i]; D,Y=off(.10,.05); z=Y0+STEP*k+Y; c=a+(h-a)*((z-a[2])/1.85); c[2]=z; e=c+rng.normal(0,.015,3); e[2]=Y0+STEP*k-.143; w=np.array([.008,0,0]); b.add([c-w,c+w,e],[[0,1,2]],[[0,0],[.02,0],[.01,.3]],np.full((3,3),.6))
    b.out(f'wisp{k}','thatch')
RL,RW=.43,.285
def capz(x,y):
    r=math.hypot(x,max(0,abs(y)-RL)); return 3.726-(math.sqrt(r*r+.0036)-.06)*.95
def ridge(rng,det):
    """the ridge cover: a thick mat of straw bent over the top and fanned round both ends, held by a pole a side and rope over all"""
    near=det=='near'; ns,ne,nr={'near':(8,7,5),'mid':(3,4,3),'far':(1,1,2),'cast':(1,0,2)}[det]; fine=det in('near','mid'); C=[]
    for sd in(1,-1):   # places round the rim: (ridge point, outward direction)
        C+=[(sd*RL*(-1+2*i/ns),(sd,0)) for i in range(ns+1)]; C+=[(sd*RL,(sd*math.cos(math.pi*(i+1)/(ne+1)),sd*math.sin(math.pi*(i+1)/(ne+1)))) for i in range(ne)]
    n=len(C); rho=np.linspace(0,1,nr)**.9; b=Bag(); N=[]
    per=np.concatenate([[0],np.cumsum([math.hypot(C[(i+1)%n][0]*0+(C[(i+1)%n][1][0]-C[i][1][0])*RW,(C[(i+1)%n][0]-C[i][0])+(C[(i+1)%n][1][1]-C[i][1][1])*RW) for i in range(n)])])
    def pt(i,r,lay=0):
        y0,(dx,dy)=C[i%n]; w=1+(.07*nz(dx*3+y0*7,dy*3,2.) if fine else 0)*r; x,y=dx*RW*r*w,y0+dy*RW*r*w*.92; e=(.012*nz(y*6,x*4,3.)+.008*((i*5)%3-1)*r) if fine else -.085*r if det=='far' else 0; q=np.array([x,y,capz(x,y)+e-lay*.06]); return q
    m=nr+(1 if fine else 0)
    for i in range(n):
        t=1+np.clip(rng.normal(0,.08),-.13,.13); g=np.clip(rng.normal(0,.04),-.07,.07); u0=rng.random(); vs=[pt(q,r) for q in(i,i+1) for r in rho]
        if fine: vs=vs[:nr]+[pt(i,.93,1)]+vs[nr:]+[pt(i+1,.93,1)]
        sh=np.array(list((.98 if det=='far' else 1.12)-.16*rho)+([.5] if fine else [])); vv=np.array(list(rho*RW*1.3)+([RW*1.3+.06] if fine else [])); w=per[i+1]-per[i]; q=np.arange(m-1)
        b.add(np.array(vs)-[0,0,.03 if det=='cast' else 0],np.stack([q,q+1,q+m+1,q+m],1),np.stack([np.repeat([u0,u0+w*SCALE],m),np.tile(-vv*SCALE,2)],1),np.tile(sh,2)[:,None]*t*STRAW*np.array([1+g*.2,1,1-g*1.6]))
    ob=b.out('ridgecover','thatch',smooth=180); me=ob.data; K={}
    for p in me.polygons:
        for v in p.vertices: key=tuple(np.round(me.vertices[v].co,4)); K[key]=K.get(key,np.zeros(3))+np.array(p.normal)*p.area
    me.normals_split_custom_set_from_vertices([tuple(unit(K[tuple(np.round(v.co,4))])) for v in me.vertices])
    if not fine: return
    h=Bag()   # the ragged hem
    for _ in range(270 if near else 60):
        i=rng.integers(n); f=rng.random(); r0=rng.uniform(.45,.85); a0=pt(i,r0)*(1-f)+pt(i+1,r0)*f; a1=pt(i,1)*(1-f)+pt(i+1,1)*f; al=pt(i+1,.8)-pt(i,.8); al=unit(al) if np.linalg.norm(al)>1e-4 else V(0,1,0); d=unit(a1-a0); nn=unit(np.cross(d,al)); nn=nn if nn[2]>0 else -nn; w=rng.uniform(.016,.032)*(1 if near else 2)
        a0=a0+nn*.003; t1=a1+d*rng.uniform(-.01,.030)+al*rng.normal(0,.015)+nn*rng.uniform(-.006,.010); w*=.6; sl=rng.uniform(-.012,.012); pa,pb=t1-al*w/2+d*sl,t1+al*w/2-d*sl; pa[0]=np.clip(pa[0],-.314,.314); pb[0]=np.clip(pb[0],-.314,.314); u,v=rng.random(2); c=STRAW*rng.uniform(.85,1.22); h.add([a0,pa,pb],[[0,1,2]] if np.cross(pa-a0,pb-a0)@nn>0 else [[0,2,1]],[[u+w,v],[u,v+.3],[u+w*SCALE,v+.3]],np.stack([c*.98,c*1.04,c])); N+=[nn]*3
    add('hem',np.concatenate(h.v),np.concatenate(h.f),'thatch',uv=np.concatenate(h.uv),col=np.concatenate(h.c),normals=np.array(N))
    for sd in(-1,1): stick(f'press{sd}',[(sd*(.150+.006*nz(y*3,sd,1.)),y,capz(.15,min(abs(y),RL))+.016) for y in np.linspace(-.52,.52,5 if near else 2)],.017,6 if near else 4,(.66,.82,.98))
    if not near:
        for y in(-.38,-.13,.12,.37): rope(f'strap{y}',[(s_*x,y,capz(x,y)+e) for s_,x,e in((-1,.215,.004),(-1,.150,.044),(1,.0,.016),(1,.150,.044),(1,.215,.004))],.011,n=6,seg=3)
    if near:
        for i,y in enumerate((-.38,-.13,.12,.37)):
            for z_ in(-1,1):
                P=[(s_*x,y+s_*x*.16*z_,capz(x,y)+e) for s_,x,e in((-1,.215,.000),(-1,.182,.026),(-1,.146,.040),(-1,.09,.012),(1,.0,.012),(1,.09,.012),(1,.146,.040),(1,.182,.026),(1,.215,.000))]; rope(f'over{i}{z_}',P,.0088,n=12,seg=4)
def build(o):
    for k in range(8):
        rng=np.random.default_rng(100+k); c=clip(k); o.shape(f'k{k}','near'); B=Band(k,columns(k,.25-.013*k,3),k); B.body(f'k{k}n',k); m=len(B.prof); e=m-4-(k<7)   # e: level of the lip
        per=2*(B.G[:,:,0].max()*2+B.G[:,:,1].max()*2)
        blades(f'k{k}lip',B,rng,int(per*(9 if k==0 else 30)),(e+.3,e+1.2),(.000,.030),(.008,.019),rise=(-.012,.006),drop=.015,clip=c,rows=(0,e))
        blades(f'k{k}lie',B,rng,int(per*(5 if k==0 else 7)),(e+1.2,e+2.4),(.10,.19),(.010,.022),rise=(.003,.008))
        if k==0: blades('k0face',B,rng,int(per*16),(3.4,4.6),(.000,.050),(.008,.019),rise=(-.010,.008),clip=c,tone=(.56,.86),rows=(0,3.0))
        battens(k,rng,5,8)
        if k==7: ridge(rng,'near')
        o.shape(f'k{k}','mid'); P=[(TOP,.062,.5),(.20,.062,.55)]+([(-.030,-.090,.60),(-.105,-.075,.44),(.075,.148,1.)] if k==0 else [(.10,.10,.45),(.092,.186,1.)])+[(.40,.14,.96),(TOP,.10,.62)]; B=Band(k,columns(k,.55-.03*k,1),k,P); B.body(f'k{k}m',k); e=len(P)-3
        blades(f'k{k}lipm',B,rng,int(per*9),(e+.15,e+.8) if k else (3.3,3.9),(.000,.028),(.02,.045),rise=(-.01,.006),drop=.02,clip=c,rows=(0,e if k else 3))
        wisps(k,rng,8)
        if k==7: ridge(rng,'mid')
        o.shape(f'k{k}','far'); P=[(TOP,.062,.5),(-.125,-.06,.62),(.07,.150,1.),(TOP,.10,.85)] if k==0 else ([(TOP,.062,.5)] if k<7 else [])+[(.098,.060,.55),(.092,.176,1.),(TOP,.108,.85)]; B=Band(k,columns(k,9,0),k,P,wob=0,R0=.03); B.body(f'k{k}f',k)
        wisps(k,rng,2)
        if k==7: ridge(rng,'far')
        cast(o,k,rng,0)
    for k in range(8):
        o.fit(f'k{k}')   # (fit stretches the shadow shape onto the full box, so it is made once more)
        if k<7:
            for q in o.meshes(f'k{k}','shadow'): bpy.data.objects.remove(q)
            cast(o,k,np.random.default_rng(k),1)
        tuck(o,f'k{k}')
        if k==7:
            for q in o.meshes('k7','shadow'):
                for v in q.data.vertices: v.co.z=min(v.co.z,3.715)   # under the ridge mat
def cast(o,k,rng,again):
    o.shape(f'k{k}','shadow'); B=Band(k,columns(k,9,0),k,[(-.110,-.040,1),(.02,.108,1),(TOP-.03,.08,1)] if k==0 else [(-.10,-.05,1),(.13,.165,1),(TOP-.03,.08,1)],wob=0); B.body(f'k{k}s{again}',k)
    if k==7: ridge(rng,'cast')
