# Does the box, tipped as far as it may go any way and turned, cut into its cradle, its hips or thighs?   art/.venv/bin/python art/objects/lantern/clear.py
import sys,os,math; H=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path[:0]=[H,H+'../../kit/']
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from mathutils import Matrix,Vector; from mathutils.bvhtree import BVHTree; import build as L,lib
lib.NOW.update(state='whole',lod='near'); L.shapes(); bpy.context.view_layer.update()
def tree(q,W): m=W@q.matrix_world; return BVHTree.FromPolygons([m@v.co for v in q.data.vertices],[tuple(p.vertices) for p in q.data.polygons])
hard=[(p,q) for p,q in L.PIECES if p=='Top']; soft=[]
for p,q in L.PIECES:
    if p in('Body','Tray') : soft.append((p,q,tree(q,L.REST[p])))
    if p in('Hip','Thigh'):
        for a in(0,90,180,270): soft.append((p,q,tree(q,Matrix.Rotation(math.radians(a),4,'Z')@L.REST[p])))
def cuts(x,z,y):   # island axes: x nods, z leans, y turns
    R=L.REST['Top']@Matrix.Rotation(y,4,'Z')@Matrix.Rotation(-z,4,'Y')@Matrix.Rotation(x,4,'X'); return {(q.name,s.name) for p,q in hard for t in [tree(q,R)] for _,s,b in soft if t.overlap(b)}
base=cuts(0,0,0); print('touching at rest (the seat):',sorted(base)); bad=0
for lean in(.15,.30):   # (turned, it may lean less: lantern-body.ts, LEAN)
    for d in range(0,360,45):
        for y in(0,.25,.5):
            if lean>.3-.3*max(0,y-.1): lean_=.3-.3*max(0,y-.1)
            else: lean_=lean
            c=cuts(lean_*math.cos(math.radians(d)),lean_*math.sin(math.radians(d)),y)-base
            if c: bad+=1; print(f'lean {lean_:.2f} towards {d}, turned {y}:',sorted(c)[:5])
print('poses that cut:',bad)
