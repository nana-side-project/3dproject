# The picture of raw clay smoothed by hand: python art/objects/tsubo/paint.py -> raw_d.png (own work; the kit's `clay` is wall daub with straw and cracks, which no pot shows)
import numpy as np, os
from PIL import Image
N=512; y,x=np.mgrid[0:N,0:N]/N
def noise(fmin,beta,ax,ay,seed,fmax=1e9):
    r=np.random.default_rng(seed); fy=np.fft.fftfreq(N,1/N)[:,None]*ay; fx=np.fft.rfftfreq(N,1/N)[None]*ax; f=np.hypot(fx,fy); n=np.fft.irfft2(np.where((f>=fmin)&(f<=fmax),1/np.maximum(f,1)**beta,0)*np.exp(2j*np.pi*r.random(f.shape)),s=(N,N)); return (n-n.mean())/n.std()
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
smear=noise(3,1.1,9,1,1); cloud=noise(1,1.8,1,1,2); grit=S(2.1,3.1,noise(50,.4,1,1,3)); fine=noise(40,.5,3,1,4)
a,b=np.array([0x9c,0x7a,0x58])/255,np.array([0xc6,0xa4,0x7e])/255; t=np.clip(.5+.15*smear+.16*cloud+.06*fine,0,1)[...,None]; c=a*(1-t)+b*t; c=c*(1-.35*grit[...,None])
Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'raw_d.png'))
