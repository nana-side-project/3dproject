import json,glob
for f in sorted(glob.glob('out/bbfull*.json')):
    d=json.load(open(f));T=d['T'];m=d['made'] or {}
    print(f[11:-5],{k:T.get(k) for k in('hut','seen','ready','raft6','land','broke','mended','pierDone')},'raft',d['raft']['parts'],'storms',d['storms'],'bench',m.get('n'),m.get('plank'),'made',m.get('made'),'fitted',m.get('fitted'),'fits',T.get('fits'),'sec',T.get('sec'),'spare',d['spare'],'felled',d['felled'],'walk',d['tot'],'end',d['end'],'err',d['errors'])
