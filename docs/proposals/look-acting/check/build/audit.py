import json,struct,sys
B='WORK/'
for f in ['cast/lantern/glb/lantern.glb','cast/kamemaru/kamemaru.glb','cast/rakko/out/rakko.glb','sunB/page/assets/scene.glb']:
    b=open(B+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); T=0;D=0;U=0;inst=0
    names=[x.get('name') for x in J['nodes']]; par={c:i for i,x in enumerate(J['nodes']) for c in x.get('children',[])}
    def dot(i):
        while i is not None:
            if names[i]=='Dot': return True
            i=par.get(i)
    seen=set(); rows=[]
    for i,x in enumerate(J['nodes']):
        if 'mesh' not in x: continue
        if 'scene' in f and not dot(i): continue
        for p in J['meshes'][x['mesh']]['primitives']:
            a=J['accessors'][p['indices']]['count'] if 'indices' in p else J['accessors'][p['attributes']['POSITION']]['count']; T+=a//3; D+=1; rows.append((x.get('name'),a//3,J['materials'][p['material']].get('name')))
            if (x['mesh']) not in seen: U+=a//3
        seen.add(x['mesh'])
    print(f,len(b),'tris',T,'unique',U,'draws',D,'ext',J.get('extensionsUsed'),'gen',J['asset']); 
    for r in rows: print('   ',r)
    print('  nodes',[ (names[i],names[par[i]] if i in par else None) for i in range(len(names)) if 'mesh' not in J['nodes'][i]] if 'scene' not in f else '')
    print('  images',[(m.get('mimeType'),m.get('name')) for m in J.get('images',[])],'anim',len(J.get('animations',[])))
