cd WORK/cast/lantern/build; timeout 250 ../../../bl/bin/python lantern.py ${1:-48} 2>&1 | grep -v "^tris\|^$" | tail -${2:-3} | cut -c1-2200
