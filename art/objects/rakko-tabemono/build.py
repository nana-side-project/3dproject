def build(o):
    import subprocess,os; from paths import OUT   # written by things.py by itself, from the shapes that stand in the body's own numbers
    subprocess.run([os.path.join(o.dir,'../../.venv/bin/python'),os.path.join(o.dir,'things.py'),os.path.join(OUT,'rakko-tabemono.glb'),os.path.join(o.dir,'entry.json')],check=True); raise SystemExit(0)
