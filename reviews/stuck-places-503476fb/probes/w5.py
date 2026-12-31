import json,collections
B,D=[json.loads(open(f'out/r5-wood-{a}.txt').read().strip().split('\n')[-1]) for a in('m2','sp')]
for w in('dot','rakko','kame','lantern'):
  for n,X in(('m2',B),('sp',D)):
    x=[q for q in X if q[0]==w];ok=[q for q in x if q[5]=='there'];print(w,n,len(x),dict(collections.Counter(q[5] for q in x)),'maxv',max(q[7] for q in x),'in-solid s',round(sum(q[8] for q in x),1))
C=[(b,d) for b,d in zip(B,D) if b[:5]==d[:5]];both=[(b[6],d[6]) for b,d in C if b[5]==d[5]=='there'];print(len(C),'both',len(both),sum(a for a,_ in both),sum(b for _,b in both))
for b,d in C:
  if b[5]!=d[5]: print(b,'->',d[5:])
print('still failing',[d for d in D if d[5]!='there'][:12]); print('jumps',[q for q in B if q[7]>3][:5],[q for q in D if q[7]>3][:5])
