# python -I pack.py <name> <export.npz> <src.glb> <out.js>: packs what export.py made into a script for the game.
# Positions as whole numbers (K to the metre), one byte per normal part, a small material table, and one JPEG that the game
# draws on the lower half of the vehicle sheet (2048 x 1024, below the first 1024 rows). Needs numpy and Pillow.
import sys, json, struct, io, base64, colorsys, numpy as np
from PIL import Image

name, npz, glb, out = sys.argv[1:5]

CARS = {
    'zaz': dict(var='ZAZ', tile=(0, 0, 768, 1024), tex={'body': (0, 0, 768, 768), 'interior': (0, 768, 256, 256), 'wheels': (256, 768, 256, 256), 'lights': (512, 768, 256, 128)},
                paint=('body', 'interior'), lamps=('lights',), set={'rubber': dict(c=(.012, .012, .012), r=.85, m=0), 'chrome': dict(c=(.55, .56, .57), r=.25, m=.85), 'body': dict(r=.42, m=.15), 'wheels': dict(r=.7, m=.1), 'interior': dict(r=.8, m=0)},
                head='The old small car: "Car Scene" by toivo, CC BY 4.0, https://sketchfab.com/3d-models/car-scene-b7b32eaca80d460c9338197e2c9d1408\n   Changed for this game: only the car is kept (a ZAZ-965 with its roof rack), mirrored to right-hand drive, driver\'s door and one wheel cut free, paint made neutral so the game can colour it,\n   slimmed to three levels of detail, pictures shrunk onto one sheet. ZAZ.geo(level, part): parts body, glass, door, dglass, wheel. Also holds carPack(), which unpacks this file and the other downloaded cars.'),
    'sport': dict(var='COUPE', tile=(768, 0, 768, 1024), tex={'BodyAlbedo': (0, 0, 512, 512), 'MainAlbedo': (0, 512, 512, 512), 'Wheel': (512, 0, 256, 256), 'Tire01Albedo': (512, 256, 256, 256)},
                  paint=('Paint',), lamps=(), set={'Paint': dict(r=.2, m=.25), 'BodyAlbedo': dict(r=.4, m=.3), 'MainAlbedo': dict(r=.6, m=0), 'Wheel': dict(r=.3, m=.7), 'Tire01Albedo': dict(r=.9, m=0), 'WindowMetalness': dict(c=(.006, .008, .01), r=.06, m=.4), 'BlackWindows': dict(c=(.004, .005, .006), r=.06, m=.4)},
                  head='The sports coupe: "car for games unity" by Unity (shehab house) (shahabahmed), CC BY 4.0, https://sketchfab.com/3d-models/car-for-games-unity-4d9bbde680fe41349d7ad2b4672a720b\n   Changed for this game: turned round, one wheel cut free, number plate and lamp covers removed, slimmed to three levels of detail, pictures shrunk onto one sheet. COUPE.geo(level, part): parts body, wheel. Needs carPack() from zaz.js.'),
    'p911': dict(var='P911', tile=(1536, 0, 512, 512), tex={'tex_shiny': (0, 0, 512, 512)},
                 paint=('paint',), lamps=('tex_shiny',), set={'paint': dict(r=.18, m=.3), 'silver': dict(r=.26, m=.9), 'plastic': dict(r=.5, m=.2), 'rubber': dict(c=(.012, .012, .012), r=.85, m=0), 'full_black': dict(r=.6, m=0), 'Material.001': dict(c=(.9, .42, .02), r=.4, m=.2)},
                 head='The Porsche: "(FREE) Porsche 911 Carrera 4S" by Karol Miklas, CC BY-SA 4.0, https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf\n   Changed for this game: mirrored to right-hand drive, one wheel cut free, clear coat shell, badges and number plates removed, cut from 650 000 triangles to three light levels of detail,\n   lamp picture shrunk. This changed model is shared under the same licence, CC BY-SA 4.0. P911.geo(level, part): parts body, glass, wheel. Needs carPack() from zaz.js.'),
    # the buses (export_bus.py). They are long, so K is smaller; their pictures sit on a third strip of the sheet, rows 2048 to 2560 (tile y from 1024)
    'isuzu': dict(var='ERGA', K=2000, tile=(0, 1024, 1024, 512), tex={'standard': (0, 0, 1024, 512)}, paint=(), lamps=(), set={'standard': dict(r=.45, m=.05)},
                  head='The low-floor city bus: "Isuzu Erga Mio bus" by own.guest, CC BY 4.0, https://sketchfab.com/3d-models/isuzu-erga-mio-bus-050e8acd0bbc4da0902a8a874ef10fca\n   Changed for this game: sized to 10.4 m, one wheel cut free, slimmed for far away. ERGA.geo(level, part): parts body, wheel. Needs carPack() from zaz.js.'),
    'town': dict(var='TOWNBUS', K=2000, tile=(1024, 1024, 256, 256), tex={'material': (0, 0, 256, 256)}, paint=('standard21',), lamps=('standard1111', 'standard11111'), lampx=5.6,
                 set={'glass': dict(c=(.006, .009, .012), r=.07, m=.5), 'chrome': dict(c=(.6, .61, .62), r=.22, m=.9), 'standard': dict(c=(.62, .63, .64), r=.35, m=.3), 'standard11111': dict(c=(.9, .9, .88), r=.3, m=.1), 'standard21': dict(c=(1, 1, 1), r=.35, m=.2), 'rezina': dict(r=.8, m=0), 'black': dict(c=(.01, .01, .01), r=.6, m=0)},
                 head='The town bus: "Generic Town Bus" by own.guest, CC BY 4.0, https://sketchfab.com/3d-models/generic-town-bus-14fe03d792914d51b6c6250b393c44fd\n   Changed for this game: sized to 12 m, mirrored so the doors are on the kerb side, only what shows from outside kept (windows made dark, seats removed), lettering removed,\n   one wheel cut free, roof paint made colourable, slimmed to three levels of detail. TOWNBUS.geo(level, part): parts body, wheel. Needs carPack() from zaz.js.'),
    'scania': dict(var='COACH', K=2000, tile=(1280, 1024, 512, 256), tex={'Front_wheel': (0, 0, 256, 256), 'Back_wheels': (256, 0, 256, 256)}, paint=('Main_Body_Colur_RAL9016', 'Main_Body_Colur_RAL9016.001', 'paint_white_uni'),
                   lamps=('HeadlightLowBeam', 'Foglight', 'Taillight_acrylic_texture'), lampx=5,
                   set=dict({g: dict(c=(.006, .008, .011), r=.06, m=.5) for g in ('GL_Glass_30_transparent_3mm', 'GL_Glass_25_transparent_3mm', 'GL_Glass_25_transparent_3mm_1', 'GL_Glass_25_transparent_3mm_withOpacityMap2', 'glass_black', 'Glass_Covers', 'Glass_Medium_Blue_Rippled')},
                            **{'Mesh_patternWhite': dict(c=(.03, .03, .035), r=.6, m=.2), 'Main_Body_Colur_RAL9016': dict(r=.25, m=.2), 'Main_Body_Colur_RAL9016.001': dict(r=.25, m=.2), 'paint_white_uni': dict(r=.25, m=.2), 'RU_Rubber': dict(c=(.012, .012, .012), r=.85, m=0), 'HeadlightLowBeam': dict(c=(.9, .9, .85), r=.2, m=.3), 'Foglight': dict(c=(.9, .9, .85), r=.2, m=.3), 'Taillight_acrylic_texture': dict(c=(.5, .02, .02), r=.25, m=.1)}),
                   head='The coach: "Scania Touring (2026)" by geyges, Sketchfab Standard licence, https://sketchfab.com/3d-models/scania-touring-2026-24153002d63147b08241d5fa0812478d\n   Changed for this game: mirrored so the door is on the kerb side, only what shows from outside kept (windows made dark, the whole inside removed), one wheel cut free,\n   cut from 464 000 triangles to three light levels of detail, pictures dropped except the wheels. COACH.geo(level, part): parts body, wheel. Needs carPack() from zaz.js.'),
}
C = CARS[name]; TX, TY, TW, TH = C['tile']; PAD = 3; K = C.get('K', 12000)

