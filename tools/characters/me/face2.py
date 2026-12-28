from lib import *
d=load(); v,uv,f,n,im,p=part(d,0); T=1024; tex=np.asarray(im.convert('RGB')).astype(float)
PH=np.asarray(Image.open('front.jpg').convert('RGB')).astype(float)
L=[(-.034,1.72,438,650),(.034,1.72,668,650),(0,1.684,548,770),(0,1.652,548,880),(-.022,1.652,468,882),(.022,1.652,640,882),(0,1.604,548,990),
   (-.034,1.746,425,590),(.034,1.746,680,592),(-.066,1.72,335,650),(.066,1.72,775,650),(-.060,1.652,365,880),(.060,1.652,750,880),(0,1.775,548,470),(-.05,1.77,400,460),(.05,1.77,700,470)]
L=np.array(L,float); src=L[:,:2]*1000; dst=L[:,2:]
def U(r): return np.where(r>0,r*r*np.log(r+1e-12),0)
K=U(np.linalg.norm(src[:,None]-src[None],axis=-1)); N=len(src); Pm=np.concatenate([np.ones((N,1)),src],1)
Aa=np.zeros((N+3,N+3)); Aa[:N,:N]=K+np.eye(N)*30; Aa[:N,N:]=Pm; Aa[N:,:N]=Pm.T; W=np.linalg.solve(Aa,np.concatenate([dst,np.zeros((3,2))]))
def warp(q): return U(np.linalg.norm(q[:,None]-src[None],axis=-1))@W[:N]+np.concatenate([np.ones((len(q),1)),q],1)@W[N:]
hf=f[(v[f][:,:,1]>1.5).all(1)]
P2=np.concatenate([uv*T,np.zeros((len(uv),1))],1); fi,bc=raster(P2,hf,T,T); m=fi>=0
pos=(bc[...,None]*v[hf[fi]]).sum(-2); nr=(bc[...,None]*n[hf[fi]]).sum(-2); nr/=np.linalg.norm(nr,axis=-1,keepdims=True)+1e-9
xy=np.zeros(pos.shape[:2]+(2,)); xy[m]=warp(pos[m][:,:2]*1000)
col=sample(Image.fromarray(PH.astype('u1')),np.stack([xy[...,0]/PH.shape[1],xy[...,1]/PH.shape[0]],-1))
sm=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
x,y,z=pos[...,0],pos[...,1],pos[...,2]
top,bot=1.786,1.603; cy=(top+bot)/2; ry=(top-bot)/2; rx=.07
e=np.sqrt((x/rx)**2+((y-cy)/ry)**2)
blue=col[...,2]>col[...,0]*.98            # the sweater under the chin
lum=col.mean(-1); w=sm(nr[...,2],.3,.62)*(1-sm(e,.72,1.0))*m*np.where(blue&(y<1.63),0,1)*np.where(y>1.752,sm(lum,70,105),1)*(1-sm(y,1.768,1.78))
ck=m&(np.abs(np.abs(x)-.04)<.012)&(np.abs(y-1.685)<.012)&(nr[...,2]>.5)
a0=tex[ck].mean(0); a1=col[ck].mean(0); g=a1/a0; print('cheek model',a0.round(),'photo',a1.round(),'gain',g.round(2))
skin=tex*g; out=skin.copy(); out[m]=(skin*(1-w[...,None])+col*w[...,None])[m]
Image.fromarray(np.clip(out,0,255).astype('u1')).save('body_me.png')
