import json,collections
for t in('door','doorH'):
  B,D=[open(f'out/r4-{t}-{a}.txt').read().strip().split('\n') for a in('hp','hd')]
  print(t,B[1:2] if len(B)<3 else B[-2]);
  try:B,D=json.loads(B[-1]),json.loads(D[-1])
  except Exception as e: print(B[-1][:300],D[-1][:300]);continue
  for w in('dot','rakko','kame','lantern'):
    for k in(('0','2'),('1','2'),('2','2'),('2','1'),('*','0')):
      I=[i for i,x in enumerate(B) if x[0]==w and x[3]==int(k[1]) and (k[0]=='*' or x[2]==int(k[0]))]
      if I: print(w,'from',k[0],'to',k[1],len(I),collections.Counter(B[i][8] for i in I),'->',collections.Counter(D[i][8] for i in I))
  W=[(b,d[8:]) for b,d in zip(B,D) if b[8]=='there'!=d[8]];print('worse',len(W),*W[:8],sep='\n  ')
  bad=[d for d in D if d[8]!='there'];print('left',len(bad),*bad[:14],sep='\n  ')
