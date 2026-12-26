"""sango-katamari: corals that grow as boulders. brain: a dome of winding valleys (Platygyra). porites: a heap of rounded lobes with a skin of tiny cups. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *
RINGS=[8,16,24,32,40,46,53,58,64,68,72,76,80,82,85,85,85,85,85,85]
def brain(D,T_):
    k=1+.10*NZ(D,1.5,3)+.075*NZ(D,3.0,8)+.022*NZ(D,6.0,2); v=D*k[:,None]; v[:,2]=np.abs(D[:,2])**.86*k*.72
    # one old scar where a neighbour or a parrotfish took the living skin; the dome tucks in under its edge
    q=1-.045*S(.93,1.,T_/(np.pi/2)); v[:,:2]*=q[:,None]; return v
_r=np.random.default_rng(21); LOBE=[(np.array([.02,.05,.48]),.52),(np.array([0,0,.10]),.74)]   # the last: a core, so that no gap runs deep
for ring_,n_,h_,r_,s_ in((0,1,0,0,0),(1,6,.61,.42,.36),(2,11,.27,.78,.35),(3,17,.03,.90,.27)):
    for i in range(n_ if ring_ else 0):
        a=(i+.5*(ring_%2)+_r.uniform(-.22,.22))/n_*6.283; q=r_*(1+.14*math.sin(a-1.2))*_r.uniform(.9,1.1); LOBE.append((np.array([q*math.cos(a)*.90,q*math.sin(a)*1.08,h_+_r.uniform(-.06,.07)]),s_*_r.uniform(.72,1.12)))
CREASE={}   # how deep each point lies between two lobes
def porites(D,T_):
    """the skin over a heap of balls, as seen from inside: along each direction the furthest ball, neighbours melted together a little"""
    o_=np.array([0,0,.02]); R=np.zeros((len(D),len(LOBE)))
    for j,(c,r) in enumerate(LOBE):
        w=c-o_; b=D@w; h=b*b-(w@w)+r*r; R[:,j]=np.where(h>0,b+np.sqrt(np.maximum(h,0)),b*.75)
    k=30.; q=np.log(np.exp(k*np.maximum(R,0)).sum(1))/k; q*=1+.022*NZ(D,5.,5)+.010*NZ(D,12.,6); R.sort(1); CREASE['porites']=np.exp(-(R[:,-1]-R[:,-2])/.035)*S(.0,.3,D[:,2]+.3)+.6*np.exp(-(R[:,-1]-R[:,-3])/.05); v=D*q[:,None]; v[:,2]=np.maximum(v[:,2],0); v[:,2]=np.where(T_>=np.pi/2-1e-6,0,v[:,2]); return v
def colour(v,st,top):
    h=v[:,2]/top; a=NZ(v,2.3,1); b=NZ(v,6.,4); C=np.array
    if st=='brain': c=C([.88,.66,.27])*(.94+.12*a+.08*b)[:,None]; c=mix(c,C([.56,.62,.24]),np.clip(.10+.75*a,0,.65)); c=mix(c,C([1.02,.90,.60]),S(.55,1.,h)*.45); r=np.hypot(v[:,0],v[:,1])
    else:   # mustard to honey, lilac brown on some lobes, pale where the light falls, brown in the seams
        c=C([.90,.68,.25])*(.95+.10*a+.05*b)[:,None]; c=mix(c,C([.66,.52,.50]),np.clip(.05+.9*NZ(v,1.1,9),0,.7)); c=mix(c,C([1.0,.90,.62]),S(.45,1.,h)*.45); k=np.clip(CREASE['porites'],0,1); c=mix(c,C([.30,.24,.13]),k*.62) if len(k)==len(v) else c
        c=mix(c,C([1.0,.95,.84]),S(.52,.64,NZ(v,9.,3))*.5*S(.3,.6,h))   # pale patches where parrotfish have grazed
    dead=C([.40,.36,.27]); return mix(c,dead,(1-S(.0,.16+.10*b,h))*.85)   # the foot: dead skeleton under a film of weed
def build(o):
    for st,f,key,top,tile in(('brain',brain,'brain 0',.7,.62),('porites',porites,'brain 1',.85,.40)):
        if st not in o.states: continue
        F=o.frozen(st)
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod)
            if lod=='far' and st=='porites':   # points on the crests of the two tiers of lobes and in the notch between them, so that the shoulders stay
                rg=[(6,.62,.5),(7,.93,.1),(10,1.18,0.),(11,np.pi/2,.5)]; T_=[0.];A=[0.];at=[]
                for n_,t_,o__ in rg: at.append(len(T_)); T_+=[t_]*n_; A+=[(k+o__)/n_*6.283185 for k in range(n_)]
                T_,A=np.array(T_),np.array(A); D=np.stack([np.sin(T_)*np.cos(A),np.sin(T_)*np.sin(A),np.cos(T_)],1); v=porites(D,T_); v[0]*=.96; v[1:7]*=1.03; v[7:14]*=.94; v[at[2]:at[3]]*=1.04; v,k=inbox(v,F)
                f=[(0,1+i,1+(i+1)%6) for i in range(6)]
                for i in range(3): f+=[t[::-1] for t in zip_([(at[i]+k,A[at[i]+k]) for k in range(rg[i][0])],[(at[i+1]+k,A[at[i+1]+k]) for k in range(rg[i+1][0])])]
                f=np.array(f); g_=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); w_=(g_*v[f].mean(1)).sum(1)<0; f[w_]=f[w_][:,::-1]
                s=Soup(); c=colour(v,st,top); c[7:14]*=.72; s.add(v,f,np.stack([T_*np.cos(A),T_*np.sin(A)],1)*(.94/tile),c,v[:,2]/top); print(st,lod,s.tris(),'tri'); s.out(f'{st}_{lod}','pits',v); continue
            if lod!='near':   # the lighter levels are the near one with edges collapsed, so that every lobe stays where it is
                ob=lighter(N,o.spec['states'][st].get('triangles',{}).get(lod,o.spec['triangles'][lod])-1,f'{st}_{lod}',180); o.fit(st,(lod,)); me=ob.data; k=.975 if lod=='shadow' else 1
                for i,q in enumerate(me.vertices): q.co=q.co*k; me.attributes['_ATIP.0'].data[i].value=min(1,max(0,q.co.z/top))
                print(st,lod,len(me.polygons),'tri')
                if lod=='shadow': tuck(o,st)
                continue
            D,T_,A,tri=dome(RINGS); v=f(D,T_)
            v,k=inbox(v,F); s=Soup(); u=np.stack([T_*np.cos(A),T_*np.sin(A)],1)*(.94/tile)   # the skin laid out flat from the top: no seam, and it only widens near the foot
            s.add(v,tri,u,colour(v,st,top),v[:,2]/top); print(st,lod,s.tris(),'tri, stretched',np.round(k,3)); N=s.out(f'{st}_{lod}',{'brain':'brainskin','porites':'pits'}[st],v)
        report(o,st,key)
mats.extra('brainskin',d='sango-eda/brain_d.png',n='sango-eda/brain_n.png',rough=.80,nstr=1.0,spec=.35,px=512,mul=(1.35,1.35,1.35))
mats.extra('pits',d='sango-eda/pits_d.png',n='sango-eda/pits_n.png',rough=.85,nstr=1.0,spec=.3,px=512,mul=(1.35,1.35,1.35))
