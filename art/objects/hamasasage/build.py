# ハマササゲ, Vigna marina: one of a plot's four plants, a creeper that covers its own quarter of the bed (its foot in the middle, .575 m from the next).
# One plant, gone through once: every runner, leaf and flower stalk has the growth (0..1) at which it comes, and a state is all that has come by then.
# So a later state is the earlier one with more on it: leaflets and pods are of their own size from the week they are out. Sizes: the science team's, in cm.
from helpers import *
import leaf, mats, export
LEAF=mats.extra('mame',d='hamasasage/leaf_d.png',n='hamasasage/leaf_n.png',rough=.42,nstr=.55,spec=.70,trans=.30,px=512,mul=(1.02,1.,.86))
mats.LEAF=export.LEAF=mats.LEAF+(LEAF,)
leaf.EDGE['mame']=[(0,.05),(.05,.24),(.15,.39),(.30,.485),(.46,.495),(.62,.44),(.78,.335),(.90,.225),(.965,.13),(1.,.0)]   # round egg, blunt
HALF=.298; Z=V(0,0,1.); TOP=.17   # (nothing reaches past HALF: four of them stay within 1.15 m; TOP: as high as the leaves' own places go)
# colours, linear: multiplied into the picture (leaves) or as they are (stems, flowers, pods)
STEM,FLOWER,FSHADE,GREEN,RIPE0,RIPE1,RIPE2=[np.array(lin(h)) for h in('87af50','e8e040','d2ce0d','7aa958','1a1815','3a2a1c','5a4028')]; DRY=np.array(lin('8a6a45')); EARTH=np.array(lin('4a2f1a'))
COUNT=([0,.06,.12,.25,.37,.50,.60,.75,.88,1.],[0,0,2,5,10,18,25,38,51,64])   # sets of three leaflets by growth
az=lambda a:V(math.cos(a),math.sin(a),0)
class Plant:
    def __init__(s,seed=5):
        r=np.random.default_rng(seed); s.sets=[]; s.nodes=[]   # node: place, parent, growth, way
        def node(p,par,g,way): s.nodes.append(dict(p=np.array(p,float),par=par,g=g,way=way,kids=0,lat=0)); return len(s.nodes)-1
        def leafset(n,g,a,L,q,**k): s.sets.append(dict(n=n,g=g,a=a,pet=L,size=q,tw=r.normal(0,.10),lift=r.uniform(-.10,.16),tone=r.uniform(.90,1.10),col=int(r.random()<.42),r=r.random(),**k))
        root=node((0,0,0),-1,0,0.); hub=[]
        def place(n,a,L,q): return s.nodes[n]['p'][:2]+az(a)[:2]*(L*.80+q*.55)
        for k in range(5):   # the seedling: a small rosette on the first short stem
            g=float(np.interp(k+.5,COUNT[1][1:],COUNT[0][1:])); a=.5+k*2.39996; q=[.030,.036,.042,.046,.048][k]; L=[.030,.036,.044,.050,.055][k]; leafset(root,g,a,L,q); hub.append(place(root,a,L,q))
        tips=[]; start=[.35,1.95,3.35,4.85]
        for j in range(5,COUNT[1][-1]):   # each next leaf where the bed is barest, on a runner that grows on or on a side shoot
            g=float(np.interp(j+.5,COUNT[1],COUNT[0])); far=np.interp(g,[.25,.50,.62,.75],[.05,.155,.215,.262]); best=None
            for i,nd in enumerate(s.nodes):
                if i==root and nd['kids']>=4 or i!=root and (nd['kids']>=2 or nd['kids']==1 and (g<.5 or nd['lat'])): continue
                for t in range(16):
                    w=(start[nd['kids']]+r.normal(0,.3)) if i==root else nd['way']+(r.normal(0,.38) if nd['kids']==0 else r.choice([-1,1])*r.uniform(.7,1.3)); st=r.uniform(.046,.068); p=nd['p']+az(w)*st
                    if np.abs(p[:2]).max()>.262 or np.hypot(*p[:2])>far*1.25: continue
                    a=w+r.choice([-1,1])*r.uniform(.35,1.5); L=r.uniform(.058,.108); q=r.uniform(.060,.070); c=p[:2]+az(a)[:2]*(L*.80+q*.55); o=np.abs(c).max()-(HALF-.044)
                    if o>0: continue
                    d=min(np.hypot(*(c-h)) for h in hub)-(.5 if i==root and nd['kids']<4 and g>.33 else 0)*0; d+=(.05 if i==root else 0)-.25*np.hypot(*c)*(g<.6)+(.06*max(0,np.abs(c).max()-.16) if g>.6 else 0)
                    if best is None or d>best[0]: best=(d,i,p,w,a,L,q,c)
            if best is None: continue
            _,i,p,w,a,L,q,c=best; nd=s.nodes[i]; nd['lat']+=nd['kids']>0; nd['kids']+=1; n=node(p,i,g,w); leafset(n,g,a,L,q); hub.append(c)
        # flower stalks, each from the foot of a leaf: what stands at its end by growth (buds and flowers; green pods; ripe ones)
        s.stalks=[]; want=[(.49,(.06,.03),.60),(.55,(-.09,.10),.67),(.57,(.10,-.10),.72),(.66,(-.11,-.12),.86),(.69,(.17,.12),.92),(.72,(-.02,.19),1.0),(.83,(.20,-.05),9),(.93,(-.20,.03),9)]
        for k,(g,at,pod) in enumerate(want):
            i=min((i for i,n in enumerate(s.nodes) if n['g']<=g and i),key=lambda i:np.hypot(*(s.nodes[i]['p'][:2]-at))); s.stalks.append(dict(n=i,g=g,at=V(*at,0),pod=pod,a=r.uniform(0,6.28),k=k,n_=3+(k in(0,1,2,3,4))))
    def height(s,g,p):
        """how high the leaves stand over a place: a low mound, thicker as the runners lie over one another"""
        H=np.interp(g,[.1,.25,.37,.5,.6,.75,.88,1.],[.024,.044,.070,.104,.118,.138,.152,TOP]); return H*(1-.34*min(1,np.hypot(*p[:2])/.30)**1.6)
    def lie(s,i,g):
        """a runner's place: on the ground, over a little hump, lifted in the middle where others lie beneath"""
        n=s.nodes[i]; p=n['p'].copy(); p[2]=.007+(.030*max(0,g-.45)/.55*(1-min(1,np.hypot(*p[:2])/.26))+.006*math.sin(i*2.1)**2)*(i>0); return p
