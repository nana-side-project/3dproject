from helpers import *
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
# Each valve is its own edge, drawn again and again while it grew and tipped about the hinge; the two just part, with a dark line between.
PALE=np.array(lin('d9c9ab')); BROWN=np.array(lin('6f5038')); INK=np.array(lin('2a2019'))
def valve(name,n,rows,side,ridges=True):
    t=np.linspace(-1,1,n)*math.radians(158); ed=np.stack([.034*np.sin(t)*(1+.10*np.cos(t))+.004*(1-np.cos(t+.9)),-.0275*(np.cos(t)-math.cos(math.radians(158)))*(1+.03*np.sin(2*t))],1); ed[:,0]-=np.interp(0,[0,1],[ed[0,0],0])*.0
    a=np.linspace(-1,1,n); V_=[];C_=[];U_=[]; ss=np.array(rows)
    for i,s in enumerate(ss):
        w=-1.02*math.log(s)*(1-.10*s); rd=(1 if i%2 else -1)*.00042*S01(s,.10,.4)*(i<len(ss)-1) if ridges else 0; x=ed[:,0]*s+.004*(1-s); y=ed[:,1]*s; z=-y*math.sin(w)+rd+.0009
        V_.append(np.stack([x,y*math.cos(w),z],1)); g=np.array([nz(q*1.9+side,s*3.,5.) for q in a]); h=np.array([nz(q*7,s*9+side,2.) for q in a]); band=S01(math.sin(s*23+1.7*math.sin(s*7))+.55*g,-.05,.75); q=np.clip(.85*band*(.45+.55*s)+.18*(1-S01(s,.05,.22)),0,.8)
        c=PALE*(1-q[:,None])+BROWN*q[:,None]; c=c*(1+.10*g+.08*h+(.09 if i%2 else -.11)*(1 if ridges else 0))[:,None]; C_.append(c); U_.append(np.stack([a*1.6,np.full(n,s*1.1+side*.3)],1))
    m=len(ss); r=(m-1)*n; mid=np.array([.002,-.026,0]); rim=V_[-1].copy(); rim[:,2]=.00005; lip=(V_[-1]-mid)*[.955,.95,0]+mid+[0,0,.0003]; v=np.vstack([*V_,lip,mid+[0,0,.0004]]); k=m*n
    F=[(i*n+j,(i+1)*n+j,(i+1)*n+j+1,i*n+j+1) for i in range(m-1) for j in range(n-1)]+[(r+j,k+j,k+j+1,r+j+1) for j in range(n-1)]+[(k+j,k+n,k+j+1) for j in range(n-1)]+[(i*n,i*n+n-1,(i+1)*n+n-1,(i+1)*n) for i in range(m-1)]+[tuple(range(n)),(r,r+n-1,k+n-1,k),(k,k+n-1,k+n)]
    v[:,1]+=.0278; v[:,2]*=side; q=add(name,v,F,'shell',uv=np.vstack([*U_,U_[-1],[0,1]]),col=np.vstack([*C_,np.tile(INK,(n,1)),INK[None]]),smooth=180)
    bm=bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(q.data); bm.free(); return q
def build(o):
    for l,n,rows in(('near',21,.06*(1/.06)**(np.linspace(0,1,12)**.70)),('mid',10,(.07,.22,.42,.62,.82,1.))):
        o.shape('whole',l)
        for s in(1,-1): valve(f'valve_{l}{s}',n,rows,s,l=='near')
        if l=='near': pipe('hinge',[(-.009,.0262,0),(0,.0272,0),(.011,.0262,0)],[.0012,.0019,.0010],'shell',n=4,seg=5,col=tuple(INK*1.6))
    for l,k in(('far',6),('shadow',5)): o.shape('whole',l); v,f,c=lathe([(.40,-1),(1,0),(.40,1)],k); add('low_'+l,v*[.036,.029,.018],f,'shell',uv=v[:,:2],col=c*(PALE*.7+BROWN*.3),smooth=180)
    o.fit('whole'); tuck(o,'whole')
