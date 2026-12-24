# The fourteen kinds: proportions, fin counts and markings. Body depth, fins and markings after FishBase, the FAO species guides, Fishes of the Andaman Sea (Kahaku) and the Australian Museum; colours start from src/data/locations.ts.
from fishpaint import *
A3=lambda *k:np.array(k,F32)
def flat(p,c): return np.ones(p['s'].shape+(3,),F32)*np.asarray(c,F32)
def band(x,c,w,q=.006): return 1-S(w-q,w+q,abs(x-c))
def out_(p): return p['out'] if 'out' in p else np.zeros_like(p['s'])
isfin=lambda p:p['part']!='body'
spiny=lambda n,s0,s1,h,rake=.4,dip=.3,**k:dict(n=n,s=(s0,s1),h=h,rake=rake,dip=dip,**k)
soft=lambda n,s0,s1,h,rake=.8:dict(n=n,s=(s0,s1),h=h,rake=rake,cols=min(n,11))
def sym(k): return [[-a,s,-y] for a,s,y in reversed(k) if a>0]+k
def thread(p,c): r=p['ray']; return np.clip(flat(p,c)*(.94+.10*np.exp(-((r-.5)/.16)**2)-.05*vn(p['s']*40,p['y']*40))[...,None],0,1),.002*np.exp(-((r-.5)/.2)**2)
K={}; P={}
def kind(id_,**k):
    def g(fn): K[id_]=k; P[id_]=fn; return fn
    return g
# ---------- 1 false clownfish: XI spines, a dip, 14 soft rays; three white bars, the middle one bulging towards the head; thin black edges
kind('ocellaris',end=.775,wide=.48,full=.86,body=[[0,.014,-.016,.012],[.02,.043,-.044,.034],[.055,.080,-.074,.052],[.11,.116,-.106,.066],[.20,.150,-.142,.076],[.32,.165,-.164,.077],[.45,.154,-.156,.066],[.58,.118,-.120,.045],[.68,.082,-.084,.026],[.74,.067,-.069,.013],[.775,.063,-.065,.004]],
 mouth=dict(s=.040,y=-.004,slope=-.30,lip=.007,open=.004),eye=dict(s=.098,y=.047,r=.027,iris=(.88,.40,.10),pupil=.52,rim=(.25,.08,.03)),gill=.212,
 dorsal=[spiny(11,.205,.485,[(0,.040),(.3,.070),(.7,.064),(1,.044)],.45,.13,soft=soft(13,.505,.700,[(0,.052),(.35,.098),(.7,.104),(1,.050)],[(0,.5),(1,1.1)]))],
 anal=[spiny(2,.505,.525,[(0,.035),(1,.052)],.5,.15,soft=soft(11,.540,.690,[(0,.065),(.4,.096),(.75,.096),(1,.045)],[(0,.5),(1,1.0)]))],
 tail=dict(keys=sym([[0,.953,0],[.45,.943,.062],[.72,.921,.094],[.88,.893,.110],[1,.850,.104]]),n=17,rays=15),
 pect=dict(s=.232,y=-.040,fan=[[-72,.090],[-40,.135],[0,.158],[40,.140],[75,.092]],open=42,root=.026,cup=.012),pelvic=dict(s=.245,fan=[[-62,.09],[-42,.135],[-15,.10],[5,.06]],open=16,root=.010))(None)
def ocellaris(p):
    s,y=p['s'],p['y']; O=A3(.965,.46,.075); W=A3(.955,.955,.93); B=A3(.05,.035,.04); part=p['part']; c=flat(p,O); c=mix(c,(.90,.34,.05),S(.05,.17,y)*.7); c=mix(c,(.99,.60,.16),S(-.02,-.15,y)*.6)
    if part in('pect','pelvic'):
        c=mix(c,(.93,.36,.06),S(.5,.0,p['out'])*.5); c=mix(c,(.98,.60,.18),S(.45,.85,p['out'])*.5); return rays(p,c,1.,.20,edge=B,edgek=.95,edgew=.10 if part=='pect' else .16)
    if part!='tail':
        q=lambda c0,w,up:(c0,w)
        b1=abs(s-(.178+.10*np.clip(y,-.3,.3)+.25*y*y))-(.030-.010*S(.05,.15,abs(y))); b2=abs(s-(.455-.052*np.exp(-((y+.010)/.055)**2)))-(.034+.030*np.exp(-((y+.012)/.060)**2)*.85-.006*S(.1,.2,abs(y))); b3=abs(s-(.722+.0*y))-.026
        d=np.minimum(np.minimum(b1,b2),b3) if part=='body' else np.where(y>0,np.minimum(b2,b3+.02*0),b3)
        wob=.004*(vn(s*60,y*60)-.5); d=d+wob; c=mix(c,B,1-S(.007,.011,d)); c=mix(c,W,1-S(-.0015,.0015,d))
    if part=='body': return skin(p,c,rows=(50,20),scale=.05,edge=.055,lips=(.96,.52,.16),gill=.30,lateral=.12,relief=.7)
    if part=='tail': c=mix(c,W,S(.795,.780,s)*0)
    return rays(p,c,1.,.18,edge=B,edgek=.96,edgew=.13 if part=='tail' else .20)
P['ocellaris']=ocellaris
# ---------- 2 blue-green chromis: XII, deep fork, a blue line from the eye to the lip
kind('chromis',end=.790,full=.95,body=[[0,.012,-.014,.009],[.02,.038,-.036,.025],[.055,.076,-.068,.040],[.12,.118,-.110,.052],[.22,.153,-.152,.058],[.34,.165,-.170,.056],[.46,.150,-.156,.048],[.58,.112,-.116,.034],[.68,.070,-.072,.020],[.75,.048,-.049,.010],[.79,.046,-.047,.004]],
 mouth=dict(s=.036,y=.004,slope=-.45,lip=.005,open=.004),eye=dict(s=.092,y=.030,r=.031,iris=(.62,.80,.78),pupil=.50,rim=(.18,.42,.46)),gill=.215,
 dorsal=[spiny(12,.225,.525,[(0,.040),(.3,.066),(.8,.055),(1,.045)],.6,.15,soft=soft(10,.540,.660,[(0,.055),(.3,.095),(.7,.060),(1,.034)],[(0,.9),(.4,1.1),(1,1.4)]))],
 anal=[spiny(2,.500,.525,[(0,.028),(1,.058)],.6,.15,soft=soft(10,.540,.655,[(0,.075),(.3,.092),(.7,.055),(1,.032)],[(0,.8),(1,1.4)]))],
 tail=dict(keys=sym([[0,.868,0],[.35,.895,.044],[.7,.955,.100],[.92,1.0156,.146],[1,.985,.140]]),n=19,rays=17,curve=.07),
 pect=dict(s=.232,y=-.020,fan=[[-46,.080],[-15,.125],[18,.150],[42,.110]],open=30,root=.017),pelvic=dict(s=.245,fan=[[-46,.06],[-34,.165],[-14,.085],[2,.05]],open=12,root=.008))(None)