def trio(P,o,q,g,S,dry=0.):
    """where the three leaflets of a set stand: foot, way, upper side, length, width; and its stalk"""
    foot=P.lie(q['n'],g); h=az(q['a']); L=q['pet']; hub=foot+h*L*.80; young=np.clip((g-q['g'])/.10,0,1); size=q['size']*(.72+.28*young); dis=P.height(g,hub)*(1+q['lift']*1.6-.38*(q['r']<.42)*(g>.4)); rise=min(max(dis,.016),L*.97)
    run=math.sqrt(max(L*L-rise*rise,(.25*L)**2)); hub=foot+h*max(run,L*.45)+Z*dis; hub+=(h*q['pet']*.80+foot-hub)*V(1,1,0)*.6
    if dry: hub[2]*=.80
    t=np.array([foot,foot+(hub-foot)*[.45,.45,.62]+Z*.004,hub]); lean=q['lift']*1.2+(-.95 if dry else 0); out=[]; side=np.cross(h,Z)
    for k,(turn,l) in enumerate([(0,1.),(1.42,.94),(-1.42,.94)]):
        w=q['a']+turn+q['tw']; d=az(w); e=lean*(.8 if k else 1)+(.16 if k==0 else -.06)+(1-young)*.65+.10*math.sin(q['r']*40+k*2.3)-(.35*((q['r']*7+k*.37)%1) if dry else 0); f=hub+(h*size*.24+Z*size*.03 if k==0 else d*size*.05); l=size*l; D=d*math.cos(e)+Z*math.sin(e); U=Z*math.cos(e)-d*math.sin(e)
        U=U+np.cross(D,U)*(.16*math.sin(q['r']*23+k*1.7)); out.append((f,D,U,l,l*(.86 if not dry else .55)*(.96+.08*((q['r']*13+k*.3)%1))))
    return t,out,young,hub
def keep(p,z=.004):
    """inside the plant's own ground, and not under it"""
    p=np.array(p); m=HALF; p[:,:2]=np.sign(p[:,:2])*np.where(np.abs(p[:,:2])>m-.012,m-.012+.012*np.tanh((np.abs(p[:,:2])-m+.012)/.012),np.abs(p[:,:2])); return p
