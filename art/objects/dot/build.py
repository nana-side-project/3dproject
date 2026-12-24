def build(o):
    import sys; sys.path.insert(0,o.dir); import rig; rig.make(o); raise SystemExit(0)   # the kit's own way of writing knows no joints
