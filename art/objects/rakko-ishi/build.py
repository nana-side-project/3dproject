from helpers import *
import mats
SKIN=mats.extra('rakko_stone',d='rakko-ishi/stone_d.png',n='rakko-ishi/stone_n.png',rough=.62,nstr=.55,spec=.8,px=768,note='grey river stone with its vein of quartz, own pictures (pictures.py here)')
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
# A river-smooth stone laid out in rings round the axis of its vein; the vein itself is in the picture.
def pebble(name,n,seg):
    tilt=np.array(Matrix.Rotation(math.radians(-46),3,'X')@Matrix.Rotation(math.radians(-16),3,'Y')); t=np.arange(seg)/seg*2*math.pi; la=np.linspace(math.pi/2,-math.pi/2,n+2)[1:-1]; w=1-.10*np.sin(np.abs(la)*2)*(n>6); la=la*w
    def at(d):
        q=1.12*(np.abs(d)**2.45).sum(1)**(-1/2.45); b=np.array([nz(*(p*1.3+3.7)) for p in d]); m=np.array([nz(*(p*3.4+1.)) for p in d]); dent=S01(np.array([nz(*(p*2.4+8)) for p in d]),.25,.60)*S01(-d[:,2],-.3,.3)
        return d*(q*(1+.11*b+.018*m)-.022*dent)[:,None]*[.05,.042,.026], .92+.16*b-.10*dent
    D=[np.stack([np.cos(l)*np.cos(t),np.cos(l)*np.sin(t),np.full(seg,np.sin(l))],1) for l in la]+[np.array([[0,0,1.],[0,0,-1.]])]; v,g=at(np.concatenate(D)@tilt.T); k=n*seg; V_=lambda l:.5+l/math.pi; f=[];uv=[]
    for j in range(seg):
        a,b,h=j/seg,(j+1)/seg,(j+1)%seg; f.append((k,j,h)); uv.append([((a+b)/2,1),(a,V_(la[0])),(b,V_(la[0]))]); e=(n-1)*seg; f.append((k+1,e+h,e+j)); uv.append([((a+b)/2,0),(b,V_(la[-1])),(a,V_(la[-1]))])
        for i in range(n-1): f.append((i*seg+j,(i+1)*seg+j,(i+1)*seg+h,i*seg+h)); uv.append([(a,V_(la[i])),(a,V_(la[i+1])),(b,V_(la[i+1])),(b,V_(la[i]))])
    return add(name,v,f,SKIN,uv=np.concatenate([np.array(q,float) for q in uv]),col=np.tile(g[:,None],(1,3)),smooth=180)
def build(o):
    for l,n,s in(('near',16,31),('mid',8,15),('far',3,6),('shadow',2,6)): o.shape('whole',l); pebble('stone_'+l,n,s)
    o.fit('whole'); tuck(o,'whole')
