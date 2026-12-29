# A figure that came without a skeleton, after tools/characters/autorig.py gave it one in Blender -> a character file for hero.js.
# python mk_static.py rigged.glb NAME out.js "credit line"      (run where rig.py, conv.py and mixamo/Breathing Idle.fbx are)
from rig import *
from PIL import Image
import re
src,NAME,out,credit=sys.argv[1:5]; TEX=int(sys.argv[5]) if len(sys.argv)>5 and sys.argv[5].isdigit() else 1024; opt=lambda k:next((a.split('=',1)[1] for a in sys.argv if a.startswith(k+'=')),'')
CLIP=opt('--clip'); HAIR,SKIN,BLACK=opt('--hair') or '^$',opt('--skin') or '^$',opt('--black') or '^$'
g=G(src); sk=g.j['skins'][0]; ib=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); names=[g.j['nodes'][i]['name'] for i in sk['joints']]
GM=np.array([g.glob(i) for i in sk['joints']]); Pj=GM[:,:3,3]
# a model that came with its own skeleton: each of its bones goes to one of the game's 27, or to the nearest one above it
RP={'hip':'Hips','spine_01':'Spine','spine_02':'Spine1','spine_03':'Spine2','neck':'Neck','head':'Head','head_end':'HeadTop_End'}
for a_,b_ in(('shoulder','Shoulder'),('upperarm','Arm'),('lowerarm','ForeArm'),('hand','Hand'),('middle_01','HandMiddle1'),('upperleg','UpLeg'),('lowerleg','Leg'),('foot','Foot'),('ball','ToeBase'),('foot_end','Toe_End')):
    for c_,d_ in(('l','Left'),('r','Right')): RP[a_+'_'+c_]=d_+b_
def norm(n): n=re.sub(r'_\d+$','',n).split(':')[-1]; return n if n in BONES else RP.get(n)
def up(i):
    while True:
        b=norm(g.j['nodes'][i]['name'])
        if b: return b
        if i not in g.par: return 'Hips'
        i=g.par[i]
own=[norm(n) for n in names]; names=[up(i) for i in sk['joints']]; P={b:Pj[i] for i,b in enumerate(own) if b}
if P['LeftArm'][0]<P['RightArm'][0]: sw=lambda b:b.replace('Left','\0').replace('Right','Left').replace('\0','Right'); names=[sw(b) for b in names]; P={sw(b):v for b,v in P.items()}; print('left and right swapped')
for s in('Left','Right'):
    if s+'HandMiddle1' not in P: d=P[s+'Hand']-P[s+'ForeArm']; P[s+'HandMiddle1']=P[s+'Hand']+d/np.linalg.norm(d)*.09
# metres, feet on the ground, centred
VA=[]
for m in g.j['meshes']:
    for q in m['primitives']:
        a=q['attributes']; v=g.acc(a['POSITION']).astype(float); J=g.acc(a['JOINTS_0']).astype(int); w=g.acc(a['WEIGHTS_0']).astype(float); w/=w.sum(1,keepdims=True); S=np.einsum('jab,jbc->jac',GM,ib); VA.append(np.einsum('vk,vkij,vj->vi',w,S[J][:,:,:3,:3],v)+np.einsum('vk,vki->vi',w,S[J][:,:,:3,3]))
VA=np.concatenate(VA); HT=float(opt('--height') or 0); KS=HT/(VA[:,1].max()-VA[:,1].min()) if HT else 1.; OFF=np.array([(VA[:,0].max()+VA[:,0].min())/2,VA[:,1].min(),P['Hips'][2]]) if HT else np.zeros(3)
P={b:(v-OFF)*KS for b,v in P.items()}; print('scale',round(KS,4),'height',round((VA[:,1].max()-VA[:,1].min())*KS,3))
if 'HeadTop_End' not in P: P['HeadTop_End']=P['Head']+[0,.21,.03]
for s in('Left','Right'):
    if s+'Toe_End' not in P: P[s+'Toe_End']=P[s+'ToeBase']+[0,0,.09]
