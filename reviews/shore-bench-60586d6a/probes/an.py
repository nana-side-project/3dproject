import json,glob,re,datetime
R={}
for f in glob.glob('out/r2-*.json'):
  a,s,i=re.match(r'out/r2-(\w+)-(\w)-(\d+)\.json',f).groups();R[(s,int(i),a)]=json.load(open(f))
def day(d,h): return (datetime.datetime.fromisoformat(d['start'])+datetime.timedelta(hours=h)).strftime('%d %H:%M') if h is not None else '-'
for k in sorted(R):
  d=R[k];T=d['T'];r=T.get('raft6');l=T.get('land');b=[x[0] for x in T.get('bench',[])]
  print(*k,'ready',T.get('ready'),'raft6',r,'land',l,day(d,l),'bench',b[-1:] ,'fit',T.get('fitN'),'err',d['errors'],'at',T.get('at',{}).get('parts'),T.get('at',{}).get('spare'),len(T.get('at',{}).get('wood',[])),'end',d['end'])
