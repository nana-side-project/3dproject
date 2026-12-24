import sys; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
import bird; from bird import *
# Terns. Black-naped: white, a breath of grey on the back, a black band from before the eye round the nape, bill and feet black.
# Roseate: a whole black cap, pale grey mantle, orange-red bill with a dark tip, red feet, a blush on the breast. Both: narrow angled wings, long forked tail.
B=Bird('tern'); f=B.f; WHITE=hexc('f4f4f1'); PEARL=hexc('c9d0d8'); GREY=hexc('a3adb8'); INK=hexc('131417'); SOOT=hexc('4c5058')
def eyeish(P): e=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)-B.eye; return e/B.er
def p_body(ros):
    def g(u,v,P,N):
        t=B.tv(v); up=N[...,1]; n1=fbm(P,70,4,1); n2=fbm(P,420,3,2); h,lip,r=scales(u,v,26,46,4,arc=.5,thin=.14); back=ss(up+.12*n1,.05,.55); c=mixc(WHITE*np.ones(3),GREY if ros else PEARL,back*ss(t,.80,.72)*(.95 if ros else .85))
        if ros: c=mixc(c,hexc('f3dcd8'),.45*ss(up,.1,-.6)*ss(t,.25,.5)*ss(t,.80,.66))
        e=eyeish(P); y,z=e[...,1],e[...,2]; w=.10*n2; bar=fbm(uvp(u*60,t*9),1,3,4); td=t+.075*ss(up,.5,1.)**1.5-.012+.012*bar; nape=ss(td,.757,.785)
        if ros: cap=ss(y+.10*z+w,-.75,-.35)*nape*ss(P[...,2],B.bb[1]+.002,B.bb[1]-.003); cap=np.maximum(cap,ss(up,.55,.8)*ss(td,.757,.785)*ss(t,.99,.96))
        else:   # the band: a point before the eye, through it, broad at the nape, the crown left white
            hf=.16+.42*ss(z,2.2,-.5)+.75*ss(z,-.5,-5.)+.9*ss(z,-3.5,-7.); mid=.15-.10*z-.02*z*z*0; mid=np.where(z<0,.15+.16*np.minimum(-z,5.),.15-.10*z); cap=ss(np.abs(y-mid)+w,hf+.25,hf-.25)*ss(z+w,2.5,1.9)*ss(td,.757,.782); cap=np.maximum(cap,ss(td,.757,.780)*ss(t+.004*n2,.812,.794)*ss(up,.30,.55))
        c=mixc(c,INK,cap); lid=np.exp(-((np.linalg.norm(e*[.0,1,1],axis=-1)-1.2)/.2)**2)*ss(np.abs(P[...,0]),B.eye[0]*.6,B.eye[0]*.8)*ss(N[...,1],-.2,.1); c=mixc(c,hexc('8d8f94'),.55*lid*cap); return c*(.965+.05*h*(1-cap)+.02*n2)[...,None],.00011*h+.00005*n2
    return g
def p_wing(S,v,P,N):
    q=B.sec(v); top=ss(q,-.06,.06); p=B.plume(S,q); X=B.vane(p,p,S); n1=fbm(uvp(S*9,p['u']*3),1,4,5); u=p['u']; dk=ss(p['n']+p['fr'],24.2,28.)   # the outer primaries silvered dark on the leading web
    c=mixc(WHITE*np.ones(3),PEARL*.985,(.80+.2*n1)*ss(u,-.05,.10)); c=mixc(c,GREY,.45*X['fl']*ss(p['n'],15,22)); c=mixc(c,SOOT,.75*dk*X['fl']*ss(p['fr'],.42,.28)*ss(p['w'],.0,.2)); c=mixc(c,WHITE,.6*X['fl']*ss(p['fr'],.75,.95)); c=mixc(c,WHITE,.7*X['lip'])
    c=c*(1-.20*X['edge']-.06*X['shaft']-.13*X['fl']*ss(p['fr'],1.,.25)+.02*X['barb']-.05*X['big']*(1-X['lip']))[...,None]; c=mixc(c,WHITE,.9*ss(u,.035,.0))
    b=mixc(WHITE*np.ones(3),hexc('dfe2e4'),.55*X['fl']); b=mixc(b,hexc('9a9ea4'),.55*dk*X['fl']*ss(p['w'],.72,.98)); b=b*(1-.12*X['edge']-.04*X['shaft']-.10*X['fl']*ss(p['fr'],.2,1.)+.015*X['barb']-.03*X['cov']*0-.04*(1-X['lip'])*(1-X['fl']))[...,None]; return mixc(b,c,top),X['h']
