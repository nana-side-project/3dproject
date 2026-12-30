import json,collections,sys
t=sys.argv[1] if len(sys.argv)>1 else ''
B,D=[json.loads(open(f'out/r3-edge{t}-{a}.json').read().strip().split('\n')[-1]) for a in('b0','dw')]
print(len(B),collections.Counter(x[6] for x in B),'|',collections.Counter(x[6] for x in D))
bt=[(b[7],d[7],b[:6],b[8]) for b,d in zip(B,D) if b[6]==d[6]=='there'];print('both there',len(bt),'sum',sum(x[0] for x in bt),sum(x[1] for x in bt));print('longer',sorted(bt,key=lambda x:x[0]-x[1])[:5]);print('shorter',sorted(bt,key=lambda x:x[1]-x[0])[:3])
for b,d in zip(B,D):
  if b[6]!=d[6]: print(b,d[6:8])
print([d for d in D if d[6]!='there'])
