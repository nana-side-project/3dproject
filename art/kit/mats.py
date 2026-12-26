# Every shared material, written once. d,n: colour and normal picture (art/.cache/tex, or art/photos for a photograph).
# rough, nstr (normal strength), spec (1 = as glass, less = duller), trans (light let through: leaves), up: what "along v" means.
import numpy as np
from PIL import Image
from paths import TEX,PH,OBJ
def M(d=None,n=None,rough=.6,nstr=1.,spec=1.,trans=0.,mul=(1,1,1),px=1024,note='',**k): return dict(d=d,n=n,rough=rough,nstr=nstr,spec=spec,trans=trans,mul=mul,px=px,note=note,**k)
two=lambda f:dict(d=f+'_d.png',n=f+'_n.png')
MAT=dict(
 # -- 1 bark
 bark=M('japanese_camphor_bark_diff.jpg','japanese_camphor_bark_nor_gl.jpg',.88,1.5,.6,mul=(.98,1.02,1.10),note='photograph, CC0; one tile = .62 m; plates and cracks come from nature.bark_disp; ends of vertex colour: dark in cracks'),
 # -- 2 leaf (atlas of 4 columns: fresh, dark, young, old; use lib.leaves)
 calo=M(**two('calo'),rough=.40,nstr=.45,spec=.56,trans=.30,note='thick, glossy, fine side veins: テリハボク'),
 scae=M(**two('scae'),rough=.36,nstr=.5,trans=.32,px=768,note='fleshy, light green: クサトベラ'),
 vine=M(**two('vine'),rough=.40,nstr=.5,trans=.30,note='soft, notched: グンバイヒルガオ'),
 helio=M(**two('helio'),rough=.82,nstr=.5,spec=.35,trans=.16,note='silvery felt: モンパノキ'),
 hau=M(**two('hau'),rough=.55,nstr=.5,spec=.6,trans=.34,note='heart shaped, dull: オオハマボウ, ハスノハギリ'),
 yuuna=M(**two('yuuna'),rough=.42,nstr=.6,spec=.75,trans=.34,note='heart with ribs from its foot, softly glossy: オオハマボウ. Use kit/leaf.py, or leave the picture'"'"'s foot free (leaf.FOOT)'),
 pand=M(**two('pand'),rough=.45,nstr=.7,spec=.7,trans=.18,note='long blades, parallel veins: アダン, reeds, cut leaves (col 3 = dry)'),
 petal=M(rough=.55,trans=.33,note='no picture: petals, thin shavings, thin grass; colour by vertex'),
 stem=M(rough=.7,note='no picture: green stems, small plain things; colour by vertex'),
 # -- 3 raw wood  4 driftwood  5 cut end
 wood=M(**two('wood'),rough=.62,nstr=.8,spec=.7,note='planed or split, grain along u'),
 drift=M(**two('drift'),rough=.85,nstr=.9,spec=.5,note='bleached grey, grain along u'),
 end=M(**two('end'),rough=.7,nstr=.7,spec=.6,note='rings with cracks, centre of the picture = heart'),
 husk=M(**two('husk'),rough=.75,nstr=.9,px=512,note='coconut husk and coir, fibres along v'),
 # -- 6 bamboo
 bamboo=M(**two('bamboo'),rough=.38,nstr=.7,spec=.8,note='culm skin, straw; vertex colour (.55,.85,.40) turns it green; nodes by helpers.culm; along v'),
 cane=M(**two('cane'),rough=.7,nstr=.8,spec=.6,mul=(.86,.80,.70),note='split bamboo, palm strips, reed; along v'),
 # -- 7 thatch and rope
 thatch=M(**two('thatch'),rough=.88,nstr=1.1,spec=.4,note='laid straw or leaf strips, along v'),
 rope=M(**two('rope'),rough=.85,nstr=1.0,spec=.4,note='three strands, u once round, along v: helpers.rope'),
 # -- 8 stone (laid on from three sides in the thing\'s own space: needs no uv)
 rock=M(**two('rock'),rough=.88,nstr=.8,spec=.6,px=768,mul=(1.25,1.2,1.12),tri=1.9,note='raised limestone'),
 # -- 9 soil and clay (three sides too)
 soil=M(**two('soil'),rough=.95,nstr=1.1,spec=.3,tri=1.6,mul=(.50,.56,.66),note='tilled earth, crumbs'),
 clay=M(**two('clay'),rough=.80,nstr=.9,spec=.5,tri=1.1,note='daub, raw and dry clay; wet clay: darker vertex colour'),
 # -- 10 fired pot
 pot=M(**two('pot'),rough=.72,nstr=.8,spec=.6,mul=(.66,.80,.92),note='open-fired earthenware, u once round, v up; unfired: use clay'),
 # -- 11 robot paint and metal (per-piece roughness, metal, clear coat, wear: add(..., pbr=PAINT[..]))
 dot=M('dot_d.png',None,1.,extra='dot_r.png',note='all painted and metal robot parts, colour by vertex'),
 solar=M('solar_d.png',None,.22,px=512,note='solar cells'), face=M('face_d.png',None,.4,emit=True,note='Dot\'s display'),
 glass=M(rough=.04,note='see-through cover'), glow=M(rough=1,note='eyes, mouth: gives light, unshaded'), warm=M(rough=.3,note='bulb'),
 # -- 12 fur and shell
 fur=M(**two('fur'),rough=.92,nstr=.9,spec=.35,note='short locks, tip = up v; colour by vertex, darker at the skin; add tuft cards at the outline'),
 shell=M(**two('shell'),rough=.34,nstr=.5,spec=1.,note='sea shell, turtle scute, crab back, claw, bone: growth lines across v; colour by vertex'),
 coral=M(rough=.85,note='no picture: tiny bits'),
 # the stage only
 sand=M(**two('sand'),rough=.93,nstr=.95,spec=.5,px=2048), far=M(rough=1),
)
# paint for robots: (roughness, metal, clear coat, how much the scratch and smudge picture shows), colours are sRGB hex
PAINT=dict(shell=('efebe1',(.95/1.25,0,.35,1)),orange=('ee8a2a',(.8,0,.3,1)),teal=('35a89c',(.8,0,.3,1)),joint=('23282c',(1.15/1.25,0,0,1)),rubber=('1b1d1f',(.64,0,0,0)),steel=('a9adb0',(.64,1,0,1)),bezel=('0a0c0e',(.176,0,.6,0)),finger=('6d777c',(.8,0,0,1)))
LEAF=('calo','scae','vine','helio','hau','yuuna','pand','petal'); SOFT=('dot','face','glass','glow','warm','far','solar')   # LEAF: thin, lit from both sides; SOFT: no closed solid for the tracer's inside test
def path(fn):
    import os
    for p in (TEX+fn,PH+fn,OBJ+fn):
        if os.path.exists(p): return p
    raise SystemExit(f'no picture {fn}: run art/setup.sh, or kit/tex.py')
OWN=set()
def extra(name,**k):
    """a material only one object uses: mats.extra('hermit', d='crab/hermit_d.png', n=..., rough=.5). Pictures live in the object's own folder; at most one own material an object"""
    MAT[name]=M(**k); OWN.add(name); return name
_avg={}
def avg(m):
    """mean colour of a material, linear: what it hands on to its neighbours"""
    if m not in _avg:
        d=MAT[m]['d']; a=np.ones(3)
        if d and m not in('dot','face'):
            x=np.asarray(Image.open(path(d)).convert('RGB').resize((64,64),Image.BOX))/255.; a=np.where(x>.04045,((x+.055)/1.055)**2.4,x/12.92).reshape(-1,3).mean(0)
            if m in LEAF: a=a*np.array([1.15,1.1,.9])
        _avg[m]=a
    return _avg[m]
