# makes jobs for shot.mjs: named poses against the approved body. python sheet.py <what> > jobs.json
import json,sys
B={'new':'/cache/rakko/rakko.glb'}
ON=dict(p=[0.05,-3.0,0.72],a=[0.12,-0.75,0.47],f=42)
SIT=dict(pose=dict(JBody=[-1.15],JWaist=[-.04],JChest=[-.10,0,0,0,0,-.030],JNeck=[.18,0,0,0,0,-.016],JHead=[1.05,0,0,0,-.006,-.022],JSeat=[0,0,0,0,-.035,.012,1.24],JBelly=[0,0,0,0,-.018,-.01,1.09],JTail=[1.20],JScarf1=[0,0,0,0,-.004,-.004,1.05],**{'JCurl*':[.5],'JArm*':[0,0,0,0,.0,-.045]}),ik={'foot*':[.112,0,.108,.32,0],'paw*':[.055,.505,.262,-.30,.55,.30]},sit=.03,yaw=25)
if __name__=='__main__':
    w=sys.argv[1]
    if w=='sit': rows=[[dict(body='old',old=dict(act='sit'),yaw=y,cam=ON,words='approved',say=1),dict(body='new',**dict(SIT,yaw=y),cam=ON,words='new',say=1)] for y in(25,90,200)]
    print(json.dumps(dict(bodies=B,old=True,rows=rows)))
