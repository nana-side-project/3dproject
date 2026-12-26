import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# A trunk with most of its bark gone: long ridges, axe-cut head, the foot dark and green from the sea, pale dried salt above that.
def post(name,seg,n,l):
    t=np.linspace(0,1,n); th=np.arange(seg)/seg*6.2832; V_=[];C=[]
    for q in t:
        R=.0795-.0095*q; x=np.column_stack([np.cos(th),np.sin(th),np.full(seg,q)]); a=NZ(x*[1.3,1.3,.7],1.,4.); b=NZ(x*[4,4,.6],1.,9.); c=NZ(x*[9,9,.8],1.,2.); r=R*(1+.060*a+.060*b+.03*c)*(1-.05*(q>.985)); V_.append(np.column_stack([r*np.cos(th)+.004*math.sin(q*5),r*np.sin(th)+.003*math.sin(q*7+1),np.full(seg,q-.5)+(0 if 0<q<1 else 0)]))
        crack=S(-b-.4*c,.25,1.1); g=(1+.20*a+.10*c)*(1-.55*crack); z=q+.05*a+.03*c; wet=S(z,.50,.36)[:,None]; salt=(S(z,.46,.54)*S(z,.68,.58))[:,None]; C.append((g[:,None]*np.array([.68,.59,.50])*(1-wet)+g[:,None]*np.array([.33,.38,.24])*wet)*(1+.30*salt))
    V_=np.array(V_); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); k=(j+1)%seg; f=lambda I,J:(I*seg+J).ravel(); F=np.stack([f(i,j),f(i,k),f(i+1,k),f(i+1,j)],1); u=np.stack([j/seg*.75,(j+1)/seg*.75,(j+1)/seg*.75,j/seg*.75],-1).reshape(-1,4); v=np.stack([i,i,i+1,i+1],-1).reshape(-1,4)/(n-1); U=np.stack([v*1.0,u],-1).reshape(-1,2)
    add(name,V_.reshape(-1,3),F,'drift',uv=U,col=np.concatenate(C),smooth=65)
    for e,zz in((n-1,1),(0,-1)):
        q=np.vstack([V_[e],V_[e].mean(0)+[0,0,.004*zz]]); J=np.arange(seg); T=np.stack([J,(J+1)%seg,np.full(seg,seg)],1); T=T if zz>0 else T[:,::-1]; add(f'{name}_e{zz}',q,T,'end',uv=q[:,:2]*2.6+[.5,.5],col=np.full((seg+1,3),1.)*(np.array([.66,.74,.84]) if zz>0 else np.array([.25,.28,.24])),smooth=30)
def build(o):
    for l,(seg,n) in dict(near=(22,17),mid=(11,10),far=(6,2),shadow=(5,2)).items(): o.shape('whole',l); post('post_'+l,seg,n,l)
    o.fit('whole',('near','mid')); tuck(o,'whole',most=.02)
