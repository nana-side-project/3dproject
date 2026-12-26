import os
KIT=os.path.dirname(os.path.abspath(__file__))+'/'; ART=os.path.dirname(KIT[:-1])+'/'; REPO=os.path.dirname(ART[:-1])+'/'
CACHE=os.environ.get('ART_CACHE',ART+'.cache').rstrip('/')+'/'; TEX=CACHE+'tex/'; PH=ART+'photos/'; OBJ=ART+'objects/'; OUT=REPO+'public/models/'
for d in (CACHE,TEX): os.makedirs(d,exist_ok=True)
