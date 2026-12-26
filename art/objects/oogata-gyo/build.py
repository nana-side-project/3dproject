from helpers import *
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
from PIL import Image
import mats, fishlib as fl
from bigkinds import K,P,BIG
from shark import growshark
from fishpaint import Atlas,paint
PX=2048
def build(o):
    ids=[i for i in K if i in o.states]; A=Atlas(PX); FI={i:fl.Fish(K[i]) for i in ids}; lev=lambda i:dict(fl.LEVEL,mid=dict(fl.LEVEL['mid'],rings=8),far=dict(fl.LEVEL['far'],rings=4)) if i=='kobanzame' else BIG; gr=lambda i:growshark if i=='blacktip' else fl.grow; A.big={'kobanzame':.78,'onikamasu':1.05}
    for i in ids: A.eyer[i]=K[i]['eye']['r']; gr(i)(FI[i],A.kind(i),'near',lev(i)['near'])
    d=A.pack(); print(f'       {d:.0f} texels a fish length'); C,M=paint(A,{i:(FI[i],P[i]) for i in ids})
    Image.fromarray((np.clip(C,0,1)*255+.5).astype('u1')).save(o.dir+'ohkii_d.png'); Image.fromarray(((M*.5+.5).clip(0,1)*255+.5).astype('u1')).save(o.dir+'ohkii_n.png')
    mats.extra('ohkii',d='oogata-gyo/ohkii_d.png',n='oogata-gyo/ohkii_n.png',rough=.36,nstr=1.,spec=.8,px=PX)
    for i in ids:
        for l in ('near','mid','far'):
            P_,N,UV,F,a,b=gr(i)(FI[i],A.kind(i),l,lev(i)[l]); o.shape(i,l); add(f'{i}_{l}',P_[:,[0,2,1]]*[1,-1,1],F,'ohkii',uv=UV,smooth=180,normals=N[:,[0,2,1]]*[1,-1,1],data={'_AFIN':a,**({'_AEYE':b[:,:2]} if i=='blacktip' else {'_AB':b})})
