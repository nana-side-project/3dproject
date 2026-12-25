from helpers import *
# Shaped fine, then thinned: a foam of lava, the end of a big bone with its other end broken off, a sea bean polished by the water.
import mats
PUM=mats.extra('pumice',d='hyochaku/pumice_d.png',n='hyochaku/pumice_n.png',rough=.95,nstr=1.2,spec=.35,px=352,tri=10.,note='foam of lava, own pictures')
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def ball(sub):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); D=np.array([q.co[:] for q in bm.verts]); F=np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free(); return D,F
def pumice(seed=4.):
    D,F=ball(6); rng=np.random.default_rng(11); N=lambda f,o=0.: np.array([nz(*(p*f+seed+o)) for p in D])
    r=(np.abs(D)**2.6).sum(1)**(-1/2.6)*(1+.13*N(1.2)+.07*N(2.7,5.)+.03*N(6.,9.)); tone=np.ones(len(D))
    for i in range(34):   # bubbles, a few big ones, many small
        d=unit(rng.normal(0,1,3)); w=.09+.15*rng.random()**2.; e=D-d; a=np.sqrt((e**2).sum(1)*(1+.6*np.sin(np.arctan2(e[:,1],e[:,0])*2+i))); k=1-S01(a,w*.35,w); r-=k*w*.36; tone-=.40*k; tone+=.10*(1-S01(np.abs(a-w*1.12),0,w*.3))
    v=np.array([mn.voronoi(Vector((p*8+seed).tolist()))[0][0] for p in D]); tone+=.09*N(2.,31.)
    c=np.clip(tone,.2,1.4)[:,None]*(np.array([1.02,1.02,1.02])+N(1.4,51.)[:,None]*[.10,.02,-.10]); return D*r[:,None]*.0934,F,c
def bone():
    n,m=150,96; z=np.linspace(0,1,n); t=np.arange(m)/m*2*math.pi; P=[];C=[];U=[]
    for h in z:
        k=1-S01(h,.02,.40); x=.0285+.0175*k; y=.0265+.0235*k; top=S01(h,.72,1.); x+=.0055*top; y+=.0085*top
        c,s=np.cos(t),np.sin(t); e=2+.5*k; r=(np.abs(c/x)**e+np.abs(s/y)**e)**(-1/e)
        r*=1+.17*k**1.5*(np.abs(c)**2-.55)-.34*k**2*np.exp(-((t-1.5*math.pi)/.36)**2)-.26*k**2*np.exp(-((t-.5*math.pi)/.5)**2)   # two knuckles, a groove between them before and behind
        r*=1+.055*np.exp(-((t-2.2)/.20)**2)*S01(h,.2,.5)   # a ridge where a muscle sat
        end=np.sqrt(np.clip(1-((.13-h)/.13)**2,0,1)) if h<.13 else 1.; r=r*(.30+.70*end)
        q=np.array([nz(a*1.5,b*1.5,h*5) for a,b in zip(c,s)]); f=np.array([nz(a*4,b*4,h*14+3) for a,b in zip(c,s)]); por=np.array([mn.voronoi(Vector((a*4.5,b*4.5,h*16)))[0][0] for a,b in zip(c,s)]); ends=np.maximum(k,.65*top)
        pit=(1-S01(por,.10,.36))*S01(ends,.35,.8); r=r*(1+.035*q+.012*f)-.0022*pit
        crack=np.exp(-((np.abs(np.mod(t-4.1+.5*q*.6+h*.5+math.pi,2*math.pi)-math.pi))/.035)**2)*S01(h,.42,.66); r-=.003*crack
        jag=.034*np.array([nz(a*1.0,b*1.0,7.) for a,b in zip(c,s)])+.006*np.array([nz(a*5,b*5,2.) for a,b in zip(c,s)]); zz=-.15+.29*h-.012*abs(0)+S01(h,.7,1)*jag; zz=zz-.010*(1-S01(h,0,.10))*np.exp(-(c/.35)**2)*0
        P.append(np.stack([r*c+.010*math.sin(h*2.6),r*s+.006*math.sin(h*4),zz],1)); tone=(1+.10*q+.05*f-.50*pit-.62*crack)*(1-.10*k); stain=S01(q+.5*f+.5*(ends-.5),-.05,.55)[:,None]*1.25; C.append(tone[:,None]*(np.array([1.00,.92,.76])*(1-.55*stain)+np.array([.60,.50,.33])*.55*stain)); U.append(np.stack([np.full(m,h*.29*1.4),np.abs(t-math.pi)*.115],1))
    rim=P[-1]; cen=rim.mean(0)
    for k,d,sh in((.86,.002,1.02),(.70,-.004,.80),(.60,-.018,.42),(.50,-.045,.16)):   # broken wall, spongy, then the hollow
        w=np.array([nz(*(p*260)) for p in rim]); q=(rim-cen)*[k,k,1-.0*k]+cen+np.stack([0*w,0*w,d+.004*w*(k>.55)],1); q[:,:2]+= (rim[:,:2]-cen[:2])*(.10*w[:,None]*(k<.9)); P.append(q); C.append((sh+.25*w)[:,None]*np.array([1.0,.86,.62])); U.append(np.stack([np.full(m,.41+.1*(1-k)),np.abs(t-math.pi)*.115],1))
    v=np.concatenate(P); nr=len(P); i,j=np.meshgrid(np.arange(nr-1),np.arange(m),indexing='ij'); a=(i*m+j).ravel(); b=(i*m+(j+1)%m).ravel(); f=np.concatenate([np.stack([a,b,b+m],1),np.stack([a,b+m,a+m],1)]); J=np.arange(m); K=(J+1)%m; e=(nr-1)*m; k=len(v)
    v=np.vstack([v,P[0].mean(0)-[0,0,.001],P[-1].mean(0)]); f=np.vstack([f,np.stack([np.full(m,k),K,J],1),np.stack([np.full(m,k+1),e+J,e+K],1)]); return v,f,np.vstack([*U,[0,.2],[.46,.2]]),np.vstack([*C,C[0][:1],C[-1][:1]*.6])
