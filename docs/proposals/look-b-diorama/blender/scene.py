import sys,os,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *; import dot,nature as N
arg=dict(a.split('=') for a in sys.argv[1:] if '=' in a); Wd,Hd,SPP=int(arg.get('w',640)),int(arg.get('h',360)),int(arg.get('s',24)); CAM=arg.get('cam','wide'); NAME=arg.get('o','draft'); only=arg.get('only','')
t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
dot.materials(); N.materials(); MT=Matrix.Translation; RZ=lambda a:Matrix.Rotation(math.radians(a),4,'Z'); RX=lambda a:Matrix.Rotation(math.radians(a),4,'X'); RY=lambda a:Matrix.Rotation(math.radians(a),4,'Y')
# ---------- layout
SUN_AZ,SUN_EL=float(arg.get('az',212)),float(arg.get('el',48))   # azimuth from +X counter-clockwise: from the left, a little to the camera's side
DOT=(.38,.05); YAW=-40; BENCH=(-.15,-.27); TOP=.405; TREE=(-1.75,.62)
N.BUMPS+=[(*BENCH,.20,.022),(*TREE,.42,.05),(1.30,.62,.30,.03),(1.72,.34,.16,.02),(1.05,-.62,.2,.012),(-.74,-.80,.09,.014)]
rootM=MT((DOT[0],DOT[1],0))@RZ(YAW)
def lw(x,y): v=rootM@Vector((x,y,0)); return v.x,v.y
a=math.radians(YAW)
feet={1:(.088,-.045,8),-1:(-.088,.030,-10)}
N.PRINTS+=[(*lw(x,y-.02),a+math.radians(w),.088,.060,.007) for x,y,w in feet.values()]
for i in range(9): # he walked in from the right
    s=1 if i%2 else -1; px=.38+.30+i*.235; py=.16-.05*i+.02*math.sin(i)+s*.075; N.PRINTS.append((px,py,-math.pi/2+.2,.095,.060,.015))
