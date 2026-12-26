from helpers import *
# top: a tube that grows as it winds (each turn 1.75 times the last), mouth, lip and all. pile: a cockle valve: its edge, drawn over and over while it grows and tips about the hinge.
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
W=1.75; N=5.6; C0,A,B,H0=.0155,.0245,.0315,.086
CREAM=np.array(lin('f4e6d2')); RUST=np.array(lin('8a4a2a')); ROSE=np.array(lin('eab9a0'))
def section(phi,k=1.):
    c,s=np.cos(phi),np.sin(phi); x=A*np.sign(c)*np.abs(c)**.86; z=B*np.sign(s)*np.abs(s)**.95; low=np.clip(-s,0,1); up=np.clip(s,0,1)
    return x*(1-.30*low**2-.10*up)-A*.34*low**2, z*(1+.10*low)
def whelk(b,per,phis,inside,lip=True):
    """per: rings in the last turn; phis: angles round the mouth"""
    th=[N*2*math.pi]
    while th[-1]>0: s=W**(th[-1]/(2*math.pi)-N); th.append(th[-1]-2*math.pi/per*(1+.75*(1-s)))
    th=np.maximum(np.array(th[::-1]),0); m=len(phis); x0,z0=section(phis); rows=[];cols=[];uvs=[]
    def ring(t,k,flare=0.):
        k=k-(1-k)*.55*S01(-np.cos(phis),.1,.9)   # thicker towards the pillar
        s=W**(t/(2*math.pi)-N); out=np.clip(np.cos(phis),0,1); q=x0*k*(1+flare*out); z=z0*k*(1+flare*.35)
        cord=.030*np.cos(phis*9)*out+.045*S01(np.sin(phis),.35,.75)*S01(np.cos(phis),.1,.5)   # soft cords, a shoulder
        knob=.11*np.cos(t*9)*np.exp(-((phis-.62)/.30)**2)*S01(s,.10,.35) 
        r=s*(C0+q*(1+cord+knob)); return np.stack([r*np.cos(-t),r*np.sin(-t),s*(-H0+z)],1),s
    for i,t in enumerate(th):
        e=N*2*math.pi-t; fl=.07*(1-S01(e,0,.22)) if lip else 0; p,s=ring(t,1.,fl); rows.append(p)
        flame=S01(np.array([nz(t*1.9+.5*math.sin(f*2),f*.55,3.1)+.55*nz(t*5.,f*1.3,8.) for f in phis]),-.02,.28); band=.35+.65*S01(np.abs(np.sin(phis*3.+.4)),.25,.6)
        old=S01(s,.02,.22); q=(flame*band*.85*(.45+.55*old))[:,None]; c=CREAM*(1-q)+RUST*q; g=1+.07*math.sin(t*13)+.10*np.array([nz(math.cos(t)*2,f,t*.8) for f in phis]); sut=1-.45*(1-S01(np.sin(phis),-1.,-.55))*0-.42*S01(np.sin(phis),.80,.99)
        c=c*(g*sut)[:,None]; c=c*(1-.35*(1-old))+ROSE*.35*(1-old); lipc=(1-S01(e,0,.16)) if lip else 0; cols.append(c*(1-lipc)+CREAM*1.08*lipc); uvs.append(np.stack([phis/6.283*1.5*np.ones(m),np.full(m,s*3.2)],1))
    T=N*2*math.pi
    for e,k,d in inside:
        p,s=ring(T-e,k); rows.append(p); cols.append(np.tile(ROSE*(1-d)+CREAM*d*0+ROSE*0,(m,1))*1.0+CREAM*max(0,.35-d)); uvs.append(np.stack([phis/6.283,np.full(m,s*3)],1))
    v=np.concatenate(rows); n=len(rows); i,j=np.meshgrid(np.arange(n-1),np.arange(m),indexing='ij'); a=(i*m+j).ravel(); q=(i*m+(j+1)%m).ravel(); f=np.stack([a,a+m,q+m,q],1)
    v=np.vstack([v,rows[0].mean(0),rows[-1].mean(0)]); k0,k1=len(v)-2,len(v)-1; J=np.arange(m); K=(J+1)%m; e0=(n-1)*m
    F=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]],np.stack([np.full(m,k0),J,K],1),np.stack([np.full(m,k1),e0+K,e0+J],1)])
    b.add(v,F[:,::-1],np.vstack([*uvs,[.5,.1],[.5,.5]]),np.vstack([*cols,cols[0][:1],cols[-1][:1]*.6]))