R=bind(P); ix=np.array([BONES.index(n) for n in names]); b64=lambda a:base64.b64encode(a.tobytes()).decode(); lo=np.array([-1,-.1,-1.]); sc=2/65535; parts=[]; SEEN={}
def img(i,size=TEX,cut=False):
    v=g.j['bufferViews'][g.j['images'][i]['bufferView']]; im=Image.open(io.BytesIO(g.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])); print('img',i,im.size,im.mode)
    s=min(size,im.size[0]); im=im.resize((s,s),Image.LANCZOS); f=io.BytesIO()
    if cut: im.convert('RGBA').save(f,'WEBP',quality=80); return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
    im.convert('RGB').save(f,'JPEG',quality=86); return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
node={n['mesh']:i for i,n in enumerate(g.j['nodes']) if 'mesh' in n}
for mi,m in enumerate(g.j['meshes']):
    for qi,q in enumerate(m['primitives']):
        a=q['attributes']; v=g.acc(a['POSITION']).astype(float); nn=g.acc(a['NORMAL']).astype(float); uv=g.acc(a['TEXCOORD_0']); J=g.acc(a['JOINTS_0']).astype(int); w=g.acc(a['WEIGHTS_0']).astype(float); w/=w.sum(1,keepdims=True); f=g.acc(q['indices'])[:,0]
        # to the bind pose in world space
        S=np.einsum('jab,jbc->jac',GM,ib); r=np.einsum('vk,vkij->vij',w,S[J][:,:,:3,:3]); t=np.einsum('vk,vki->vi',w,S[J][:,:,:3,3]); v=(np.einsum('vij,vj->vi',r,v)+t-OFF)*KS; nn=np.einsum('vij,vj->vi',r,nn); nn/=np.linalg.norm(nn,axis=1,keepdims=True)
        D=np.zeros((len(v),len(BONES)))
        for k in range(4): np.add.at(D,(np.arange(len(v)),ix[J[:,k]]),w[:,k])
        o=np.argsort(-D,1)[:,:4]; ww=np.take_along_axis(D,o,1); ww/=ww.sum(1,keepdims=True); wi=(ww*255).round().astype(int); wi[:,0]+=255-wi.sum(1)
        mn0=g.j['materials'][q['material']].get('name','')
        if CLIP and re.search(CLIP.split(':')[0],mn0): t3=f.reshape(-1,3); f=t3[(np.abs(v[t3,0])>float(CLIP.split(':')[1])).any(1)].ravel()   # skin hidden under a sleeve
        assert len(v)<65536; M=g.j['materials'][q['material']]; p=M.get('pbrMetallicRoughness',{}); mn=M.get('name',''); k=('hair_%d' if re.search(HAIR,mn) else 'body_%d' if re.search(SKIN,mn) else 'look_%d')%len(parts); cut=M.get('alphaMode','OPAQUE')!='OPAQUE'
        e=dict(name=k,n=len(v),f=b64(f.astype('<u2')),p=b64(((v-lo)/sc).round().astype('<u2')),nr=b64((nn*127).round().astype('i1')),uv=b64((np.clip(uv,0,1)*65535).round().astype('<u2')),j=b64(o.astype('u1')),w=b64(wi.astype('u1')),mode='OPAQUE')
        print(k,mn,cut,len(v),len(f)//3,v.min(0).round(2),v.max(0).round(2))
        if cut: e['cut']=1
        if re.search(BLACK,mn): e['col']=[.03,.03,.035]
        elif 'baseColorTexture' in p: ii=g.j['textures'][p['baseColorTexture']['index']]['source']; e['map']=SEEN[ii] if ii in SEEN else img(ii,TEX if len(f)>4500 else TEX//2,cut); SEEN.setdefault(ii,len(parts))
        elif 'baseColorFactor' in p: e['col']=[round(x,3) for x in p['baseColorFactor'][:3]]
        parts.append(e)
bones=[[b,BONES.index(PAR[b]) if PAR[b] else -1]+[round(float(x),5) for x in (R[PAR[b]].T@(P[b]-P[PAR[b]]) if PAR[b] else P[b])] for b in BONES]
inv=[]
for b in BONES: M=np.eye(4); M[:3,:3]=R[b].T; M[:3,3]=-R[b].T@P[b]; inv+=[round(float(x),5) for x in M.T.reshape(-1)]
js='/* '+credit+'\n   The model came as a statue: tools/characters/autorig.py gave it a skeleton and tools/characters/mk_static.py fitted it to the movement data. */\nconst '+NAME+' = '+json.dumps(dict(bones=bones,inv=inv,parts=parts),separators=(',',':'))+';\n'
open(out,'w').write(js); print(len(js),'hips',P['Hips'].round(3))