f = open(glb, 'rb'); f.read(12); cl, _ = struct.unpack('<I4s', f.read(8)); J = json.loads(f.read(cl)); bl, _ = struct.unpack('<I4s', f.read(8)); BIN = f.read(bl)
def image(i):
    v = J['bufferViews'][J['images'][i]['bufferView']]; return Image.open(io.BytesIO(BIN[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]))
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, None) ** (1 / 2.4) - .055)
GM = {m['name']: m for m in J['materials']}

D = np.load(npz); names = [str(x) for x in D['mats']]; wx, wr, wz, wside, lift = D['info']
sheet = Image.new('RGB', (TW, TH), (255, 255, 255)); pix = {}; own = [1.0, .4, .1]
for mn, (rx, ry, rw, rh) in C['tex'].items():
    pm = GM[mn].get('pbrMetallicRoughness', {}); im = image(J['textures'][pm['baseColorTexture']['index']]['source']).convert('RGBA'); a = np.asarray(im, float) / 255; fac = np.array(pm.get('baseColorFactor', [1, 1, 1, 1]))[:3]
    if mn == 'tex_shiny': a[400:625, 90:955] = a[400:625, 90:955][:, ::-1].copy()                # the lettering on the Porsche's light bar: turned back, because the car is mirrored
    rgb = lin(a[:, :, :3]) * fac; al = a[:, :, 3:4]; rgb = rgb * al + .012 * (1 - al)
    mask = None
    if mn in C['paint'] and name == 'zaz':                             # the orange paint becomes light grey, so a colour can be laid over it
        s8 = srgb(rgb); mx = s8.max(2); mnn = s8.min(2); sat = (mx - mnn) / np.maximum(mx, 1e-6); hue = np.zeros_like(mx); d = np.maximum(mx - mnn, 1e-6)
        r, g, b = s8[:, :, 0], s8[:, :, 1], s8[:, :, 2]; hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
        mask = (hue > 12) & (hue < 37) & (sat > .5) & (mx > .3); lum = rgb @ [.2126, .7152, .0722]; ref = np.median(lum[mask])
        if mn == 'body': own = np.median(rgb[mask], 0).tolist()
        grey = np.clip(lum / ref * .8, 0, 1); rgb = np.where(mask[:, :, None], grey[:, :, None], rgb)
    pix[mn] = (rgb, mask)
    t = Image.fromarray((np.clip(srgb(rgb), 0, 1) * 255).astype(np.uint8)).resize((rw - 2 * PAD, rh - 2 * PAD), Image.LANCZOS)
    big = Image.new('RGB', (rw, rh)); big.paste(t.resize((rw, rh)), (0, 0)); big.paste(t, (PAD, PAD)); sheet.paste(big, (rx, ry))