def thin(ob,n,keep,name):
    """helpers.lighter, but sparing the vertices with a high `keep` (0..1)"""
    c=ob.copy(); c.data=ob.data.copy(); bpy.context.collection.objects.link(c); c.name=name
    for k,q in NOW.items(): c[k]=q
    g=c.vertex_groups.new(name='t')
    for i,w in enumerate(keep): g.add([i],float(1-w),'REPLACE')
    m=c.modifiers.new('d','DECIMATE'); m.ratio=n/len(c.data.polygons); m.vertex_group='t'; m.vertex_group_factor=1.; m.use_collapse_triangulate=True; apply(c); c.vertex_groups.clear(); c.data.shade_smooth(); return c
ROLL=-28
def spire(o,seg,prof,name):
    v,f,c=lathe(prof,seg); dark=((v[:,1]<.012)&(v[:,2]<-.06))[:,None]; add(name,v,f,'shell',uv=v[:,:2]*9,col=c*np.where(dark,CREAM*.10+ROSE*.08,CREAM*.72+RUST*.20),M=RY(90),smooth=180)
def valve(name,ribs,sub,rows,depth=1.75,L=.0975,inner=()):
    n=ribs*sub+1; a=np.linspace(-1,1,n); t=a*math.radians(152); ed=np.stack([np.sin(t)*.049*(1+.10*np.cos(t)),-(np.cos(t)*.049-.049*math.cos(math.radians(152)))],1)   # the edge, hinge at the origin, front = -y
    ss=.05*(1/.05)**(np.linspace(0,1,rows)**.72) if np.isscalar(rows) else np.array(rows); V_=[];C_=[];U_=[]; edge=np.clip((1-np.abs(a))*6,0,1)
    for s in ss:
        w=-depth*math.log(s)*(1-.18*s); rib=(.5+.5*np.cos(a*ribs*math.pi+(math.pi if ribs%2==0 else 0)))*edge if sub>1 else np.zeros(n); k=s*(1+.028*rib*S01(s,.06,.4)); x,y=ed[:,0]*k,ed[:,1]*k; lift=.0034*rib*S01(s,.08,.7)
        V_.append(np.stack([x,y*math.cos(w),-y*math.sin(w)+lift],1)); g=np.array([nz(q*2.2,s*3.3,5.) for q in a]); step=.5+.5*math.sin(s*21+.6*math.sin(s*5)); tone=(.56+.52*rib)*(.90+.16*step)*(1+.12*g)
        q=np.clip(0.22+.70*step*S01(g,-.25,.35)-.25*S01(s,.8,1),0,.7)[:,None]; C_.append((CREAM*(1-q)+np.array(lin('c07a4e'))*q)*tone[:,None]); U_.append(np.stack([a*2.2,np.full(n,s*1.2)],1))
    v=np.concatenate(V_); m=len(ss); i,j=np.meshgrid(np.arange(m-1),np.arange(n-1),indexing='ij'); e=(i*n+j).ravel(); f=np.stack([e,e+n,e+n+1,e+1],1); F=[*map(tuple,f)]
    # under side: the rim, a lip inwards, a shallow hollow; the hinge side closed by the ends of the rows
    r=(m-1)*n; mid=np.array([0,-.046,0])
    if inner:   # hollow: the same shape again, smaller, turned inside out, joined along the rim
        Q=[(V_[q]-mid)*[.94,.94,.93]+mid-[0,0,0 if q==m-1 else .0006] for q in inner]; k=len(v); v=np.vstack([v,*Q]); w=len(inner); F+=[(r+q,k+q,k+q+1,r+q+1) for q in range(n-1)]+[(k+z*n+q,k+(z+1)*n+q,k+(z+1)*n+q+1,k+z*n+q+1) for z in range(w-1) for q in range(n-1)]
        F+=[(z*n,z*n+n-1,(z+1)*n+n-1,(z+1)*n) for z in range(m-1)]+[tuple(range(n))]+[(r,r+n-1,k+n-1,k)]+[(k+z*n,k+z*n+n-1,k+(z+1)*n+n-1,k+(z+1)*n) for z in range(w-1)]+[tuple(k+(w-1)*n+q for q in range(n))[::-1]]
        ci=np.vstack([np.tile(CREAM*(1.12-.45*z/w)*(1-z/w*.3)+ROSE*.3*z/w,(n,1)) for z in range(w)]); q=add(name,v,F,'shell',uv=np.vstack([*U_,*[np.stack([a*.5,np.full(n,.3+z*.05)],1) for z in range(w)]]),col=np.vstack([*C_,ci]),smooth=180); bm=bmesh.new(); bm.from_mesh(q.data); bmesh.ops.triangulate(bm,faces=bm.faces); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bm.to_mesh(q.data); bm.free(); return
    lip=(V_[-1]-mid)*[.90,.90,0]+mid+[0,0,.003]; k=len(v); v=np.vstack([v,lip,mid+[0,0,.016]]); F+=[(r+q,k+q,k+q+1,r+q+1) for q in range(n-1)]+[(k+q,k+n,k+q+1) for q in range(n-1)]
    F+=[(z*n,z*n+n-1,(z+1)*n+n-1,(z+1)*n) for z in range(m-1)]+[tuple(range(n))]+[(r,r+n-1,k+n-1,k),(k,k+n-1,k+n)]
    q=add(name,v,F,'shell',uv=np.vstack([*U_,U_[-1]+[0,.02],[0,1.3]]),col=np.vstack([*C_,np.tile(CREAM*1.12,(n,1)),CREAM[None]*1.0]),smooth=180); bm=bmesh.new(); bm.from_mesh(q.data)
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces); bm.to_mesh(q.data)
    bm.free()