B_v=B.vane
def vane(p,_,S): d=B_v(p,S); d['cov']=p['cov']; return d
B.vane=vane
def p_tail(top):
    def g(u,v,P,N):
        q=2*u-1; k=(q+1)*6; fr=np.abs(k%1); fr=np.where(q>0,fr,1-fr); e=np.minimum(fr,1-fr); edge=np.exp(-(e/.07)**2); sh=np.exp(-((fr-.4)/.05)**2); barb=noise(uvp(k*30+v*8*np.where(fr<.4,-1,1),v*30),1,3); c=mixc(WHITE*np.ones(3),PEARL,(.65 if top else .15)*ss(np.abs(q),1.,.4)); c=c*(1-.22*edge-.10*sh+.02*barb)[...,None]; cov=ss(v+.10*np.cos(k*np.pi*2)*.3,.26,.18); c=mixc(c,WHITE,.8*cov); return c,.00022*(1-edge)*(1-cov)+.00006*sh+.00002*barb
    return g
def p_bill(ros):
    def g(u,v,P,N):
        k=np.clip(v*1.06-.06,0,1); a=u*T2; n1=fbm(uvp(u*3,v*9),1,3,8); gape=np.exp(-((np.sin(a)+.10)/.10)**2)*ss(k,.97,.6); nos=np.exp(-((k-.24)/.05)**2)*np.exp(-((np.sin(a)-.42)/.16)**2)
        c=mixc(hexc('d9502a')*np.ones(3),hexc('2a1512'),ss(k+.05*n1,.72,.93)) if ros else mixc(hexc('17181b')*np.ones(3),hexc('9a8f7c'),.55*ss(k,.94,.99)); return c*(1+.08*n1-.45*gape-.5*nos)[...,None],-.00016*gape-.00016*nos
    return g
def p_foot(ros):
    def g(u,v,P,N):
        q=2*u-1; toe=np.abs(np.cos(q*np.pi)); n1=fbm(uvp(u*8,v*14),1,3,9); web=ss(v,.32,.5)*(1-toe**3); c=hexc('cf3f24') if ros else hexc('1f2023'); c=c*np.ones(P.shape); sc=ss(np.abs(((v*34)%1)-.5),.5,.3)*(1-web); c=c*(.82+.14*sc+.1*n1-.12*web)[...,None]; c=mixc(c,hexc('16110f'),ss(v,.965,.985)*(1-web)*.8); return c,.00010*sc+.0002*(1-web)
    return g
def p_eye(u,v,P,N): d=1-v; c=mixc(hexc('0a090a')*np.ones(P.shape),hexc('1d1613'),ss(d,.42,.55)*ss(d,.95,.8)); return c,0*v
def build(o):
    K=Skin('ajisashi',1024,rough=.72,nstr=1.,spec=.55); K.patch('wing',(0,0,1,.40),B.wing,p_wing,flip=None)
    for k,x,ros in(('body',.0,0),('bodyR',.30,1)): K.patch(k,(x,.40,.30,.42),B.body,p_body(ros),wrap=True)
    K.patch('tailT',(.60,.40,.20,.42),B.tailf(1),p_tail(1),flip=None); K.patch('tailB',(.80,.40,.20,.42),B.tailf(-1),p_tail(0),flip=None)
    for k,x,ros in(('bill',.0,0),('billR',.12,1)): K.patch(k,(x,.82,.12,.18),B.bill,p_bill(ros),wrap=True)
    for i,(k,sd,ros) in enumerate((('footT',1,0),('footB',-1,0),('footTR',1,1),('footBR',-1,1))): K.patch(k,(.24+.14*i,.82,.14,.18),B.foot(sd),p_foot(ros),flip=None)
    K.patch('eye',(.80,.82,.10,.10),B.eyef,p_eye,wrap=True); settle(K)
    K.paint(__file__); assemble(o,B,K.P,dict(whole={},roseate=dict(body='bodyR',bill='billR',footT='footTR',footB='footBR')))
