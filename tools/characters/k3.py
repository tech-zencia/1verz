from rig import *
from PIL import Image
a=np.load('k1.npz'); d=np.load('k2.npz'); G0=G('kurta/scene.gltf'); sk=G0.j['skins'][0]; ib=G0.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); Pj=np.linalg.inv(ib)[:,:3,3]; nm=[G0.j['nodes'][i]['name'] for i in sk['joints']]
J=lambda s:Pj[[i for i,n in enumerate(nm) if n.startswith('DEF-'+s+'_')][0]]
P={'Hips':np.array([0,1.055,0.]),'Spine':J('spine01'),'Spine1':J('spine02')+[0,.03,0],'Spine2':J('spine03'),'Neck':J('neck'),'Head':J('head')-[0,0,.03]}
P['HeadTop_End']=P['Head']+[0,.18,0]
for s,l in(('Left','L'),('Right','R')):
    for b,k in(('Shoulder','clavicle'),('Arm','upperarm'),('ForeArm','lowerarm'),('Hand','hand'),('HandMiddle1','middle01'),('UpLeg','thigh'),('Leg','calf'),('Foot','foot'),('ToeBase','toes')): P[s+b]=J(k+'_'+l)
    P[s+'Toe_End']=P[s+'ToeBase']+[0,0,.09]
R=bind(P); S=[]; f0=0; col=dict(kurta=[1,1,1],border=[.82,.8,.76],pant=[.86,.84,.79],hair=[1,1,1],skin=[1,1,1]); mask=dict(kurta=1,border=1,pant=0,hair=2,eye=0,skin=0); V=[];Nn=[];UV=[];C=[];MK=[];W=[];F=[]
for k in('kurta','border','pant','hair','eye','skin'):
    v,n,uv,f=d[k+'_v'],d[k+'_n'],d[k+'_uv'].copy(),d[k+'_f']; ov,ow=a[k+'_v'],a[k+'_w']; ok=np.isfinite(ow).all(1); print(k,'unweighted',(~ok).sum()); ov,ow=ov[ok],ow[ok]
    w=ow[np.array([((ov-x)**2).sum(1).argmin() for x in v])]
    if k in('kurta','border','pant'):
        _,gi=np.unique(v.round(5),axis=0,return_inverse=True); gi=gi.ravel(); m=gi.max()+1; A=np.eye(m)*2
        for t in f: 
            for x in range(3): A[gi[t[x]],gi[t[(x+1)%3]]]=A[gi[t[(x+1)%3]],gi[t[x]]]=1
        A/=A.sum(1,keepdims=True); g=np.zeros((m,w.shape[1])); g[gi]=w
        for _ in range(2): g=A@g
        w=g[gi]
    if k=='pant': v=v-n*(np.clip((v[:,1]-.44)/.1,0,1)*.03)[:,None]
    if k=='kurta': v=v+n*(np.clip((1.2-v[:,1])/.2,0,1)*.006)[:,None]
    c=np.tile(col.get(k,[1,1,1]),(len(v),1)).astype(float)
    if k=='eye': fr=v[:,2]>v[:,2].max()-.004; c[:]=.8; c[fr]=[.05,.03,.02]
    if k=='skin': uv[:,1]=np.clip(uv[:,1],0,1)*.93; uv[:,0]=np.clip(uv[:,0],0,1); sh=v[:,1]<.088; c[sh]=[.13,.075,.045]; uv[sh]=[.5,.985]
    else: uv[:]=[.5,.985]
    V.append(v);Nn.append(n);UV.append(uv);C.append(c);MK.append(np.full(len(v),mask[k]));W.append(w);F.append(f+f0);f0+=len(v)
V,Nn,UV,C,MK,W,F=map(np.concatenate,(V,Nn,UV,C,MK,W,F)); o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); wi=(w*255).round().astype(int); wi[:,0]+=255-wi.sum(1)
r_=.62;M=[(r_+(1-r_)*.33),(1-r_)*.45,(1-r_)*.22,0,(1-r_)*.33,r_+(1-r_)*.45,(1-r_)*.22,0,(1-r_)*.33,(1-r_)*.45,r_+(1-r_)*.22,0]; im=Image.new('RGB',(512,512),'white'); im.paste(Image.open('kurta/textures/MBlab_human_skin1525186799.6231456_baseColor.png').convert('RGB').resize((512,476),Image.LANCZOS).convert('RGB',M),(0,0)); im.save('kskin.jpg',quality=86); b64=lambda x:base64.b64encode(x.tobytes()).decode()
bones=[[b,BONES.index(PAR[b]) if PAR[b] else -1]+[round(float(x),5) for x in (R[PAR[b]].T@(P[b]-P[PAR[b]]) if PAR[b] else P[b])] for b in BONES]; inv=[]
for b in BONES: M=np.eye(4); M[:3,:3]=R[b].T; M[:3,3]=-R[b].T@P[b]; inv+=[round(float(x),5) for x in M.T.reshape(-1)]
lo=np.array([-1,-.1,-1.]); e=dict(bones=bones,inv=inv,p=b64(((V-lo)*65535/2).round().astype('<u2')),nr=b64((Nn*127).round().astype('i1')),uv=b64((UV*65535).round().astype('<u2')),c=b64((np.c_[C*255,MK]).round().astype('u1')),j=b64(o.astype('u1')),w=b64(wi.astype('u1')),f=b64(F.astype('<u2')),map='data:image/jpeg;base64,'+base64.b64encode(open('kskin.jpg','rb').read()).decode())
open(sys.argv[1],'w').write('/* The man in a kurta for the street crowd. "Indian Male Character" by Kalakar, https://sketchfab.com/3d-models/indian-male-character-a311adcb82a3457db16a548a8d261114\n   CC BY 4.0, http://creativecommons.org/licenses/by/4.0/ . Changed: cut from 78,000 to about 3,200 triangles, new skeleton, colours varied. */\nconst KURTA = '+json.dumps(e,separators=(',',':'))+';\n'); print(len(V),len(F),os.path.getsize(sys.argv[1]))
