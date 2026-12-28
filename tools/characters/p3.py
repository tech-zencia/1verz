# Step 3: weights and colours for the light meshes, then pack everything into one file for the game
from rig import *
import pickle
from scipy.spatial import cKDTree
A=pickle.load(open('p1.pkl','rb')); D=pickle.load(open('p2.pkl','rb')); b64=lambda x:base64.b64encode(x.tobytes()).decode(); OUT={}; PV={}
for k,d in A.items():
    P=d['P']; R=bind(P); lo=np.array([-1,-.1,-1.]); e=dict(bones=[[b,BONES.index(PAR[b]) if PAR[b] else -1]+[round(float(x),5) for x in (R[PAR[b]].T@(P[b]-P[PAR[b]]) if PAR[b] else P[b])] for b in BONES],inv=[],stride=d.get('stride',1),lod=[])
    for b in BONES: M=np.eye(4); M[:3,:3]=R[b].T; M[:3,3]=-R[b].T@P[b]; e['inv']+=[round(float(x),5) for x in M.T.reshape(-1)]
    for lod in range(2):
        V,N,U,C,W,F=[],[],[],[],[],[]; o=0
        for p,q in zip(d['parts'],D[k][lod]):
            i=cKDTree(p['v']).query(q['v'],k=3)[1]; w=p['w'][i].mean(1); c=p['c'][i].mean(1); uv=q['uv'].copy()
            if p.get('shell'): v=q['v']; a=np.arctan2(v[:,0],v[:,2]+.02); uv=np.c_[(387+186*(a/6.2832+.5))/768,(387+122*np.clip((1.76-v[:,1])/.4,0,1))/512]
            V.append(q['v']); N.append(q['n']); U.append(uv); C.append(np.c_[np.clip(c,0,1)*255,np.full(len(c),p['mask'])]); W.append(w); F.append(q['f']+o); o+=len(c)
        V,N,U,C,W,F=map(np.concatenate,(V,N,U,C,W,F)); j=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,j,1); w/=w.sum(1,keepdims=True); wi=(w*255).round().astype(int); wi[:,0]+=255-wi.sum(1); assert len(V)<65536 and np.isfinite(V).all() and np.isfinite(W).all()
        e['lod'].append(dict(p=b64(((V-lo)*65535/2).round().astype('<u2')),nr=b64((N*127).round().astype('i1')),uv=b64((np.clip(U,0,1)*65535).round().astype('<u2')),c=b64(C.round().astype('u1')),j=b64(j.astype('u1')),w=b64(wi.astype('u1')),f=b64(F.astype('<u2'))))
        if lod==0: PV[k]=dict(V=V,F=F,U=U,C=C)
    im=__import__('PIL.Image',fromlist=['x']).open(f'at_{k}.png').convert('RGB'); im.save(f'at_{k}.jpg',quality=82); e['map']='data:image/jpeg;base64,'+base64.b64encode(open(f'at_{k}.jpg','rb').read()).decode(); OUT[k]=e
S='https://sketchfab.com/3d-models/'
head='/* More people for the street crowd, all from models under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/\n   polo:   "Indian Teenager" by Nodeaxis Interactive, '+S+'indian-teenager-b2804b40f671431ca7b5cc53b239175e\n   big:    "Indian Overweight Man Striped Shirt" by Nodeaxis Interactive, '+S+'indian-overweight-man-striped-shirt-0a6adb6858464e3eb4ffcd2a99d7ba91\n   formal: "Indian male metaverse avatar in formal Dress" by Aashutosh Dabhade, '+S+'indian-male-metaverse-avatar-in-formal-dress-6601baa7ba42442799df5b848400ec69\n   jeans, kurti: "Modern Indian Woman" by Nodeaxis Interactive, '+S+'modern-indian-woman-830d8ed3236a4221862290b81807f408\n   saree:  "Woman" by dk8026854, '+S+'woman-5ac7e1f0153646539e49c2cb49e08fa1 , with the head of "Modern Indian Woman"\n   Changed: far fewer triangles, new skeleton, clothes coloured per person; the kurti, dupatta and tied hair were made for this game.\n   Made by tools/characters/p0.py to p3.py. */\n'
open(sys.argv[1],'w').write(head+'const PEOPLE = '+json.dumps(OUT,separators=(',',':'))+';\n'); pickle.dump(PV,open('pv.pkl','wb')); print(os.path.getsize(sys.argv[1]),{k:os.path.getsize(f'at_{k}.jpg') for k in OUT})
