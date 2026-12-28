import sys,struct,zlib,glob,os,re
# minimal binary FBX reader: bones, curves and duration
def read(p):
    b=open(p,'rb').read(); assert b[:18]==b'Kaydara FBX Binary',p; v=struct.unpack('<I',b[23:27])[0]; big=v>=7500
    def node(o):
        if big: e,n,l=struct.unpack('<QQQ',b[o:o+24]); o+=24
        else: e,n,l=struct.unpack('<III',b[o:o+12]); o+=12
        k=b[o]; name=b[o+1:o+1+k].decode('latin1'); o+=1+k
        if e==0: return None,o
        pr=[]; q=o
        for _ in range(n):
            t=chr(b[q]); q+=1
            if t in 'YCIFDL': s,f={'Y':(2,'<h'),'C':(1,'<?'),'I':(4,'<i'),'F':(4,'<f'),'D':(8,'<d'),'L':(8,'<q')}[t]; pr.append(struct.unpack(f,b[q:q+s])[0]); q+=s
            elif t in 'SR': s=struct.unpack('<I',b[q:q+4])[0]; pr.append(b[q+4:q+4+s]); q+=4+s
            else:
                c,en,cl=struct.unpack('<III',b[q:q+12]); d=b[q+12:q+12+cl]; q+=12+cl; d=zlib.decompress(d) if en else d; f={'f':'f','d':'d','l':'q','i':'i','b':'b'}[t]; pr.append(struct.unpack('<%d%s'%(c,f),d))
        o+=l; ch=[]
        while o<e:
            c,o=node(o)
            if c is None: break
            ch.append(c)
        return (name,pr,ch),e
    o=27; R=[]
    while True:
        c,o=node(o)
        if c is None: return v,R
        R.append(c)

import numpy as np, json, base64
KEEP=['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTop_End','LeftShoulder','LeftArm','LeftForeArm','LeftHand','LeftHandMiddle1','RightShoulder','RightArm','RightForeArm','RightHand','RightHandMiddle1','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','LeftToe_End','RightUpLeg','RightLeg','RightFoot','RightToeBase','RightToe_End']
def qe(e):
    x,y,z=np.radians(e)/2; q=lambda a,i:np.array([np.sin(a) if i==0 else 0,np.sin(a) if i==1 else 0,np.sin(a) if i==2 else 0,np.cos(a)]); return qm(qm(q(z,2),q(y,1)),q(x,0))
def qm(a,b):
    ax,ay,az,aw=a;bx,by,bz,bw=b; return np.array([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz])
def rot(q,v): u=q[:3]; return v+2*np.cross(u,np.cross(u,v)+q[3]*v)
def load(p,fps):
    v,R=read(p); D={n:c for n,_,c in R}; M={};C={};N={}
    for n,pr,ch in D['Objects']:
        if n=='Model':
            P={}
            for a,_,cc in ch:
                if a=='Properties70':
                    for _,q,_ in cc: P[q[0].decode()]=q[4:]
            M[pr[0]]=dict(name=pr[1].split(b'\0')[0].decode().split(':')[-1],P=P,par=None,cv={})
        elif n=='AnimationCurve': k={a:q[0] for a,q,_ in ch if a in('KeyTime','KeyValueFloat')}; C[pr[0]]=(np.array(k['KeyTime'])/46186158000,np.array(k['KeyValueFloat']))
        elif n=='AnimationCurveNode': N[pr[0]]={}
    own={}
    for _,c,_ in D['Connections']:
        k,a,b=c[0],c[1],c[2]
        if a in M and b in M: M[a]['par']=b
        if a in C and b in N: N[b][c[3].decode()[-1]]=a
        if a in N and b in M: own[a]=(b,c[3].decode())
    for a,(b,w) in own.items(): M[b]['cv'][w]=N[a]
    T=max(t[-1] for t,_ in C.values()); n=round(T*fps)+1; ts=np.arange(n)/fps; O={}
    for m in M.values():
        g=lambda k,d:np.array(m['P'].get(k,d),float)
        def an(k,d):
            b=np.tile(g(k,d),(n,1))
            for i,a in enumerate('XYZ'):
                c=m['cv'].get(k,{}).get(a)
                if c: b[:,i]=np.interp(ts,*C[c])
            return b
        pre=qe(g('PreRotation',(0,0,0))); e=an('Lcl Rotation',(0,0,0)); O[m['name']]=dict(q=np.array([qm(pre,qe(x)) for x in e]),t=an('Lcl Translation',(0,0,0)),par=M[m['par']]['name'] if m['par'] else None,s=g('Lcl Scaling',(1,1,1)))
    return O,n
def world(O,b,i):
    q=np.array([0,0,0,1.]);p=np.zeros(3);c=b;ch=[]
    while c: ch.append(c); c=O[c]['par']
    for c in ch[::-1]: p=p+rot(q,O[c]['t'][i]); q=qm(q,O[c]['q'][i])
    return p,q
out={'bones':[],'clips':{}}; d,dst=sys.argv[1:3]
for k,f,fps in [('idle','Breathing Idle',10),('walk','Walking',30),('run','Running',30),('jump','Jump',30)]:
    O,n=load(f'{d}/{f}.fbx',fps); B=[b for b in KEEP if b in O]
    if not out['bones']: out['bones']=[[b,B.index(O[b]['par']) if O[b]['par'] in B else -1]+[round(float(x),2) for x in O[b]['t'][0]] for b in B]; print('scale',O['Hips']['s'],'root parent',O['Hips']['par'],len(B)); base=None
    ft=np.array([[world(O,b,i)[0] for b in('LeftToeBase','RightToeBase','LeftFoot','RightFoot')] for i in range(n)]); low=ft[:,:2,1].min(1); hip=O['Hips']['t'].copy(); c={'fps':fps,'n':n}
    if base is None: base=low.min()
    if k in('walk','run'):
        w=np.argmin(ft[:,:2,1],1); vz=np.diff(ft[:,:2,2],axis=0)*fps/100; g=[-vz[i,w[i]] for i in range(n-1) if ft[i,w[i],1]<base+3]; c['speed']=round(float(np.median(g)),2); hip[:,2]-=hip[:,2].mean(); hip[:,0]-=hip[:,0].mean()
    if k=='jump': up=np.where(low>base+6)[0]; c['air']=[int(up[0]),int(up[-1])]; hip[:,1]-=np.maximum(0,low-base); hip[:,2]-=hip[:,2]
    if k=='idle': hip[:,0]-=hip[:,0].mean(); hip[:,2]-=hip[:,2].mean()
    q=np.stack([O[b]['q'] for b in B],1); c['q']=base64.b64encode((q*32767).round().astype('<i2').tobytes()).decode(); c['h']=[round(float(x),1) for x in hip.reshape(-1)]; out['clips'][k]=c
    top=world(O,'HeadTop_End',0)[0]; print(k,n,{a:c[a] for a in c if a in('speed','air')},'toe low',low.min().round(1),'head',top.round(1),'hips',O['Hips']['t'][0].round(1),'lhand',world(O,'LeftHand',0)[0].round(1))
js='/* Movement data for the player, sampled from Mixamo (Breathing Idle, Walking, Running, Jump) by a converter script. */\nconst ANIM = '+json.dumps(out,separators=(',',':'))+';\n'
open(dst,'w').write(js); print(len(js))
