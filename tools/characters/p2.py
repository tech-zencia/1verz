# Step 2 (Blender): cut every part to a light mesh, plus a much lighter one for people far away
import bpy,numpy as np,pickle
D=pickle.load(open('p1.pkl','rb')); O={}
def reduce(p,target,shell=False):
    m=bpy.data.meshes.new('m'); m.from_pydata(p['v'].tolist(),[],p['f'].tolist()); l=m.uv_layers.new(); i=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',i); l.data.foreach_set('uv',p['uv'][i].astype('f').ravel())
    o=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
    def mod(t,**k):
        q=o.modifiers.new('m',t); [setattr(q,a,b) for a,b in k.items()]; bpy.ops.object.modifier_apply(modifier='m')
    mod('WELD',merge_threshold=2e-5)
    if shell: mod('REMESH',mode='VOXEL',voxel_size=.009); mod('SMOOTH',factor=.5,iterations=3)
    n=len(o.data.polygons)
    if target<n: mod('DECIMATE',ratio=target/n,use_collapse_triangulate=True)
    m=o.data; m.calc_loop_triangles(); T=np.empty(len(m.loop_triangles)*3,int); m.loop_triangles.foreach_get('loops',T); L=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',L); V=np.empty(len(m.vertices)*3,'f'); m.vertices.foreach_get('co',V); V=V.reshape(-1,3); N=np.empty(len(V)*3,'f'); m.vertices.foreach_get('normal',N); N=N.reshape(-1,3); U=np.zeros((len(L),2),'f')
    if m.uv_layers and not shell: u=np.empty(len(L)*2,'f'); m.uv_layers[0].data.foreach_get('uv',u); U=u.reshape(-1,2)
    bpy.data.objects.remove(o); L=L[T]; U=U[T]; key=np.c_[L,(U*2048).round()].astype(int); _,a,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); return dict(v=V[L[a]],n=N[L[a]],uv=U[a],f=iv.reshape(-1,3))
for k,d in D.items():
    O[k]=[[],[]]
    for p in d['parts']:
        t=p['tris'] or len(p['f']); O[k][0].append(reduce(p,t,p.get('shell'))); O[k][1].append(reduce(p,max(24,int(t*(.27 if t>200 else .2))),p.get('shell')))
    print('RES',k,[sum(len(p['f']) for p in l) for l in O[k]],[sum(len(p['v']) for p in l) for l in O[k]])
pickle.dump(O,open('p2.pkl','wb'))
