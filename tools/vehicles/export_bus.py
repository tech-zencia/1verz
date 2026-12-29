# Blender (4.x, run with -b -P export_bus.py -- <name> <src.glb> <out.npz>): the buses. Same output as export.py (game frame: x forward, y up, z right,
# metres, wheels on y = 0, three levels of detail), but a bus is far too heavy inside, so only what can be seen from outside is kept:
# every triangle looks out along a ring of directions, and one that sees nothing but bus is dropped. Windows count as walls (the game paints them dark).
import bpy, sys, math, numpy as np
from mathutils.bvhtree import BVHTree

name, src, out = sys.argv[sys.argv.index('--') + 1:][:3]

def isuzu_part(o, m, c):                                              # one mesh: the loose pieces are told apart by where they are
    if c[1] < .6: return 'wheel' if c[0] > 0 and c[2] > 0 else 'rear'
    return 'body'

def town_part(o, m, c):
    if m == '1616862037160': return None                             # the lettering: it would read backwards on the mirrored bus
    if o == 'Object_11': return 'wheel'                               # front; ends up on the right
    if o in ('Object_10', 'Object_12', 'Object_13', 'Object_14', 'Object_15'): return 'rear'
    return 'body'

INSIDE = set('''passengers_seat_bus_LOD0 TV_Curtain Guide_Seat Driver_Seat.001 SteeringWheel SteeringWheel_bottom driver_panel_with_screen drivers_door_panel RAL_7047_Guess RAL_7047_Guess-Alpha RALGray
PL_White_Pearl_82_0_-1 VLE_SPACE_BLACK1 PL_Black_Coruse Touring_Controllunit_lp Ambient_Interior_warm Ambient_Interior_V8 LED_Controlunit_frame_Sandblast_off LED_RED_inteiror LED_WHITE_interior Floor_matt WO_Grey_Wood__tinted
ML_Aluminium_Floor_Strips Glass_Covers Plastic_YELLOW Plastic_RED stylling_output Black_Matte2 sun_Net plast_black Brushed_Metal PL_Yellow Plastic11 Aluminium_Anodized_Gray_Textured Black_Bars
Plastic_Black_Low_Gloss PL_Paint_MidBlack_VW0014_Plastic_2094135 PL_Black_Trim_Glossy Paint_Steel_Blue_Glossy CR_CHROME_GENERAL_SC Glass_Medium_Blue_Rippled'''.split())
def scania_part(o, m, c):
    if m == 'glas_clear' or m in INSIDE: return None                  # clear covers over the lamps; seats, dashboard, ceiling and the like (the look-out test would drop them anyway, slowly)
    if m == 'Front_wheel': return 'wheel'
    if o == 'Back_drive': return 'rear'
    return 'body'                                                     # Back_tag, the third axle, stays on the body

