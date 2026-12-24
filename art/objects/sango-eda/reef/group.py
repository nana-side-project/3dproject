"""A small reef of about 50 corals drawn together, each at the level its distance asks for (near to 8 m, mid to 30 m, far beyond).
python3 group.py out.json [all-near]  then  node shoot.mjs out.json group.jpg"""
import json,math,random,sys
r=random.Random(12); near=len(sys.argv)>2
R={'sango-eda':{'staghorn':(.72,.8,1.3),'corymbose':(.5,.6,1.1),'thicket':(.85,.9,1.4)},'sango-taku':{'table':(1.05,.7,1.4)},'sango-katamari':{'brain':(1.0,.35,.8),'porites':(1.15,.5,1.0)},'sango-yawaraka':{'fan-a':(.7,.7,1.1),'fan-b':(.7,.7,1.1),'leather':(.55,.7,1.2),'finger':(.42,.6,1.1),'tree':(.35,.7,1.0)}}
cam=[0,2.2,5.0]; P=[]; items=[]
def put(id,st,rad,s,x,z,up=0,tint=None,yaw=None):
    d=math.dist((x,z),(cam[0],cam[2])); lod='near' if near or d<8 else 'mid' if d<30 else 'far'
    items.append(dict(id=id,state=st,lod=lod,at=[round(x,2),round(z,2)],yaw=round(r.uniform(-180,180) if yaw is None else yaw),scale=round(s,2),up=up,**({'tint':tint} if tint else {}))); P.append((x,z,rad*s))
def free(x,z,q,k): return all(math.dist((x,z),(a,b))>(q+c)*k for a,b,c in P)
for st,s,x,z in(('boulder-a',.6,-2.7,.2),('pitted-a',.75,2.3,-1.9),('pinnacle-a',.9,-1.2,-5.6),('slab-a',.45,.7,1.1),('boulder-b',.9,-5.6,-4.4),('pinnacle-b',1.1,3.9,-7.5)): put('umi-iwa',st,.8,s,x,z,.12*s)
pool=[('sango-eda','thicket')]*7+[('sango-eda','staghorn')]*9+[('sango-eda','corymbose')]*10+[('sango-taku','table')]*7+[('sango-katamari','porites')]*5+[('sango-katamari','brain')]*7+[('sango-yawaraka',k) for k in('fan-a','fan-b','leather','leather','finger','finger','finger','tree','tree')]; n=0
for id,st in pool:
    rad,a,b=R[id][st]
    for t in range(4000):
        s=r.uniform(a,b); q=math.sqrt(r.random()); z=2.5-q*10.5; w=2.4+(3.2-z)*.42; x=r.uniform(-w,w)
        if abs(x)<.5 and z>1.4: continue
        if free(x,z,rad*s,.56): put(id,st,rad,s,x,z,-.02,[round(r.uniform(.85,1.12),2),round(r.uniform(.88,1.08),2),round(r.uniform(.85,1.12),2)],r.uniform(-35,35) if st[:3]=='fan' else None); n+=1; break
for id,st,s,x,z in(('shako','whole',.45,-.45,2.7),('isoginchaku','whole',.6,1.35,2.5),('namako-hitode','star',1.1,.25,3.1),('namako-hitode','cucumber',1.3,-1.1,3.3),('umi-kakera','stick',1.2,.75,3.35),('umi-kakera','plate',1.1,-.3,3.6),('umi-kakera','cone',1.4,.15,3.65),('umi-kakera','bivalve',1.4,.5,3.75)): put(id,st,.2,s,x,z,.01)
print(n,'corals'); json.dump(dict(depth=5,items=items,cam=dict(p=cam,a=[0,0,-1.0],f=50),w=1600,h=1000,span=9,reefy=.35),open(sys.argv[1],'w'))
