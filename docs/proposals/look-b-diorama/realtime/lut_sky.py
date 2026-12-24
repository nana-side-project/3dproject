# exact colour transform of the .blend as a 3D LUT, and the sky as an 8-bit sqrt-encoded equirect
import bpy,numpy as np
from PIL import Image
S='/tmp/claude-0/s/752797339573/scratchpad/style-B/'; O=S+'live/page/assets/'
bpy.ops.wm.open_mainfile(filepath=S+'style-B.blend'); sc=bpy.context.scene
print(sc.view_settings.view_transform,sc.view_settings.look,sc.view_settings.exposure,sc.view_settings.gamma)
N=64; LO,HI=-10.,5.; v=2**(LO+(HI-LO)*np.arange(N)/(N-1)); a=np.ones((N,N*N,4),np.float32)
b,g,r=np.meshgrid(v,v,v,indexing='ij')   # [b][g][r]
a[...,0]=r.transpose(1,0,2).reshape(N,N*N); a[...,1]=g.transpose(1,0,2).reshape(N,N*N); a[...,2]=b.transpose(1,0,2).reshape(N,N*N)
i=bpy.data.images.new('lut',N*N,N,float_buffer=True,alpha=False); i.colorspace_settings.name='Linear Rec.709'; i.pixels.foreach_set(a.ravel()); i.update()
sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGB'; sc.render.image_settings.color_depth='16'; sc.render.dither_intensity=0
i.save_render(S+'live/build/lut_tmp.png',scene=sc)
im=bpy.data.images.load(S+'live/build/lut_tmp.png'); im.colorspace_settings.name='Non-Color'; q=np.empty(N*N*N*4,np.float32); im.pixels.foreach_get(q); q=q.reshape(N,N*N,4)[...,:3]
q=q.reshape(N,N,N,3).transpose(1,0,2,3)  # b,g,r
print('grey ramp',q[np.arange(N),np.arange(N),np.arange(N)][::6].round(3).tolist())
(np.clip(q,0,1)*255+.5).astype(np.uint8).tofile(O+'agx64.bin')
i=bpy.data.images['sky.exr']; w,h=i.size; s=np.empty(w*h*4,np.float32); i.pixels.foreach_get(s); s=s.reshape(h,w,4)[...,:3]
mp=[n for n in sc.world.node_tree.nodes if n.type=='MAPPING'][0]; th=mp.inputs['Rotation'].default_value[2]/(2*np.pi); print('theta',th*360,'max',s.max())
s=np.roll(s,int(round(th*w)),axis=1)[::-1]
Image.fromarray((np.sqrt(np.clip(s/4,0,1))*255+.5).astype(np.uint8)).save(O+'sky.webp',quality=90,method=6)