CFG = {
    # G: rows give game x, y, z from Blender world x, y, z; det -1 mirrors a left-hand-drive bus so its doors open on the kerb side in India.
    'isuzu': dict(G=[[1, 0, 0], [0, 0, 1], [0, -1, 0]], scale=10.43 / 63.32, zc=0, part=isuzu_part, loose=True, tris=[(None, None), (1500, 160), (420, 60)], side=None),
    'town': dict(G=[[1, 0, 0], [0, 0, 1], [0, 1, 0]], scale=2.5 / 27.06, zc=0, part=town_part, tris=[(17000, 900), (4200, 260), (1000, 70)], side=None),
    'scania': dict(G=[[0, -1, 0], [0, 0, 1], [1, 0, 0]], scale=1, zc=.145, part=scania_part, tris=[(16000, 520), (5200, 220), (1200, 70)], side=1, split=('Back_wheels', -7.74), unmirror=('Object_62', 'Object_63', 'Object_313', 'Object_314')),   # unmirror: the maker's name front and back, turned back so it reads
}[name]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
G = np.array(CFG['G'], float); flip = np.linalg.det(G) < 0
objs = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH' or not o.data.polygons: continue
    me = o.data; mn = me.materials[0].name if me.materials and me.materials[0] else ''
    me.calc_loop_triangles(); n = len(me.loop_triangles)
    vi = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi); li = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', li)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    W = np.array(o.matrix_world); P = (co @ W[:3, :3].T + W[:3, 3]) * CFG['scale']; P = P @ G.T; P[:, 2] -= CFG['zc']
    if me.uv_layers: uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    else: uv = np.zeros((len(me.loops), 2), np.float32)
    tp, tu = P[vi].reshape(-1, 3, 3), uv[li].reshape(-1, 3, 2)
    if (np.linalg.det(W[:3, :3]) < 0) != flip: tp, tu = tp[:, ::-1], tu[:, ::-1]
    if o.name in CFG.get('unmirror', ()): tp = (tp * [1, 1, -1])[:, ::-1]; tu = tu[:, ::-1]
    if CFG.get('loose'):                                              # one mesh: split it where it does not hang together
        key = np.round(tp.reshape(-1, 3) * 2000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); F = inv.reshape(-1, 3); par = np.arange(inv.max() + 1)
        def find(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for a, b, c in F: ra = find(a); par[find(b)] = ra; par[find(c)] = ra
        root = np.array([find(a) for a in F[:, 0]])
        for i, r in enumerate(np.unique(root)): objs.append(('piece%d' % i, mn, tp[root == r], tu[root == r]))
    elif CFG.get('split') and mn == CFG['split'][0]:
        back = tp[:, :, 0].mean(1) < CFG['split'][1]; objs.append(('Back_tag', mn, tp[back], tu[back])); objs.append(('Back_drive', mn, tp[~back], tu[~back]))
    else: objs.append((o.name, mn, tp, tu))

mats = []; parts = {}
def mid(n):
    if n not in mats: mats.append(n)
    return mats.index(n)
for on, mn, tp, tu in objs:
    q = tp.reshape(-1, 3); c = (q.min(0) + q.max(0)) / 2; p = CFG['part'](on, mn, c)
    if p == 'rear': print('REAR WHEEL', on, 'centre', c.round(3), 'size', (q.max(0) - q.min(0)).round(3)); continue
    if not p: continue
    if p == 'wheel' and CFG['side'] is not None: keep = np.sign(tp[:, :, 2].mean(1)) == CFG['side']; tp, tu = tp[keep], tu[keep]
    d = parts.setdefault(p, dict(p=[], u=[], m=[])); d['p'].append(tp); d['u'].append(tu); d['m'].append(np.full(len(tp), mid(mn), np.int32))
for d in parts.values():
    for k in d: d[k] = np.concatenate(d[k])

# what can be seen from outside
def seen(P):
    T = len(P); fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ar = np.linalg.norm(fn, axis=1); un = fn / np.maximum(ar[:, None], 1e-12); ar = ar / 2
    bvh = BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(T)])
    D = [(math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)) for e in (math.radians(v) for v in (-12, 10, 40)) for a in (i * math.pi / 7 + e for i in range(14))] + [(0, 1, 0)]
    D = np.array(D); DL = D.tolist(); S = un @ D.T; cen = P.mean(1); res = np.zeros(T, np.int8)
    for t in range(T):
        if t % 20000 == 0: print('LOOK', t, T, flush=True)
        if ar[t] < 1e-9: continue
        pts = [cen[t]] if ar[t] < .004 else [cen[t]] + [cen[t] * .25 + P[t, k] * .75 for k in range(3)]
        for side in (1, -1):
            hit = False
            for p in pts:
                o = p + un[t] * (.002 * side)
                for j in np.flatnonzero(S[t] * side > .06):
                    if bvh.ray_cast(o.tolist(), DL[j], 80)[0] is None: hit = True; break
                if hit: break
            if hit: res[t] = side; break
    return res
occ = parts['body']
import os
cache = out + '.seen.npy'                                             # the look-out test is slow on a big model: its answer is kept beside the output
vis = np.load(cache) if os.path.exists(cache) and len(np.load(cache)) == len(occ['p']) else seen(occ['p']); np.save(cache, vis); print('SEEN front', int((vis == 1).sum()), 'back only', int((vis == -1).sum()), 'hidden', int((vis == 0).sum()))
back = vis == -1; occ['p'][back] = occ['p'][back][:, ::-1]; occ['u'][back] = occ['u'][back][:, ::-1]                     # faces the wrong way round: turned
for k in occ: occ[k] = occ[k][vis != 0]

# stand it on the ground with the middle of the body at x = 0; the wheel goes round its own centre
w = parts['wheel']['p'].reshape(-1, 3); wc = (w.min(0) + w.max(0)) / 2; r = (w[:, 1].max() - w[:, 1].min()) / 2
b = parts['body']['p'].reshape(-1, 3); shift = -(b[:, 0].min() + b[:, 0].max()) / 2; lift = r - wc[1]
print('WHEEL centre', wc.round(3), 'radius', round(r, 3), 'width', round(w[:, 2].max() - w[:, 2].min(), 3), 'BODY', b.min(0).round(3), b.max(0).round(3), 'shift', round(shift, 3), 'lift', round(lift, 3))
for k, d in parts.items():
    if k == 'wheel': d['p'] = d['p'] - wc
    else: d['p'] = d['p'] + [shift, lift, 0]
for k, d in parts.items(): d['n'] = None
print('FRONT AXLE x', round(wc[0] + shift, 3), 'z', round(abs(wc[2]), 3), 'BODY NOW', (b.min(0) + [shift, lift, 0]).round(3), (b.max(0) + [shift, lift, 0]).round(3))

