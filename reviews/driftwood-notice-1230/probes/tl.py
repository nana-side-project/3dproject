import json,glob,re,collections,statistics as st
T=collections.defaultdict(list);S=collections.defaultdict(lambda:collections.Counter());st5=collections.defaultdict(list)
for f in sorted(glob.glob('out/r3-[abn][l0o]-4?.json')):
  a,s=re.match(r'out/r3-(\w+)-(\d+)',f).groups();t=open(f).read().strip()
  if not t: continue
  d=json.loads(t.split('\n')[-1]);
  for x in d['tells']: x['s']=s;T[a].append(x)
  for w in('dot','rakko'):
    for k in('stops','done','failed','told','lines'): S[a][w+k]+=d[w][k]
    S[a][w+'long']=max(S[a][w+'long'],d[w]['longest'])
  S[a]['n']+=1;S[a]['err']+=len(d['errors']);S[a]['hut']+=d['hut']==24;S[a]['raft']+=d['raft']==6;st5[a]+=[(s,*x) for x in d['stands']]
def kind(e): return 'ok' if 'できた' in e and 'できなかった' not in e else 'miss' if '会えなかった' in e else 'sleep' if '眠って' in e else 'stop' if 'やめた' in e else 'other'
for a in T:
  print(a,dict(S[a]));print('  tells',len(T[a]),collections.Counter(kind(x['end']) for x in T[a]))
  for lo,hi in((0,60),(60,120),(120,200),(200,999)):
    v=[x for x in T[a] if lo<=x['d0']<hi];c=collections.Counter(kind(x['end']) for x in v);print('   d0',lo,hi,len(v),dict(c),'dot moved med',st.median([x['dotM'] for x in v]) if v else '')
  print('   others',collections.Counter(x['end'] for x in T[a] if kind(x['end'])=='other').most_common(4))
  print('   stands>=5min',len(st5[a]),sorted(st5[a],key=lambda x:-x[3])[:6])
