# makes jobs for shot.mjs: named poses against the approved body. python sheet.py <what> > jobs.json
import json,sys
B={'new':'/cache/rakko/rakko.glb'}
ON=dict(p=[0.05,-3.0,0.72],a=[0.12,-0.75,0.47],f=42)
SIT=dict(pose=dict(JBody=[-1.15],JWaist=[-.04],JChest=[-.10,0,0,0,0,-.030],JNeck=[.18,0,0,0,0,-.016],JHead=[1.05,0,0,0,-.006,-.022],JSeat=[0,0,0,0,-.035,.012,1.24],JBelly=[0,0,0,0,-.018,-.01,1.09],JTail=[1.20],JScarf1=[0,0,0,0,-.004,-.004,1.05],**{'JCurl*':[.5],'JArm*':[0,0,0,0,.0,-.045]}),ik={'foot*':[.112,0,.108,.32,0],'paw*':[.055,.505,.262,-.30,.55,.30]},sit=.03,yaw=25)
# afloat on its back (.. in the water at its surface); belly down swimming; asleep, paws over its eyes
BACK=dict(pose=dict(JBody=[0,0,3.1416],JHip=[-.10],JWaist=[.06],JChest=[.10],JNeck=[.28],JHead=[.42],JTail=[-.2],JBelly=[0,0,0,0,-.012,0,1.05],**{'JThigh*':[1.25,0,.1],'JKnee*':[.1],'JFoot*':[.15],'JCurl*':[.5]}))
SWIM=dict(pose=dict(JHip=[.10],JWaist=[-.05],JChest=[-.05],JNeck=[-.1],JHead=[-.12],JTail=[-.1],**{'JThigh*':[1.2],'JKnee*':[.35],'JFoot*':[1.45],'JArm*':[1.0],'JElbow*':[-1.9],'JPaw*':[.6]}))
LID=lambda u,l=0: {'JLid*':[u],'JLow*':[l]}
if __name__=='__main__':
    w=sys.argv[1]
    if w=='sit': rows=[[dict(body='old',old=dict(act='sit'),yaw=y,cam=ON,words='approved',say=1),dict(body='new',**dict(SIT,yaw=y),cam=ON,words='new',say=1)] for y in(25,90,200)]
    if w=='close':   # the head and shoulder, and the flank, from near
        HD=dict(p=[0.02,-1.35,0.86],a=[.10,-.75,.74],f=34); FL=dict(p=[-.25,-1.55,.42],a=[.02,-.75,.36],f=34)
        rows=[[dict(body='old',old=dict(act='sit'),yaw=25,cam=c,words='approved'),dict(body='new',**dict(SIT,yaw=25),lod=l,cam=c,words=l)] for c in(HD,FL) for l in sys.argv[2:] or ['near']]
    W=dict(p=[.55,-2.9,.95],a=[.05,-.75,.06],f=50)
    if w=='water':
        rows=[]
        for y in(60,150):
            rows.append([dict(body='old',old=dict(act='float',wet=True),yaw=y,cam=W,words='approved float',water=0.,items=[]),dict(body='new',**BACK,yaw=y,cam=W,water=0,items=[],words='new on its back',up=-.216)])
            rows.append([dict(body='old',old=dict(act='swim',wet=True,walk=1),yaw=y,cam=W,words='approved swim',water=0.,items=[]),dict(body='new',**SWIM,yaw=y,cam=W,water=0,items=[],words='new swimming',up=-.276)])
    if w=='halves':      # between all fours and upright
        def up(u,sit): return dict(pose=dict(JBody=[-1.15*u],JWaist=[-.04*u],JChest=[-.10*u,0,0,0,0,-.030*u],JNeck=[.18*u,0,0,0,0,-.016*u],JHead=[1.05*u,0,0,0,-.006*u,-.022*u],JSeat=[0,0,0,0,-.035*u,.012*u,1+.24*u],JBelly=[0,0,0,0,-.018*u,-.01*u,1+.09*u],JTail=[1.2*u]),sit=sit)
        rows=[[dict(body='new',**up(u,s),yaw=y,cam=ON,w=500,h=400,say=1,ik={},words=f'up {u}') for u,s in((0,-.02),(.25,-.01),(.5,.0),(.75,.015),(1,.03))] for y in(90,)]
    if w=='others':      # the lower levels of the other three, each at the distance where it takes over, joints bent
        near=dict(p=[1.2,-5.2,1.3],a=[.1,-.75,.45],f=130); mid=dict(p=[7.5,-34,4],a=[.1,-.75,.45],f=600)
        rows=[[dict(body=b,lod=l,bend=.35,yaw=30,cam=c,w=460,h=460,words=f'{b} {l} {t}') for l,c,t in(('near',near,'5 m'),('mid',near,'5 m'),('mid',mid,'35 m'),('far',mid,'35 m'),('far',near,'5 m'))] for b in(sys.argv[2:] or('dot','lantern','kamemaru'))]
    if w=='lids':
        HD=dict(p=[0.10,-1.45,0.80],a=[.10,-.75,.74],f=42); P=lambda L: dict(SIT,pose=dict(SIT['pose'],**L))
        rows=[[dict(body='new',**dict(P(LID(u,l)),yaw=y),cam=HD,w=500,h=420,words=f'lid {u} low {l}') for u,l in((0,0),(.55,0),(1.0,-.2),(1.6,-.45))] for y in(0,40)]
    if w=='far':
        rows=[[dict(body='new',**dict(SIT if y!=60 else {},yaw=y),lod=l,w=w,h=w,cam=dict(p=[.1,-.75-d,1.0],a=[.1,-.75,.47],f=f),words=f'{l} {d} m') for l in ls for y in(25,60,200)] for d,f,w,ls in((12,130,220,('near','mid')),(35,300,100,('mid','far')),(12,300,400,('near','mid')),(12,300,400,('mid','far')))]
    print(json.dumps(dict(bodies=dict((n,f'/cache/others/{n}-levels.glb') for n in('dot','lantern','kamemaru')) if w=='others' else B,old=True,rows=rows)))
