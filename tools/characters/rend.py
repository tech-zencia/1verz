# render npz-style parts with bpy: list of (V,F,UV,image or colour)
import bpy,numpy as np,math
def scene(w=380,h=620):
    bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=10; s.cycles.device='CPU'; s.render.threads_mode='FIXED'; s.render.threads=6; s.render.resolution_x=w; s.render.resolution_y=h; s.view_settings.view_transform='Standard'
    wd=bpy.data.worlds.new('w'); s.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.8,.85,.9,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.8
    l=bpy.data.lights.new('s','SUN'); l.energy=2.5; o=bpy.data.objects.new('s',l); o.rotation_euler=(.8,.2,.5); s.collection.objects.link(o); c=bpy.data.cameras.new('c'); c.type='ORTHO'; co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co; return s
def add(V,F,UV=None,img=None,col=(.8,.8,.8),vc=None):
    m=bpy.data.meshes.new('m'); m.from_pydata(np.asarray(V,float).tolist(),[],np.asarray(F,int).tolist()); mt=bpy.data.materials.new('m'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.8; b.inputs['Base Color'].default_value=(*col,1)
    if UV is not None:
        l=m.uv_layers.new(); i=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',i); u=np.asarray(UV,float)[i].copy(); u[:,1]=1-u[:,1]; l.data.foreach_set('uv',u.astype('f').ravel())
    if img: t=mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True); mt.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
    m.materials.append(mt); m.shade_smooth(); o=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(o); return o
def shot(path,ang=0,y=.9,scale=1.95,x=0):
    c=bpy.context.scene.camera; a=math.radians(ang); d=5; c.location=(x+math.sin(a)*d,y,math.cos(a)*d); c.rotation_euler=(0,a,0); c.data.ortho_scale=scale; bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
