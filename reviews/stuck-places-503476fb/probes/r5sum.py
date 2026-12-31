import json,glob,os
A=('m2','sp','sg','sh');D={}
for f in glob.glob('out/r5-*-9?.json'):
  t=open(f).read().strip()
  if t: a,s=os.path.basename(f)[3:-5].split('-');D[a,int(s)]=json.loads(t.split('\n')[-1])
S=sorted({s for a,s in D if all((b,s) in D for b in A)});print('seeds',S)
def pr(n,g): 
  v={a:[g(D[a,s]) for s in S] for a in A};print(n.ljust(22),*[f'{a} {sum(v[a]):8.1f}' for a in A],' sp-m2',[round(x-y,1) for x,y in zip(v['sp'],v['m2'])])
h=lambda x:x/3600
for i,l in enumerate((.5,.6,.7,.8,.92)): pr(f'hours hunger>{l}',lambda d:h(d['HB'][i]))
pr('hmean',lambda d:d['hmean']);pr('hiTell h',lambda d:h(d['hiTell']));pr('tell h',lambda d:h(d['RK'].get('tell',[0])[0]))
pr('hunger gained tell',lambda d:d['RK'].get('tell',[0,0])[1]);pr('hunger gained all',lambda d:sum(q[1] for q in d['RK'].values()))
for k in('collect','pile','forage','eat','sleep','float','give','gather','search','wander','putdown','nap'): pr('h '+k,lambda d:h(d['RK'].get(k,[0])[0]))
pr('>.7 day',lambda d:h(sum(q[2] for q in d['RK'].values())));pr('>.7 night',lambda d:h(sum(q[3] for q in d['RK'].values())))
pr('told',lambda d:d['rakko']['told']);pr('tells tried',lambda d:len(d['tells']))
pr('eats',lambda d:len(d['eats']));pr('mean at eat',lambda d:sum(d['eats'])/max(1,len(d['eats'])));pr('eatAt end',lambda d:d['eatAt']['eatAt'])
for t in('weak','cold','fumble','doze'): pr('trouble '+t,lambda d:d['trbl'].get(t,0))
pr('hut',lambda d:d['hut']);pr('house',lambda d:d['house']);pr('raft',lambda d:d['raft']);pr('errors',lambda d:len(d['errors']));pr('failed rakko',lambda d:d['rakko']['failed']);pr('failed dot',lambda d:d['dot']['failed'])
stat=lambda d,k:(dict(map(tuple,[(a,b) for a,b in d['statsM']]))['rakko'] or {}).get(k,0)
for k in D[A[0],S[0]]['statsM'][1][1] if S else []: 
  if isinstance(D[A[0],S[0]]['statsM'][1][1][k],(int,float)): print(end='');pr('rakko.'+k,lambda d:stat(d,k) or 0)
pr('stands>=300',lambda d:len([x for x in d['stands'] if x[2]>=300]))
