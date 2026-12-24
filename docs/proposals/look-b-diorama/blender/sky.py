import bpy,numpy as np
T='/tmp/claude-0/s/752797339573/scratchpad/style-B/tex/'
i=bpy.data.images.load(T+'ph/kloofendal_48d_partly_cloudy_puresky.hdr'); w,h=i.size; a=np.empty(w*h*4,np.float32); i.pixels.foreach_get(a); a=a.reshape(h,w,4)
lum=a[...,:3].max(-1); y,x=np.unravel_index(lum.argmax(),lum.shape); print(w,h,'sun az frac',x/w,'el',(y/h-.5)*180,'max',lum.max(),'median',np.median(lum[h//2:]))
s=np.minimum(1,4.0/np.maximum(lum,1e-6)); a[...,:3]*=s[...,None]
o=bpy.data.images.new('sky',w,h,float_buffer=True); o.pixels.foreach_set(a.ravel()); o.filepath_raw=T+'sky.exr'; o.file_format='OPEN_EXR'; o.save()
