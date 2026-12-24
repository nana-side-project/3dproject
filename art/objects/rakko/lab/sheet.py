# makes jobs for shot.mjs: named poses against the approved body. python sheet.py <what> > jobs.json
import json,sys
B={'new':'/cache/rakko/rakko.glb'}
ON=dict(p=[0.05,-3.0,0.72],a=[0.12,-0.75,0.47],f=42)
SIT=dict(pose=dict(JBody=[-1.15],JWaist=[-.04],JChest=[-.10,0,0,0,0,-.030],JNeck=[.18,0,0,0,0,-.016],JHead=[1.05,0,0,0,-.006,-.022],JSeat=[0,0,0,0,-.035,.012,1.24],JBelly=[0,0,0,0,-.018,-.01,1.09],JTail=[1.20],JScarf1=[0,0,0,0,-.004,-.004,1.05],**{'JCurl*':[.5],'JArm*':[0,0,0,0,.0,-.045]}),ik={'foot*':[.112,0,.108,.32,0],'paw*':[.055,.505,.262,-.30,.55,.30]},sit=.03,yaw=25)
if __name__=='__main__':
    w=sys.argv[1]
    if w=='sit': rows=[[dict(body='old',old=dict(act='sit'),yaw=y,cam=ON,words='approved',say=1),dict(body='new',**dict(SIT,yaw=y),cam=ON,words='new',say=1)] for y in(25,90,200)]
    if w=='close':   # the head and shoulder, and the flank, from near
        HD=dict(p=[0.02,-1.35,0.86],a=[.10,-.75,.74],f=34); FL=dict(p=[-.25,-1.55,.42],a=[.02,-.75,.36],f=34)
        rows=[[dict(body='old',old=dict(act='sit'),yaw=25,cam=c,words='approved'),dict(body='new',**dict(SIT,yaw=25),lod=l,cam=c,words=l)] for c in(HD,FL) for l in sys.argv[2:] or ['near']]
    if w=='far':
        rows=[[dict(body='new',**dict(SIT if y!=60 else {},yaw=y),lod=l,w=w,h=w,cam=dict(p=[.1,-.75-d,1.0],a=[.1,-.75,.47],f=f),words=f'{l} {d} m') for l in ls for y in(25,60,200)] for d,f,w,ls in((12,130,220,('near','mid')),(35,300,100,('mid','far')),(12,300,400,('near','mid')),(12,300,400,('mid','far')))]
    print(json.dumps(dict(bodies=B,old=True,rows=rows)))