def chromis(p):
    s,y=p['s'],p['y']; part=p['part']; c=flat(p,(.44,.80,.74)); c=mix(c,(.36,.71,.60),S(.03,.15,y)*.8); c=mix(c,(.66,.90,.90),S(-.02,-.13,y)*.85); c=mix(c,(.40,.78,.84),(1-S(.0,.05,abs(y-.01)))*.35)
    if part=='body':
        c=mix(c,(.10,.50,.88),np.exp(-((y-.026-.02*(.09-s)/.09)/.0040)**2)*S(.012,.03,s)*(1-S(.062,.072,s))*.9); return skin(p,c,rows=(28,11),scale=.09,edge=.13,rim=(.76,.95,.90),rimk=.30,head=.5,gill=.28,lateral=.10,cheek=1)
    c=mix(flat(p,(.55,.84,.82)),(.74,.92,.93),S(.2,1.,out_(p)))
    if part=='tail': c=mix(c,(.36,.66,.72),S(.72,.95,abs(y)/(.02+(s-.79)*.75+.03))*.55)
    if part=='pect': c=mix(flat(p,(.50,.76,.76)),(.66,.84,.85),out_(p)); c=mix(c,(.28,.52,.62),S(.12,.0,out_(p))*.6)
    return rays(p,c,1.,.15,web=(.80,.94,.95),webk=.35)
P['chromis']=chromis
# ---------- 3 humbug: XII, three black bars (chin to nape through the eye, back to pelvics, rear), tail clear and whitish
kind('mitsuji',end=.765,full=.90,body=[[0,.012,-.014,.010],[.015,.042,-.040,.030],[.045,.095,-.082,.046],[.10,.158,-.140,.060],[.18,.208,-.195,.070],[.30,.230,-.230,.072],[.43,.212,-.216,.063],[.55,.158,-.162,.046],[.65,.098,-.100,.028],[.72,.068,-.070,.014],[.765,.064,-.066,.004]],
 mouth=dict(s=.032,y=-.006,slope=-.40,lip=.006,open=.003),eye=dict(s=.092,y=.052,r=.033,iris=(.20,.13,.08),pupil=.56,rim=(.03,.03,.03)),gill=.215,
 dorsal=[spiny(12,.200,.500,[(0,.050),(.35,.082),(1,.062)],.45,.15,soft=soft(12,.515,.655,[(0,.068),(.4,.105),(.75,.080),(1,.036)],[(0,.5),(1,1.3)]))],
 anal=[spiny(2,.470,.500,[(0,.040),(1,.070)],.5,.15,soft=soft(11,.515,.650,[(0,.082),(.4,.112),(.75,.080),(1,.034)],[(0,.5),(1,1.3)]))],
 tail=dict(keys=sym([[0,.918,0],[.4,.926,.050],[.75,.953,.108],[1,.918,.122]]),n=17,rays=15),
 pect=dict(s=.232,y=-.028,fan=[[-52,.080],[-18,.120],[16,.140],[45,.105]],open=34,root=.019),pelvic=dict(s=.250,fan=[[-56,.075],[-44,.170],[-22,.10],[-4,.05]],open=10,root=.010))(None)
def mitsuji(p):
    s,y=p['s'],p['y']; part=p['part']; W=A3(.935,.940,.925); B=A3(.030,.030,.036); c=flat(p,W)
    if part=='pect': return rays(p,mix(flat(p,(.70,.73,.75)),(.82,.85,.87),out_(p)),1.,.22)
    if part=='pelvic': return rays(p,flat(p,B),1.,.2,web=(.09,.09,.11),webk=.5)
    if part=='tail': c=mix(flat(p,(.84,.87,.87)),(.93,.95,.96),S(.1,.8,out_(p))); return rays(p,c,1.,.17,web=(.96,.97,.98),webk=.4)
    w=.006*(vn(s*50,y*50)-.5); b1=abs(s-(.088+.62*np.clip(y-.02,0,.3)**1.15+.10*np.clip(-y,0,.2)))-(.046+.05*np.clip(y,0,.2)); b2=abs(s-(.392+.20*np.clip(y,0,.35)-.16*np.clip(-y,0,.3)))-(.052+.10*np.clip(y,0,.3)); b3=abs(s-(.612+.02*np.clip(y,0,.3)))-(.050-.045*S(.14,.02,abs(y))*0)
    d=np.minimum(np.minimum(b1,b2),b3)+w
    if part=='dorsal0': d=np.minimum(d,(1-p['out'])*.10-.022-.03*S(.24,.20,s)); d=np.where(s>.70,.05,d)
    if part=='anal0': d=np.minimum(b2,np.where(s<.70,-.01,.05)); d=np.where((s<.52)&(p['out']<.4),.02,d)*1.
    c=mix(c,B,1-S(-.004,.004,d))
    if part=='body': c=mix(c,(.42,.32,.24),S(.030,.010,s)*S(-.03,.02,y)*.0); c=mix(c,(.80,.76,.70),(1-S(.02,.045,np.hypot(s-.05,(y-.075)*.8)))*.0); return skin(p,c,rows=(27,13),scale=.05,edge=.07,rim=(.16,.17,.20),rimk=.0,head=.6,gill=.22,lateral=.10)
    return rays(p,c,1.,.15)
P['mitsuji']=mitsuji
# ---------- 4 scissortail sergeant, 5 Indo-Pacific sergeant: XIII, five bars; the first with a black stripe along each tail lobe, the second with a yellow back
def serg(yel,lobes): 
    def f(p):
        s,y=p['s'],p['y']; part=p['part']; c=flat(p,(.80,.87,.86)); c=mix(c,(.62,.74,.70) if not yel else (.90,.82,.30),S(.03,.13,y)*(.75 if not yel else .92)); c=mix(c,(.93,.95,.95),S(.0,-.12,y)*.8); B=A3(.055,.065,.085)
        if part=='pect': c=mix(flat(p,(.62,.68,.70)),(.76,.82,.84),out_(p)); c=mix(c,B,S(.10,.02,out_(p))*S(.0,.01,y)*.85); return rays(p,c,1.,.22)
        if part=='pelvic': return rays(p,mix(flat(p,(.84,.88,.88)),(.55,.62,.64),out_(p)*.5),1.,.15)
        if part=='tail':
            c=flat(p,(.78,.84,.84) if lobes else (.62,.68,.70)); c=mix(c,(.90,.93,.93),S(.2,1,out_(p))*.6)
            if lobes: r=abs(p['ray']/17*2-1); c=mix(c,B,(1-S(.13,.20,abs(r-.70)))*S(.0,.08,out_(p))*.96)
            else: c=mix(c,(.40,.45,.48),S(.55,.95,abs(p['ray']/17*2-1))*.55)
            return rays(p,c,1.,.18)
        d=9.
        for c0,w,k in ((.243,.030,-.10),(.375,.031,-.02),(.500,.030,.03),(.622,.029,.05),(.728,.022,.0)):
            if c0==.728 and part!='body': continue
            q=abs(s-(c0+k*np.clip(-y,-.3,.3)))-w*(.62+.50*S(-.16,.14,y)); d=np.minimum(d,q+(.0 if c0!=.728 else .001))
        k=1-S(-.006,.007,d+.006*(vn(s*50,y*50)-.5)); k=k*S(-.215,-.13,y) if part=='body' else k
        c=mix(c,B,k*(.93 if part=='body' else .85))
        if part=='body': c=mix(c,(.60,.67,.66),S(.13,.05,s)*S(.0,.05,y)*.5); return skin(p,c,rows=(28,12),scale=.09,edge=.12,rim=(.95,.98,.98),rimk=.12,head=.5,gill=.32,lateral=.18)
        c=mix(c,(.45,.52,.54),S(.5,1.,out_(p))*.45*(1-k)); return rays(p,c,1.,.16)
    return f