buf = io.BytesIO(); sheet.save(buf, 'JPEG', quality=84, optimize=True); PIC = base64.b64encode(buf.getvalue()).decode()

# materials: [r, g, b, roughness, metalness, lamp, paint]; a lamp material is doubled: front white lamps (1), back red ones (2)
MATS = []; mat_of = {}
def mat(mn, lamp=0, paint=0):
    key = (mn, lamp, paint)
    if key in mat_of: return mat_of[key]
    pm = GM[mn].get('pbrMetallicRoughness', {}); s = C['set'].get(mn, {}); c = s.get('c') or (1, 1, 1) if mn in C['tex'] else s.get('c') or pm.get('baseColorFactor', [1, 1, 1, 1])[:3]
    if 'baseColorTexture' in pm and mn not in C['tex'] and 'c' not in s: a = np.asarray(image(J['textures'][pm['baseColorTexture']['index']]['source']).convert('RGB'), float) / 255; c = (lin(a).reshape(-1, 3).mean(0) * np.array(pm.get('baseColorFactor', [1, 1, 1, 1]))[:3]).tolist()
    MATS.append([round(float(x), 4) for x in c] + [s.get('r', round(pm.get('roughnessFactor', 1) if 'metallicRoughnessTexture' not in pm else .5, 2)), s.get('m', round(pm.get('metallicFactor', 1) if 'metallicRoughnessTexture' not in pm else .2, 2)), lamp, paint])
    mat_of[key] = len(MATS) - 1; return mat_of[key]

