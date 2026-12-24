from helpers import *
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
# A river-smooth stone laid out in rings round the axis of its band, so that the edges of the quartz stay sharp with few triangles.
def pebble(name,lats,seg,fine=True):
    tilt=Matrix.Rotation(math.radians(-46),3,'X')@Matrix.Rotation(math.radians(-16),3,'Y'); t=np.arange(seg)/seg*2*math.pi; rows=[];cols=[]
    for la,kind in lats:
        w=.13*np.array([nz(math.cos(a)*1.6+2,math.sin(a)*1.6,.3) for a in t])+.035*np.array([nz(math.cos(a)*5,math.sin(a)*5,4.) for a in t]); l=la+w*(1-min(1,abs(la)/1.2))+(np.sign(la)*np.maximum(-.07,.10*np.array([nz(math.cos(a)*2.2+9,math.sin(a)*2.2,.7) for a in t])+.035*np.array([nz(math.cos(a)*7+la*9,math.sin(a)*7,2.7) for a in t])) if 0<abs(la)<.2 else 0); d=np.stack([np.cos(l)*np.cos(t),np.cos(l)*np.sin(t),np.sin(l)],1)@np.array(tilt).T
        q=1.12*(np.abs(d)**2.6).sum(1)**(-1/2.6); n=np.array([nz(*(p*1.3+3.7)) for p in d]); m=np.array([nz(*(p*4.5+1.)) for p in d]); f=np.array([nz(*(p*13+1.)) for p in d]); r=q*(1+.13*n+.025*m)
        dent=S01(np.array([nz(*(p*3.1+8)) for p in d]),.30,.52)*S01(-d[:,2],-.3,.3); r=r-.022*dent; rows.append(d*r[:,None]*[.05,.042,.026]); g=1+.22*n+.16*m+.16*f
        c=np.array([.27,.295,.33])*g[:,None]; c=c*(1-.6*dent[:,None])+np.array([.80,.78,.74])*.6*dent[:,None]; cols.append(c if kind==0 else (np.array([1.22,1.20,1.13])*(1+.12*m+.22*f)[:,None]*(1-S01(np.array([nz(*(p*5+20)) for p in d]),.0,.5)[:,None]*np.array([.12,.24,.42]))))
    v=np.vstack([*rows,rows[0].mean(0)*1.0,rows[-1].mean(0)*1.0]); n=len(rows); k=n*seg; f=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]+[(k,(j+1)%seg,j) for j in range(seg)]+[(k+1,(n-1)*seg+j,(n-1)*seg+(j+1)%seg) for j in range(seg)]
    f=[q for q in f if len({tuple(np.round(v[i],7)) for i in q})>2]
    return add(name,v,f,'rock',uv=v[:,:2],col=np.vstack([*cols,cols[0][:1],cols[-1][:1]]),smooth=180)
def build(o):
    B=.115; N=[(-1.38,0),(-1.12,0),(-.85,0),(-.60,0),(-.38,0),(-B,0),(-B,1),(0,1),(B,1),(B,0),(.36,0),(.40,0),(.40,1),(.432,1),(.432,0),(.62,0),(.85,0),(1.12,0),(1.38,0)]
    o.shape('whole','near'); pebble('stone',N,30); o.shape('whole','mid'); pebble('stone_m',[N[i] for i in(1,3,5,6,8,9,14,16)],14)
    o.shape('whole','far'); pebble('stone_f',[(-.85,0),(-B,0),(-B,1),(B,1),(B,0),(.85,0)],5); o.shape('whole','shadow'); pebble('stone_s',[(-.8,0),(0,1),(.8,0)],5)
    o.fit('whole'); tuck(o,'whole')