def sbody(d,b,w): return [[0,.012,-.014,.010],[.02,.045*d,-.042*b,.027],[.055,.094*d,-.082*b,.042],[.12,.150*d,-.132*b,w*.90],[.21,.192*d,-.184*b,w],[.33,.210*d,-.212*b,w],[.45,.196*d,-.198*b,w*.88],[.57,.146*d,-.148*b,w*.62],[.67,.088*d,-.090*b,w*.36],[.74,.058,-.060,w*.18],[.79,.056,-.058,.004]]
for id_,d,w,yel,lob in (('sergeant',.97,.060,0,1),('oyabiccha',1.08,.066,1,0)):
    kind(id_,end=.790,full=.94,body=sbody(d,d,w),mouth=dict(s=.036,y=.000,slope=-.35,lip=.006,open=.003),eye=dict(s=.098,y=.046,r=.028,iris=(.78,.80,.72),pupil=.52,rim=(.20,.22,.22)),gill=.222,
     dorsal=[spiny(13,.215,.530,[(0,.036),(.3,.066),(1,.056)],.5,.17,soft=soft(13,.545,.680,[(0,.066),(.4,.112),(.7,.070),(1,.032)],[(0,.7),(.4,1.0),(1,1.5)]))],
     anal=[spiny(2,.500,.530,[(0,.030),(1,.062)],.5,.15,soft=soft(12,.545,.678,[(0,.080),(.4,.110),(.7,.068),(1,.030)],[(0,.7),(1,1.5)]))],
     tail=dict(keys=sym([[0,.880,0],[.35,.900,.045],[.7,.957,.108],[.92,1.0156,.158],[1,.980,.150]]),n=19,rays=17,curve=.05),
     pect=dict(s=.240,y=-.020,fan=[[-46,.085],[-12,.130],[20,.158],[44,.115]],open=30,root=.020),pelvic=dict(s=.255,fan=[[-50,.07],[-38,.165],[-16,.095],[0,.05]],open=10,root=.009))(serg(yel,lob)); P[id_]=serg(yel,lob)
# ---------- 6 Moorish idol: VII, the third spine a long white streamer; tube snout with an orange saddle; two black bands, black tail edged pale
kind('idol',end=.815,wide=.49,full=1.0,body=[[0,.008,-.016,.008],[.02,.016,-.027,.012],[.05,.022,-.035,.015],[.082,.042,-.050,.021],[.115,.105,-.088,.034],[.16,.185,-.142,.045],[.22,.248,-.205,.052],[.32,.282,-.265,.053],[.42,.262,-.262,.048],[.52,.205,-.212,.037],[.62,.130,-.138,.025],[.70,.076,-.082,.015],[.77,.053,-.057,.008],[.815,.052,-.055,.003]],
 mouth=dict(s=.018,y=-.006,slope=-.10,lip=.004,open=.002),eye=dict(s=.158,y=.086,r=.021,iris=(.30,.18,.10),pupil=.58,rim=(.05,.04,.04)),gill=.262,gilly=-.02,
 dorsal=[dict(n=7,s=(.225,.345),h=[(0,.030),(.3,.10),(.5,.36),(.75,.27),(1,.235)],rake=[(0,.7),(1,1.0)],dip=.12,more=1,stream=[dict(ray=3,w=.013,to=(.985,.86),back=.16,end=-.15)],soft=soft(18,.365,.690,[(0,.225),(.25,.135),(.6,.070),(1,.030)],[(0,1.0),(1,1.8)]))],
 anal=[dict(n=3,s=(.400,.440),h=[(0,.035),(.5,.07),(1,.17)],rake=.75,dip=.12,soft=soft(14,.455,.690,[(0,.215),(.25,.135),(.6,.066),(1,.028)],[(0,.85),(1,1.8)]))],
 tail=dict(keys=sym([[0,.962,0],[.5,.968,.058],[.85,1.0156,.128],[1,.975,.128]]),n=17,rays=16),
 pect=dict(s=.285,y=-.030,fan=[[-46,.070],[-10,.115],[22,.135],[46,.095]],open=30,root=.017),pelvic=dict(s=.300,fan=[[-58,.06],[-46,.150],[-26,.09],[-8,.05]],open=8,root=.009))(None)
def idol(p):
    s,y=p['s'],p['y']; part=p['part']
    if part=='dorsal0s': return thread(p,(.955,.950,.92))
    W=A3(.945,.940,.880); Y=A3(.965,.815,.27); B=A3(.040,.034,.038); BL=A3(.45,.66,.86); c=flat(p,W)
    if part=='pect': return rays(p,mix(flat(p,(.70,.70,.66)),(.82,.82,.80),out_(p)),1.,.22)
    if part=='pelvic': return rays(p,flat(p,B),1.,.2)
    if part=='tail': c=mix(flat(p,B),W,S(.90,.945,out_(p))); c=mix(c,W,S(.93,.97,abs(p['ray']/16*2-1))*.7); c=mix(c,W,S(.10,.04,out_(p))*.9); return rays(p,c,1.,.16)
    c=mix(c,Y,S(.395,.555,s+.10*np.clip(y,-.3,.3)*0)*.90)
    e1=.158-.10*np.clip(y-.05,0,.3)-.16*np.clip(-y,0,.3)+.05*np.clip(y,0,.3); b1=np.maximum(e1-.018-s,s-(.335-.20*np.clip(y-.02,0,.3)+.10*np.clip(-y,0,.3))); b2=np.maximum(.545+.05*np.clip(y,0,.4)-s,s-(.668+.03*abs(y)))
    if part=='dorsal0': b1=np.where((s<.335-.18*np.clip(y-.02,0,.3)),-.01,.05)*1.; b1=np.maximum(b1,(y-.33)*1.); b2=np.maximum(b2,-.0+(p['out']-.99)); 
    d=np.minimum(b1,b2)+.005*(vn(s*40,y*40)-.5); c=mix(c,B,1-S(-.004,.004,d))
    if part=='body':
        for q,w in ((b1,.010),): c=mix(c,BL,np.exp(-((s-(.335-.20*np.clip(y-.02,0,.3)+.10*np.clip(-y,0,.3))+.013)/.0024)**2)*.75)
        c=mix(c,W,np.exp(-((s-.676)/.006)**2)*.9); c=mix(c,Y,S(.684,.692,s)*(1-S(.745,.755,s))*.9); c=mix(c,B,S(.758,.766,s))
        sad=np.maximum(np.maximum(.032-s,s-(.098+.03*y)),.004-y); c=mix(c,B,1-S(.003,.0055,sad)); c=mix(c,(.955,.47,.10),1-S(-.002,.002,sad)); c=mix(c,B,S(.010,.002,y-(-.012-.10*s))*(1-S(.050,.056,s))*.9)
        c=mix(c,W,np.exp(-((s-.205)/.0025)**2)*S(.03,.05,y)*(1-S(.12,.15,y))*.0); return skin(p,c,rows=(74,42),scale=.03,edge=.035,gill=.30,lateral=.10,relief=.35,nost=False)
    if part=='dorsal0': c=mix(c,W,S(.36,.44,y)*1.); c=mix(c,W,S(.05,.0,s-.30)*0)
    if part=='anal0': c=mix(c,W,(1-S(.0,.05,1-p['out']))*.8)
    return rays(p,c,1.,.10)
