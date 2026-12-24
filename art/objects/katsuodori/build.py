import sys; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
from bird import *
# Brown booby. Dark chocolate above and over the head, neck and breast, cut off in a clean line from the white belly; the underwing white in the middle with
# brown margins and a dark hand; a long pale dagger of a bill running into bare yellowish skin about a pale eye; pale yellow webbed feet; a long wedge of a tail.
B=Bird('booby'); f=B.f; COCO=hexc('43362c'); DARK=hexc('2b231e'); WARM=hexc('6f5e4e'); WHITE=hexc('f2efe6'); HORN=hexc('d9d2ae'); SKIN=hexc('c9c98a'); FOOT=hexc('d8cd84')
def p_body(u,v,P,N):
    t=B.tv(v); up=N[...,1]; n1=fbm(P,50,4,1); n2=fbm(P,300,3,2); h,lip,r=scales(u+.004*n1,v,28,58,4,arc=.5,thin=.13); neck=ss(t,.70,.78); c=mixc(COCO,WARM,ss(n1+.3*n2,-.1,.9)*.45*(1-neck)); c=mixc(c,DARK,.55*neck); c=mixc(c,WARM,.20*lip*(1-neck*.9)*ss(n1,-.6,.5))
    z=P[...,2]+.4*P[...,1]; cut=ss(z+.0010*n2,B.chest-.002,B.chest+.0015); dn=ss(up+.10*n1,.12,-.02); bel=np.maximum(dn*(1-cut),0)*ss(t,-.02,.02); w=mixc(WHITE*np.ones(3),hexc('d6cfc0'),.35*ss(n1,.1,.8)); c=mixc(c,w,bel)
    e=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)-B.eye; e=e/B.er; y,zz=e[...,1],e[...,2]; bare=ss(np.hypot(np.maximum(np.abs(y+1.0+.25*np.maximum(zz,0))-1.0-.3*np.maximum(zz,0),0),np.minimum(zz+.2,0)*1.0)+.10*n2,1.85,1.5)*ss(zz,-3,-.2); bare=np.maximum(bare,ss(t,.975,.99)); bare=np.maximum(bare,ss(t,.905,.93)*ss(up,-.55,-.75)); c=mixc(c,mixc(SKIN*np.ones(3),hexc('a9b08a'),ss(n2,-.3,.6)),bare)
    dk=np.exp(-((np.hypot(y,zz)-1.35)/.32)**2); c=mixc(c,hexc('6b7a72'),.7*dk*bare); return c*(.93+.10*h*(1-bare)+.03*n2)[...,None],(.00012*h+.00005*n2)*(1-bare)-.00012*dk*bare
def p_wing(S,v,P,N):
    q=B.sec(v); top=ss(q,-.05,.05); p=B.plume(S,q); X=B.vane(p,p,S); u=p['u']; n1=fbm(uvp(S*9,u*3),1,4,5); fl=X['fl']; n=p['n']; j=_h(np.stack([n,n*0,n*0],-1),3)-.5
    c=mixc(COCO,WARM,(.30+.35*n1)*(1-fl)); c=mixc(c,DARK,fl*(.35+.6*ss(n,16,21))); c=mixc(c,WARM*1.12,.62*X['lip']*(.6+.5*n1)); c=mixc(c,WARM,.45*fl*ss(p['fr'],.80,.96)); c=c*(1-.24*X['edge']+.10*X['shaft']-.16*fl*ss(p['fr'],1.,.2)+.035*X['barb']+.10*j*fl)[...,None]
    # beneath: brown along the front, the hind feathers greyer, the hand dark, white between
    mid=ss(u+.02*n1,.13,.20)*ss(S,.80,.60)*ss(u+.03*np.sin(p['fr']*np.pi)-.12*ss(S,.45,.72),.80,.68); b=mixc(COCO,hexc('8b7d6e'),.55*fl+.15*n1); b=mixc(b,hexc('6d6054'),.4*ss(S,.6,.8)); b=mixc(b,WHITE,mid); b=mixc(b,COCO,.55*X['lip']*mid*ss(u,.27,.16)); b=b*(1-(.14+.12*(1-mid))*X['edge']-.05*X['shaft']+.025*X['barb'])[...,None]; return mixc(b,c,top),X['h']*1.2