def slim(d, target, weld=5000, small=0, flat=0):
    # weld: points closer than 1 / weld metres become one; small: loose pieces smaller than this (metres) are left out; flat: faces within this many degrees are first
    # merged into one. A model in thousands of loose pieces will not slim far without the last two
    P = d['p'].reshape(-1, 3); key = np.round(P * weld).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
    F = inv.reshape(-1, 3); ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])
    if small:
        par = np.arange(len(first))
        def find(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for a, b, c in F[ok]: ra = find(a); par[find(b)] = ra; par[find(c)] = ra
        root = np.array([find(a) for a in range(len(first))]); Q = P[first]; lo = np.full((len(first), 3), 1e9); hi = np.full((len(first), 3), -1e9); np.minimum.at(lo, root, Q); np.maximum.at(hi, root, Q)
        ok &= (np.linalg.norm(hi - lo, axis=1) >= small)[root[F[:, 0]]]
    me = bpy.data.meshes.new('m'); F = F[ok]
    me.from_pydata(P[first].tolist(), [], F.tolist()); me.update()
    l = me.uv_layers.new(); l.data.foreach_set('uv', d['u'][ok].reshape(-1, 2).astype(np.float32).ravel())
    for i in range(len(mats)): me.materials.append(bpy.data.materials.new(mats[i]))
    me.polygons.foreach_set('material_index', d['m'][ok].astype(np.int32))
    ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    for q in bpy.context.scene.objects: q.select_set(q is ob)
    if flat:
        mp = ob.modifiers.new('p', 'DECIMATE'); mp.decimate_type = 'DISSOLVE'; mp.angle_limit = math.radians(flat); mp.delimit = {'MATERIAL'}; bpy.ops.object.modifier_apply(modifier='p')
        mt = ob.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t'); me = ob.data
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, target / max(1, len(me.polygons))); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    vi = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi); li = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('loops', li); mi = np.empty(n, np.int32); me.loop_triangles.foreach_get('material_index', mi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float)
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    r = dict(p=co[vi].reshape(-1, 3, 3), u=uv[li].reshape(-1, 3, 2), m=mi, n=None); bpy.data.objects.remove(ob); return r

def wrap(d, target, voxel):
    # for a model made of thousands of loose patches, which will not slim: a new skin is cast round it, slimmed, and coloured from the nearest old triangle
    P = d['p'].reshape(-1, 3); T = len(d['p']); me = bpy.data.meshes.new('w'); me.from_pydata(P.tolist(), [], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(T)]); me.update()
    ob = bpy.data.objects.new('w', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob
    for q in bpy.context.scene.objects: q.select_set(q is ob)
    sd = ob.modifiers.new('s', 'SOLIDIFY'); sd.thickness = voxel * 2.5; sd.offset = -1; bpy.ops.object.modifier_apply(modifier='s')        # panels are paper: given a thickness inwards, or the cast misses them
    m = ob.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m.adaptivity = 0; bpy.ops.object.modifier_apply(modifier='r')
    n0 = len(ob.data.polygons); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, target * 2.3 / max(1, n0 * 2)); md.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    me = ob.data; me.calc_loop_triangles(); n = len(me.loop_triangles); vi = np.empty(n * 3, np.int32); me.loop_triangles.foreach_get('vertices', vi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); Q = co.reshape(-1, 3).astype(float)[vi].reshape(-1, 3, 3); bpy.data.objects.remove(ob)
    v = seen(Q); back = v == -1; Q[back] = Q[back][:, ::-1]; Q = Q[v != 0]
    old = BVHTree.FromPolygons(P.tolist(), [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(T)]); mi = np.array([d['m'][old.find_nearest(c.tolist())[2]] for c in Q.mean(1)], np.int32)
    print('WRAP voxel', voxel, 'cast', n0, 'slimmed', n, 'seen', len(Q)); return dict(p=Q, u=np.zeros((len(Q), 3, 2)), m=mi, n=None)

res = dict(mats=np.array(mats), info=np.array([wc[0] + shift, r, abs(wc[2]), np.sign(wc[2]), lift]))
for lvl, (tb, tw) in enumerate(CFG['tris']):
    for k, d in parts.items():
        t = tw if k == 'wheel' else tb; big = k == 'body' and len(d['m']) > 40000
        q = d if not t or t >= len(d['m']) else wrap(d, t, (0, .05, .1)[lvl]) if big and lvl else slim(d, t)
        print('LEVEL', lvl, k, len(d['m']), '->', len(q['m']))
        res[f'{lvl}_{k}_p'] = q['p'].astype(np.float32); res[f'{lvl}_{k}_u'] = q['u'].astype(np.float32); res[f'{lvl}_{k}_m'] = q['m'].astype(np.int32)
np.savez_compressed(out, **res)
print('SAVED', out)
