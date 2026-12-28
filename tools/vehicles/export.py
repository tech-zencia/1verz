# Blender (4.x, run with -b -P export.py -- <name> <src.glb> <out.npz>): turns a downloaded car into the game's frame
# (x forward, y up, z right, metres, wheels on y = 0), sorts its meshes into body / glass / door / wheel, and slims each to three levels of detail.
import bpy, bmesh, sys, numpy as np, mathutils

name, src, out = sys.argv[sys.argv.index('--') + 1:][:3]

def zaz_part(o, m):
    if m in ('shadow', 'number', 'chest') or o.startswith('vintage') or o.startswith('shadow'): return None
    if o.startswith('wheel_00') and not o.startswith('wheel_004') and not o.startswith('wheel_005'): return 'wheel'
    if o.startswith('wheel_01') or o.startswith('wheel_02') or o.startswith('wheel_03'): return None
    if o.startswith('door_left'): return 'door'                      # ends up on the right: the model is mirrored for right-hand drive
    if o.startswith('glass_03') or o.startswith('glass_00'): return 'dglass' if (m == 'glass' and o.startswith('glass_03')) else ('door' if o.startswith('glass_03') else 'glass')
    return 'glass' if m == 'glass' else 'body'

def sport_part(o, m):
    if m.startswith('Eu_Number') or m in ('LicensePlateEuAlbedo', 'BrakeDiscGlow', 'Glass') or o == 'Icosphere': return None
    if o in ('Object_29', 'Object_30', 'Object_31', 'Object_32'): return 'wheel'           # front left
    if o in ('Object_35', 'Object_36', 'Object_37', 'Object_38', 'Object_41', 'Object_42', 'Object_43', 'Object_44', 'Object_47', 'Object_48', 'Object_49', 'Object_50'): return None
    if o == 'Object_21': return None                                  # the plate holder: the game puts its own plate there
    return 'body'

def p911_part(o, m):
    if m in ('coat', 'Material', 'license', 'logo') or o.startswith('Plane') or o.startswith('Cube.002') or o.startswith('Hemi'): return None
    if o.startswith('Cylinder.000'): return 'body' if m == 'Material.001' else 'wheel'     # back axle (the front wheels are turned in the model): callipers stay on the body
    if o.startswith('Cylinder.001'): return 'body' if m == 'Material.001' else None
    if m == 'glass': return None                                      # dark lamp covers
    if m in ('window',): return 'glass'
    return 'body'

CFG = {
    # G: rows give game x, y, z from Blender world x, y, z. A mirror (det -1) makes a left-hand-drive car right-hand drive.
    'zaz': dict(G=[[-1, 0, 0], [0, 0, 1], [0, -1, 0]], scale=.01, part=zaz_part, tris=[(None, None), (7000, 500), (1500, 120)], side=None, tyre='wheels', shift=.291),
    'sport': dict(G=[[0, 1, 0], [0, 0, 1], [1, 0, 0]], scale=1, part=sport_part, tris=[(None, None), (5000, 500), (1300, 110)], side=None, tyre='Tire01Albedo', shift=.0135),
    'p911': dict(G=[[0, -1, 0], [0, 0, 1], [1, 0, 0]], scale=1, part=p911_part, tris=[(36000, 2600), (7000, 500), (1500, 120)], side=1, tyre='rubber', shift=-.0565),
}[name]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
G = np.array(CFG['G'], float); flip = np.linalg.det(G) < 0
mats = []; parts = {}
def mid(n):
    if n not in mats: mats.append(n)
    return mats.index(n)