def rod(b,P,r,col,n=2,seg=3,sw=0.,ph=0.):
    v,F,uv,c=tube(P,r,n,seg); t=np.repeat(np.linspace(0,1,n),seg+1); b.add(keep(v),F,uv*0,np.tile(col,(len(v),1))*(.80+.28*t)[:,None],nr=unit(v-np.repeat(catmull(np.array(P),n),seg+1,0)+Z*1e-4),sw=np.stack([t*sw,np.full(len(v),ph),0*t,0*t],1))
def strip(b,P,w,col,sw=0.,ph=0.):
    P=np.asarray(P,float); d=unit(P[-1]-P[0]); s=unit(np.cross(d,Z))*w; v=np.concatenate([P-s,P+s]); n=len(P); F=[[i,n+i,n+i+1] for i in range(n-1)]+[[i,n+i+1,i+1] for i in range(n-1)]; t=np.tile(np.linspace(0,1,n),2); b.add(keep(v),F,np.zeros((2*n,2)),np.tile(col,(2*n,1))*(.8+.28*t)[:,None],nr=np.tile(unit(np.cross(s,d)+Z*.3),(2*n,1)),sw=np.stack([t*sw,np.full(2*n,ph),0*t,0*t],1))
def pod(b,o,d,L,w,bend,c,ripe,ph,rings=5,seg=4):
    """a straight pod, a little narrower between its seeds, a short beak"""
    d=unit(d); s=unit(np.cross(d,Z)); u=np.cross(s,d); t=np.linspace(0,1,rings); C=np.array([o+d*L*x-u*bend*L*x*x for x in t]); w_=np.interp(t,[0,.10,.5,.86,1],[.35,.92,1.,.85,.10])*w/2
    a=np.arange(seg)/seg*6.2832+.785; v=[];cc=[];nr=[]
    for i in range(1,rings-1):
        k=1+.09*(-1)**i; q=(s*np.cos(a)[:,None]*1.10+u*np.sin(a)[:,None]*.86)*w_[i]*k; v+=list(C[i]+q); nr+=list(unit(q)); cc+=[c*(1.22 if i%2==0 else .80)*(.86+.30*(x>0)) for x in np.sin(a)]
    n=len(v); m=rings-2; v+=[C[0],C[-1]]; nr+=[-d,d]; cc+=[c*.9,c*.8]; F=[]
    for i in range(m-1):
        for j in range(seg): p,q=i*seg+j,i*seg+(j+1)%seg; F+=[[p,q,q+seg],[p,q+seg,p+seg]]
    for j in range(seg): F+=[[n,(j+1)%seg,j],[n+1,(m-1)*seg+j,(m-1)*seg+(j+1)%seg]]
    b.add(keep(v),np.array(F),np.zeros((len(v),2)),np.array(cc),nr=np.array(nr),sw=np.tile([.55,ph,0,0],(len(v),1)))
def flower(b,o,d,s,ph,full):
    """a pea flower: the round standard thrown back, two wings closed over the keel"""
    d=unit(d); x=unit(np.cross(d,Z)); u=np.cross(x,d); S=[.40*s,.52*s]
    n=5 if full else 4; a=np.linspace(-1.35,1.35,n); back=[o+x*math.sin(t)*S[1]*1.05+u*(.12+math.cos(t)*.92)*S[1]*1.15-d*(.10*s*math.cos(t)-.16*s*abs(math.sin(t))) for t in a]; v=[o]+back; F=[[0,i+1,i+2] for i in range(n-1)]; c=[FSHADE*.75]+[FLOWER]*n; nr=[unit(d+u*.5)]*(n+1)
    k=len(v); v+=[o+d*.62*s-u*.10*s,o+d*.30*s+x*.24*s+u*.08*s,o+d*.30*s-x*.24*s+u*.08*s]; F+=[[0,k+1,k],[0,k,k+2]]; c+=[FLOWER,FSHADE,FSHADE]; nr+=[unit(u+d*.3),unit(x+u),unit(u-x)]; b.add(keep(v),F,np.zeros((len(v),2)),np.array(c),nr=np.array(nr),sw=np.tile([.6,ph,0,0],(len(v),1)))