P['idol']=idol
# ---------- 7 threadfin butterflyfish: XIII, chevrons, eye bar, black spot and thread on the soft dorsal
kind('auriga',end=.775,wide=.49,full=1.0,body=[[0,.008,-.013,.008],[.02,.020,-.028,.013],[.05,.038,-.046,.021],[.085,.082,-.078,.033],[.14,.155,-.138,.044],[.23,.220,-.205,.051],[.35,.240,-.234,.050],[.47,.216,-.212,.041],[.58,.158,-.158,.030],[.67,.086,-.088,.017],[.73,.060,-.062,.009],[.775,.058,-.060,.003]],
 mouth=dict(s=.018,y=-.004,slope=-.10,lip=.004,open=.002),eye=dict(s=.126,y=.050,r=.026,iris=(.10,.08,.07),pupil=.55,rim=(.03,.03,.03)),gill=.232,
 dorsal=[spiny(13,.215,.500,[(0,.035),(.3,.072),(1,.066)],.55,.32,stream=[dict(ray=18,w=.0085,n=7,to=(.90,.205),back=.05,stiff=.3)],soft=soft(16,.515,.690,[(0,.068),(.35,.090),(.7,.074),(1,.034)],[(0,.6),(.5,.9),(1,1.2)]))],
 anal=[spiny(3,.470,.515,[(0,.035),(1,.075)],.6,.35,soft=soft(14,.530,.690,[(0,.078),(.4,.092),(.75,.070),(1,.032)],[(0,.6),(1,1.2)]))],
 tail=dict(keys=sym([[0,.953,0],[.5,.950,.058],[.85,.940,.104],[1,.905,.108]]),n=15,rays=15),
 pect=dict(s=.250,y=-.030,fan=[[-46,.070],[-12,.115],[20,.138],[45,.095]],open=30,root=.017),pelvic=dict(s=.262,fan=[[-54,.065],[-42,.150],[-22,.09],[-6,.05]],open=9,root=.009))(None)
def auriga(p):
    s,y=p['s'],p['y']; part=p['part']
    if part=='dorsal0s': return thread(p,(.975,.790,.130))
    W=A3(.950,.945,.915); Y=A3(.975,.790,.130); B=A3(.035,.032,.036); c=flat(p,W)
    if part=='pect': return rays(p,mix(flat(p,(.76,.75,.71)),(.86,.86,.84),out_(p)),1.,.20)
    if part=='pelvic': return rays(p,flat(p,W),1.,.13)
    yk=S(.500,.600,s-.16*np.clip(y,-.1,.3)+.05*np.clip(-y,0,.3))
    if part=='tail': c=flat(p,Y); o=out_(p); c=mix(c,(.93,.94,.92),S(.88,.92,o)); c=mix(c,B,np.exp(-((o-.86)/.026)**2)*.92); c=mix(c,(.85,.62,.10),np.exp(-((o-.60)/.03)**2)*.4); return rays(p,c,1.,.15)
    if part=='dorsal0':
        c=mix(c,Y,np.maximum(S(.44,.56,s),S(.5,.9,p['out'])*S(.33,.42,s)*.6)); sp=np.hypot((s-.690)/.030,(y-.158)/.020); c=mix(c,B,1-S(.80,1.0,sp)); c=mix(c,B,np.exp(-((p['out']-.96)/.02)**2)*S(.55,.6,s)*.8); return rays(p,c,1.,.14)
    if part=='anal0': c=mix(c,Y,.95*S(.46,.53,s)); c=mix(c,B,np.exp(-((p['out']-.93)/.022)**2)*.8*S(.54,.58,s)); return rays(p,c,1.,.14)
    # chevrons: eight rising back over the shoulder, nine falling to the belly behind them
    a=(s-.215)*.70-(y-.020)*.72; b=(s-.215)*.76+(y-.020)*.65; up=np.exp(-((((-a)/.0265+.5)%1-.5)/.10)**2)*(a<.004); dn=np.exp(-(((b/.0300+.35)%1-.5)/.10)**2)*(a>=.004); ln=np.where(a<.004,up,dn)*S(.245,.262,s-.10*np.clip(y,0,.3)+.05*np.clip(-y,0,.2))
    c=mix(c,Y,yk); c=mix(c,(.36,.36,.40),ln*(1-yk*.85)*.75)
    bar=abs(s-(.126+.42*np.clip(y-.05,0,.2)-.05*np.clip(-y,0,.2)))-(.021+.016*S(.03,-.06,y)-.008*S(.07,.13,y)); c=mix(c,B,(1-S(-.003,.003,bar))*S(-.150,-.125,y)); c=mix(c,(.78,.80,.82),np.exp(-((s-.075)/.012)**2)*S(.02,.04,y)*.0)
    return skin(p,c,rows=(38,19),scale=.03,edge=.05,head=.5,gill=.20,lateral=.08,relief=.6)
P['auriga']=auriga
# ---------- 8 pennant coralfish: XI, the fourth spine a long white pennant; two broad black bands; soft dorsal, tail and pectorals yellow
kind('hatatate',end=.800,wide=.49,full=.98,body=[[0,.009,-.014,.009],[.02,.026,-.034,.016],[.05,.050,-.056,.026],[.085,.098,-.086,.036],[.14,.182,-.142,.048],[.22,.248,-.212,.055],[.33,.270,-.260,.054],[.45,.238,-.240,.045],[.56,.170,-.176,.032],[.66,.098,-.102,.019],[.73,.063,-.066,.010],[.80,.060,-.063,.003]],
 mouth=dict(s=.022,y=-.006,slope=-.15,lip=.005,open=.002),eye=dict(s=.124,y=.060,r=.027,iris=(.10,.09,.08),pupil=.56,rim=(.03,.03,.03)),gill=.238,
 dorsal=[dict(n=11,s=(.225,.480),h=[(0,.035),(.15,.07),(.3,.24),(.42,.135),(1,.095)],rake=[(0,.4),(1,.9)],dip=.16,more=1,stream=[dict(ray=3,w=.014,to=(.97,.80),back=.20,end=-.25)],soft=soft(18,.500,.700,[(0,.100),(.35,.108),(.7,.080),(1,.035)],[(0,.8),(1,1.3)]))],
 anal=[spiny(3,.470,.510,[(0,.040),(1,.100)],.6,.3,soft=soft(14,.525,.700,[(0,.135),(.3,.130),(.7,.075),(1,.032)],[(0,.7),(1,1.4)]))],
 tail=dict(keys=sym([[0,1.004,0],[.5,1.002,.066],[.85,1.0156,.122],[1,.975,.124]]),n=15,rays=15),
 pect=dict(s=.258,y=-.035,fan=[[-46,.080],[-10,.125],[22,.150],[46,.105]],open=30,root=.018),pelvic=dict(s=.270,fan=[[-60,.075],[-48,.185],[-26,.11],[-8,.06]],open=9,root=.011))(None)
