# Blender: the saree scan without its head, cut to a light mesh, cloth picture copied to a clean layout
import sys,os; sys.path.insert(0,os.getcwd())
from rig import *; from rend import *
g=G('ppl/saree/scene.gltf'); q=g.j['meshes'][0]['primitives'][0]; V=np.load('sareeV.npy'); F=g.acc(q['indices']).reshape(-1,3); UV=g.acc(q['attributes']['TEXCOORD_0'])
V0=V.copy(); UV0=UV; s=scene(64,64); hi=add(V,F,UV,os.path.abspath('ppl/saree/textures/Material.001_baseColor.png'))
r0=add(V,F); bpy.context.view_layer.objects.active=r0; r0.select_set(True)
for t,k in(('WELD',dict(merge_threshold=1e-4)),('REMESH',dict(mode='VOXEL',voxel_size=.0045)),('DECIMATE',dict(ratio=.2))):
    m=r0.modifiers.new('m',t); [setattr(m,x,y) for x,y in k.items()]; bpy.ops.object.modifier_apply(modifier='m')
m=r0.data; m.calc_loop_triangles(); V=np.empty(len(m.vertices)*3,'f'); m.vertices.foreach_get('co',V); V=V.reshape(-1,3).astype(float); F=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('vertices',F); F=F.reshape(-1,3); r0.select_set(False); bpy.data.objects.remove(r0); print('RES remesh',len(F))
im0=bpy.data.images.load(os.path.abspath('ppl/saree/textures/Material.001_baseColor.png')); im0.scale(1024,1024); px=np.empty(1024*1024*4,'f'); im0.pixels.foreach_get(px); px=px.reshape(1024,1024,4)[::-1,:,:3]
from mathutils.kdtree import KDTree
kd=KDTree(len(V0)); [kd.insert(p,i) for i,p in enumerate(V0)]; kd.balance(); c0=px[np.clip((UV0[:,1]*1024).astype(int),0,1023),np.clip((UV0[:,0]*1024).astype(int),0,1023)]; col=c0[[kd.find(p)[1] for p in V]]; skin=(col[:,0]>col[:,2]+.04)&(col[:,0]>.3)
def sd(v,a,b): a=np.array(a);b=np.array(b); t=np.clip(((v-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(v-a-t[:,None]*(b-a),axis=1)
m=np.abs(V)*[1,0,0]+V*[0,1,1]; near_=np.minimum(np.minimum(sd(m,[.15,1.265,-.03],[.2,1.055,-.03]),sd(m,[.2,1.055,-.03],[.218,.83,.03])),sd(m,[.218,.83,.03],[.222,.68,.05]))<.085; y=V[:,1]
arm=near_&(y>.6)&(y<1.15)&((skin&(m[:,0]>np.interp(y,[.6,.9,1.15],[.15,.165,.15])))|((y>.93)&(m[:,0]>np.interp(y,[.93,1.0,1.1,1.15],[.2,.193,.178,.165]))))
for _ in range(3): q=arm[F].any(1); arm[F[q].ravel()]=True
print('RES arm',arm.sum()); cut=((V[:,1]>1.345)&(abs(V[:,0])<.1))|arm; 
from mathutils.bvhtree import BVHTree; from mathutils import Vector
T=BVHTree.FromPolygons(V.tolist(),F.tolist()); r=np.random.RandomState(1); D=r.normal(size=(90,3)); D/=np.linalg.norm(D,axis=1,keepdims=True); D=[Vector(d) for d in D if d[1]>-.35]; see=np.zeros(len(F),bool); c=V[F].mean(1); nr=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-12
for i in range(len(F)):
    n=Vector(nr[i]); o=Vector(c[i])+n*2e-3; h=0
    for d in D:
        if d.dot(n)<.1: continue
        if T.ray_cast(o,d)[0] is None:
            h+=1
            if h>8: see[i]=True; break
import collections
p=np.arange(len(V)); _,gi=np.unique(V.round(4),axis=0,return_inverse=True); gi=gi.ravel()
from collections import Counter
def comps(f):
    P=list(range(gi.max()+1))
    def fd(a):
        while P[a]!=a: P[a]=P[P[a]]; a=P[a]
        return a
    for t in gi[f]:
        a,b,c_=map(fd,t); P[b]=a; P[fd(c_)]=a
    l=np.array([fd(a) for a in gi[f[:,0]]]); n=Counter(l.tolist()); return np.array([n[x] for x in l])
f=F[see&~cut[F].any(1)]; f=f[comps(f)>300]; print('RES seen',see.sum(),'kept',len(f)); lo=add(V,f); bpy.context.view_layer.objects.active=lo; lo.select_set(True)
def mod(t,**k):
    m=lo.modifiers.new('m',t); [setattr(m,a,b) for a,b in k.items()]; bpy.ops.object.modifier_apply(modifier='m')
import bmesh
bm=bmesh.new(); bm.from_mesh(lo.data); bmesh.ops.delete(bm,geom=[v_ for v_ in bm.verts if not v_.link_faces],context='VERTS'); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); e0=[e for e in bm.edges if e.is_boundary]; r_=bmesh.ops.holes_fill(bm,edges=e0,sides=0); bmesh.ops.triangulate(bm,faces=r_['faces']); print('RES holes',len(e0),'filled',len(r_['faces'])); bm.to_mesh(lo.data); bm.free()
mod('WELD',merge_threshold=1e-4); mod('DECIMATE',ratio=3000/len(lo.data.polygons),use_collapse_triangulate=True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.5,island_margin=.006); bpy.ops.object.mode_set(mode='OBJECT')
im=bpy.data.images.new('b',768,768); mt=lo.data.materials[0]; t=mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; mt.node_tree.nodes.active=t
hi.select_set(True); s.cycles.samples=4; b=s.render.bake; b.use_pass_direct=b.use_pass_indirect=False; b.use_pass_color=True; b.use_selected_to_active=True; b.cage_extrusion=.005; b.max_ray_distance=.012; b.margin=6; s.view_settings.view_transform='Standard'
bpy.ops.object.bake(type='DIFFUSE'); im.filepath_raw=os.path.abspath('saree_bake.png'); im.file_format='PNG'; im.save()
m=lo.data; L=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',L); U=np.empty(len(L)*2,'f'); m.uv_layers.active.data.foreach_get('uv',U); U=U.reshape(-1,2); v=np.empty(len(m.vertices)*3,'f'); m.vertices.foreach_get('co',v); v=v.reshape(-1,3); n=np.empty(len(v)*3,'f'); m.vertices.foreach_get('normal',n); n=n.reshape(-1,3); U[:,1]=1-U[:,1]
np.savez('saree_low.npz',v=v,n=n,L=L,U=U); print('RES',len(m.polygons),'split verts',len(np.unique(np.c_[L,(U*4096).round()],axis=0)),'used',len(np.unique(L)),'uv layers',len(m.uv_layers))