def bud(b,o,d,s,ph): x=unit(np.cross(d,Z))*s*.32; u=np.cross(unit(x),unit(d))*s*.32; b.add(keep([o-x-u*.6,o+x-u*.6,o+u,o+unit(d)*s]),[[0,1,3],[1,2,3],[2,0,3]],np.zeros((4,2)),np.array([GREEN,GREEN,GREEN*1.2,FLOWER*.8]),nr=np.array([-x-u,x-u,u,d])/s,sw=np.tile([.6,ph,0,0],(4,1)))
def stalks(P,b,g,lod,dry):
    near=lod=='near'
    for q in P.stalks:
        if q['g']>g: continue
        if dry and q['pod']>.8: continue
        foot=P.lie(q['n'],g); age=np.clip((g-q['g'])/.10,.35,1); own=min((x for x in P.sets if x['g']<=q['g']),key=lambda x:np.hypot(*(trio(P,None,x,1.,None)[3]-q['at'])[:2])-.10*x['lift']); hub=trio(P,None,own,g,None,dry)[3]   # it stands over a leaf, and is seen against it
        top=hub*V(1,1,0)+az(own['a'])*own['size']*.45; top[:2]=np.clip(top[:2],-.245,.245); top[2]=max(hub[2],P.height(g,top)*.98)+.012+.022*age-(.02 if dry else 0); ph=q['k']*.37%1; S=az(q['a'])
        pods=g>=q['pod'] or (q['pod']==1.0 and g>=.999); ripe=g>=.999 and q['pod']<.95; turn=.86<g<.999 and q['pod']<.70; c=RIPE1 if ripe else RIPE2 if dry else GREEN*.55+RIPE2*.6 if turn else GREEN; sc=STEM if not dry else DRY*.8
        if near: rod(b,[foot,foot+(top-foot)*[.35,.35,.6],top],[.0017,.0015,.0013],sc*(.8 if ripe else 1.),2 if g<.7 else 2,3,.5,ph)
        if pods:
            n=q['n_']; grown=np.clip((g-q['pod'])/.12+.62,.62,1) if q['pod']<1 else .8; L0=.054*grown
            if near:
                for j in range(n):
                    a=q['a']+(j-(n-1)/2)*(.78 if n>3 else .90)+.16*math.sin(j*9.1+q['k']); d=az(a)+Z*(.40-.75*((j*.62+q['k']*.21)%1)); cj=(RIPE0,RIPE0*.5+RIPE1*.5,RIPE1,RIPE0*.7+RIPE2*.3)[(j*3+q['k'])%4] if ripe else c*(1+.08*math.sin(j*5+q['k'])); pod(b,top+Z*.002,d,L0*(1+.14*math.sin(j*7.3+q['k'])),.0095*(.7+.3*grown),.10+.12*(j%2),cj,ripe,ph)
            elif lod=='mid':   # one low star for the lot
                R=L0*1.0; a=q['a']+(np.arange(n)-(n-1)/2)*(.78 if n>3 else .90); out=top+np.stack([np.cos(a),np.sin(a),0*a],1)*R+Z*.002; w=1.15/n; v=[top+Z*.008]; F=[]
                for j in range(n): side=az(a[j]+1.5708)*.0105; v+=[top+az(a[j])*R*.55+side+Z*.004,out[j],top+az(a[j])*R*.55-side+Z*.004]; k=1+3*j; F+=[[0,k+2,k+1],[0,k+1,k]]
                b.add(keep(v),F,np.zeros((len(v),2)),np.tile(c*1.05,(len(v),1)),nr=np.tile(Z,(len(v),1)),sw=np.tile([.55,ph,0,0],(len(v),1)))
            else: card(b,top+Z*.004,S,.034,.026,c,ph)
        elif not dry:
            n=[2,3,2,3,3,2,2,1][q['k']]; young=g-q['g']<.03 and g>.5
            if near:
                for j in range(n): a=q['a']+j*2.2; d=az(a)+Z*.55; flower(b,top+az(a)*.007+Z*(.006*j-.004),d,.0185,ph,True)
                for j in range(2): a=q['a']+1.1+j*2.6; bud(b,top+az(a)*.003+Z*.008,az(a)*.7+Z,.009,ph)
            elif lod=='mid':
                for j in range(min(n,2)): a=q['a']+j*2.6; card(b,top+az(a)*.010+Z*.006,az(a+1.57),.011,.0095,FLOWER,ph,az(a)*.6+Z)
            elif q['k'] in(1,3,6): card(b,top+Z*.004,S,.015,.013,FLOWER,ph)
def card(b,c,S,l,w,col,ph,up=None):
    up=unit(Z if up is None else up); S=unit(S-up*np.dot(S,up)); T=np.cross(up,S); b.add(keep([c-S*l,c-T*w,c+S*l,c+T*w]),[[0,1,2],[0,2,3]],np.zeros((4,2)),np.tile(col,(4,1)),nr=np.tile(up,(4,1)),sw=np.tile([.55,ph,0,0],(4,1)))