def hatatate(p):
    s,y=p['s'],p['y']; part=p['part']
    if part=='dorsal0s': return thread(p,(.955,.950,.93))
    W=A3(.945,.945,.920); Y=A3(.975,.820,.170); B=A3(.045,.038,.042); c=flat(p,W)
    if part=='pect': c=mix(flat(p,Y),(.98,.88,.40),out_(p)); return rays(p,c,1.,.14)
    if part=='pelvic': return rays(p,flat(p,B),1.,.2)
    if part=='tail': c=mix(flat(p,(.93,.90,.70)),Y,S(.0,.15,out_(p))); return rays(p,c,1.,.14)
    b1=np.maximum((.198+.10*np.clip(y,0,.35)-.02*np.clip(-y,0,.3))-s,s-(.298-.06*np.clip(y,0,.35)+.32*np.clip(-y,0,.3)))
    f2=lambda y:.470-.42*np.clip(y,-.35,.35); b2=np.maximum(f2(y)-.058-s,s-f2(y)-.062-.03*np.clip(-y,0,.3)); 
    if part=='dorsal0': r=p['ray']; k=S(3.4,2.9,r)*S(.30,.22,p['out']); c=mix(c,Y,S(10.2,11.6,r)); k2=S(3.9,4.4,r)*(1-S(9.6,10.6,r)); c=mix(c,B,np.maximum(k2*S(1.0,.96,p['out']),S(2.4,1.6,r))); return rays(p,c,1.,.12)
    if part=='anal0': c=mix(c,B,S(-.004,.004,(s-.500))*(1-S(.612,.622,s-.25*np.clip(-y-.2,0,.2)))); c=mix(c,W,S(.622,.632,s-.25*np.clip(-y-.2,0,.2))); return rays(p,c,1.,.14)
    c=mix(c,Y,S(.62,.72,s)*S(-.05,.05,y)*.35); d=np.minimum(b1,b2)+.005*(vn(s*40,y*40)-.5); c=mix(c,B,1-S(-.004,.004,d))
    ey=np.maximum(abs(s-(.124+.25*np.clip(y-.06,0,.2)))-.020,-(y-.052)); ey=np.maximum(ey+.10*np.clip(y-.075,0,.2),y-.190); c=mix(c,B,(1-S(-.003,.003,ey))*.92); c=mix(c,(.15,.13,.13),S(.0,.012,y)*(1-S(.064,.074,s))*S(.018,.028,s)*.85); return skin(p,c,rows=(46,24),scale=.03,edge=.05,head=.5,gill=.22,lateral=.08,relief=.55)
P['hatatate']=hatatate
# ---------- 9 striped large-eye bream: X, 10; brown and golden stripes, a yellow saddle under the last dorsal rays
kind('nokogiri',end=.790,full=.90,wide=.45,body=[[0,.008,-.018,.010],[.02,.030,-.036,.024],[.06,.074,-.056,.040],[.11,.114,-.080,.053],[.19,.152,-.112,.063],[.30,.168,-.138,.066],[.42,.156,-.140,.060],[.54,.122,-.116,.045],[.64,.080,-.078,.027],[.72,.047,-.048,.014],[.79,.042,-.043,.004]],
 mouth=dict(s=.060,y=-.018,slope=-.30,lip=.007,open=.004),eye=dict(s=.122,y=.048,r=.039,iris=(.80,.78,.66),pupil=.50,rim=(.30,.26,.18)),gill=.238,
 dorsal=[spiny(10,.235,.500,[(0,.035),(.35,.076),(1,.046)],.5,.22,soft=soft(10,.515,.655,[(0,.050),(.3,.060),(.8,.044),(1,.030)],[(0,.6),(1,1.2)]))],
 anal=[spiny(3,.510,.555,[(0,.025),(.6,.055),(1,.050)],.5,.35,soft=soft(9,.570,.655,[(0,.055),(.4,.055),(1,.028)],[(0,.6),(1,1.2)]))],
 tail=dict(keys=sym([[0,.880,0],[.35,.900,.046],[.7,.960,.108],[.92,1.0156,.152],[1,.985,.146]]),n=19,rays=17,curve=.05),
 pect=dict(s=.252,y=-.040,fan=[[-34,.075],[-8,.120],[16,.175],[34,.130]],open=26,root=.016),pelvic=dict(s=.265,fan=[[-44,.06],[-32,.135],[-12,.08],[2,.045]],open=12,root=.008))(None)
def nokogiri(p):
    s,y=p['s'],p['y']; part=p['part']; c=flat(p,(.80,.82,.82)); 
    if part!='body': c=mix(flat(p,(.88,.72,.66)),(.93,.84,.80),out_(p)); c=mix(c,(.86,.50,.42),S(.80,.98,out_(p))*.6*(part in('tail','dorsal0'))); return rays(p,c,1.,.15)
    f=p['f']; tp,bt,_=f.at(s); q=(y-(tp+bt)/2)/((tp-bt)/2); c=mix(c,(.50,.50,.47),S(.15,.75,q)*.85); c=mix(c,(.93,.94,.94),S(.0,-.6,q)*.8); on=S(-.015,.02,f.edge(s,y))
    for z,w,k,cl in ((.66,.065,.85,(.86,.86,.80)),(.40,.060,.85,(.86,.85,.78)),(.13,.055,.80,(.80,.58,.24)),(-.12,.055,.80,(.82,.60,.24)),(-.35,.050,.65,(.86,.66,.30)),(-.56,.045,.45,(.88,.72,.40))): c=mix(c,cl,np.exp(-((q-z)/w)**2)*k*on*(1-S(.74,.79,s)))
    for z in (.53,.26): c=mix(c,(.24,.20,.17),np.exp(-((q-z)/.07)**2)*.6*on*(1-S(.72,.78,s)))
    c=mix(c,(.985,.80,.12),(1-S(.55,1.0,np.hypot((s-.655)/.052,(y-tp+.018)/.040)))*.97); c=mix(c,(.88,.66,.34),np.exp(-((y-(-.012-.45*(s-.05)))/.006)**2)*S(.03,.05,s)*(1-S(.10,.14,s))*.6)
    return skin(p,c,rows=(58,22),scale=.07,edge=.10,rim=(.93,.95,.95),rimk=.10,gill=.32,lateral=.20,relief=.8)
P['nokogiri']=nokogiri
# ---------- 10 five-lined cardinalfish: VI + I,9 in two dorsals; five black stripes, a yellow spot with a black dot on the tail stock; long canines
def fangs(f,m,uvb):
    u,v=f.aru(np.array(.03),np.array(-.6))
    for sg in (1,-1):
        for s,h,d in ((.017,.013,-1),(.028,.011,1),(.043,.009,-1)): y=float(f.gape(s)); x=float(f.xof(s,y))*.86*sg; cone(m,uvb,f,'tooth',[[x,y-d*.002,s],[x*.98,y+d*h*.5,s+.002],[x*.95,y+d*h,s+.003]],.0026,0,[s*.05,d*.01],4,(s,.0,-.2,0 if d<0 else 1))