for o in bpy.context.scene.objects:
    if o.type != 'MESH' or not o.data.polygons: continue
    me = o.data; mn = me.materials[0].name if me.materials and me.materials[0] else ''
    p = CFG['part'](o.name, mn)
    if not p: continue
    me.calc_loop_triangles(); n = len(me.loop_triangles)
    vi = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi); li = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', li)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    W = np.array(o.matrix_world); P = (co @ W[:3, :3].T + W[:3, 3]) * CFG['scale']; P = P @ G.T
    cn = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3).astype(float)
    Nm = np.linalg.inv(W[:3, :3]).T; N = cn @ Nm.T @ G.T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    if me.uv_layers: uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    else: uv = np.zeros((len(me.loops), 2), np.float32)
    tp, tn, tu = P[vi].reshape(-1, 3, 3), N[li].reshape(-1, 3, 3), uv[li].reshape(-1, 3, 2)
    if (np.linalg.det(W[:3, :3]) < 0) != flip: tp, tn, tu = tp[:, ::-1], tn[:, ::-1], tu[:, ::-1]
    if p == 'wheel' and CFG['side'] is not None:                      # both wheels of an axle in one mesh: keep one side
        keep = np.sign(tp[:, :, 2].mean(1)) == CFG['side']; tp, tn, tu = tp[keep], tn[keep], tu[keep]
    d = parts.setdefault(p, dict(p=[], n=[], u=[], m=[])); d['p'].append(tp); d['n'].append(tn); d['u'].append(tu); d['m'].append(np.full(len(tp), mid(mn), np.int32))
    print('PART', p, o.name, mn, len(tp))
for d in parts.values():
    for k in d: d[k] = np.concatenate(d[k])

# stand it on the ground with the axles' midpoint at x = 0; the wheel goes round its own centre
w = parts['wheel']['p'][parts['wheel']['m'] == mats.index(CFG['tyre'])].reshape(-1, 3); wc = (w.min(0) + w.max(0)) / 2; r = (w[:, 1].max() - w[:, 1].min()) / 2
allp = np.concatenate([d['p'].reshape(-1, 3) for d in parts.values()])
print('WHEEL centre', wc.round(3), 'radius', round(r, 3), 'width', round(w[:, 2].max() - w[:, 2].min(), 3), 'ALL', allp.min(0).round(3), allp.max(0).round(3))
lift = r - wc[1]
for k, d in parts.items():
    if k == 'wheel': d['p'] = d['p'] - wc
    else: d['p'] = d['p'] + [CFG['shift'], lift, 0]
info = dict(wheel=[float(wc[0]), float(r), float(abs(wc[2])), float(np.sign(wc[2]))], lift=float(lift))

def slim(d, target):
    P = d['p'].reshape(-1, 3); key = np.round(P * 5000).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    me = bpy.data.meshes.new('m'); F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); F = F[ok]
    me.from_pydata(P[first].tolist(), [], F.tolist()); me.update()
    l = me.uv_layers.new(); l.data.foreach_set('uv', d['u'][ok].reshape(-1, 2).astype(np.float32).ravel())
    for i in range(len(mats)): me.materials.append(bpy.data.materials.new(mats[i]))
    me.polygons.foreach_set('material_index', d['m'][ok].astype(np.int32))
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    for q in bpy.context.scene.objects: q.select_set(q is ob)
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, target / max(1, len(me.polygons))); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    vi = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi); li = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', li); mi = np.empty(n, np.int32); me.loop_triangles.foreach_get('material_index', mi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    r = dict(p=co[vi].reshape(-1, 3, 3), u=uv[li].reshape(-1, 3, 2), m=mi, n=None); bpy.data.objects.remove(ob); return r

res = dict(mats=np.array(mats), info=np.array([info['wheel'][0], info['wheel'][1], info['wheel'][2], info['wheel'][3], info['lift']]))
for lvl, (tb, tw) in enumerate(CFG['tris']):
    nb = sum(len(d['m']) for k, d in parts.items() if k != 'wheel')
    for k, d in parts.items():
        t = tw if k == 'wheel' else tb and max(8, int(round(tb * len(d['m']) / nb)))
        if k in ('glass', 'dglass') and t: t = max(t, min(len(d['m']), 60 if lvl == 2 else 300))
        q = d if not t or t >= len(d['m']) else slim(d, t)
        print('LEVEL', lvl, k, len(d['m']), '->', len(q['m']))
        res[f'{lvl}_{k}_p'] = q['p'].astype(np.float32); res[f'{lvl}_{k}_u'] = q['u'].astype(np.float32); res[f'{lvl}_{k}_m'] = q['m'].astype(np.int32)
        if q['n'] is not None: res[f'{lvl}_{k}_n'] = q['n'].astype(np.float32)
np.savez_compressed(out, **res)
print('SAVED', out)