def plant(P,o,g,lod,dry=0.):
    lb,st=Bag(),Bag(); S=[q for q in P.sets if q['g']<=g]; T=[(q,)+trio(P,o,q,g,S,dry) for q in S]; top=np.array([t[4][2]/max(.01,P.height(g,t[4])) for t in T]); n=len(T); seen=top+np.array([1.1*np.abs(t[4][:2]).max()/HALF for t in T]); order=np.argsort(np.argsort(-top)); near_=np.argsort(np.argsort(-seen))/max(1,n); order=order/max(1,n); G={}
    for (q,t,L,young,hub),rk,sk in zip(T,order,near_):
        old=g>.94 and q['g']<.70 and rk>.60 and q['r']<.42; c=3 if old or dry else 2 if young<.62 else q['col']; tn=np.array([1.,1,1])*q['tone']*(np.interp(rk,[0,1],[1.06,.84]))
        if dry: tn=np.array([.37,.245,1.0])*q['tone']*(.75+.5*q['r'])
        if old: tn=tn*[.80,.98,.95]
        if lod=='near': kr=(3,1) if sk<.30 or n<20 else (3,0) if sk<.57 else (2,0)
        elif lod=='mid': kr=(2,0) if sk<.78 or n<40 else (1,0)
        else: kr=None
        if dry and lod=='near': kr=(3,1) if sk<.7 else (2,0)
        if kr:
            for f,D,U,l,w in L: G.setdefault(kr,[]).append((f,D,U,l,w,c,tn,rk,hub))
        else: G.setdefault('far',[]).append((q,hub,L,c,tn,rk))
        if lod=='near':
            sc=(STEM if not dry else DRY)*(.95 if rk<.5 else .7)
            if sk<.24 or n<20: rod(st,[t[0],t[1],t[2]+az(q['a'])*q['size']*.22],[.0014,.0012,.0009],sc,2 if n>30 else 3,3,.5,q['r'])
            else: strip(st,[t[0],t[2]+az(q['a'])*q['size']*.2],.0013,sc,.5,q['r'])
    for kr,R in G.items():
        if kr=='far': continue
        F,D,U,l,w,c,tn,rk,hub=[np.array(x) for x in zip(*R)]; b=Bag(); soft=unit(hub*[1.4,1.4,0]+[0,0,.22]); leaf.fine(b,F,D,U,l,w,.55 if not dry else 1.5,.20 if not dry else .95,c,tn,'mame',kr,soft,.25,rk,wave=.035 if not dry else .10,twist=.12*np.sin(np.arange(len(F))*2.4)*(1 if not dry else 4))
        b.v=[keep(v) for v in b.v]; lb.v+=b.v; lb.f+=[f+lb.n for f in b.f]; lb.uv+=b.uv; lb.c+=b.c; lb.nr+=b.nr; lb.sw+=b.sw; lb.n+=b.n
    if 'far' in G:   # a set as one leaf: as many as the ground they hide needs
        R=sorted(G['far'],key=lambda x:x[5]); m=min(len(R),30 if g>.9 else 26); R=R[:m] if m<len(R) else R; big=1.0+.18*(n/m-1)
        for q,hub,L,c,tn,rk in R:
            l=q['size']*1.62*big; h=az(q['a']+q['tw']); s=np.cross(h,Z); u=Z+h*(-.15+.3*q['lift']); o_=hub-h*l*.30; dr=.4 if dry else 0; v=[o_,o_+h*l*.52-s*l*.62-Z*(.008+dr*.05),o_+h*l*1.05-Z*(.004+dr*.05),o_+h*l*.52+s*l*.62-Z*(.008+dr*.05)]; uv=[[(c+.5)/4,.05],[(c+.12)/4,.45],[(c+.5)/4,.95],[(c+.88)/4,.45]]
            lb.add(keep(v),[[0,1,2],[0,2,3]],np.array(uv),np.tile(tn,(4,1)),nr=np.tile(unit(u+unit(hub*[1,1,0]+[0,0,.3])*.3),(4,1)),sw=np.array([[x,q['r'],0,rk] for x in(0,.5,1,.5)]))
    if lod=='near':
        for i,nd in enumerate(P.nodes):
            if i==0 or nd['g']>g: continue
            a,b_=P.lie(nd['par'],g),P.lie(i,g); w=np.interp(np.hypot(*a[:2]),[0,.25],[.0025,.0019]); sc=(STEM if not dry else DRY)*(.62 if np.hypot(*a[:2])<.12 and g>.7 else .85); rod(st,[a,b_],[w,w*.92],sc,2,3) if g<.7 or np.abs(b_[:2]).max()>.17 else strip(st,[a,b_],w,sc)
        rod(st,[V(0,0,-.03),V(0,0,.010 if g>.2 else .018)],[.0026,.0022],(STEM if not dry else DRY)*.6,2,3)
    if lod=='near' and not dry:   # (low down they stand in the leaves' shade: thin and bright over dark soil they would twinkle)
        lo=np.interp(g,[.25,.9],[.62,.26]); st.c=[c*np.interp(np.asarray(v)[:,2],[.02,TOP*.8],[lo,.72])[:,None] for c,v in zip(st.c,st.v)]
    if lod!='shadow': stalks(P,st,g,lod,dry)
    return lb,st
