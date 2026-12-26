"""Every state of the lane at its three levels under 4 m of blue water, and the reef group. python3 sheet.py out.json; then node shoot.mjs out.json sheet.jpg"""
import json,sys,os,subprocess,math
H=os.path.dirname(os.path.abspath(__file__)); O=H+'/../../'; rows=[]
pick=[('sango-eda','staghorn'),('sango-eda','corymbose'),('sango-eda','thicket'),('sango-taku','table'),('sango-katamari','brain'),('sango-katamari','porites'),('sango-yawaraka','fan-a'),('sango-yawaraka','leather'),('sango-yawaraka','finger'),('sango-yawaraka','tree'),('umi-iwa','boulder-a'),('umi-iwa','slab-a'),('umi-iwa','pitted-a'),('shako','whole-teal'),('isoginchaku','whole'),('namako-hitode','cucumber'),('namako-hitode','star'),('umi-kakera','stick'),('umi-kakera','plate'),('umi-kakera','cone')]
cells=[]
for id,st in pick:
    z=json.load(open(f'{O}{id}/object.json'))['states'][st]['frozen']; a,b=[[(-.06 if s<0 else .06) if v is None else v for v in z[k]] for k,s in(('min',-1),('max',1))]; c=[(p+q)/2 for p,q in zip(a,b)]; big=max(b[0]-a[0],b[2]-a[2],(b[1]-a[1])*1.3); L=['near','mid','far'] if id not in('namako-hitode','umi-kakera') else ['near','mid']; d=big*1.22
    items=[dict(id=id,state=st,lod=l,at=[(i-(len(L)-1)/2)*d-c[0],-c[2]],yaw=0,y=-min(0,a[1])*.25,up=0) for i,l in enumerate(L)]; w=d*len(L); D=w*1.15
    cells.append([dict(depth=4,items=items,cam=dict(p=[0,.55*D,.85*D],a=[0,c[1]*.8,0],f=24),w=640,h=300,span=max(2,w)),f'{id} {st}, '+' / '.join(L)])
rows=[cells[i:i+2] for i in range(0,len(cells),2)]; subprocess.run([sys.executable,H+'/group.py',sys.argv[1]],check=True); g=json.load(open(sys.argv[1])); g.update(w=1284,h=800); rows.insert(0,[[g,'54 corals together at 5 m, each at the level its distance asks for: # triangles']]); json.dump(dict(rows=rows,width=1290),open(sys.argv[1],'w'))