if only!='dot':
    N.terrain(); N.lagoon()
    spec=dict(leaf=.145,limbs=[
      ([(0,0,-.10),(-.04,.02,.32),(.02,.0,.72),(.11,-.02,1.08),(.17,-.03,1.36)],[.39,.325,.295,.28,.23]),
      ([(.03,.0,.74),(.12,.0,1.08),(.48,.03,1.42),(1.0,.02,1.60),(1.70,-.10,1.80)],[.20,.205,.165,.12,.07]),
      ([(.0,.0,.72),(.05,.0,1.04),(-.24,.02,1.40),(-.62,-.05,1.70),(-.95,-.10,1.92)],[.20,.195,.155,.115,.07]),
      ([(.12,-.01,1.0),(.17,-.02,1.28),(.28,.05,1.70),(.45,.08,2.08),(.6,.05,2.36)],[.2,.19,.145,.105,.07]),
      ([(.76,.02,1.53),(.98,-.36,1.78),(1.13,-.90,2.12)],[.09,.066,.020]),
      ([(.06,.02,.86),(.10,.05,1.12),(.25,.42,1.48),(.45,.80,1.76)],[.16,.15,.11,.07]),
      ([(-.40,.0,1.54),(-.5,-.42,1.80),(-.62,-.80,1.92)],[.09,.07,.05]),
      ([(.10,-.02,.88),(.14,-.08,1.18),(.18,-.42,1.60),(.27,-.70,2.42)],[.15,.14,.10,.075]),
      ([(.24,-.66,2.02),(.12,-1.2,2.22),(-.10,-1.75,2.30)],[.075,.055,.035])],
     roots=[([(.05*math.cos(t),.05*math.sin(t),.34),(.26*math.cos(t),.26*math.sin(t),.12),(.46*math.cos(t+.15),.46*math.sin(t+.15),.0),(l*math.cos(t+.3*q),l*math.sin(t+.3*q),-.09)],[.16,.13,.085,.045]) for t,l,q in((-.35,.95,1),(-1.35,.85,-1),(-2.4,.9,1),(2.9,.8,1),(1.9,.8,-1),(.8,.85,1))],
     pads=[((2.02,-.12,1.98),(.62,.50,.25),1,1.15),((1.14,-.96,2.10),(.54,.48,.25),4,.95),((1.25,.12,2.22),(.56,.52,.27),1,.8),((.62,.06,2.60),(.64,.60,.33),3,.8),((-1.02,-.10,2.12),(.60,.56,.29),2,.95),((.50,.95,2.00),(.58,.50,.28),5,.75),
           ((-.66,-.90,2.10),(.54,.50,.26),6,.95),((-.12,-.10,2.48),(.58,.56,.30),3,.65),((2.62,.04,1.84),(.36,.36,.18),1,.5),((-1.48,.10,1.84),(.44,.44,.22),2,.55),((.28,-.84,2.40),(.56,.52,.42),7,.95),((.12,-1.80,2.46),(.62,.46,.22),8,.62),((-.42,-2.25,2.44),(.60,.46,.22),8,.62),((1.10,-.80,2.02),(.32,.25,.17),4,.62)],
     # a break in the crown lets the sun onto Dot's head and hands
     clear=[(V(DOT[0]-.03,DOT[1]-.05,.86)-V(*TREE,N.ground(*TREE)),.34),(V(DOT[0]-.10,DOT[1]-.2,.56)-V(*TREE,N.ground(*TREE)),.24)],sun=V(math.cos(math.radians(SUN_AZ))*math.cos(math.radians(SUN_EL)),math.sin(math.radians(SUN_AZ))*math.cos(math.radians(SUN_EL)),math.sin(math.radians(SUN_EL))))
    tr=N.tree(3,at=(*TREE,N.ground(*TREE)),spec=spec,leafs=4480*(sum(p[3] for p in spec['pads']))/(sum(p[3] for p in spec['pads'])-.62),seg=168,rings=120)
    # forest edge behind: the same tree's cheaper brothers
    bs=dict(leaf=.24,dark=.92,limbs=[([(0,0,-.1),(.05,0,.7),(0,.05,1.4),(.1,0,2.0)],[.16,.13,.11,.08]),([(0,.05,1.3),(-.4,.1,1.8),(-.7,0,2.1)],[.08,.06,.04]),([(0,0,1.1),(.4,-.1,1.6),(.75,-.1,1.9)],[.08,.06,.04])],roots=[],
      pads=[((.1,0,2.5),(.8,.8,.5),0,1),((-.75,0,2.2),(.7,.7,.45),1,.9),((.8,-.1,2.05),(.7,.7,.42),2,.9),((0,-.5,1.75),(.7,.55,.4),0,.8),((-.3,-.5,1.1),(.7,.5,.4),1,.6)])
    w,l=N.tree(11,at=(-4.3,3.0,.05),spec=bs,leafs=1500,name='Back',seg=14,rings=14,scale=1.0)
    def inst(obs,at,s,r): 
        for o in obs: c=o.copy(); c.matrix_world=MT(at)@RZ(r)@Matrix.Scale(s,4); bpy.context.collection.objects.link(c)
    for x,y,s,r in((-5.6,1.6,1.1,80),(-3.2,4.2,.8,200),(-6.6,3.8,1.3,140),(-7.5,1.2,1.3,20),(-5.2,5.0,1.0,260),(-9,3.4,1.5,60)): inst((w,l),(x,y,N.ground(x,min(y,2.6))),s,r)
    S1=N.scaevola((1.95,1.12,N.ground(1.95,1.12)),R=.56,nros=86)
    for x,y,s,r in((-2.95,1.75,1.0,130),(-3.7,.7,1.25,40),(3.35,1.5,1.05,210),(-2.6,2.5,.8,300),(4.3,2.0,1.2,90)): inst(S1,(x,y,N.ground(x,y)),s,r)
    N.vine([[(-2.3,-1.05),(-1.75,-1.22),(-1.25,-1.00),(-.95,-1.12)],[(-2.2,-.75),(-1.7,-.70),(-1.42,-.38),(-1.05,-.62)],[(2.6,-.35),(2.15,-.62),(1.75,-.55),(1.45,-.80)]])
    N.grass([(1.50,.42,46,.34),(1.08,.80,34,.28),(2.35,.55,40,.36),(-1.15,1.35,34,.34),(-2.5,-.1,46,.40),(1.98,.10,22,.22),(-1.02,.10,16,.18)])
    N.rock((1.30,.62),(.27,.21,.20),3,.4); N.rock((1.72,.34),(.145,.12,.105),8,1.2,name='Rock2'); N.rock((1.02,.34),(.075,.065,.05),14,2,sub=3,name='Rock3'); N.rock((-2.35,.05),(.2,.16,.13),21,1,name='Rock4')
    N.coconut((-.74,-.80),rot=(math.radians(62),0,math.radians(48)))
    N.driftwood([([(-.60,.02,.05),(-.585,.018,.052),(-.48,.0,.06),(-.26,.05,.075),(.05,.0,.085),(.36,-.07,.10),(.58,-.03,.16),(.76,-.08,.24)],[.010,.050,.054,.066,.056,.046,.030,.008]),([(.10,-.01,.09),(.22,.10,.15),(.27,.20,.25),(.24,.25,.30)],[.036,.028,.016,.004]),([(-.25,.02,.08),(-.32,-.12,.12),(-.42,-.20,.13)],[.034,.022,.004])],(1.22,-.66,N.ground(1.2,-.66)-.012),rot=math.radians(16))
    N.bits()
    Mp=N.bench(*BENCH,math.radians(-7),TOP)
    # on the bench: the stool he is making, pegs, a shell of nails
    for i,(x,y,r) in enumerate(((-.30,.02,10),(-.16,-.03,-6))): N.boxpiece(f'slat{i}',.105,.24,.020,Mp@MT((x-.06,y,.041+.0))@RZ(r),sh=1.12)
    N.boxpiece('slat2',.10,.235,.020,Mp@MT((-.30,.01,.062))@RZ(-22),sh=.95)
