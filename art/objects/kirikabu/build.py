# Stumps of felled trees, one a kind, and the small one of the homestead. Centred on their middle; the island lifts them, so that 4 cm stand in the ground.
#   teriha    deep plated bark, five strong roots, reddish heart
#   hau       two stems grown into one (a waist in the outline, two hearts), pale wood with an olive heart, a sprout from the bark
#   hasunoha  round and smooth, pale grey bark, soft cream wood, few roots
#   gajumaru  a bundle of strands: a deeply lobed outline, thin grey bark, pale, plain wood
#   small     a thumb of hau
# Each was felled the same way: a notch from one side, a cut from the other a little higher, and between them the hinge that tore: a row of splinters.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
from nature import bark_disp
G=lambda x,s: np.exp(-(((x+np.pi)%(2*np.pi)-np.pi)/s)**2)
def lobes(th,at,w,h): return sum(h*k*G(th-a,w) for a,k in at)
K=dict(
 teriha=dict(R=.164,F=.012,H=.28,box=.22,out=lambda t:lobes(t,[(.4,1),(1.7,.8),(2.8,1),(4.1,.9),(5.3,1)],.50,.012),root=lambda t:lobes(t,[(.4,1),(1.7,.8),(2.8,1.05),(4.1,.9),(5.3,1)],.34,.052),bark=(.020,2.6,1.),col=[1,1,1],heart='93603a',sap='dfae74',hs=.70,hinge=.3,seed=1),
 hau=dict(R=.150,F=.012,H=.28,box=.22,out=lambda t:.030*np.cos(2*(t-.5))+lobes(t,[(2.1,-1),(5.2,-1)],.30,.020),root=lambda t:lobes(t,[(.2,1),(.9,.7),(3.5,1),(4.2,.6),(5.4,.5)],.32,.045),bark=(.012,2.0,.8),col=[1.12,1.16,1.22],heart='7d7046',sap='e2c084',hs=.50,hinge=1.9,seed=2,two=.5),
 hasunoha=dict(R=.170,F=.014,H=.28,box=.22,out=lambda t:lobes(t,[(1.,1),(3.6,1)],.8,.004),root=lambda t:lobes(t,[(.9,1),(2.9,.8),(4.8,.9)],.42,.040),bark=(.006,1.4,.40),col=[1.20,1.55,2.04],heart='dcbc7e',sap='f0d9a4',hs=.35,hinge=4.4,seed=3),
 gajumaru=dict(R=.148,F=.008,H=.28,box=.22,out=lambda t:lobes(t,[(.2,1),(1.1,.7),(2.,1.1),(3.,.8),(3.8,1.1),(4.8,.9),(5.6,.7)],.27,.034),root=lambda t:lobes(t,[(.2,1),(1.1,1.3),(2.,1.),(3.,1.2),(3.8,1.),(4.8,1.3),(5.6,1.2)],.24,.034),bark=(.007,1.6,.45),col=[1.00,1.23,1.56],heart='c39a62',sap='e4c690',hs=.55,hinge=2.6,seed=4),
 small=dict(R=.096,F=.003,H=.18,box=.11,out=lambda t:lobes(t,[(1.,1),(3.9,.8)],.6,.004),root=lambda t:lobes(t,[(.6,1),(2.6,.8),(4.6,1)],.42,.010),bark=(.006,1.8,.8),col=[1.12,1.16,1.22],heart='8c7a48',sap='dcb878',hs=.45,hinge=.9,seed=5))
