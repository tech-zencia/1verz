from rig import *
# getting in and out of a car, mirrored for a driver on the right. Hips are stored relative to the seat (height stays absolute); the car points along +z
M=np.diag([-1.,1,1]); sw=lambda b:b.replace('Left','@').replace('Right','Left').replace('@','Right')
def m2q(R):
    t=np.trace(R)
    if t>0: s=np.sqrt(t+1)*2; q=[(R[2,1]-R[1,2])/s,(R[0,2]-R[2,0])/s,(R[1,0]-R[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(R))); j=(i+1)%3; k=(i+2)%3; s=np.sqrt(max(0,1+R[i,i]-R[j,j]-R[k,k]))*2; q=[0,0,0,0]; q[i]=s/4; q[j]=(R[j,i]+R[i,j])/s; q[k]=(R[k,i]+R[i,k])/s; q[3]=(R[k,j]-R[j,k])/s
    return np.array(q)/np.linalg.norm(q)
RR={b:restR(b) for b in BONES}; out={}
for k,f,a,b,yaw,seat in [('enter','Entering Car',8,130,-90,130),('exit','Exiting Car',10,104,0,10),('drive','Driving',0,2,0,0)]:
    D,n=load(f'mixamo/{f}.fbx',30); c,s=np.cos(np.radians(yaw)),np.sin(np.radians(yaw)); Y=np.array([[c,0,s],[0,1,0],[-s,0,c]]); p0=Y@world(D,'Hips',seat)[0]; Q=[];H=[]; fr=range(a,b+1,2); prev={}
    for i in fr:
        W={}
        for x in BONES: Rw=Y@q2m(world(D,x,i)[1]); d=Rw@RR[x].T; W[x]=(M@d@M if k!='drive' else d)@RR[sw(x) if k!='drive' else x] if k!='drive' else Rw
        if k!='drive': W={sw(x):W[x] for x in BONES}
        for x in BONES:
            q=m2q((W[PAR[x]].T if PAR[x] else np.eye(3))@W[x]); q=-q if x in prev and prev[x]@q<0 else q; prev[x]=q; Q.append(q)
        h=Y@world(D,'Hips',i)[0]; h=np.array([h[0]-p0[0],h[1],h[2]-p0[2]]); h=M@h if k!='drive' else h; H+=[round(float(x),1) for x in h]
    m=len(fr); out[k]=dict(fps=15,n=m,q=base64.b64encode((np.array(Q)*32767).round().astype('<i2').tobytes()).decode(),h=H); print(k,m,H[:3],H[len(H)//2//3*3:][:3],H[-3:])
open(sys.argv[1],'w').write('/* Getting into and out of a car, and sitting at the wheel. Sampled from Mixamo (Entering Car, Exiting Car, Driving) by tools/characters/mk_ride.py,\n   mirrored for right-hand drive. Hips are relative to the seat. */\nObject.assign(ANIM.clips, '+json.dumps(out,separators=(',',':'))+');\n'); print(os.path.getsize(sys.argv[1]))
