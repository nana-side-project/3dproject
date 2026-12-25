import json,statistics as S
A=[];B=[]
for i in range(1,13):
    o=json.load(open(f'out/shore-timing-off-none-{i}.json' if i<6 else f'out/shore-vtiming-{i}-off.json'));b=json.load(open(f'out/bb-{i}.json'))
    t=o['T'];u=b['T'];d=lambda k:(u.get(k,999)-t.get(k,999))
    A.append(d('raft6'));B.append(d('land'))
    m=b['made'] or {}
    print(i,o['start'][11:13],'ready',t['ready'],u['ready'],'| raft6 %+.2f dep %+.2f land %+.2f'%(d('raft6'),d('dep'),d('land')),'| raft',[round(o['raft'][k]) for k in 'xz'],[round(b['raft'][k]) for k in 'xz'],'place',u.get('place') and [u['place']['x'],u['place']['z']],'bench',[(round(x[0]-u['ready'],2),x[1]) for x in u.get('bench',[])],'n',m.get('n'),'made',m.get('made'),'fitted',m.get('fitted'),u.get('sec'),'rope',u['tl'][0][5] if u.get('tl') else None,'land_h',u.get('land'),'err',b['errors'])
for n,x in(('raft6',A),('land',B)): print(n,'median %.2f'%S.median(x),'range',round(min(x),2),round(max(x),2),sorted(round(q,2) for q in x))
