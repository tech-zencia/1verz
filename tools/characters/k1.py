from rig import *
g=G('kurta/scene.gltf'); N=g.j['nodes']; sk=g.j['skins'][0]; J=sk['joints']; ib=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); nm=[N[i]['name'] for i in J]
def mp(n):
    if n=='Hairs': return 'Head'
    s='Left' if '_L_' in n else 'Right'; n=n[4:]
    for k,v in [('head','Head'),('neck','Neck'),('nk_muscle_02','S:Shoulder'),('nk_','Neck'),('clavicle','S:Shoulder'),('shld','S:Shoulder'),('tcs','S:Shoulder'),('upperarm','S:Arm'),('bcs','S:Arm'),('lowerarm','S:ForeArm'),('lwrm','S:ForeArm'),('hand','S:Hand'),('index','S:Hand'),('middle','S:Hand'),('ring','S:Hand'),('pinky','S:Hand'),('thumb','S:Hand'),('thigh','S:UpLeg'),('lgs','S:UpLeg'),('calf','S:Leg'),('lwrl','S:Leg'),('foot','S:Foot'),('toes','S:ToeBase'),('spine01','Spine'),('spine02','Spine1'),('spine03','Spine2'),('pct','Spine2'),('breast','Spine2'),('abd','Spine'),('spn','Spine'),('bk_','Spine'),('glt','Hips'),('pelvis','Hips')]:
        if n.startswith(k): return v.replace('S:',s)
B=[BONES.index(mp(n)) if n.startswith('DEF-') else 0 for n in nm]
keep={0:'kurta',1:'border',2:'pant',3:'hair',8:'eye',10:'skin'}; out={}
for i,n in enumerate(N):
    if n.get('mesh') in keep:
        k=keep[n['mesh']]; q=g.j['meshes'][n['mesh']]['primitives'][0]; a=q['attributes']; v=g.acc(a['POSITION']).astype(float); uv=g.acc(a['TEXCOORD_0']); f=g.acc(q['indices']).reshape(-1,3).astype(int); D=np.zeros((len(v),len(BONES)))
        if 'skin' in n:
            w=g.acc(a['WEIGHTS_0']); j=g.acc(a['JOINTS_0']).astype(int)
            for c in range(w.shape[1]): np.add.at(D,(np.arange(len(v)),np.array(B)[j[:,c]]),w[:,c])
            D/=D.sum(1,keepdims=True)
        else:
            h=[x for x,y in enumerate(nm) if y=='DEF-head_370'][0]; M=np.linalg.inv(g.glob(J[h])@ib[h])@g.glob(i); print('hair before',v.min(0),v.max(0)); v=v@M[:3,:3].T+M[:3,3]; D[:,BONES.index('Head')]=1
        if k=='skin':
            ok=((v[:,1]>1.5)&((abs(v[:,0])<.07)|(v[:,1]>1.58)))|(abs(v[:,0])>.585)|(v[:,1]<.17); f=f[ok[f].all(1)]
        print(k,len(f),v.min(0).round(2),v.max(0).round(2),'uv',uv.min(0).round(2),uv.max(0).round(2)); out.update({k+'_v':v,k+'_f':f,k+'_uv':uv,k+'_w':D})
np.savez('k1.npz',**out)