WORK=(BENCH[0]+.215,BENCH[1]+.0)
# ---------- pose, in Dot's own frame (front is -Y)
if only!='env':
    inv=rootM.inverted(); wk=inv@Vector((*WORK,TOP)); B=MT((0,0,.292))@RX(7)@MT((0,0,-.300)); H=MT((0,-.006,.842))@RZ(20)@RX(9)@RY(-5)
    B3=B.to_3x3(); arms={}
    peg=Vector((wk.x,wk.y,TOP+.036)); # the block being joined: 36 mm thick
    def hand(s,grip,d,n,pole):
        d=Vector(d).normalized(); n=Vector(n); n=(n-d*n.dot(d)).normalized(); wr=grip-d*.066-n*.027; sh=B@Vector((s*.183,-.002,.592)); el,w2=dot.ik(sh,wr,.165,.180,Vector(pole)); off=(wr-w2).length
        if off>.002: print('REACH',s,round(off,3))
        arms[s]=dict(elbow=el,wrist=w2,d=d,n=n)
    g1=peg+Vector((0,0,.060)); hand(1,g1,(-.45,-.85,-.10),(-1,.45,.0),(.9,.35,-.7))
    g2=Vector((-.335,-.235,.735)); hand(-1,g2,(-.25,-.80,.42),(.95,-.25,.10),(-.9,.45,-.5))
    legs={}
    for s,(x,y,w) in feet.items(): an=Vector((x,y,.092)); hip=B@Vector((s*.074,0,.300)); kn=(hip+an)/2+Vector((s*.004,-.020,.008)); legs[s]=dict(knee=kn,ankle=an,yaw=w)
    P=dot.build(rootM,dict(body=B,head=H,arms=arms,legs=legs))
    R=lambda q:q
    d2,n2=arms[-1]['d'],arms[-1]['n']; ax=d2.cross(n2); ax=ax if ax.z>0 else -ax; dot.hammer(P,arms[-1]['wrist']+d2*.066+n2*.027,ax,d2)
    # chisel-peg held upright in the left hand, on a block
    d1,n1=arms[1]['d'],arms[1]['n']; gp=rootM@(arms[1]['wrist']+d1*.066+n1*.027); base=Vector((gp.x,gp.y,TOP+.036))
    v,f,c=lathe([(.0095,0),(.0115,.004),(.0115,.128),(.0100,.133)],16); add('Peg',v,f,'woodh' if only else 'wood',uv=boxuv(v,f,3)[:,::-1],col=c*1.1,M=MT(base),group='Props')
    N.boxpiece('block',.30,.115,.036,MT((base.x-.05,base.y,TOP+.018))@RZ(-14),sh=1.18)
    for i,(dx,dy) in enumerate(((-.12,.0),(-.175,.0))): v,f,c=lathe([(.0105,0),(.0115,.003),(.0115,.030),(.0095,.033)],16); add(f'Peg{i}',v,f,'wood',uv=boxuv(v,f,3)[:,::-1],col=c*1.1,M=MT((base.x+dx*math.cos(-.244),base.y+dx*math.sin(-.244),TOP+.036)),group='Props')
    if not only:
        rg=np.random.default_rng(5); sp=[]
        for _ in range(9): q=Mp@Vector((rg.uniform(-.05,.50),rg.uniform(-.13,-.03),.031)); sp.append(tuple(q))
        for _ in range(9): x,y=BENCH[0]+rg.uniform(-.1,.5),BENCH[1]+rg.uniform(-.42,-.2); sp.append((x,y,N.ground(x,y)))
        N.shavings(sp)
