from sculpt import *
# A log the sea has worked on: bark gone, a knot, the stub of a branch, one end snapped, one worn round. Blender axes (the bow, island +z, is -y here).
def limbs():
    m=Limb([(-.432,-.002,.000),(-.36,-.006,.003),(-.23,-.026,-.004),(-.08,-.040,.000),(.06,-.034,.006),(.20,-.014,.001),(.33,-.006,-.004),(.422,-.016,.000)],[.036,.0415,.040,.0385,.040,.0345,.033,.028],twist=3.2)
    stub=Limb([(.050,-.032,.008),(.105,-.026,.040),(.150,-.016,.066),(.168,-.012,.084)],[.031,.0225,.0165,.0125],twist=2.); knot=Limb([(-.222,-.024,.0),(-.202,-.050,.013),(-.194,-.0635,.019)],[.030,.0235,.0165],twist=0.)
    return [m,stub,knot]
CRACKS=[(.10,.52,1.0,.0085,.013,1),(.36,.80,3.5,.0075,.012,2),(.00,.24,5.0,.0080,.012,3),(.52,.86,2.2,.0065,.010,5)]
def body(L):
    def f(p):
        d=smin(np.stack([l.at(p)[0] for l in L],1),.007); e=noise(p*[0,1,1],38.,4); e2=noise(p*[0,1,1],95.,8)
        d=np.maximum(d,(p[:,0]-(.4255-.021*np.abs(e)-.006*np.abs(e2)))*.6); d=np.maximum(d,-(p[:,0]+.431-.007*np.abs(e2)-.004*np.abs(e))*.8)
        k=np.linalg.norm((p-np.array([-.1925,-.0735,.0225]))*[.8,1,1],axis=1)-.0150; return np.maximum(d,-k)   # the knot's heart has rotted out
    return f
def build(o):
    L=limbs(); f=body(L); lo=np.min([l.C.min(0)-l.R.max() for l in L],0); hi=np.max([l.C.max(0)+l.R.max() for l in L],0); P,F=net(f,lo,hi,.0036); N=grad(f,P,.0012)
    A=[l.at(P) for l in L]; D=np.stack([a[0] for a in A],1); k=D.argmin(1); i=np.arange(len(P)); s,th,r=[np.stack([a[q] for a in A],1)[i,k] for q in(1,2,3)]; c=np.stack([np.cos(th),np.sin(th),0*th],1); u=lambda a,g,q: c*a+np.stack([k*5.+q,0*s+q,s*g],1); big=np.clip(r/.03,.25,1)
    swell=noise(u(1.2,7.,1.),1.); ridge=noise(u(3.4,4.5,4.),1.)+.5*noise(u(8.,8.,9.),1.); dep=np.zeros(len(P)); ins=np.zeros(len(P)); on=k==0
    for q in CRACKS: a,b=crack(s,th,r,*q); dep=np.maximum(dep,a*on); ins=np.maximum(ins,b*on)
    P=P+N*((.0050*swell+.0026*ridge)*big-dep)[:,None]; shade=(1+.20*ridge+.12*swell)*(1-.78*ins); hole=1-.55*(1-S01(np.linalg.norm(P-[-.1925,-.0640,.0200],axis=1),.004,.0135)); ends=1-.22*S01(np.abs(P[:,0]),.405,.425)
    col=np.clip(shade*hole*ends,.2,1.3)[:,None]*np.array([1.02,.985,.93])
    o.shape('whole','near'); full=wear(add('full',P,F,'drift',uv=np.zeros((len(P),2)),col=col,smooth=180),edge=.35,dirt=.5,grain=.05,scale=11.); print('fine net',len(F)*2)
    for l,n in(('near',1980),('mid',490)): o.shape('whole',l); q=grainuv(cleanup(lighter(full,n,'log_'+l,smooth=180)),L,along=.42,around=.21,lead=.006); cutends(q,L[0])
    for l in('far','shadow'): o.shape('whole',l); grainuv(crude(L,[6,4,0],[4,2,0]),L,along=.42,around=.21)
    bpy.data.objects.remove(full); o.fit('whole'); tuck(o,'whole')