kind('yarai',end=.790,full=.88,wide=.46,extras=[fangs],body=[[0,.014,-.020,.012],[.02,.034,-.040,.025],[.06,.066,-.066,.040],[.12,.098,-.095,.051],[.20,.125,-.120,.057],[.31,.136,-.134,.057],[.43,.122,-.122,.049],[.55,.092,-.094,.036],[.65,.068,-.069,.025],[.73,.057,-.058,.014],[.79,.052,-.053,.004]],
 mouth=dict(s=.115,y=.002,slope=-.42,lip=.006,open=.012),eye=dict(s=.110,y=.040,r=.040,iris=(.84,.86,.78),pupil=.52,rim=(.30,.31,.28),band=(.10,.10,.10)),gill=.245,
 dorsal=[spiny(6,.265,.375,[(0,.045),(.3,.125),(1,.050)],.55,.18),dict(soft=soft(10,.475,.590,[(0,.128),(.2,.125),(.7,.070),(1,.045)],[(0,.5),(1,1.0)]))],
 anal=[dict(soft=soft(10,.485,.590,[(0,.115),(.2,.115),(.7,.066),(1,.042)],[(0,.5),(1,1.0)]))],
 tail=dict(keys=sym([[0,.905,0],[.35,.920,.042],[.7,.968,.096],[.92,1.0156,.128],[1,.985,.122]]),n=17,rays=17,curve=.06),
 pect=dict(s=.262,y=-.030,fan=[[-34,.070],[-8,.115],[16,.140],[36,.100]],open=26,root=.013),pelvic=dict(s=.262,fan=[[-46,.06],[-34,.125],[-14,.08],[2,.045]],open=14,root=.008))(None)
def yarai(p):
    s,y=p['s'],p['y']; part=p['part']; B=A3(.075,.070,.070); f=p['f']
    if part!='body':
        c=mix(flat(p,(.74,.72,.69)),(.85,.85,.84),out_(p)); 
        if part=='dorsal0': c=mix(c,(.20,.19,.19),S(3.2,1.6,p['ray'])*.75)
        if part=='tail': c=mix(c,(.35,.33,.32),S(.86,.97,abs(p['ray']/17*2-1))*.5)
        return rays(p,c,1.,.14)
    tp,bt,_=f.at(s); q=(y-(tp+bt)/2)/((tp-bt)/2); c=flat(p,(.86,.85,.80)); c=mix(c,(.74,.70,.62),S(.3,.9,q)*.7); c=mix(c,(.94,.94,.92),S(-.2,-.8,q)*.8); fade=1-S(.700,.730,s)
    c=mix(c,(.97,.80,.16),(1-S(.65,1.0,np.hypot((s-.752)/.040,y/.050)))*.95); 
    for z,w,a in ((.86,.062,.02),(.50,.062,.05),(.09,.066,.02),(-.32,.056,.05),(-.68,.046,.15)): lo=q-z*(1-.25*S(.2,.0,s)); c=mix(c,B,(1-S(w*.85,w*1.3,abs(lo)))*fade*S(a,a+.03,s)*.95)
    c=mix(c,(.03,.03,.03),1-S(.75,1.05,np.hypot((s-.760)/.0145,(y-.002)/.0145))); return skin(p,c,rows=(27,10),scale=.06,edge=.10,head=.3,gill=.30,lateral=.12,lips=(.90,.88,.82))
P['yarai']=yarai
# ---------- 11 blotcheye soldierfish: X + I,15; huge eye with a dark bar, big rough scales, dark gill membrane, white leading edges
kind('akamatsukasa',end=.790,full=.88,wide=.47,body=[[0,.022,-.024,.016],[.018,.054,-.052,.034],[.05,.094,-.084,.050],[.10,.132,-.114,.062],[.18,.162,-.146,.071],[.30,.174,-.166,.072],[.42,.160,-.156,.063],[.54,.120,-.120,.046],[.64,.074,-.075,.027],[.72,.046,-.047,.014],[.79,.042,-.043,.004]],
 mouth=dict(s=.095,y=.022,slope=-.72,lip=.008,open=.005),eye=dict(s=.112,y=.052,r=.053,iris=(.90,.74,.70),pupil=.50,rim=(.55,.10,.08),bar=(.30,.03,.03),barx=.0,bulge=.38),gill=.248,
 dorsal=[spiny(10,.250,.515,[(0,.055),(.3,.110),(.8,.060),(1,.025)],.45,.26),dict(soft=soft(15,.540,.680,[(0,.135),(.2,.125),(.6,.075),(1,.040)],[(0,.6),(1,1.1)]))],
 anal=[spiny(4,.500,.550,[(0,.020),(.6,.060),(1,.075)],.6,.3,soft=soft(13,.565,.680,[(0,.128),(.2,.118),(.6,.070),(1,.038)],[(0,.6),(1,1.1)]))],
 tail=dict(keys=sym([[0,.880,0],[.35,.900,.044],[.7,.962,.102],[.92,1.0156,.140],[1,.985,.134]]),n=19,rays=17,curve=.05),
 pect=dict(s=.262,y=-.040,fan=[[-34,.075],[-8,.125],[16,.160],[34,.115]],open=26,root=.014),pelvic=dict(s=.270,fan=[[-46,.065],[-34,.140],[-14,.085],[2,.045]],open=13,root=.009))(None)
def akamatsukasa(p):
    s,y=p['s'],p['y']; part=p['part']; R=A3(.83,.17,.13); W=A3(.97,.93,.91)
    if part!='body':
        o=out_(p); c=mix(flat(p,(.86,.24,.17)),(.93,.46,.36),S(.1,.8,o)*.8)
        if part=='dorsal0': c=mix(flat(p,(.90,.42,.34)),(.84,.10,.07),S(.45,.75,o)); return rays(p,c,1.,.18)
        r=p['ray']; k=dict(dorsal1=S(1.0,.5,r),anal0=S(4.7,4.0,r)*S(2.6,3.4,r),tail=S(.90,.95,abs(r/17*2-1)),pelvic=S(.55,.30,abs(r-r.min())),pect=np.zeros_like(r))[part]; c=mix(c,W,k*S(.0,.12,o)*.95); return rays(p,c,1.,.18)
    f=p['f']; tp,bt,_=f.at(s); q=(y-(tp+bt)/2)/((tp-bt)/2); c=flat(p,(.86,.27,.21)); c=mix(c,(.66,.10,.08),S(.2,.95,q)*.85); c=mix(c,(.95,.66,.60),S(-.15,-.85,q)*.85); c,h=skin(p,c,rows=(30,9.5),scale=.09,edge=.10,rim=(.62,.07,.06),rimk=.72,gill=.35,lateral=.15,relief=1.25,lips=(.90,.40,.34))
    ge=f.edge(s,y); up=(q+.12); c=mix(c,(.20,.02,.03),np.exp(-((ge-.004)/.011)**2)*S(-.15,.02,q)*(1-S(.62,.78,q))*.92); e=np.hypot(s-f.k['eye']['s'],y-f.k['eye']['y'])/f.k['eye']['r']; return c,h
P['akamatsukasa']=akamatsukasa
# ---------- 12 yellowfin goatfish: VIII + 9 in two dorsals, two barbels under the chin, a yellow stripe from eye to tail
def barbels(f,m,uvb):
    for sg in (1,-1): y=float(f.at(.050)[1]); x=.010*sg; u,v=f.aru(np.array(.05),np.array(-1.3)); cone(m,uvb,f,'body',[[x,y+.006,.046],[x*1.5,y-.016,.068],[x*1.9,y-.030,.104],[x*2.1,y-.036,.142]],.0046,0,[float(u),float(v)],5,(.05,.78,-.19,1))
