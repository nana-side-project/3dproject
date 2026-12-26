# Rakko's own stone and what it eats, in metres as they are held on the island (the body is drawn 1.2 times its file, so are these).
# The shapes are props() of ../rakko/body.py; no pictures, the colour is in the corners. +x is the thing's width between the paws, +y up.
# States: ownstone (its own stone), urchin, crab, clam (shut), half (one shell of an opened clam, its hollow up).
#   python things.py <out.glb> [entry.json]
import sys,os,json; import numpy as np
H=os.path.dirname(os.path.abspath(__file__))+'/'; ARGV=sys.argv[1:]; sys.argv=sys.argv[:1]; sys.path.insert(0,H+'../rakko/'); import body
from geo import lin
S=1.2; NAME={'stone':'ownstone','urchin':'urchin','crab':'crab','clam':'clam'}
def mesh(g,name,r,parent,**extras):
    p=(r['p']*S).astype('<f4'); i=r['i']; n4=np.zeros((len(p),4),'<i2'); n4[:,:3]=np.round(body.unit(r['n'])*32767)
    c=np.ones((len(p),4),'<u2'); c[:,:3]=np.clip(r['c'],0,1)*65535; c[:,3]=65535
    at=dict(POSITION=g.acc(p,5126,'VEC3',mm=True),NORMAL=g.acc(n4,5122,'VEC3',True),COLOR_0=g.acc(c,5123,'VEC4',True),TEXCOORD_0=g.acc(r['uv'].astype('<f4'),5126,'VEC2'))
    g.J['meshes'].append(dict(name=name,primitives=[dict(attributes=at,indices=g.acc(i.astype('<u2'),5123,'SCALAR',target=34963),material=g.material('hard'))])); g.node(parent,name=name,mesh=len(g.J['meshes'])-1,extras=extras); return len(i)//3,p
def main(out,entry=None):
    P=body.props(); g=body.Glb('rakko-tabemono'); g.J['extensionsUsed']=[]; g.J['extensionsRequired']=[]; T={}; R={}
    for (node,_),M in P.items():
        r=M.get(); k=NAME.get(node,node); R[k]=r
    h=R['clam']; f=h['i'].reshape(-1,3); up=h['p'][f][:,:,1].mean(1)<0; f=f[up]; u,ix=np.unique(f,return_inverse=True); half={q:(v[u] if q!='i' else ix.ravel()) for q,v in h.items()}
    # (inside: the same wall seen from the hollow, pale, with the flesh in it)
    n=len(half['p']); inn=dict(half); inn['p']=half['p']*np.array([.94,.90,.94]); inn['n']=-half['n']; inn['c']=np.broadcast_to(lin('eadfce'),(n,3)); inn['i']=half['i'].reshape(-1,3)[:,::-1].ravel()
    a=np.linspace(0,2*np.pi,15); G=[(0,-.001,-.002)]+[(np.cos(t)*.027*q,-.004-.004*q,np.sin(t)*.021*q-.002) for q in(.5,1.) for t in a[:-1]]; I=[]
    for j in range(14): e=(j+1)%14; I+=[0,1+e,1+j,1+j,1+e,15+j,1+e,15+e,15+j]
    G=np.array(G); m=len(G); fl=dict(p=G,n=np.tile([0.,1.,0.],(m,1)),c=np.broadcast_to(lin('d9a27c'),(m,3))*(1+.12*np.sin(np.arange(m)*2.3))[:,None],uv=np.zeros((m,2)),i=np.array(I))
    L=[half,inn,fl]; o=0; ii=[]
    for q in L: ii.append(q['i']+o); o+=len(q['p'])
    R['half']={q:np.concatenate([x[q] for x in L]) for q in('p','n','c','uv')}; R['half']['i']=np.concatenate(ii)
    for k,r in R.items():
        root=g.node(name=k,extras=dict(state=k)); lod=g.node(root,name=k+'__near',extras=dict(state=k,lod='near')); t,p=mesh(g,f'{k}__near__hard',r,lod,material='rakko_hard',lod='near',shadow=True); T[k]=dict(near=dict(triangles=t,draws=1,min=p.min(0).round(4).tolist(),max=p.max(0).round(4).tolist())); print(k,t,'triangles',(p.max(0)-p.min(0)).round(3))
    size=g.write(out); print(out,size/1e6,'MB')
    if entry: json.dump(dict(id='rakko-tabemono',name="ラッコの石と食べ物 (Rakko's stone and food)",lane='C',file='models/rakko-tabemono.glb',stateNames=list(R),bytes=size,materials=['rakko_hard'],states=T,upto={},anchors={},sway=False,sources=['shapes and colours: own (../rakko/body.py, geo.py)'],matched={}),open(entry,'w'),indent=1,ensure_ascii=False); open(entry,'a').write('\n')
main(*ARGV[:2])
