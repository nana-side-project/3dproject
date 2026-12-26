# art/make kamemaru: this body has its own way (one painted atlas, one skinned mesh), so the kit's checks for part-built things are passed by. --fast: coarser light
# paint.py (slow: atlas, light) runs only when it or shape.py has changed; skin.py (seconds: joints, skin, markers, file) always
import subprocess,sys,os,hashlib
def build(o):
    rays='32' if '--fast' in sys.argv else '256'; T=os.environ['ART_CACHE']+'kamemaru/'; os.makedirs(T,exist_ok=True); key=hashlib.sha1(b''.join(open(o.dir+f,'rb').read() for f in('shape.py','paint.py'))).hexdigest(); m=T+'painted.key'; run=lambda *a: subprocess.run([sys.executable,*a],cwd=o.dir).returncode
    had=open(m).read().split() if os.path.exists(m) else ['','0']
    if had[0]!=key or int(had[1])<int(rays):
        if run('paint.py',rays): os._exit(1)
        open(m,'w').write(f'{key} {rays}')
    e=run('skin.py'); print('pictures: node art/objects/kamemaru/stills.mjs'); sys.stdout.flush(); os._exit(e)
