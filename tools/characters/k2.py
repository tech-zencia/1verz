import bpy,numpy as np,os
d=np.load('k1.npz'); T=dict(kurta=950,border=110,pant=420,hair=260,eye=48,skin=1400); o={}
for k,t in T.items():
    v,f,uv=d[k+'_v'],d[k+'_f'],d[k+'_uv']; m=bpy.data.meshes.new(k); m.from_pydata(v.tolist(),[],f.tolist()); l=m.uv_layers.new(); idx=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',idx); l.data.foreach_set('uv',uv[idx].astype('f').ravel())
    ob=bpy.data.objects.new(k,m); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    w=ob.modifiers.new('w','WELD'); w.merge_threshold=1e-5; bpy.ops.object.modifier_apply(modifier='w'); q=ob.modifiers.new('d','DECIMATE'); q.ratio=min(1,t/len(m.polygons)); q.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d'); m=ob.data
    L=np.empty(len(m.loops),int); m.loops.foreach_get('vertex_index',L); U=np.empty(len(L)*2,'f'); m.uv_layers[0].data.foreach_get('uv',U); U=U.reshape(-1,2); V=np.empty(len(m.vertices)*3,'f'); m.vertices.foreach_get('co',V); V=V.reshape(-1,3); Nn=np.empty(len(V)*3,'f'); m.vertices.foreach_get('normal',Nn); Nn=Nn.reshape(-1,3)
    key=np.c_[L,(U*2048).round()].astype(int); u,a,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); print(k,len(m.polygons),'tris',len(u),'verts'); o.update({k+'_v':V[L[a]],k+'_n':Nn[L[a]],k+'_uv':U[a],k+'_f':inv.reshape(-1,3)}); ob.select_set(False)
np.savez('k2.npz',**o)
