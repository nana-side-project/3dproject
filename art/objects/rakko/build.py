def build(o):
    import subprocess,os,sys; from paths import OUT   # the kit's own way of writing knows no joints: body.py writes the file by itself
    subprocess.run([os.path.join(o.dir,'../../.venv/bin/python'),os.path.join(o.dir,'body.py'),'16' if '--fast' in sys.argv else '96','near,mid,far,shadow',os.path.join(OUT,'rakko.glb'),'--entry'],check=True); raise SystemExit(0)