def p_tail(top):
    def g(u,v,P,N): q=2*u-1; k=(q+1)*6; fr=np.abs(k%1); fr=np.where(q>0,fr,1-fr); e=np.minimum(fr,1-fr); edge=np.exp(-(e/.07)**2); sh=np.exp(-((fr-.4)/.05)**2); barb=noise(uvp(k*30+v*8*np.where(fr<.4,-1,1),v*30),1,3); c=mixc(COCO,DARK,ss(v,.1,.6)) if top else mixc(COCO,hexc('7a6a5c'),.5+0*v); c=mixc(c,WARM,.35*ss(fr,.8,.96)); c=c*(1-.28*edge+.10*sh+.03*barb)[...,None]; cov=ss(v,.24,.14); c=mixc(c,COCO if top else WHITE,.9*cov); return c,.00026*(1-edge)*(1-cov)+.00006*sh+.00002*barb
    return g
def p_bill(u,v,P,N):
    k=np.clip(v*1.06-.06,0,1); a=u*T2; s=np.sin(a); n1=fbm(uvp(u*3,v*9),1,3,8); gape=np.exp(-((s+.12)/.075)**2)*ss(k,.98,.7); gr=np.exp(-((s-.42)/.07)**2)*ss(k,.03,.10)*ss(k,.92,.6); c=mixc(SKIN,HORN,ss(k+.06*n1,.02,.22)); c=mixc(c,hexc('b9b6a6'),.55*ss(k+.1*n1,.62,1.)); c=mixc(c,hexc('8fa09a'),.35*ss(k,.16,.0)*ss(s,.1,.7)); return c*(1+.06*n1-.42*gape-.16*gr)[...,None],-.00030*gape-.00016*gr
def p_foot(u,v,P,N):
    q=2*u-1; toe=np.abs(np.cos(q*np.pi)); n1=fbm(uvp(u*8,v*14),1,3,9); web=ss(v,.32,.5)*(1-toe**3); sc=ss(np.abs(((v*36)%1)-.5),.5,.3)*(1-web); vein=np.abs(np.sin((q*7+v*3)*np.pi)); c=mixc(FOOT*np.ones(3),hexc('b9b57a'),web*.6); c=c*(.86+.12*sc+.08*n1-.05*vein*web)[...,None]; c=mixc(c,hexc('8d8468'),ss(v,.965,.985)*(1-web)*.8); return c,.00018*sc+.00035*(1-web)
def p_eye(u,v,P,N): d=1-v; n1=noise(uvp(u*24,v*2),1,3); c=mixc(hexc('0b0a0a')*np.ones(P.shape),mixc(hexc('ddd9b8'),hexc('b3b493'),.4+.4*n1),ss(d,.36,.44)); return mixc(c,hexc('3b4038'),ss(d,.82,.92)),0*v
from skin import _h
_v=B.vane
def vane(p,_,S): return _v(p,S)
B.vane=vane
def build(o):
    K=Skin('katsuodori',1024,rough=.66,nstr=1.,spec=.6); K.patch('wing',(0,0,1,.44),B.wing,p_wing,flip=None); K.patch('body',(.0,.44,.42,.56),B.body,p_body,wrap=True); K.patch('tailT',(.42,.44,.22,.38),B.tailf(1),p_tail(1),flip=None); K.patch('tailB',(.64,.44,.18,.38),B.tailf(-1),p_tail(0),flip=None)
    K.patch('bill',(.82,.44,.18,.30),B.bill,p_bill,wrap=True); K.patch('footT',(.42,.82,.18,.18),B.foot(1),p_foot,flip=None); K.patch('footB',(.60,.82,.18,.18),B.foot(-1),p_foot,flip=None); K.patch('eye',(.82,.74,.12,.12),B.eyef,p_eye,wrap=True); settle(K); K.paint(__file__); assemble(o,B,K.P,dict(whole={}))
