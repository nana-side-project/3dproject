# Young trees, one of each kind, .9 to 3.2 m tall (2.7 m by the house, seen from close by). Each is its grown kind when small.
#   teriha      a straight leader, boughs in crosswise pairs, longest low down: a full, dark, egg-shaped crown of thick oval leaves in pairs
#   hau         one stem that arches over and throws up shoots along its back; round heart leaves on stalks; a flower or two
#   hasunoha    a straight pale pole, boughs in storeys, large leaves crowded towards the ends of the shoots
#   gajumaru    a short stem of a few strands parting low into wide boughs; many fine twigs with small dense leaves; the first hanging roots
# How: stem and boughs are laid by rule, side shoots stand along the boughs, leaves sit at the nodes of the shoots as they do on the living plant.
# Every leaf has one place for all levels, ranked so that any first part of the list is spread evenly: a coarser level keeps a part of the same leaves, a little larger.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
from leaf import fine,petal
A_=np.array; UP=A_([0,0,1.])
OUT['calo'].update({6:[(.12,.33),(.48,.51),(.88,.33)],4:[(.24,.45),(.80,.42)],3:[(.46,.53),(.95,.20)]})   # (three triangles: a narrow end instead of a broad one, or the leaf reads as a pentagon)
OUT['fig'].update({6:[(.13,.32),(.46,.49),(.84,.32)],4:[(.24,.43),(.74,.43)],3:[(.44,.52),(.92,.14)]}); OUT['hau'][3]=[(.20,.56),(.88,.12)]; OUT['hern'][4]=[(.12,.42),(.52,.47)]
BOX=dict(teriha=(-.53578,.46803,-.40574,.43241,1.,-.05732),hau=(-.0242,.78996,-.17113,.65334,1.,-.06989),hasunoha=(-.33968,.40628,-.27129,.3108,1.,-.05173),gajumaru=(-.5962,.77037,-.79384,.70569,1.,-.06214))
class Sap:
    """wood: [(points, radii, order)], order 0 stem, 1 bough, 2 side shoot; leaves: place, direction, upper side, size, age, shoot"""
    def __init__(s,seed): s.rng=np.random.default_rng(seed); s.wood=[]; s.P=[];s.D=[];s.U=[];s.S=[];s.Y=[]
    def stem(s,P,r,order=0): s.wood.append((A_(P,float),A_(r,float),order)); return s.wood[-1][0]
    def shoot(s,a,d,L,r,rise,gap,mode,size,start=.25,order=2,el=.55,flat=.45,crook=.10,end=3):
        """a leafy shoot from a towards d, bending up by `rise`. mode 'pair' (crosswise pairs) or 'turn' (one leaf at a node, each turned by 137.5 degrees)"""
        rng=s.rng; d=unit(A_(d,float)); n=5; P=[A_(a,float)]
        for i in range(n): d=unit(d+UP*rise/n+rng.normal(0,crook,3)/n**.5); P.append(P[-1]+d*L/n)
        P=A_(P); s.wood.append((P,np.linspace(r,r*(.20 if order==1 else .45),n+1),order)); s.dress(P,L,gap,mode,size,start,el,flat,end); return P
    def dress(s,P,L,gap,mode,size,start=.25,el=.55,flat=.45,end=3):
        rng=s.rng; m=max(2,int(L*(1-start)/gap)+1); C=catmull(P,41); T_=unit(np.gradient(C,axis=0)); ph=rng.uniform(0,6.28)
        for j in range(m):
            t=start+(1-start)*j/(m-1); i=int(t*40); a=T_[i]; h=unit(np.cross(a,UP)+1e-6); v=np.cross(h,a); lie=1-(1-flat)*(1-a[2]**2)   # on a level shoot the leaves turn towards both sides, on an upright one they stand all round
            for q in ((0,math.pi) if mode=='pair' else (0,)):
                w=ph+(j%2*math.pi/2 if mode=='pair' else j*2.39996)+q+rng.normal(0,.22); side=unit(h*math.cos(w)+v*math.sin(w)*lie); e=el*(.55+.9*t)+rng.normal(0,.13); s.leaf(C[i],side*math.cos(e)+a*math.sin(e),a,size*(1-.30*max(0,t-.6)/.4)*rng.uniform(.84,1.14),t>.93)
        for j in range(end): w=ph+j*2.1; s.leaf(C[-1],a*1.0+(h*math.cos(w)+v*math.sin(w))*.8,a,size*rng.uniform(.48,.72),True)
    def leaf(s,p,d,a,size,young): s.P.append(p);s.D.append(unit(d));s.U.append(a);s.S.append(size);s.Y.append(young)
    def ease(s,box,z0,e):
        """the whole plant led onto its frozen box before anything is drawn (e: how far a leaf reaches past its foot), so that nothing drawn is stretched"""
        at=A_([0,0,z0]); n=[len(P) for P,_,_ in s.wood]; X=np.concatenate([P for P,_,_ in s.wood]+[A_(s.P)]); b=(box[0]+e,box[1]-e,box[2]+e,box[3]-e,box[4]-e*.6)
        for _ in range(4): X=stretch(X,b,z0,at)
        i=0
        for j,k in enumerate(n): s.wood[j]=(X[i:i+k],*s.wood[j][1:]); i+=k
        s.P=list(X[i:]); return s
    def done(s,c,r):
        """arrays, how far out each leaf stands (dep 0 heart .. 1 skin), and the even order"""
        for k in 'PDUSY': setattr(s,k,A_(getattr(s,k),float))
        q=(s.P-c)/r; s.o=unit(q); s.dep=np.clip(np.linalg.norm(q,axis=1),0,1); n=len(s.P); d=np.full(n,9.); o=[int(np.argmax(s.P[:,2]))]
        w=.55+.45*s.dep**2   # the skin of the crown goes in first
        for _ in range(n-1): d=np.minimum(d,np.linalg.norm(s.P-s.P[o[-1]],axis=1)); d[o[-1]]=-1; o.append(int(np.argmax(d*w)))
        for k in ('P','D','U','S','Y','o','dep'): setattr(s,k,getattr(s,k)[o])
        return s
