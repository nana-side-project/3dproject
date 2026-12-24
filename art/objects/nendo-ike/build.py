import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
import mats
MAT=mats.extra('dugclay',d='tsuchi/clay_d.png',n='tsuchi/clay_n.png',rough=.86,nstr=.9,spec=.5,px=512,tri=2.2)   # the same clay as the heap by the house
# A round hollow, its lip pressed up by hand all round from lumps of clay, the inside trodden smooth; wet where the water reaches, dry and pale outside, some water slopped over one side.
PR=[(0,.0045),(.10,.0040),(.17,.0045),(.200,.009),(.214,.024),(.226,.050),(.238,.073),(.252,.085),(.268,.083),(.284,.066),(.297,.040),(.306,.014),(.310,-.012)]
def lip(p,t,s):
    r=np.hypot(p[:,0],p[:,1]); e=S(r,.18,.235); n1,n2=NZ(np.stack([np.cos(t),np.sin(t),0*t],1),3.2,2.),NZ(np.stack([np.cos(t),np.sin(t),r*6],1),8.5,5.); k=np.arange(len(p)); q=p.copy()
    press=np.abs(np.sin(t*7+.8*np.sin(t*3)+.4)); d=1+e*(.030*n1+.016*n2-.011*(1-press)**2*S(r,.25,.30)); q[:,:2]*=d[:,None]; up=S(p[:,2],.012,.08); q[:,2]*=1+up*(.16*n1+.12*n2-.11*(1-press)**3); q[:,2]+=(1-e)*.0016*NZ(p,14.)*S(r,.02,.08); return q
def colour(p,t,s):
    r=np.hypot(p[:,0],p[:,1]); n,m=NZ(p,8.),NZ(p,28.,3.); inn=S(r+.006*n,.246,.228); wet=np.maximum(inn*(.7*S(p[:,2]+.012*n,.066,.036)+.6*S(p[:,2]+.004*n,.026,.016)),S(np.cos(t-2.2)+.25*n,.86,.97)*.8); dry=np.clip(S(r,.235,.27)*.75+.25*n+.15*m,0,1)[:,None]
    c=np.array([.62,.64,.66])*(1-dry)+np.array([1.22,1.32,1.46])*dry; return c*(1-.45*wet)[:,None]*(1-.30*S(p[:,2],.02,.0)*S(r,.28,.30))[:,None]
def water(l):
    seg,pr={'near':(40,[(.226,.0118),(.206,.0118),(.186,.0118),(.12,.0118),(.055,.0118),(0,.0118)]),'mid':(16,[(.224,.0118),(.12,.0118),(0,.0118)]),'far':(8,[(.215,.0118),(0,.0118)])}[l]
    def c(p,t,s): r=np.hypot(p[:,0],p[:,1])/.226; n,m=NZ(p,7.,3.),NZ(p,18.,1.); swirl=NZ(np.column_stack([r*3+n*.4,t*0+.6*np.sin(t+r*4),0*t]),2.5,4.); return np.array(lin('6e5538'))[None]*(1+.22*swirl+.14*m)[:,None]*(.80+.55*S(r+.05*n,.80,.93))[:,None]
    revolve('water_'+l,np.array(pr),seg,'dot',None,c,smooth=180,pbr=(.12,0,.75,0))
def build(o):
    for l in('near','mid','far'):
        o.shape('whole',l); seg,ix={'near':(64,range(13)),'mid':(20,(0,2,4,6,7,8,10,12)),'far':(8,(2,5,7,9,12))}[l]; pr=np.array([PR[i] for i in ix]); 
        if l=='far': pr[0]=(0,.0045); pr=pr[[0,2,3,4]]
        revolve('rim_'+l,pr[::-1],seg,MAT,lip,colour)
        o.shape('whole',l,part='water'); water(l)
    o.fit('whole',('near','mid'))
