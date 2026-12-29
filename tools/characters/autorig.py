# Blender: a static T-pose figure (facing +x in glTF) -> scaled, thinned, with a 27-bone skeleton and automatic weights, as a .glb
import bpy, sys, math, numpy as np, mathutils
import re, bmesh
src, out, height, tris = sys.argv[-4], sys.argv[-3], float(sys.argv[-2]), int(sys.argv[-1]); opt = lambda k: next((a.split('=', 1)[1] for a in sys.argv if a.startswith(k + '=')), '')
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in ms: print('OBJ', o.name, len(o.data.polygons), [round(max((o.matrix_world @ mathutils.Vector(c))[2] for c in o.bound_box), 2)], [m.name for m in o.data.materials][:3])
if opt('--skip'): ms = [o for o in ms if not re.search(opt('--skip'), o.name + ' ' + ' '.join(m.name for m in o.data.materials if m))]
for o in bpy.context.scene.objects: o.select_set(o in ms)
bpy.context.view_layer.objects.active = ms[0]
CC = {}
for a_ in bpy.context.scene.objects:
    if a_.type == 'ARMATURE':
        for pb in a_.pose.bones: CC[re.sub(r'_\d+$', '', pb.name)] = np.array(a_.matrix_world @ pb.head)
bpy.ops.object.convert(target='MESH')
if len(ms) > 1: bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
for o in list(bpy.context.scene.objects):
    if o is not ob: bpy.data.objects.remove(o)