def ring(P,r,n,sg,bag,col,uvs,disp=None,caps=None,flare=0.):
    P,r=A_(P,float),A_(r,float); r=r*(1+flare*np.exp(-np.linspace(0,1,len(r))*14)); v,f,uv,c=tube(P,r,n,sg,caps,.006,disp,uvs=uvs); bag.add(v,f,uv,c*col)
def spike(bag,P,r,col):
    """a side shoot: three sides, one bend, closed to a point"""
    P=A_(P); cone(bag,P[0],P[len(P)//2],P[-1],r,col,bend=np.linalg.norm(P[-1]-P[0])>.17)
def teriha():
    s=Sap(40); X=s.stem([[0,0,-.07],[.004,0,.10],[-.004,.006,.26],[.004,0,.44],[0,-.004,.62],[.008,0,.80],[.004,.002,.92]],[.0195,.0168,.0145,.0115,.0086,.0060,.0034]); C=catmull(X,200); z=.20; k=0
    while z<.86:
        t=(z-.20)/.66; L=.40*(1-t**2.)**.8+.12; az=12+63*k+s.rng.uniform(-8,8)
        for q in(0,180):
            a=C[np.argmin(np.abs(C[:,2]-z-(.012 if q else 0)))]; u=math.radians(16+44*t+s.rng.uniform(-5,5)); w=math.radians(az+q); l=L*s.rng.uniform(.90,1.06)*(1.12 if k==0 else .86); B_=s.shoot(a,[math.cos(w)*math.cos(u),math.sin(w)*math.cos(u),math.sin(u)],l,.0070-.0034*t,.42,.036,'pair',1.,.17,1,crook=.16); D=catmull(B_,41)
            for f in ((.22,.48,.74) if l>.30 else (.34,.66) if l>.2 else (.5,)):
                for g in(1,-1): p=D[int(f*40)]; h=unit(D[int(f*40)+1]-p); y=np.cross(UP,h)*g; s.shoot(p,h*.55+y*.75+UP*s.rng.uniform(.0,.7),max(.09,l*(.46-.28*f))*s.rng.uniform(.85,1.2),.0028,.34,.036,'pair',.95,.30,end=2)
        z+=.098; k+=1
    s.dress(X[-3:],.25,.036,'pair',.9,.2); s.ease(BOX['teriha'],0.17,0.062); return s.done(A_([-.02,.01,.52]),A_([.50,.42,.48])),dict(shape='calo',mat='calo',L=.076,wide=.52,z0=.17,dark=(.80,.44),tint=(1.12,1.04,.78),col=[1,1,1],bend=(.04,.20),stalk=.10,near=((6,.25),(4,.45),(3,.30)),big=(1.,1.26,1.68),sides=7)
def hau():
    s=Sap(23); X=s.stem([[0,0,-.075],[.045,.03,.09],[.12,.085,.24],[.225,.155,.37],[.35,.24,.47],[.48,.32,.54],[.60,.40,.575]],[.0270,.0215,.0182,.0152,.0122,.0092,.0058]); C=catmull(X,100)
    for i,(t,az,L,u) in enumerate([(.36,150,.47,66),(.45,-62,.38,48),(.50,88,.44,56),(.63,-32,.45,68),(.66,172,.38,60),(.77,34,.40,74),(.80,-78,.36,40),(.88,112,.35,44),(.95,10,.30,48),(.99,75,.26,34),(.99,-30,.24,24)]):
        a=C[int(t*99)]; u,w=math.radians(u),math.radians(az); L*=s.rng.uniform(.92,1.05); B_=s.shoot(a,[math.cos(w)*math.cos(u),math.sin(w)*math.cos(u),math.sin(u)],L,.0092-.0040*t,.10,.026,'turn',1.,.34,1,el=.35,flat=.6,crook=.20); D=catmull(B_,41)
        for f,g in ((.36,1),(.52,-1),(.68,1),(.82,-1)): p=D[int(f*40)]; h=unit(D[int(f*40)+1]-p); y=unit(np.cross([.1,.2,1],h))*g; s.shoot(p,h*.55+y*.85+UP*.1,L*(.46-.22*f)*s.rng.uniform(.85,1.2),.0034,.30,.026,'turn',.95,.25,el=.35,flat=.6,end=2)
    s.ease(BOX['hau'],0.26,0.05); return s.done(A_([.38,.25,.68]),A_([.40,.40,.33])),dict(shape='hau',mat='yuuna',curved=(.35,1.0,.32,.05),foot=.13,L=.066,wide=1.,z0=.26,dark=(.72,.44),tint=(1,1,.95),col=[1.12,1.16,1.22],bend=(.10,.30),stalk=.55,droop=.45,near=((14,.42),(12,.33),(10,.25)),big=(1.,1.14,1.32),sides=7,flowers=4)
def hasunoha():
    s=Sap(61); X=s.stem([[0,0,-.06],[.004,.002,.12],[0,-.004,.32],[.010,.002,.54],[.006,.006,.70],[.012,0,.84],[.010,.004,.93]],[.0180,.0155,.0135,.0115,.0088,.0062,.0044]); C=catmull(X,200); k=0
    for z,n,L,u in ((.36,3,.30,22),(.50,3,.29,26),(.63,3,.25,32),(.75,3,.19,40),(.85,3,.13,50)):
        for j in range(n):
            w=math.radians(j*360/n+k*47+s.rng.uniform(-10,10)); a=C[np.argmin(np.abs(C[:,2]-z-.014*j))]; u_=math.radians(u+s.rng.uniform(-5,5)); l=L*s.rng.uniform(.9,1.1); B_=s.shoot(a,[math.cos(w)*math.cos(u_),math.sin(w)*math.cos(u_),math.sin(u_)],l,.0078,.40,.0165,'turn',1.,.42,1,el=.30,flat=.7,crook=.12); D=catmull(B_,41)
            if l>.2:
                for f,g in ((.42,1),(.60,-1)): p=D[int(f*40)]; h=unit(D[int(f*40)+1]-p); y=np.cross(UP,h)*g; s.shoot(p,h*.6+y*.8+UP*.25,l*.36,.0040,.4,.0165,'turn',.92,.35,el=.30,flat=.7,end=2)
        k+=1
    s.dress(X[-3:],.2,.022,'turn',.95,.3,.35,.7); s.ease(BOX['hasunoha'],0.27,0.085); return s.done(A_([.02,.02,.62]),A_([.36,.30,.36])),dict(shape='hern',mat='hau',L=.100,wide=.76,z0=.27,dark=(.78,.44),tint=(.97,1.06,.85),col=[1.20,1.55,2.04],bend=(.05,.22),stalk=.42,droop=.30,second=.15,near=((8,.55),(6,.35),(4,.10)),big=(1.,1.14,1.22),sides=7,into=.2)
def gajumaru():
    s=Sap(80); X=s.stem([[0,0,-.07],[.006,0,.06],[-.004,.004,.16],[.006,0,.27],[.03,.02,.42],[.02,0,.54],[.034,.02,.64]],[.0235,.0200,.0180,.0165,.0095,.0055,.0016]); C=catmull(X,200)
    for i,(z,az,L,u,r) in enumerate([(.23,6,.60,34,.0096),(.19,88,.58,38,.0092),(.30,146,.36,46,.0084),(.21,198,.52,40,.0088),(.27,262,.62,34,.0096),(.33,318,.36,46,.0084),(.30,44,.38,50,.0062),(.35,118,.36,60,.0062),(.36,180,.35,52,.0060),(.31,232,.38,50,.0062),(.40,300,.36,58,.0060),(.47,20,.30,58,.0050),(.50,200,.30,60,.0050)]):
        a=C[np.argmin(np.abs(C[:,2]-z))]; u,w=math.radians(u),math.radians(az); big=i<6; B_=s.shoot(a,[math.cos(w)*math.cos(u),math.sin(w)*math.cos(u),math.sin(u)],L,r,-.30 if big else -.45,.018,'turn',1.,.26 if big else .2,1,el=.45,flat=.6,crook=.30 if big else .22); D=catmull(B_,41)
        for j,f in enumerate((.30,.48,.66,.84) if big else (.30,.50,.70,.88)):
            g=1 if j%2 else -1; p=D[int(f*40)]; h=unit(D[int(f*40)+1]-p); y=np.cross(UP,h)*g; s.shoot(p,h*.45+y*.8+UP*s.rng.uniform(.15,.7),max(.13,L*(.42-.22*f))*s.rng.uniform(.8,1.15),.0028,-.05,.0110,'turn',1.,.10,el=.45,flat=.65,end=3)
    s.dress(X[-4:],.42,.018,'turn',.95,.05,.45,.6); s.ease(BOX['gajumaru'],0.3,0.055)
    T_=[x[0] for x in s.wood if x[2]==1]
    for i in range(2): D=catmull(T_[[0,4][i]],41)[[22,17][i]]; s.stem([D,[D[0]+.013,D[1]-.004,D[2]*.72],[D[0]-.004,D[1]+.009,D[2]*.42],[D[0]+.009,D[1]+.004,D[2]*.13],[D[0]+.004,D[1]+.008,-.08]],[.0040,.0052,.0038,.0056,.0125],3)
    return s.done(A_([.06,-.02,.40]),A_([.72,.77,.58])),dict(shape='fig',mat='calo',L=.073,wide=.62,z0=.30,dark=(.74,.44),tint=(1.10,1.05,.80),col=[1.00,1.23,1.56],bend=(.03,.16),stalk=.05,near=((4,.52),(3,.48)),big=(1.,1.42,1.85),sides=8,strand=True)
def build(o):
    for g,(st,mk) in enumerate(dict(teriha=teriha,hau=hau,hasunoha=hasunoha,gajumaru=gajumaru).items()):
        s,S=mk(); b=BOX[st]; col=A_(S['col']); u=(.40/M5,)*2; bud={k:{**o.spec['triangles'],**o.spec['states'][st].get('triangles',{})}[k]-4 for k in LV}; ft=A_([0,0,b[5]]); r0=s.wood[0][1][0]
        rt=roots(ft,r0*(.7 if st=='hau' else 1.15),4,31+g,2.2 if st=='hau' else 2.6,.05,.05,.62)
        if st=='hau': rt=[]   # it leans from the ground up: root heads made a heel beside the slanting foot
        if S.get('strand'): rt=[(A_([math.cos(a)*.030,math.sin(a)*.030,-.07]),A_([math.cos(a+.6)*.014,math.sin(a+.6)*.014,.20]),.0125,.0095) for a in (0.3,1.9,3.3,4.9)]
        P0,r_=s.wood[0][:2]; C=catmull(P0,24); rr=np.interp(np.linspace(0,len(P0)-1,24),np.arange(len(P0)),r_); caps=[(C[i],C[i+1],rr[i],rr[i+1],0) for i in range(23)]+[(A_(a,float),A_(c,float),x,y,1+i) for i,(a,c,x,y) in enumerate(rt)]; bk=barkskin(.010,1.5,.7)
        rng=np.random.default_rng(5); n=len(s.P); lum=rng.uniform(.88,1.12,n); age=rng.random(n); fo=rng.uniform(.04,.10,n); bd=rng.uniform(*S['bend'],n); wi=rng.uniform(.9,1.1,n); drp=S.get('droop',.16)*rng.uniform(.5,1.3,n); tw=rng.normal(0,.22,(n,3)); print(st,'places',n,'shoots',len(s.wood))
        thick=sorted([i for i,x in enumerate(s.wood) if x[2]==1],key=lambda i:-max(s.wood[i][1])*np.linalg.norm(s.wood[i][0][-1]-s.wood[i][0][0]))
        for q,l in enumerate(LV):
            o.shape(st,l); w,bg=Bag(),Bag()
            for i,(P,r,k) in enumerate(s.wood):
                if k==0: ring(P,r,(8 if st=='gajumaru' else 9,6,4,3)[q],(S['sides'],5,3,3)[q],w,col*(1,.9,.9,1)[q],u,bk if q==0 else None,caps if q<2 else None)
                elif k==3 and q<3: ring(P,r*(1,1,1.2)[q],(8,4,3)[q],(4,3,3)[q],w,col*(.9,.8,.8)[q],u)
                elif k==1 and i in thick[:(99,12,5,3)[q]]: ring(P,r,(4,3,2,2)[q],3 if q else 4 if max(r)>.0075 else 3,w,col*(.88,.8,.8,1)[q],u,flare=.45 if q<2 else 0)
                elif k==2 and q==0: spike(w,P,max(r[0],.0028)*1.1,col*.66)
            if S.get('strand') and q<2:
                rg=np.random.default_rng(5)
                for i in range(5): c=catmull([x[0] for x in s.wood if x[2]==1][i%6],30)[int(rg.uniform(7,20))]; d=c-[*rg.normal(0,.008,2),rg.uniform(.06,.17)]; cone(w,c,(c+d)/2+[*rg.normal(0,.010,2),0],d,.0026 if q==0 else .0040,[1.0,.88,.78],bend=q==0)
            left=bud[l]-w.tris(); fl=Bag()
            if S.get('flowers') and q<2:
                for k in [k for k in range(n) if s.dep[k]>.80 and s.o[k][2]>.0][:S['flowers']]:
                    c=s.P[k]+s.o[k]*.034; q or cone(fl,s.P[k],s.P[k]+s.o[k]*.008,c-s.o[k]*.010,.0022,hexv('6f8a3a')); F=np.array(frame(c,unit(s.o[k]+[0,-.5,.1])))[:3,:3];
                    R_=.030; w_=hexv('4a0d14'); y_=hexv('ffe23a')*1.1
                    if q: a=np.arange(5)*2*np.pi/5; fl.add(np.vstack([c-F[:,2]*.016,c+(F[:,0]*np.cos(a)[:,None]+F[:,1]*np.sin(a)[:,None])*R_]),[[0,1+j,1+(j+1)%5] for j in range(5)],np.zeros((6,2)),np.vstack([w_*2,np.tile(y_,(5,1))])); continue
                    for j in range(5): z=j*1.2566; r=F[:,0]*math.cos(z)+F[:,1]*math.sin(z); petal(fl,c-F[:,2]*.017,r*.78+F[:,2]*.62,F[:,2]*.78-r*.62+np.cross(F[:,2],r)*.28,R_*1.12,R_*1.02,-.55,w_*.7,y_,rows=3,cup=.22,tip=.62)
                left-=fl.tris(); fl.out('flowers','petal',smooth=180)
            # how many leaves the rest of the budget pays for, and how each is drawn: the outer ones with the rounder outline
            stk=.0020 if S['stalk']>.3 and q==0 else 0
            if q==0:
                (d1,h1),(d2,h2),(d3,h3)=(*S['near'],(3,0.))[:3]; N=min(n,int(left/(d1*h1+d2*h2+d3*h3+(1 if stk else 0)))); r_=np.argsort(np.argsort(-(s.dep[:N]+.25*s.o[:N,2])))/N; det=np.where(r_<h1-1.5/N,d1,np.where(r_<h1+h2-1.5/N,d2,d3))
            else: D_=(0,4 if S.get('curved') else 2,1,1)[q]; N=min(n,left//D_); det=np.full(N,D_)
            big=S['big'][q]*S['L'] if q<3 else .175 if st=='gajumaru' else .150; K=np.arange(N); d=s.D[K]-UP*drp[K,None]; d=unit(d); sz=big*s.S[K]*np.where(s.Y[K]>0,1,1.); up=unit(UP*S.get('sky',.55)+s.o[K]*.80+s.U[K]*.2+tw[K]*1.5); up=up if q<3 else UP+up*.35; base=s.P[K]+d*S['stalk']*S['L']*s.S[K][:,None]*(1 if q<2 else .5)
            c=np.where(age[K]<S.get('second',.40),1,0); c=np.where((s.Y[K]>0)&(s.dep[K]>.5),2,c); c=np.where((age[K]>.992)&(s.Y[K]<1)&(q==0),3,c)
            v=(S['dark'][0]+S['dark'][1]*np.clip(s.o[K,2]*.5+.5,0,1))*(.50+.50*s.dep[K])*lum[K]; t=A_(S['tint']); tn=np.round(np.stack([v*t[0]*(1+tw[K,0]*.25),v*t[1],v*t[2]],1)*64)/64; so=s.o[K]*[1,1,1.1]+[0,0,.15]; rk=K/n
            for D_ in set(det):
                m=det==D_
                if S.get('curved') and q<2: B=S['curved']; fine(bg,base[m],d[m],up[m],sz[m],(sz*S['wide']*wi[K])[m],B[0]+(B[1]-B[0])*age[K][m],B[2]*(.5+fo[K][m]*7),c[m],tn[m],S['shape'],KR[int(D_)],so[m],.2,rk[m],wave=B[3] if q==0 else 0.,twist=tw[K,1][m]*.6); continue
                blades(bg,base[m],d[m],up[m],sz[m],(sz*(S['wide'] if q<3 else .95)*wi[K])[m],bd[K][m],fo[K][m],c[m],tn[m],S['shape'],so[m],int(D_),rk[m],.28,('fine' if S.get('fine') else False) if q<2 else True,S.get('foot',0.))
            if stk: x=unit(np.cross(d,[.2,.1,1.]))*stk; a0=s.P[K]; e=base+d*(S.get('into',.05)*sz)[:,None]-up*.0008; z=np.zeros(N); bg.add(np.stack([a0-x,a0+x,e],1).reshape(-1,3),np.arange(N*3).reshape(-1,3),np.tile([[2.5/4,.3],[2.5/4,.3],[2.5/4,.5]],(N,1)),np.repeat(tn*[1,.9,.8],3,0),np.repeat(unit(s.o[K]+[0,0,.3]),3,0),np.stack([np.tile([0,0,.02],N),np.repeat(K*.618%1,3),np.zeros(N*3),np.repeat(rk,3)],1))
            if l=='shadow': w.add(np.concatenate(bg.v),np.concatenate(bg.f),np.concatenate(bg.uv)); w.out('cast','bark')
            else: w.out('wood','bark',smooth=180); bg.out('leaves',S['mat'],smooth=180)
            print(f'  {l}: {N} leaves, wood {w.tris() if l!="shadow" else 0}')
        settle(o,st,b[:5],S['z0'],b[5],A_([0,0,S['z0']]),again=3)
LV=('near','mid','far','shadow')