kind('akahimeji',end=.790,full=.86,wide=.42,extras=[barbels],body=[[0,.006,-.022,.012],[.02,.026,-.036,.024],[.06,.058,-.050,.038],[.11,.086,-.062,.049],[.18,.108,-.078,.057],[.29,.118,-.096,.060],[.42,.108,-.098,.053],[.54,.084,-.082,.040],[.65,.056,-.056,.025],[.73,.039,-.040,.013],[.79,.036,-.037,.004]],
 mouth=dict(s=.052,y=-.017,slope=-.18,lip=.006,open=.003),eye=dict(s=.140,y=.045,r=.026,iris=(.86,.80,.72),pupil=.50,rim=(.42,.36,.34)),gill=.232,
 dorsal=[spiny(8,.290,.410,[(0,.040),(.15,.130),(.5,.095),(1,.030)],.55,.28),dict(soft=soft(9,.525,.625,[(0,.080),(.25,.078),(1,.036)],[(0,.6),(1,1.2)]))],
 anal=[dict(soft=soft(7,.530,.622,[(0,.074),(.25,.074),(1,.034)],[(0,.6),(1,1.2)]))],
 tail=dict(keys=sym([[0,.872,0],[.35,.895,.042],[.7,.960,.104],[.92,1.0156,.140],[1,.985,.134]]),n=19,rays=15,curve=.05),
 pect=dict(s=.248,y=-.028,fan=[[-34,.075],[-8,.120],[16,.150],[34,.110]],open=26,root=.013),pelvic=dict(s=.262,fan=[[-46,.065],[-32,.145],[-14,.09],[2,.045]],open=16,root=.009))(None)
def akahimeji(p):
    s,y=p['s'],p['y']; part=p['part']; Y=A3(.975,.800,.140)
    if part!='body': c=mix(flat(p,Y),(.98,.88,.42),out_(p)); c=mix(flat(p,(.80,.74,.66)),(.88,.84,.80),out_(p)) if part=='pect' else c; return rays(p,c,1.,.15)
    f=p['f']; tp,bt,_=f.at(s); q=(y-(tp+bt)/2)/((tp-bt)/2); c=flat(p,(.90,.84,.79)); c=mix(c,(.80,.62,.52),S(.42,.95,q)*.75); c=mix(c,(.96,.94,.92),S(.1,-.5,q)*.85); yl=.045+(.020-.045)*S(.14,.42,s)-.012*S(.5,.79,s); k=np.exp(-((y-yl)/.0125)**4)*S(.155,.175,s); c=mix(c,(.55,.76,.90),np.exp(-((abs(y-yl)-.0155)/.0034)**2)*S(.17,.20,s)*(1-S(.70,.78,s))*.55); c=mix(c,Y,k*.96); c=mix(c,Y,np.exp(-((y-.040+.25*(.14-s))/.005)**2)*S(.06,.08,s)*(1-S(.115,.13,s))*.6)
    return skin(p,c,rows=(38,13),scale=.06,edge=.10,rim=(.80,.62,.54),rimk=.25,head=.5,gill=.28,lateral=.14,lips=(.92,.78,.74))
P['akahimeji']=akahimeji
# ---------- 13 blue-barred parrotfish, terminal male: IX,10; fused beak, blue-green scales edged salmon, moon-shaped tail
kind('hibudai',end=.780,full=.86,wide=.46,body=[[0,.016,-.020,.014],[.018,.044,-.042,.032],[.05,.080,-.068,.048],[.10,.112,-.092,.061],[.18,.140,-.118,.071],[.30,.152,-.138,.075],[.43,.142,-.134,.067],[.55,.112,-.108,.050],[.65,.080,-.078,.031],[.73,.064,-.063,.016],[.78,.062,-.061,.004]],
 mouth=dict(s=.034,y=-.006,slope=-.15,lip=.009,open=.007),eye=dict(s=.128,y=.066,r=.0185,iris=(.93,.55,.30),pupil=.48,rim=(.10,.50,.55)),gill=.232,
 dorsal=[spiny(9,.235,.465,[(0,.040),(.3,.056),(1,.056)],.5,.05,soft=soft(10,.490,.680,[(0,.058),(.5,.064),(.85,.066),(1,.045)],[(0,.6),(1,1.2)]))],
 anal=[spiny(3,.480,.520,[(0,.025),(1,.045)],.5,.10,soft=soft(9,.535,.678,[(0,.048),(.5,.056),(.85,.058),(1,.040)],[(0,.6),(1,1.2)]))],
 tail=dict(keys=sym([[0,.868,0],[.45,.874,.050],[.75,.900,.090],[.94,.953,.140],[1,.925,.128]]),n=17,rays=13),
 pect=dict(s=.248,y=-.020,fan=[[-46,.080],[-14,.120],[18,.155],[42,.125]],open=34,root=.019),pelvic=dict(s=.255,fan=[[-46,.06],[-34,.130],[-14,.08],[2,.045]],open=12,root=.009))(None)
def hibudai(p):
    s,y=p['s'],p['y']; part=p['part']; G=A3(.16,.55,.60); P_=A3(.93,.60,.44); T=A3(.10,.62,.70)
    if part!='body':
        o=out_(p); c=flat(p,P_)
        if part in('dorsal0','anal0'): c=mix(c,T,S(.18,.05,o)); c=mix(c,(.05,.45,.72),S(.86,.93,o)); return rays(p,c,1.,.13)
        if part=='tail': r=abs(p['ray']/13*2-1); c=mix(flat(p,(.13,.52,.60)),P_,(1-S(.09,.17,abs(r-.72)))*.9); c=mix(c,(.05,.42,.72),S(.90,.96,r)); c=mix(c,T,S(.86,.94,o)*.8); return rays(p,c,1.,.15)
        if part=='pect': c=mix(flat(p,(.35,.66,.68)),(.62,.80,.80),o); c=mix(c,(.05,.42,.70),S(20/9.2,38/9.2,p['ray'])*.8); return rays(p,c,1.,.14)
        c=mix(flat(p,P_),(.08,.50,.72),S(.75,.95,o)); return rays(p,c,1.,.14)
    f=p['f']; tp,bt,_=f.at(s); q=(y-(tp+bt)/2)/((tp-bt)/2); c=flat(p,G); c=mix(c,(.10,.44,.48),S(.2,.95,q)*.6); c=mix(c,(.42,.76,.68),S(-.15,-.85,q)*.75); c=mix(c,(.16,.36,.56),np.exp(-((s-.43)/.035)**2)*.25)
    hd=1-S(-.02,.005,f.edge(s,y)); E=f.k['eye']; c=mix(c,(.28,.62,.60),hd*.5); d=y-E['y']; ds=s-E['s']
    for l,x0,x1 in ((d+.010-.45*ds,-.125,.080),(d+.030+.05*ds,-.06,.085),(d-.010-.30*ds,.018,.075)): c=mix(c,(.05,.40,.62),np.exp(-(l/.0042)**2)*S(x0,x0+.015,ds)*(1-S(x1-.015,x1,ds))*.0+0*l)
    c=mix(c,P_,hd*(1-S(-.055,-.020,y+.35*ds))*.55); lp=np.exp(-((s-.046)/.0055)**2); c=mix(c,(.07,.45,.66),lp*.8)
    c,h=skin(p,c,rows=(24,8.6),scale=.08,edge=.05,rim=(.94,.62,.47),rimk=.88,gill=.35,lateral=.0,relief=1.1,lips=None)
    for w,l in ((.0048,d+.012-.42*ds),(.0048,d+.032-.05*ds)): c=mix(c,(.05,.42,.66),np.exp(-(l/w)**2)*(1-S(.075,.095,abs(ds)))*S(1.05,1.25,np.hypot(ds,d)/E['r'])*.85)
    gy=f.gape(s); bk=1-S(.92,1.06,np.hypot(np.maximum(s-.004,0)/.024,(y-gy)/.024)); c=mix(c,(.84,.90,.84),bk); c=mix(c,(.55,.66,.62),bk*np.exp(-(((s*150+y*0)%1-.5)/.12)**2)*.25); c=mix(c,(.04,.06,.07),np.exp(-((y-gy)/.0030)**2)*(1-S(.030,.036,s))); return c,h