def build(o):
    fine=np.array([-2.75,-1.75,-1.15,-.65,-.25,.10,.42,.72,1.05,1.45,2.2]); 
    fine=np.concatenate([[-2.85,-2.5,-2.15,-1.85],np.linspace(-1.55,1.6,19),[2.1,2.75]]); b=Bag(); o.shape('top','near')
    whelk(b,44,fine,[(-.012,.965,.0),(.01,.91,.1),(.10,.86,.2),(.35,.80,.35),(.9,.70,.65),(1.7,.6,.9)]); full=b.out('top_full','shell',M=RX(ROLL)@RY(90)@RZ(N*360),smooth=180)
    m=len(fine); k=len(full.data.vertices); row=np.minimum(np.arange(k)//m,(k-3)//m); last=row.max()-6; keep=.97*np.exp(-np.maximum(0,np.abs(row-last-1)-1.5)/1.5)*np.where(np.cos(np.tile(fine,row.max()+2)[:k])>-.95,1,.9)
    small=np.maximum(keep,.75*(1-S01(row/last,.30,.62)))
    for l,n in(('near',1490),('mid',295)): o.shape('top',l); thin(full,n,np.maximum(keep,S01(np.cos(np.tile(fine,row.max()+2)[:k]),-.1,.45)*(.30+.08*S01(row/last,.45,.72))) if l=='near' else small,'top_'+l)
    bpy.data.objects.remove(full)
    for l,seg in(('far',5),('shadow',5)):
        o.shape('top',l); p=[(.012,-.112),(.031,-.080),(.018,-.040),(.0008,0)]; spire(o,seg,p if l=='far' else [(.022,-.112),(.034,-.075),(.0008,0)],'top_'+l)
    o.fit('top')
    for q in o.meshes('top','shadow'):   # it ends behind the lip, or it would darken the open mouth
        W=q.matrix_world; I=W.inverted(); X=[W@w.co for w in q.data.vertices]; x0=min(p.x for p in X)
        for w,p in zip(q.data.vertices,X): w.co=I@Vector((p.x+(.010 if p.x<x0+.004 else 0),p.y,p.z))
    tuck(o,'top')
    for l,rb,sub,rw in(('near',18,2,13),('mid',9,2,6),('far',4,1,(.18,.48,1.))):
        o.shape('pile',l); valve('pile_'+l,rb,sub,rw,dict(far=2.2,shadow=2.6).get(l,1.75),inner=dict(near=(12,10,8,6,4),mid=(5,3)).get(l,()))
    o.fit('pile',lods=('near','mid','far')); a,b=o.bounds('pile','near'); a,b=np.array(a),np.array(b); c,h=(a+b)/2,(b-a)/2; c,h=np.array([c[0],-c[2],c[1]]),h[[0,2,1]]; o.shape('pile','shadow')
    v,f,_=lathe([(.80,-.92),(.86,-.30),(.42,.55)],5); add('pile_shadow',v*h+c,f,'shell',uv=v[:,:2],col=np.ones((len(v),3)),smooth=180)   # a low closed dome inside the valve