ob.vertex_groups.clear(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data; n = len(me.vertices); V = np.empty(n * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3)
# imported: faces +X, arms along Y, up Z. wanted: faces -Y, left arm +X
if '--front' not in sys.argv: V = np.stack([V[:, 1], -V[:, 0], V[:, 2]], 1)
z0 = V[:, 2].min(); V[:, 2] -= z0; kk = height / V[:, 2].max(); V *= kk
x0 = (V[:, 0].max() + V[:, 0].min()) / 2; V[:, 0] -= x0; lg = V[(V[:, 2] > .15) & (V[:, 2] < .5)]; y0 = (lg[:, 1].max() + lg[:, 1].min()) / 2; V[:, 1] -= y0
me.vertices.foreach_set('co', V.ravel()); me.update()
S = np.abs(V[:, 0]).max(); arm = np.abs(V[:, 0]) > S * .55; za = float(np.median(V[arm, 2])); ya = float(np.median(V[arm, 1])); mid = lambda a: (a.max(0) + a.min(0)) / 2
def sl(z, d=.012, side=0, xmax=9):
    m = (np.abs(V[:, 2] - z) < d) & (np.abs(V[:, 0]) < xmax)
    if side: m &= V[:, 0] * side > 0
    return V[m]
zc = .3
while zc < za and not (np.abs(sl(zc, .006)[:, 0]) < .012).any(): zc += .006
if opt('--crotch'): zc = float(opt('--crotch')) * height   # long clothes hide it
tor = sl(za - .28, .02, 0, S * .45); tw = float(np.abs(tor[:, 0]).max()) if len(tor) else .2
print('LAND span', round(S, 3), 'arm z', round(za, 3), 'crotch', round(zc, 3), 'torso half', round(tw, 3), 'top', round(V[:, 2].max(), 3))
J = {}; cy = lambda z, xm=.12: float(mid(sl(z, .02, 0, xm))[1])
J['Hips'] = (0, cy(zc + .1), zc + .1); sp = (za + .05 - zc - .1)
J['Spine'] = (0, cy(zc + .1 + sp * .22), zc + .1 + sp * .22); J['Spine1'] = (0, cy(zc + .1 + sp * .5), zc + .1 + sp * .5); J['Spine2'] = (0, cy(zc + .1 + sp * .76), zc + .1 + sp * .76)
J['Neck'] = (0, ya, za + .06); J['Head'] = (0, ya - .01, za + .15); J['HeadTop_End'] = (0, ya - .01, float(V[:, 2].max()))
for s, n_ in ((1, 'Left'), (-1, 'Right')):
    sh = min(tw + .005, .21); wr = S - .185
    J[n_ + 'Shoulder'] = (s * .065, ya, za - .01); J[n_ + 'Arm'] = (s * sh, ya, za); J[n_ + 'ForeArm'] = (s * (sh + (wr - sh) * .5), ya + .005, za); J[n_ + 'Hand'] = (s * wr, ya, za); J[n_ + 'HandMiddle1'] = (s * (wr + .09), ya, za); J[n_ + 'HandEnd'] = (s * S, ya, za)
    c = lambda z: mid(sl(z, .02, s, S * .4))
    hp = c(zc - .06); kn = c((zc + .1) * .5 + .03); an = c(.1); ft = sl(.03, .035, s)
    J[n_ + 'UpLeg'] = (float(hp[0]), float(J['Hips'][1]), zc + .03); J[n_ + 'Leg'] = (float(kn[0]), float(kn[1]) - .015, (zc + .1) * .5 + .03); J[n_ + 'Foot'] = (float(an[0]), float(an[1]) + .03, .09)
    fy = float(ft[:, 1].min()); J[n_ + 'ToeBase'] = (float(an[0]), fy + .085, .02); J[n_ + 'Toe_End'] = (float(an[0]), fy, .02)
if '--cc' in sys.argv:
    cc = lambda n: tuple(float(x) for x in ((CC[n] - [0, 0, z0]) * kk - [x0, y0, 0])); M = {'Hips': 'CC_Base_Pelvis', 'Spine': 'CC_Base_Waist', 'Spine1': 'CC_Base_Spine01', 'Spine2': 'CC_Base_Spine02', 'Neck': 'CC_Base_NeckTwist01', 'Head': 'CC_Base_Head'}
    for s_, c_ in (('Left', 'L'), ('Right', 'R')): M.update({s_ + a: 'CC_Base_' + c_ + '_' + b for a, b in (('Shoulder', 'Clavicle'), ('Arm', 'Upperarm'), ('ForeArm', 'Forearm'), ('Hand', 'Hand'), ('HandMiddle1', 'Mid1'), ('UpLeg', 'Thigh'), ('Leg', 'Calf'), ('Foot', 'Foot'), ('ToeBase', 'ToeBase'))})
    for a, b in M.items(): J[a] = cc(b)
    for s_ in ('Left', 'Right'): J[s_ + 'Toe_End'] = (J[s_ + 'ToeBase'][0], J[s_ + 'ToeBase'][1] - .08, J[s_ + 'ToeBase'][2]); J[s_ + 'HandEnd'] = (math.copysign(S, J[s_ + 'Hand'][0]), J[s_ + 'Hand'][1], J[s_ + 'Hand'][2])
    zc = J['LeftUpLeg'][2] - .05; za = J['LeftArm'][2]; print('CC left x', J['LeftArm'][0])
for k, v in J.items(): print('J', k, [round(float(x), 3) for x in v])
# thin the mesh
if len(me.polygons) and tris:
    cnt = sum(len(p.vertices) - 2 for p in me.polygons); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = min(1, tris / cnt); bpy.ops.object.modifier_apply(modifier='d'); print('tris', cnt, '->', sum(len(p.vertices) - 2 for p in ob.data.polygons))
NEXT = {'Hips': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head', 'Head': 'HeadTop_End'}; PAR = {'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck'}
for s in ('Left', 'Right'):
    NEXT.update({s + 'Shoulder': s + 'Arm', s + 'Arm': s + 'ForeArm', s + 'ForeArm': s + 'Hand', s + 'Hand': s + 'HandMiddle1', s + 'HandMiddle1': s + 'HandEnd', s + 'UpLeg': s + 'Leg', s + 'Leg': s + 'Foot', s + 'Foot': s + 'ToeBase', s + 'ToeBase': s + 'Toe_End'})
    PAR.update({s + 'Shoulder': 'Spine2', s + 'Arm': s + 'Shoulder', s + 'ForeArm': s + 'Arm', s + 'Hand': s + 'ForeArm', s + 'HandMiddle1': s + 'Hand', s + 'UpLeg': 'Hips', s + 'Leg': s + 'UpLeg', s + 'Foot': s + 'Leg', s + 'ToeBase': s + 'Foot'})
ad = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', ad); bpy.context.scene.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); EB = {}
for b, nx in NEXT.items():
    e = ad.edit_bones.new(b); e.head = J[b]; e.tail = J[nx]; EB[b] = e
for b, p in PAR.items(): EB[b].parent = EB[p]
bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.context.scene.objects: o.select_set(o in (ob, ao))
bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_NAME')
me = ob.data; n = len(me.vertices); V = np.empty(n * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); BN = list(NEXT); A = np.array([J[b] for b in BN]); B = np.array([J[NEXT[b]] for b in BN])
d = B - A; t = np.clip(((V[:, None] - A) * d).sum(2) / (d * d).sum(1), 0, 1); D = np.linalg.norm(V[:, None] - (A + t[..., None] * d), axis=2)
ok = np.zeros((n, len(BN)), bool); ix = {b: i for i, b in enumerate(BN)}; X = V[:, 0]; Z = V[:, 2]; sh = abs(J['LeftArm'][0])
head = (Z > J['Neck'][2] + .05) & (np.abs(X) < .4) & ~((np.abs(X) > sh) & (Z < za + .09)); armv = (np.abs(X) > sh + .02) & ~head & (Z > za - .2); leg = (Z < zc - .01) & ~armv; tor = ~(head | armv | leg)
for b in ('Head', 'Neck'): ok[head, ix[b]] = True
for s_, sg in (('Left', 1), ('Right', -1)):
    m = armv & (X * sg > 0)
    for b in ('Shoulder', 'Arm', 'ForeArm', 'Hand', 'HandMiddle1'): ok[m, ix[s_ + b]] = True
    m = leg & (X * sg > 0)
    for b in ('UpLeg', 'Leg', 'Foot', 'ToeBase'): ok[m, ix[s_ + b]] = True
    ok[tor & (X * sg > 0), ix[s_ + 'Shoulder']] = True; ok[tor & (X * sg > .04) & (Z < zc + .12), ix[s_ + 'UpLeg']] = True; ok[tor & (X * sg > sh - .06) & (Z > za - .16), ix[s_ + 'Arm']] = True
for b in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'): ok[tor, ix[b]] = True
ok[leg & (Z > zc - .1), ix['Hips']] = True
Wt = np.where(ok, 1 / (D + .012) ** 4, 0); Wt /= Wt.sum(1, keepdims=True)
E = np.empty(len(me.edges) * 2, int); me.edges.foreach_get('vertices', E); E = E.reshape(-1, 2)
# loose pieces (glasses, chain, buttons) follow the nearest body point: weights are also blended between vertices that sit at the same place
from mathutils import kdtree
kd = kdtree.KDTree(n)
for i in range(n): kd.insert(V[i], i)
kd.balance(); NB = [[j for _, j, dd in kd.find_range(V[i], .02)][:12] for i in range(n)]
for it in range(6):
    acc = Wt.copy(); cnt = np.ones(n); np.add.at(acc, E[:, 0], Wt[E[:, 1]]); np.add.at(acc, E[:, 1], Wt[E[:, 0]]); np.add.at(cnt, E[:, 0], 1); np.add.at(cnt, E[:, 1], 1); W2 = acc / cnt[:, None]
    if it < 3: W2 = np.array([W2[q].mean(0) for q in NB])
    Wt = W2 / W2.sum(1, keepdims=True)
Wt[head] = 0; Wt[head, ix['Head']] = np.clip((Z[head] - J['Neck'][2] - .02) / .1, 0, 1); Wt[head, ix['Neck']] = 1 - Wt[head, ix['Head']]
o = np.argsort(-Wt, 1)[:, 4:]; np.put_along_axis(Wt, o, 0, 1); Wt /= Wt.sum(1, keepdims=True)
for b in BN:
    vg = ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b); k = ix[b]
    for i in np.nonzero(Wt[:, k] > .004)[0]: vg.add([int(i)], float(Wt[i, k]), 'REPLACE')
print('weights done', n, 'head', int(head.sum()), 'arm', int(armv.sum()), 'leg', int(leg.sum()))
if '--pose' in sys.argv:
    bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='POSE'); P = ao.pose.bones
    for s, sg in (('Left', 1), ('Right', -1)):
        P[s + 'Arm'].rotation_mode = 'XYZ'; P[s + 'Arm'].rotation_euler = (0, 0, -sg * 1.15) if False else mathutils.Euler((0, 0, 0)); P[s + 'Arm'].rotation_quaternion = mathutils.Quaternion((0, 1, 0), 0)
    for b, ax, a in (('LeftArm', 'Y', 1.2), ('RightArm', 'Y', -1.2), ('LeftForeArm', 'Y', .5), ('RightUpLeg', 'X', -.9), ('RightLeg', 'X', 1.1), ('Head', 'Z', .5)):
        P[b].matrix = mathutils.Matrix.Rotation(a, 4, {'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[ax]) @ P[b].matrix if False else P[b].matrix
        M = ao.data.bones[b].matrix_local; R = mathutils.Matrix.Rotation(a, 4, {'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[ax]); P[b].rotation_mode = 'QUATERNION'; P[b].rotation_quaternion = (M.inverted().to_3x3() @ R.to_3x3() @ M.to_3x3()).to_quaternion()
    bpy.ops.object.mode_set(mode='OBJECT'); s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.display.shading.light = 'STUDIO'; s.display.shading.color_type = 'TEXTURE'; s.render.resolution_x = 1100; s.render.resolution_y = 800
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.3; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); s.camera = co; co.location = (1.2, -5, 1.3); co.rotation_euler = (mathutils.Vector((0, 0, .95)) - co.location).to_track_quat('-Z', 'Y').to_euler(); ao.hide_render = True
    s.render.filepath = out + '.png'; bpy.ops.render.render(write_still=True)
    for p in P: p.rotation_quaternion = (1, 0, 0, 0)
for o in bpy.context.scene.objects: o.select_set(o in (ob, ao))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_skins=True, export_image_format='AUTO')