def normals(P, cos=.5):                                                # P: triangles x 3 x 3. Soft shading across shallow edges only
    fn = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); ln = np.linalg.norm(fn, axis=1, keepdims=True); un = fn / np.maximum(ln, 1e-12)
    key = np.round(P.reshape(-1, 3) * 4000).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); order = np.argsort(inv, kind='stable'); cuts = np.flatnonzero(np.diff(inv[order])) + 1
    N = np.zeros((len(inv), 3))
    for g in np.split(order, cuts):
        fs = g // 3; A = un[fs]; W = fn[fs]; ok = (A @ A.T) > cos; N[g] = ok @ W
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); return N.reshape(-1, 3, 3)

blob = bytearray(); PARTS = []
def put(a):
    while len(blob) % 2: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o
levels = sorted({k.split('_')[0] for k in D.files if k[0].isdigit()})
for lv in levels:
    row = {}
    for part in sorted({k.split('_')[1] for k in D.files if k.startswith(lv + '_')}):
        P = D[f'{lv}_{part}_p'].astype(float); U = D[f'{lv}_{part}_u'].astype(float); M = D[f'{lv}_{part}_m']
        N = D[f'{lv}_{part}_n'].astype(float) if f'{lv}_{part}_n' in D.files else normals(P)
        if part == 'wheel' and wside < 0: P = P * [-1, 1, -1]; N = N * [-1, 1, -1]          # make it a right-hand wheel: turned half round
        T = len(P); cen = P.mean(1); uv = np.full((T, 3, 2), 65535, np.int64); mi = np.zeros((T, 3), np.int64)
        for t in range(T):
            mn = names[M[t]]; lamp = 0
            if mn in C['lamps'] and abs(cen[t, 0]) > C.get('lampx', 0): lamp = 1 if cen[t, 0] > 0 else 2
            if name == 'zaz' and mn == 'lights' and abs(cen[t, 2]) > .62 and cen[t, 0] > 0: lamp = 5                    # the small lamps on the front wings
            tex = C['tex'].get(mn); paint = [0, 0, 0]
            if tex:
                rx, ry, rw, rh = tex; u = U[t] - np.floor(U[t].mean(0)); u = np.clip(u, 0, 1)
                uv[t, :, 0] = np.round((TX + rx + PAD + u[:, 0] * (rw - 2 * PAD)) * 16); uv[t, :, 1] = np.round((TY + ry + PAD + (1 - u[:, 1]) * (rh - 2 * PAD)) * 16)
                mask = pix[mn][1]
                if mask is not None:
                    H, Wd = mask.shape
                    for c in range(3): paint[c] = int(mask[min(H - 1, int((1 - u[c, 1]) * H)), min(Wd - 1, int(u[c, 0] * Wd))])
            elif mn in C['paint']: paint = [1, 1, 1]
            for c in range(3): mi[t, c] = mat(mn, lamp, paint[c])
        rows = np.concatenate([np.round(P.reshape(-1, 3) * K), np.round(N.reshape(-1, 3) * 127), mi.reshape(-1, 1), uv.reshape(-1, 2)], 1).astype(np.int64)
        uq, inv = np.unique(rows, axis=0, return_inverse=True); inv = inv.reshape(-1); n = len(uq); assert n < 65536, (lv, part, n); assert np.abs(uq[:, :3]).max() < 32767
        row[part] = [n, len(inv), put(uq[:, 0:3].astype('<i2')), put(uq[:, 3:6].astype('i1')), put(uq[:, 6].astype('u1')), put(uq[:, 7:9].astype('<u2')), put(inv.astype('<u2'))]
        print(lv, part, 'triangles', T, 'points', n)
    PARTS.append(row)
