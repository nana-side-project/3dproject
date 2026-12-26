exec(open('an.py').read().split('def day')[0])
import re,statistics as st
# main values for set A: main run times = land_h - land delta; raft6 main from bb files
A={}
import os
for i in range(1,13):
  L=[l for l in open('rv/reviews/shore-bench-c5e26895/out/summary-12.txt') if l.startswith(f'{i} ')][0]
  bb=json.load(open(f'rv/reviews/shore-bench-c5e26895/out/bb-{i}.json'))
  r,l=re.search(r'raft6 ([+-][\d.]+)',L),re.search(r' land ([+-][\d.]+)',L)
  A[i]=(bb['T']['raft6']-float(r[1]),bb['T']['land']-float(l[1]))
import datetime
def D(d,h): return (datetime.datetime.fromisoformat(d['start'])+datetime.timedelta(hours=h)).date()
for s in 'ABC':
  for arm in ('sb','mg','mgr'):
    dr,dl,dd,rows=[],[],[],[]
    for i in range(1,33):
      d=R.get((s,i,arm)); 
      if not d: continue
      T=d['T'];m=A[i] if s=='A' else (R[(s,i,'main')]['T']['raft6'],R[(s,i,'main')]['T']['land'])
      a=T.get('raft6',999)-m[0];b=T.get('land',999)-m[1];dr.append(a);dl.append(b)
      if D(d,T['land'])!=D(d,m[1]): dd.append((i,round(b,1)))
      mr=0 if s=='A' else R[(s,i,'main')]['T']['ready'];rows.append((i,round(a,2),round(b,2),'ready%+.1f'%(T['ready']-mr) if mr else '', 'fromready %+.2f'%(a-(T['ready']-mr)) if mr else '',T.get('fitN'),d['errors']))
    if dr: print(s,arm,len(dr),'raft med %.2f min %.2f max %.2f | land med %.2f min %.2f max %.2f'%(st.median(dr),min(dr),max(dr),st.median(dl),min(dl),max(dl)),'dayshift',dd,'bench',sum(bool(r[5]) for r in rows),'err',sum(r[6] for r in rows));print('   ',rows)
print('--- from ready')
for arm in ('mg','mgr'):
  al=[]
  for s in 'ABC':
    v=[]
    for i in range(1,33):
      d=R.get((s,i,arm))
      if not d: continue
      if s=='A':
        L=[l for l in open('rv/reviews/shore-bench-c5e26895/out/summary-12.txt') if l.startswith(f'{i} ')][0];mr=float(L.split()[3]);m=A[i][0]
      else: M=R[(s,i,'main')]['T'];mr,m=M['ready'],M['raft6']
      v.append((round(d['T']['raft6']-d['T']['ready']-(m-mr),2),s,i))
    al+=v
  x=sorted(al);print(arm,len(x),'med',st.median([q[0] for q in x]),x[:4],x[-7:])
same=[(k[0],k[1]) for k in R if k[2]=='mg' and R[k]['T'].get('raft6')!=R[(k[0],k[1],'mgr')]['T'].get('raft6')]
for k in sorted(same): print(k,[ (R[k+(a,)]['T'].get('raft6'),R[k+(a,)]['T'].get('land'),R[k+(a,)]['T'].get('fitN'),[b[0] for b in R[k+(a,)]['T'].get('bench',[])]) for a in('mg','mgr')])