def cast(P,g,dry):
    b=Bag(); S=[q for q in P.sets if q['g']<=g]; R=sorted(((trio(P,None,q,g,S,dry),q) for q in S),key=lambda x:-x[0][3][2]); m=34; R=[R[int(i)] for i in np.linspace(0,len(R)-1,min(m,len(R)))]; big=(1.12 if len(S)>m else 1.)*(.72 if dry else 1)
    for j,((t,L,y,hub),q) in enumerate(R): l=q['size']*1.45*big; h=az(q['a']+.4); s=np.cross(h,Z); c=hub*V(1,1,.80)+h*l*.1; k_=.42 if j&1 else .58; b.add(keep([c-h*l*.6,c-s*l*k_-h*l*.1,c+h*l*.6,c+s*l*(1-k_)-h*l*.1]),[[0,1,2],[0,2,3]],np.zeros((4,2)),np.ones((4,3)),nr=np.tile(Z,(4,1)))
    return b
def sown(o,lod):
    """where a seed went in: a finger's hollow with the earth pushed up round it in clods. No green"""
    r=np.random.default_rng(3); b=Bag(); T=EARTH*V(1.12,1.0,.68)
    def clod(x,y,z,s,k,n=6):   # a flat-sided lump, sunk by half
        t=r.uniform(0,6.28); v=[[x+math.cos(t+i/n*6.2832)*s*f,y+math.sin(t+i/n*6.2832)*s*f,z-s*.5] for i,f in enumerate(r.uniform(.8,1.2,n))]; m=n//2
        v+=[[x+math.cos(t+(i+.3)/m*6.2832)*s*.52,y+math.sin(t+(i+.3)/m*6.2832)*s*.52,z+s*r.uniform(.28,.6)] for i in range(m)]
        F=[[i,(i+1)%n,n+((i+1)//2)%m] for i in range(n)]+[[n+i//2,(i+1)%n,n+(i//2+1)%m] for i in range(0,n,2)]+[[n+i for i in range(m)]]
        v=np.array(v); b.add(v,F,np.zeros((len(v),2)),np.tile(T*k,(len(v),1)))
    N={'near':17,'mid':9,'far':5}[lod]; big={'near':1.,'mid':1.35,'far':1.8}[lod]
    for i in range(N): a=i*2.39996+r.normal(0,.2); d=.036+.036*((i*.618)%1); clod(math.cos(a)*d,math.sin(a)*d*.9,.004-(d-.036)*.12,r.uniform(.009,.019)*big,r.uniform(.8,1.2))
    if lod!='far': clod(0,0,-.012,.026,.42)   # (the hollow: darker, low between them)
    b.out('sown_'+lod,'stem',smooth=0)
GROWN=dict(g12=.125,g25=.25,g37=.37,g50=.50,g60=.60,g75=.75,g88=.88,g100=1.)
def build(o):
    P=Plant()
    for lod in('near','mid','far'): o.shape('sown',lod); sown(o,lod)
    for s,(g,dry) in {**{k:(g,0.) for k,g in GROWN.items()},'dry-young':(.40,1.),'dry':(.80,1.)}.items():
        for lod in('near','mid','far'):
            o.shape(s,lod); lb,st=plant(P,o,g,lod,dry); lb.out(f'leaves_{lod}',LEAF,smooth=180); st.out(f'stems_{lod}','petal',smooth=180)
        o.shape(s,'shadow'); cast(P,g,dry).out('cast',LEAF)
    for g in GROWN.values():
        S=[q for q in P.sets if q['g']<=g]; print(f'growth {g}: {len(S)} sets of three, {sum(n["g"]<=g for n in P.nodes)-1} runner pieces, {sum(q["g"]<=g for q in P.stalks)} stalks')