PIC=np.array([0.497,0.266,0.098])   # the mean of the picture `end`, linear: divided out, so that the colours above are the colours seen
def cutline(P,rad,F,hd,off,w):
    """slice the flat cut along both sides of the step, so that the step is a straight break and no zigzag; the ring number rides along as height"""
    m=bmesh.new(); V=[m.verts.new((*p,q)) for p,q in zip(P,rad)]; [m.faces.new([V[i] for i in f]) for f in F]
    for d in(off-w,off+w): bmesh.ops.bisect_plane(m,geom=m.verts[:]+m.edges[:]+m.faces[:],dist=1e-5,plane_co=(*(hd*d),0),plane_no=(*hd,0))
    bmesh.ops.remove_doubles(m,verts=m.verts[:],dist=6e-4); bmesh.ops.triangulate(m,faces=m.faces[:]); bmesh.ops.dissolve_degenerate(m,edges=m.edges[:],dist=2e-4); bmesh.ops.triangulate(m,faces=m.faces[:]); m.verts.index_update(); A=np.array([v.co[:] for v in m.verts]); G=[[v.index for v in f.verts] for f in m.faces]; m.free(); return A[:,:2],A[:,2],G
def build(o):
    for st,S in K.items():
        H,R0,sd=S['H'],S['R'],S['seed']; big=st!='small'; kz=H/.28; ha=S['hinge']; hd=np.array([math.cos(ha),math.sin(ha)]); per=np.array([-hd[1],hd[0]]); col=np.array(S['col']); bd=barkdisp=bark_disp(S['bark'][0],S['bark'][1]); deep=S['bark'][2]; box=S['box']
        off=-.018*kz if big else -.008   # the hinge stands off the middle, towards the notch
        def face_z(p):
            """height of the cut under the top: the notch side lower and leaning, the other cut nearly level"""
            d=p@hd-off; notch=1/(1+np.exp(-(d)/.0025)); return -.004*kz-notch*(.024+.16*np.clip(d,0,1))*kz-(1-notch)*.006*kz*(1+p@per/R0*.5)+.0012*np.array([nz(q[0]*30,q[1]*30,sd) for q in p])
        def ringR(th,z,disp=True):
            t=np.clip((H/2-z)/H,0,1); r=R0+S['out'](th)+S['F']*t+S['root'](th)*t**2.6*(1.0)
            c=np.ones(len(th))
            if disp:
                for j,a in enumerate(th): dd,cc=bd(a,z+sd*3,r[j],np.array([math.cos(a)*r[j],math.sin(a)*r[j],z+sd*3])); r[j]+=dd; c[j]=1-(1-cc)*deep
            return r,c
        def level(l,seg,zs,rf,shrink=1.,plain=False):
            o.shape(st,l); th=np.arange(seg)*2*np.pi/seg; U=np.stack([np.cos(th),np.sin(th)],1); rs=[];cs=[]
            top,_=ringR(th,H/2,l!='shadow'); tz=face_z(U*top[:,None]*.97)+H/2-(.012*kz if l=='shadow' else 0)
            rows=[]
            for i,t in enumerate(zs):   # t: 0 the foot, 1 the cut; the bark follows the cut's own height
                z=-H/2+(tz+H/2)*t; r,c=ringR(th,-H/2+H*t,l!='shadow'); rows.append((r,z,c*(.72+.28*min(1,t*4))))
            if not plain: r,z,c=rows[-1]; rows.append((r-.0008*kz,tz-.005*kz,c*.95)); rows.append((r-.0045*kz,tz-.0010*kz,c*.84)); rows.append((r-.0095*kz,tz,c*.72))
            sd4=[max((r*U[:,k]*g).max() for r,_,_ in rows) for k in(0,1) for g in(1,-1)]   # the foot is eased out to the frozen radius on each of the four sides
            ez=lambda q,k: np.where(q>0,box/sd4[2*k],box/sd4[2*k+1])
            V=[];C=[]
            for r,z,c in rows: w=np.clip((H/2-z)/H,0,1)**1.5; q=U*r[:,None]; V.append(np.column_stack([q[:,k]*(1+(ez(q[:,k],k)-1)*w)*shrink for k in(0,1)]+[z])); C.append(c)
            n=len(V); vs=np.concatenate([np.vstack([v,v[:1]]) for v in V]); cc=np.concatenate([np.append(c,c[0]) for c in C]); reps=max(1,round(2*math.pi*R0/.40)); tt=np.append(th,2*np.pi)/(2*np.pi)*reps
            uv=np.concatenate([np.column_stack([tt,np.append(z,z[0])/.40+.13*sd]) for _,z,_ in rows]); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); a=(i*(seg+1)+j).ravel(); b=Bag(); b.add(vs,np.stack([a,a+1,a+seg+2,a+seg+1],1),uv,cc[:,None]*col*(1 if l=='near' else .92))
            edge=V[-1]
            # the cut: rings, a paler sapwood, a darker heart, a thin dark line of inner bark outside
            two=S.get('two'); P=[];Q=[];ce=np.zeros(2)
            for q in rf: xy=edge[:,:2]*q; P.append(xy)
            P=np.concatenate(P+[ce[None]])
            rad=np.concatenate([np.full(seg,q) for q in rf]+[[0.]]); F=[]
            for r in range(len(rf)-1): F+=[[r*seg+j,r*seg+(j+1)%seg,(r+1)*seg+(j+1)%seg] for j in range(seg)]+[[r*seg+j,(r+1)*seg+(j+1)%seg,(r+1)*seg+j] for j in range(seg)]
            F+=[[(len(rf)-1)*seg+j,(len(rf)-1)*seg+(j+1)%seg,len(P)-1] for j in range(seg)]
            if not plain: P,rad,F=cutline(P,rad,F,hd,off,.0035*kz)
            z=face_z(P)+H/2-(.012*kz if l=='shadow' else 0); rim=rad>.9999; an=np.arctan2(edge[:,1],edge[:,0]); z[rim]=np.interp(np.arctan2(P[rim,1],P[rim,0]),*(q[np.argsort(an)] for q in(an,edge[:,2])),period=2*np.pi)
            heart,sap=[hexv(S[k])/PIC for k in('heart','sap')]; wob=np.array([nz(p[0]*14,p[1]*14,sd+3.) for p in P])*.10
            if two is None: hr=rad; u0=P/.36*(.17/R0)*.98
            else: c1=np.array([math.cos(two),math.sin(two)])*.072; d1,d2=np.linalg.norm(P-c1,axis=1),np.linalg.norm(P+c1,axis=1); hr=np.minimum(d1,d2)/.105; u0=np.where((d1<d2)[:,None],P-c1,P+c1)/.25
            ca,sa=math.cos(sd*2.3),math.sin(sd*2.3); u0=u0@np.array([[ca,-sa],[sa,ca]])   # no two kinds cracked alike
            k=np.clip((hr+wob-S['hs'])/.10,0,1); cl=(heart*(1-k[:,None])+sap*k[:,None]); ln=(rad>.955)&(rad<.999); cl[rad>=.999]*=.78; cl[ln]*=.88   # gentle on purpose: seen edge-on, a pixel reads the colour from beyond the rim, and a steep change overshoots into a blue flash
            d=P@hd-off; cl*=(1-.20*np.exp(-(d/.008)**2))[:,None]   # the step lies in its own shade
            e=Bag(); e.add(np.column_stack([P,z]),np.array(F),u0+.5,cl)
            return b,e,edge
        def splinters(e,n,hi,w,seed):
            """the hinge: torn fibres standing in a row, leaning every way, tallest in the middle"""
            rng=np.random.default_rng(seed)
            for t in np.linspace(-.80,.80,n):
                y=(t+rng.uniform(-.3,.3)/n)*R0*(.95 if not S.get('two') else .8); c=hd*(off+rng.normal(0,.0022))+per*y; z=face_z(c[None])[0]+H/2-.010*kz; h=hi*rng.uniform(.35,1.)*(1-.45*t*t)*kz; lean=hd*rng.normal(0,.0035)+per*rng.normal(0,.004); ww=w*rng.uniform(.6,1.2)*kz; th=.0022*kz
                top=min(z+h,H/2-.0003); A=[c-per*ww-hd*th,c+per*ww-hd*th,c+per*ww+hd*th,c-per*ww+hd*th]; B=[c+lean-per*ww*.35-hd*th*.4,c+lean+per*ww*.5+hd*th*.4]
                v=np.array([[*q,z] for q in A]+[[*B[0],top],[*B[1],top-h*rng.uniform(.05,.45)]]); f=[[0,1,5],[0,5,4],[1,2,5],[2,3,4],[2,4,5],[3,0,4]]; uv=np.column_stack([v[:,:2]@per*3+.5,(v[:,2])*1.5+.5]); e.add(v,f,uv,np.tile(hexv(S['sap'])/PIC*rng.uniform(.75,1.15),(6,1)))
        def sprout(det):
            """hau comes again from the stump: two hands of young leaves on short stalks"""
            lb,st_=Bag(),Bag()
            for a,z in((5.25,.012),(2.05,-.020)):   # in the waist, where there is room inside the frozen round
                q=np.array([math.cos(a),math.sin(a),0.]); r,_=ringR(np.array([a]),z); t=np.array([-q[1],q[0],0]); c0=q*(r[0]-.006)+[0,0,z-.050]; g=.7 if a>4 else -.6; J=np.array([c0,c0+q*.018+t*.004*g+[0,0,.020],c0+q*.024+t*.012*g+[0,0,.052],c0+q*.026+t*.016*g+[0,0,.086]])
                for i in range(3): cone(st_,J[i]-(J[i+1]-J[i])*.1,(J[i]+J[i+1])/2,J[i+1]+(J[i+1]-J[i])*.25,.0036-.0007*i,hexv('8fae4a'))
                D=[unit(q*.35+t*.95+[0,0,.10]),unit(q*.35-t*.95+[0,0,.25]),unit(q*.55+t*.70+[0,0,.55]),unit(q*.30-t*.55+[0,0,.80])]; Pn=[J[1]+D[0]*.012,J[1]*.4+J[2]*.6+D[1]*.012,J[2]+D[2]*.010,J[3]+D[3]*.004]
                if det>3: [cone(st_,o,(o+p)/2,p+d*.004,.0016,hexv('8fae4a')) for o,p,d in zip((J[1],J[1]*.4+J[2]*.6,J[2],J[3]),Pn,D)]
                blades(lb,Pn,D,[unit(q*.8+[0,0,.7]),unit(q*.8+[0,0,.7]),unit(q*.5+[0,0,.9]),unit(q+[0,0,.4])],[.058,.050,.044,.030],[.054,.046,.040,.024],[.30,.30,.25,.2],[.06]*4,[0,1,0,2],[[.95,1.,.85]]*4,'hau',[q]*4,det)
            if det>3: st_.out('stalk','stem',smooth=180)
            lb.out('sprout','hau',smooth=180)
        zs=[0,.10,.20,.31,.44,.59,.75,.90]; b,e,_=level('near',52 if big else 40,zs,[1,.965,.90,.70,.45,.2])
        splinters(e,16 if st=='hau' else 20 if big else 12,.017,.0052,sd+9); b.out('bark','bark',smooth=180); e.out('cut','end',smooth=35)
        if st=='hau': sprout(6)
        b,e,_=level('mid',22 if big else 18,[0,.20,.55],[1,.94,.5]); splinters(e,9 if big else 6,.030,.012,sd+9); b.out('bark','bark',smooth=180); e.out('cut','end',smooth=35)
        if st=='hau': sprout(3)
        b,e,_=level('far',14 if st=='hau' else 18,[0,.35,1.],[1.],plain=True); b.out('bark','bark',smooth=180); e.out('cut','end',smooth=35)
        if st=='hau': sprout(2)
        b,e,_=level('shadow',11,[0,.35,1.],[1.],.955,True); b.add(np.concatenate(e.v),np.concatenate(e.f),np.concatenate(e.uv)); b.out('cast','bark')
