# What an object's build.py is handed: o.shape(state, lod) says where the next meshes belong; o.anchor(...) names a place on it.
import json, os, math, numpy as np, bpy
import lib
from paths import OBJ
LODS=('near','mid','far','shadow')
G2B=lambda p:np.array([p[0],-p[2],p[1]],float)   # island axes (x, y up, z towards the front) to Blender's
B2G=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
class Obj:
    def __init__(s,id_):
        s.id=id_; s.dir=OBJ+id_+'/'; s.spec=json.load(open(s.dir+'object.json')); s.anchors={}; s.sway=s.spec.get('sway'); s.states=list(s.spec['states'])
        for k,a in s.spec.get('anchors',{}).items(): s.anchor(k,a['at'],a.get('turn',(0,0,0)))
    def frozen(s,state): return s.spec['states'][state].get('frozen',{})
    def shape(s,state,lod='near',part=None):
        """everything made from here on is this state at this level: near, mid, far (seen) or shadow (never seen, only casts); part: a name of its own if the page has to move, tint or hide it"""
        if state not in s.spec['states'] or lod not in LODS: raise SystemExit(f'{state}/{lod}: states are {s.states}, levels {LODS}')
        lib.NOW.clear(); lib.NOW.update(state=state,lod=lod,part=part or '')
    def meshes(s,state,lod): return [o for o in bpy.data.objects if o.type=='MESH' and o.get('state')==state and o.get('lod')==lod]
    def anchor(s,name,at,turn=(0,0,0)): s.anchors[name]=dict(at=[float(x) for x in at],turn=[float(x) for x in turn])
    def points(s,state,lod):
        bpy.context.view_layer.update(); L=[]
        for o in s.meshes(state,lod): c=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',c); m=np.array(o.matrix_world); L.append(c.reshape(-1,3)@m[:3,:3].T+m[:3,3])
        return np.concatenate(L)@B2G.T if L else np.zeros((0,3))
    def bounds(s,state,lod): p=s.points(state,lod); return p.min(0),p.max(0)
    def move(s,state,lod,A):
        """run every vertex of a shape through a matrix (Blender axes)"""
        bpy.context.view_layer.update()
        for o in s.meshes(state,lod): o.data.transform(A@o.matrix_world); o.matrix_world=lib.Matrix()
        bpy.context.view_layer.update()
    def fit(s,state,lods=LODS,centre=False):
        """stretch the finished shapes onto the frozen size (never more than 25%: design near it first)"""
        F=s.frozen(state)
        for l in lods:
            if not s.meshes(state,l): continue
            a,b=s.bounds(state,l); lo,hi=np.array(a),np.array(b)
            if 'min' in F: lo=np.array([x if q is None else q for q,x in zip(F['min'],a)],float)
            if 'max' in F: hi=np.array([x if q is None else q for q,x in zip(F['max'],b)],float)
            if 'size' in F and 'min' not in F and 'max' not in F: m=np.zeros(3) if centre else (a+b)/2; h=np.array(F['size'])/2; lo,hi=m-h,m+h
            k=(hi-lo)/np.maximum(b-a,1e-9)
            if (np.abs(k-1)>.25).any(): raise SystemExit(f'{s.id} {state}/{l}: {np.round(b-a,3)} is too far from the frozen size to be stretched onto it (factors {np.round(k,2)})')
            t=lo-a*k; A=np.eye(4); A[:3,:3]=B2G.T@np.diag(k)@B2G; A[:3,3]=B2G.T@t; s.move(state,l,lib.Matrix(A.tolist()))
