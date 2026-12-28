from rig import *
from PIL import Image
g=G('sanjay/source/sanjay t pose _glb ex.glb'); sk=g.j['skins'][0]; ib=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); Pj=np.linalg.inv(ib)[:,:3,3]; names=[g.j['nodes'][i]['name'] for i in sk['joints']]
P={n:Pj[i] for i,n in enumerate(names)}
P['HeadTop_End']=P['Head']+[0,.21,.03]
for s in('Left','Right'): P[s+'Toe_End']=P[s+'ToeBase']+[0,0,.09]
R=bind(P); F=[n for n in names if 'Hand' in n and n not in('LeftHand','RightHand')]
# relaxed fingers, taken from the standing movement
W={}
for h in('LeftHand','RightHand'): W[h]=(P[h],R[h])
RB=dict(R)
for n in sorted(F):
    r=restR(n); nx=n[:-1]+str(int(n[-1])+1)
    if nx in P: r=minrot(restP(nx)-restP(n),P[nx]-P[n])@r
    else: r=RB[n[:-1]+str(int(n[-1])-1)]
    RB[n]=r
for n in sorted(F):
    p=O[n]['par']; pp,pr=W[p]; off=RB[p].T@(P[n]-P[p]); W[n]=(pp+pr@off,pr@q2m(O[n]['q'][0]))
ix={}
for i,n in enumerate(names): ix[i]=BONES.index(n if n in BONES and n not in F else ('LeftHand' if n[0]=='L' else 'RightHand'))
Tf={i:(W[n][1]@RB[n].T, W[n][0]-W[n][1]@RB[n].T@P[n]) if n in F else (np.eye(3),np.zeros(3)) for i,n in enumerate(names)}
TR=np.array([Tf[i][0] for i in range(len(names))]); TT=np.array([Tf[i][1] for i in range(len(names))])
parts=[]; SEEN={}; b64=lambda a:base64.b64encode(a.tobytes()).decode()
def img(i,size,fmt='JPEG',q=84):
    v=g.j['bufferViews'][g.j['images'][i]['bufferView']]; im=Image.open(io.BytesIO(g.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])); print('img',i,im.size,im.mode)
    im=im.resize((size,size),Image.LANCZOS); f=io.BytesIO()
    if fmt=='PNG': im.convert('RGBA').save(f,'WEBP',quality=80); return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
    im.convert('RGB').save(f,'JPEG',quality=q); return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
tex=lambda t:g.j['textures'][t]['source']; lo=np.array([-1,-.1,-1.]); sc=2/65535
for m in g.j['meshes']:
    q=m['primitives'][0]; a=q['attributes']; v=g.acc(a['POSITION']).astype(float); nn=g.acc(a['NORMAL']).astype(float); uv=g.acc(a['TEXCOORD_0']); J=g.acc(a['JOINTS_0']).astype(int); w=g.acc(a['WEIGHTS_0']).astype(float); w/=w.sum(1,keepdims=True); f=g.acc(q['indices'])[:,0]
    r=np.einsum('vk,vkij->vij',w,TR[J]); t=np.einsum('vk,vki->vi',w,TT[J]); v=np.einsum('vij,vj->vi',r,v)+t; nn=np.einsum('vij,vj->vi',r,nn); nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    D=np.zeros((len(v),len(BONES))); 
    for k in range(4): np.add.at(D,(np.arange(len(v)),np.array([ix[i] for i in J[:,k]])),w[:,k])
    o=np.argsort(-D,1)[:,:4]; ww=np.take_along_axis(D,o,1); ww/=ww.sum(1,keepdims=True); wi=(ww*255).round().astype(int); wi[:,0]+=255-wi.sum(1)
    M=g.j['materials'][q['material']]; p=M['pbrMetallicRoughness']; e=dict(name=m['name'],n=len(v),f=b64(f.astype('<u2')),p=b64(((v-lo)/sc).round().astype('<u2')),nr=b64((nn*127).round().astype('i1')),uv=b64((np.clip(uv,0,1)*65535).round().astype('<u2')),j=b64(o.astype('u1')),w=b64(wi.astype('u1')),mode=M.get('alphaMode','OPAQUE'))
    k=m['name']; print(k,uv.min(),uv.max(),v.min(0).round(2),v.max(0).round(2))
    if 'baseColorTexture' in p:
        s=1024 if 'body' in k or 'look' in k else 512 if 'hair' in k or 'shoes' in k else 256; ii=tex(p['baseColorTexture']['index']); e['map']=SEEN[ii] if ii in SEEN else img(ii,s,'PNG' if 'hair' in k else 'JPEG'); SEEN.setdefault(ii,len(parts))
    if 'look' in k: e['nm']=img(tex(M['normalTexture']['index']),1024,q=80)
    parts.append(e)
bones=[[b,BONES.index(PAR[b]) if PAR[b] else -1]+[round(float(x),5) for x in (R[PAR[b]].T@(P[b]-P[PAR[b]]) if PAR[b] else P[b])] for b in BONES]
inv=[]
for b in BONES: M=np.eye(4); M[:3,:3]=R[b].T; M[:3,3]=-R[b].T@P[b]; inv+=[round(float(x),5) for x in M.T.reshape(-1)]
js='/* The player, Sanjay. "indian character Named Sanjay T Pose with Rigged" by Mrxxx, https://sketchfab.com/3d-models/indian-character-named-sanjay-t-pose-with-rigged-f7d4c862e6ab4627bf20f50f151114b7\n   CC BY 4.0, http://creativecommons.org/licenses/by/4.0/ . Changed: skeleton fitted to the movement data, hands relaxed, textures made smaller. */\nconst SANJAY = '+json.dumps(dict(bones=bones,inv=inv,parts=parts),separators=(',',':'))+';\n'
open(sys.argv[1],'w').write(js); print(len(js))
