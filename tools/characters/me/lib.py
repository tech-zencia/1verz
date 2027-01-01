import json,base64,io,os,numpy as np
from PIL import Image
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','js','sanjay.js')
def load():
    s=open(SRC,encoding='utf8').read(); i=s.index('const SANJAY = ')+len('const SANJAY = '); return json.loads(s[i:s.rindex('}')+1])
B=lambda t,dt:np.frombuffer(base64.b64decode(t),dtype=dt)
def part(d,k):
    p=d['parts'][k]; v=B(p['p'],'<u2').reshape(-1,3).astype(float)*2/65535+np.array([-1,-.1,-1.]); uv=B(p['uv'],'<u2').reshape(-1,2).astype(float)/65535; f=B(p['f'],'<u2').reshape(-1,3).astype(int); n=B(p['nr'],'i1').reshape(-1,3)/127
    m=p.get('map'); 
    while isinstance(m,int): m=d['parts'][m].get('map')
    im=Image.open(io.BytesIO(base64.b64decode(m.split(',')[1]))).convert('RGBA') if m else None
    return v,uv,f,n,im,p
def raster(P2,f,W,H):
    """P2: per-vertex pixel coords (x,y) and depth z (bigger = nearer). returns per-pixel face index and barycentrics"""
    fi=-np.ones((H,W),int); zb=np.full((H,W),-1e9); bc=np.zeros((H,W,3))
    for t,(a,b,c) in enumerate(f):
        A,Bq,C=P2[a],P2[b],P2[c]; x0=int(max(0,np.floor(min(A[0],Bq[0],C[0])))); x1=int(min(W-1,np.ceil(max(A[0],Bq[0],C[0])))); y0=int(max(0,np.floor(min(A[1],Bq[1],C[1])))); y1=int(min(H-1,np.ceil(max(A[1],Bq[1],C[1]))))
        if x1<x0 or y1<y0: continue
        den=(Bq[1]-C[1])*(A[0]-C[0])+(C[0]-Bq[0])*(A[1]-C[1])
        if abs(den)<1e-12: continue
        xs,ys=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        l1=((Bq[1]-C[1])*(xs-C[0])+(C[0]-Bq[0])*(ys-C[1]))/den; l2=((C[1]-A[1])*(xs-C[0])+(A[0]-C[0])*(ys-C[1]))/den; l3=1-l1-l2
        m=(l1>=-1e-4)&(l2>=-1e-4)&(l3>=-1e-4); z=l1*A[2]+l2*Bq[2]+l3*C[2]; sub=zb[y0:y1+1,x0:x1+1]; m&=z>sub
        sub[m]=z[m]; fi[y0:y1+1,x0:x1+1][m]=t; bc[y0:y1+1,x0:x1+1][m]=np.stack([l1,l2,l3],-1)[m]
    return fi,bc
def sample(im,uv):
    a=np.asarray(im).astype(float); h,w=a.shape[:2]; x=np.clip(uv[...,0]*w-.5,0,w-1.001); y=np.clip(uv[...,1]*h-.5,0,h-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
    return a[y0,x0]*(1-fx)*(1-fy)+a[y0,x0+1]*fx*(1-fy)+a[y0+1,x0]*(1-fx)*fy+a[y0+1,x0+1]*fx*fy