assert len(MATS) < 256
meta = dict(wheel=[round(float(wr), 4), round(float(wz), 4)], own='#%02x%02x%02x' % tuple(int(round(float(np.clip(srgb(np.array(v)), 0, 1)) * 255)) for v in own))
UNPACK = '''/* turns a packed car into geo(level, part) with the same kind of mesh as vehicles.js makes, and draws its picture on the lower half of the vehicle sheet.
   PARTS[level][part] = [points, corners, then where positions, normals, materials, picture places and corners start]; MATS = [r, g, b, roughness, metalness, lamp, paint] */
const carPack = (PARTS, MATS, K, BIN, PIC, AT, META) => {
  let raw = null; const done = {}, data = () => { if (!raw) { const s = atob(BIN); raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i); } return raw.buffer; };
  const geo = (level, part) => {
    const id = level + part; if (done[id] !== undefined) return done[id]; const e = PARTS[level][part]; if (!e) return done[id] = null; const b = data(), [n, ni, op, on, om, ou, oi] = e, p = new Int16Array(b, op, n * 3), q = new Int8Array(b, on, n * 3), m = new Uint8Array(b, om, n), t = new Uint16Array(b, ou, n * 2), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), R = new Float32Array(n * 3), U = new Float32Array(n * 2), paint = [];
    for (let i = 0; i < n; i++) { const k = MATS[m[i]], j = i * 3, h = Math.hypot(q[j], q[j + 1], q[j + 2]) || 1, plain = t[i * 2] === 65535; for (let c = 0; c < 3; c++) { P[j + c] = p[j + c] / K; N[j + c] = q[j + c] / h; C[j + c] = k[c]; R[j + c] = k[3 + c]; } paint.push(k[6]); U[i * 2] = plain ? .995 : t[i * 2] / 16 / 2048; U[i * 2 + 1] = plain ? .02 : 1 - (1024 + t[i * 2 + 1] / 16) / 256; }
    const g = new T3.BufferGeometry(), A = (k, a, s) => g.setAttribute(k, new T3.BufferAttribute(a, s)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('rm', R, 3); A('uv', U, 2); g.setIndex(new T3.BufferAttribute(new Uint16Array(b, oi, ni).slice(), 1)); g.computeBoundingSphere(); g.userData.paint = paint; return done[id] = g;
  };
  const pic = new Image(), wait = []; pic.onload = () => { for (const f of wait) f(); wait.length = 0; }; pic.src = 'data:image/jpeg;base64,' + PIC;
  const draw = (tex, g) => { const f = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(pic, AT[0], 1024 + AT[1]); tex.needsUpdate = true; }; if (pic.complete && pic.naturalWidth) f(); else wait.push(f); };
  return Object.assign({ geo, draw }, META);
};
'''
js = "/* " + C['head'] + " */\n'use strict';\n" + (UNPACK if name == 'zaz' else '') + f"const {C['var']} = carPack({json.dumps(PARTS, separators=(',', ':'))}, {json.dumps(MATS, separators=(',', ':'))}, {K}, '{base64.b64encode(bytes(blob)).decode()}', '{PIC}', [{TX}, {TY}], {json.dumps(meta)});\n"
open(out, 'w', encoding='utf8', newline='\n').write(js)
print('WROTE', out, round(len(js) / 1e6, 2), 'MB', 'materials', len(MATS), 'picture', round(len(PIC) / 1e3), 'kB', meta, 'wheel x', wx, 'lift', lift)