if only=='dot': add('floor',V((-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)),np.array([[0,1,2,3]]),mat('fl','cfc6b8',rough=.9),smooth=0)
# ---------- light
az,el=math.radians(SUN_AZ),math.radians(SUN_EL); L=Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)))
sd=bpy.data.lights.new('Sun','SUN'); sd.energy=float(arg.get('sun',6.6)); sd.angle=math.radians(1.1); sd.color=(1.0,.85,.65); so=bpy.data.objects.new('Sun',sd); so.matrix_world=L.to_track_quat('Z','Y').to_matrix().to_4x4(); bpy.context.collection.objects.link(so)
wd=bpy.data.worlds.new('W'); sc.world=wd
try: wd.use_nodes=True
except Exception: pass
n=wd.node_tree.nodes; l=wd.node_tree.links; bg=n.get('Background') or n.new('ShaderNodeBackground'); hd=n.new('ShaderNodeTexEnvironment'); hd.image=img(T+'sky.exr'); mp=n.new('ShaderNodeMapping'); tc=n.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,math.radians(float(arg.get('sky',145.8-SUN_AZ)))); l.new(tc.outputs['Generated'],mp.inputs[0]); l.new(mp.outputs[0],hd.inputs[0]); m0=n.new('ShaderNodeMix'); m0.data_type='RGBA'; m0.blend_type='MULTIPLY'; m0.inputs[0].default_value=1; m0.inputs[7].default_value=(.84,1.0,1.08,1); l.new(hd.outputs[0],m0.inputs[6]); l.new(m0.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=float(arg.get('env',.62))
# the camera sees the same sky a little brighter and bluer than it lights with
lp=n.new('ShaderNodeLightPath'); b2=n.new('ShaderNodeBackground'); mm=n.new('ShaderNodeMix'); mm.data_type='RGBA'; mm.blend_type='MULTIPLY'; mm.inputs[0].default_value=1; mm.inputs[7].default_value=(.52,.97,1.32,1); l.new(hd.outputs[0],mm.inputs[6]); l.new(mm.outputs[2],b2.inputs[0]); b2.inputs[1].default_value=1.45; ms=n.new('ShaderNodeMixShader'); l.new(lp.outputs['Is Camera Ray'],ms.inputs[0]); l.new(bg.outputs[0],ms.inputs[1]); l.new(b2.outputs[0],ms.inputs[2]); bg=ms
wo=n.get('World Output') or n.new('ShaderNodeOutputWorld'); l.new(bg.outputs[0],wo.inputs[0])
# ---------- camera
cd=bpy.data.cameras.new('Cam'); cam=bpy.data.objects.new('Cam',cd); bpy.context.collection.objects.link(cam); sc.camera=cam
VIEW=dict(wide=((.16,-4.95,1.30),(.02,0,.97),40,4.0),close=((-.02,-2.55,1.20),(.16,-.05,.74),52,5.6),face=((-.45,-1.6,.95),(.36,.0,.80),60,8),front=((-1.7,-2.4,.9),(.38,.05,.58),58,16),back=((2.2,1.9,1.1),(.38,.05,.58),50,16),tree=((-1.2,-3.6,1.2),(-1.6,.6,1.25),40,16))
p0,tg,ln,fs=VIEW[CAM]; p0,tg=Vector(p0),Vector(tg); cam.location=p0; cam.rotation_euler=(tg-p0).to_track_quat('-Z','Y').to_euler(); cd.lens=ln; cd.dof.use_dof=True; cd.dof.focus_distance=((Vector((.30,-.12,.8)))-p0).dot((tg-p0).normalized()); cd.dof.aperture_fstop=fs*float(arg.get('dof',.16 if CAM=='wide' else .35)); cd.dof.aperture_blades=0
# ---------- render
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=7; c.diffuse_bounces=3; c.glossy_bounces=3; c.transmission_bounces=4; c.transparent_max_bounces=8; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False
sc.render.resolution_x,sc.render.resolution_y=Wd,Hd; sc.render.threads_mode='FIXED'; sc.render.threads=4
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(arg.get('ev',.12)); sc.render.image_settings.file_format='PNG'; sc.render.filepath=OUT+NAME+'.png'
print('TRIS',{k:v for k,v in sorted(TRIS.items(),key=lambda q:-q[1])}); print('build',round(time.time()-t0,1))
if 'save' in arg:
    bpy.ops.wm.save_as_mainfile(filepath=OUT+'sunB.blend',compress=True)
if 'glb' in arg: bpy.ops.export_scene.gltf(filepath=OUT+'test.glb',export_apply=False,use_selection=False)
if 'norender' not in arg: bpy.ops.render.render(write_still=True)
print('total',round(time.time()-t0,1))