P['hibudai']=hibudai
# ---------- 14 emperor angelfish: XIV; some 22 yellow lines on blue, a black mask edged bright blue, a black patch behind the gill cover, a cheek spine, yellow tail
def cheek(f,m,uvb):
    for sg in (1,-1): s,y=.196,-.082; x=float(f.xof(s,y)); u,v=f.aru(np.array(.185),f.tof(np.array(.185),np.array(-.078))); cone(m,uvb,f,'body',[[x*.94*sg,y+.002,s-.012],[x*1.05*sg,y-.004,s+.018],[x*1.08*sg,y-.009,s+.046]],.0062,0,[float(u),float(v)],5,(s,.85,-.05,0))
kind('tatejima',end=.775,full=.92,wide=.49,extras=[cheek],body=[[0,.012,-.016,.011],[.018,.038,-.040,.026],[.05,.092,-.078,.041],[.10,.152,-.124,.054],[.18,.202,-.180,.064],[.30,.226,-.222,.067],[.43,.212,-.212,.059],[.55,.166,-.168,.043],[.65,.110,-.112,.027],[.72,.078,-.080,.014],[.775,.073,-.075,.004]],
 mouth=dict(s=.026,y=-.010,slope=-.10,lip=.007,open=.003),eye=dict(s=.118,y=.066,r=.0245,iris=(.10,.09,.09),pupil=.55,rim=(.03,.03,.05)),gill=.228,
 dorsal=[spiny(14,.205,.535,[(0,.028),(.4,.050),(1,.058)],.6,.14,soft=soft(16,.550,.712,[(0,.066),(.5,.116),(.75,.108),(1,.050)],[(0,.8),(.6,1.1),(1,.9)]))],
 anal=[spiny(3,.450,.500,[(0,.030),(1,.055)],.5,.14,soft=soft(15,.515,.710,[(0,.064),(.5,.100),(.75,.098),(1,.045)],[(0,.7),(.6,1.0),(1,.9)]))],
 tail=dict(keys=sym([[0,.953,0],[.45,.946,.062],[.72,.930,.098],[.88,.905,.115],[1,.862,.108]]),n=15,rays=15),
 pect=dict(s=.250,y=-.030,fan=[[-46,.075],[-12,.120],[20,.140],[46,.100]],open=30,root=.018),pelvic=dict(s=.258,fan=[[-58,.075],[-46,.165],[-26,.10],[-8,.05]],open=9,root=.010))(None)
def tatejima(p):
    s,y=p['s'],p['y']; part=p['part']; B=A3(.085,.150,.520); Y=A3(.970,.800,.160); K_=A3(.022,.026,.060); N=A3(.12,.42,.93)
    if part=='tail': c=mix(flat(p,(.98,.74,.12)),(.99,.86,.30),out_(p)); return rays(p,c,1.,.15)
    if part=='pect': c=mix(flat(p,(.10,.13,.32)),(.34,.42,.62),out_(p)); return rays(p,c,1.,.16)
    if part=='pelvic': c=mix(flat(p,(.10,.12,.34)),(.55,.40,.30),S(.7,1,out_(p))*.4); return rays(p,c,1.,.18)
    sl=y-.185*(s-.24)-.05*np.sin((s-.2)*3.); wob=.0026*(vn(s*22,y*22+5)-.5)*2; q=((sl+wob)/.0192); ln=1-S(.17,.27,abs((q+.5)%1-.5)); c=flat(p,B); c=mix(c,(.10,.20,.62),S(.0,.2,s-.4)*.5)
    if part=='anal0': o=p['out']; k=1-S(.12,.24,abs((o*6.0+.3)%1-.5)); c=mix(flat(p,(.055,.075,.27)),N,k*.75); c=mix(c,N,S(.93,.98,o)); return rays(p,c,1.,.12)
    c=mix(c,Y,ln*(S(.262,.285,s-.16*np.clip(y,0,.3)) if part=='body' else S(.40,.46,s)))
    if part=='dorsal0': c=mix(c,(.12,.18,.52),S(.42,.34,s)*.6); c=mix(c,(.95,.88,.60),S(.90,.97,p['out'])*S(.55,.6,s)*.9); return rays(p,c,1.,.12)
    f=p['f']; ge=f.edge(s,y); c=mix(c,(.30,.44,.80),(1-S(.18,.21,s+.12*np.clip(-y,0,.2)))*.0)
    face=1-S(-.004,.004,ge+.012); c=mix(c,(.20,.30,.66),face*.9); 
    pat=np.maximum(ge-(.055+.02*S(.0,.1,y)),-(ge+.010)); pat=np.maximum(pat,-(y+.060)); c=mix(c,K_,1-S(-.004,.004,pat)); ch=S(-.095,-.150,y+.25*(s-.22))*(1-S(.34,.42,s)); c=mix(c,K_,ch*.92)
    m1=.121+2.6*np.clip(y-.055,0,.2)**1.6+.9*np.clip(.02-y,0,.2)**1.7; wd=.027+.10*np.clip(.05-y,0,.25)**1.5-.05*np.clip(y-.08,0,.2); mk=np.maximum(abs(s-m1+.004*np.sin(y*38))-wd,-(y+.098)-.35*(s-m1)); mk=np.where(y<-.07,np.hypot(np.maximum(mk+.012,0),np.maximum(-(y+.098)-.35*(s-m1)+.012,0))-.012,mk); c=mix(c,N,(1-S(.0045,.0085,mk))*.95); c=mix(c,K_,1-S(-.002,.002,mk))
    sn=s-(m1-wd)+.008; c=mix(c,(.80,.84,.88),(1-S(-.004,.004,sn))*S(-.075,-.05,y)*.92); c=mix(c,(.88,.90,.92),(1-S(.030,.040,s))*.7); c=mix(c,(.93,.75,.20),np.exp(-((ge+.016)/.0045)**2)*S(-.12,-.09,y)*(1-S(.08,.11,y))*.85); c=mix(c,N,np.exp(-((ge-.060)/.0030)**2)*S(-.06,-.03,y)*(1-S(.13,.16,y))*.6)
    return skin(p,c,rows=(60,30),scale=.03,edge=.05,gill=.15,lateral=.06,relief=.5,lips=(.92,.92,.90))
P['tatejima']=tatejima
ORDER=['ocellaris','chromis','mitsuji','sergeant','oyabiccha','idol','auriga','hatatate','nokogiri','yarai','akamatsukasa','akahimeji','hibudai','tatejima']
def atlas(ids,K,P,px):
    """build the picture's plan and the fish: -> atlas, {id: Fish}, pictures"""
    A=Atlas(px); FI={i:Fish(K[i]) for i in ids}
    for i in ids: A.eyer[i]=K[i]['eye']['r']; grow(FI[i],A.kind(i),'near')
    d=A.pack(); return A,FI,paint(A,{i:(FI[i],P[i]) for i in ids}),d
