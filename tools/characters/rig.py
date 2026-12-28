import sys,json,struct,os,io,base64
import numpy as np
exec(open('conv.py').read().split("out={'bones'")[0])
def q2m(q):
    x,y,z,w=np.array(q,float)/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def minrot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
class G:
    def __init__(s,p):
        d=open(p,'rb').read()
        if d[:4]==b'glTF': n=struct.unpack('<I',d[12:16])[0]; s.j=json.loads(d[20:20+n]); s.b=d[20+n+8:]
        else: s.j=json.loads(d); s.b=open(os.path.join(os.path.dirname(p),s.j['buffers'][0]['uri']),'rb').read()
        s.par={c:i for i,n in enumerate(s.j['nodes']) for c in n.get('children',[])}
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]; k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; z=np.dtype(t).itemsize; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',z*k)
        r=np.ndarray((a['count'],k),t,s.b,o,(st,z)).copy(); return r/np.iinfo(t).max if a.get('normalized') else r
    def loc(s,i):
        n=s.j['nodes'][i]
        if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
        M=np.eye(4); M[:3,:3]=q2m(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
    def glob(s,i): return s.glob(s.par[i])@s.loc(i) if i in s.par else s.loc(i)
O,_=load('mixamo/Breathing Idle.fbx',10)
v_,R_=read('mixamo/Breathing Idle.fbx')
for n,pr,ch in {n:c for n,_,c in R_}['Objects']:
    if n=='Model':
        P={q[0].decode():q[4:] for a,_,cc in ch if a=='Properties70' for _,q,_ in cc}; nm=pr[1].split(b'\0')[0].decode().split(':')[-1]; O[nm]['rest']=q2m(qe(P.get('PreRotation',(0,0,0))))
def restR(b): return (restR(O[b]['par']) if O[b]['par'] else np.eye(3))@O[b]['rest']
def restP(b): p=O[b]['par']; return restP(p)+restR(p)@O[b]['t'][0] if p else O[b]['t'][0]*1.
BONES=['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTop_End','LeftShoulder','LeftArm','LeftForeArm','LeftHand','LeftHandMiddle1','RightShoulder','RightArm','RightForeArm','RightHand','RightHandMiddle1','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','LeftToe_End','RightUpLeg','RightLeg','RightFoot','RightToeBase','RightToe_End']
NEXT={'Hips':'Spine','Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','Neck':'Head'}
for s in('Left','Right'): NEXT.update({s+'Shoulder':s+'Arm',s+'Arm':s+'ForeArm',s+'ForeArm':s+'Hand',s+'Hand':s+'HandMiddle1',s+'UpLeg':s+'Leg',s+'Leg':s+'Foot',s+'Foot':s+'ToeBase'})
PAR={b:(O[b]['par'] if O[b]['par'] in BONES else None) for b in BONES}
def bind(P,limbs=True):
    """P: joint world positions of the new body -> bind rotation per bone, using the movement data's axes"""
    R={}
    for b in BONES:
        r=restR(b); n=NEXT.get(b)
        if n and ('Arm' in b or 'Leg' in b or b.endswith('Hand')) : r=minrot(restP(n)-restP(b),P[n]-P[b])@r
        R[b]=r
    return R
if __name__=='__main__':
    for b in BONES: print(b,restP(b).round(1),restR(b)[:,1].round(2))