def bean():
    D,F=ball(6); a=np.arctan2(D[:,1],D[:,0]); N=lambda f,o=0.: np.array([nz(*(p*f+o)) for p in D]); flat=np.abs(D[:,2])
    r=1+(.045*np.cos(2*a+.6)+.03*np.cos(3*a-.9))*S01(np.hypot(D[:,0],D[:,1]),.0,.9); notch=np.exp(-((np.mod(a-1.15+math.pi,2*math.pi)-math.pi)/.24)**2)*(1-S01(flat,.25,.75)); r=r*(1-.13*notch)*(1+.018*N(2.2))
    p=D*r[:,None]*[.08,.0647,.036]; p[:,2]*=1+.10*N(1.4,7.)-.10*(1-S01(np.hypot(D[:,0],D[:,1]),.0,.45)); seam=np.exp(-(D[:,2]/.05)**2); p[:,:2]*=(1+.016*seam)[:,None]
    n=N(2.,3.); tone=1+.22*n+.12*N(7.,9.)-.12*seam; c=tone[:,None]*np.array(lin('4f2a1b')); rub=S01(n+.5*N(5.,1.),.12,.5)[:,None]; c=c*(1-.55*rub)+np.array(lin('774325'))*.55*rub; h=S01(notch*(1-S01(flat,.10,.22)),.45,.8)[:,None]; c=c*(1-h)+np.array(lin('c9a779'))*h
    return p,F,np.stack([D[:,0]*.9,D[:,1]*.7+D[:,2]*.2],1),c
def levels(o,st,m,v,f,uv,c,E,D,**k):
    o.shape(st,'near'); full=wear(add(st+'_full',v,f,m,uv=uv,col=c,smooth=180,**k),edge=E,dirt=D,grain=.03,scale=40.)
    for l,n in(('near',1490),('mid',390)): o.shape(st,l); lighter(full,n,st+'_'+l,smooth=180)
    bpy.data.objects.remove(full); full=add(st+'_even',v,f,m,uv=uv,col=c*.25+c.mean(0)*.75 if st=='pumice' else c,smooth=180,**k)   # far away one dark dent may not become a dot
    for l,n in(('far',78),('shadow',58)): o.shape(st,l); lighter(full,n,st+'_'+l,smooth=180)
    bpy.data.objects.remove(full); o.fit(st); tuck(o,st)
def build(o):
    v,f,c=pumice(); levels(o,'pumice',PUM,v,f,v[:,:2],c,.3,.5)
    levels(o,'bone','dot',*bone(),.45,.75,pbr=(1.15,0,.0,1)); levels(o,'seabean','dot',*bean(),.0,.25,pbr=(.50,0,.06,1))
