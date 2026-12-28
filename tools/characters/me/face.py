from lib import *
d=load(); v,uv,f,n,im,p=part(d,0); T=1024; tex=np.asarray(im.convert('RGB')).astype(float)
ph=Image.open('5.webp').convert('RGB'); PH=np.asarray(ph).astype(float)
# landmarks: model (x,y) -> photo (px,py): eyes, mouth
M=np.array([[-.0332,1.7192,1],[.034,1.72,1],[0,1.65,1]]); Q=np.array([[442,457],[620,387],[580,582]],float)
A=np.linalg.solve(M,Q).T            # 2x3
print('chin predicted',A@[0,1.602,1],'nose',A@[0,1.69,1])
hf=f[(v[f][:,:,1]>1.5).all(1)]
P2=np.concatenate([uv*T,np.zeros((len(uv),1))],1); fi,bc=raster(P2,hf,T,T); m=fi>=0
pos=(bc[...,None]*v[hf[fi]]).sum(-2); nr=(bc[...,None]*n[hf[fi]]).sum(-2); nr/=np.linalg.norm(nr,axis=-1,keepdims=True)+1e-9
xy=np.einsum('ij,hwj->hwi',A,np.concatenate([pos[...,:2],np.ones(pos.shape[:2]+(1,))],-1))
col=sample(Image.fromarray(PH.astype('u1')),np.stack([xy[...,0]/PH.shape[1],xy[...,1]/PH.shape[0]],-1))
pm=pos.copy(); pm[...,0]=-pm[...,0]; xym=np.einsum('ij,hwj->hwi',A,np.concatenate([pm[...,:2],np.ones(pos.shape[:2]+(1,))],-1))
colm=sample(Image.fromarray(PH.astype('u1')),np.stack([xym[...,0]/PH.shape[1],xym[...,1]/PH.shape[0]],-1))
_s=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
km=(_s(pos[...,1],1.731,1.737)*_s(-pos[...,0],.006,.014))[...,None]; col=col*(1-km)+colm*km   # the brow under the fringe is the other brow, mirrored
sm=lambda x,a,b:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
x,y,z=pos[...,0],pos[...,1],pos[...,2]
top,bot=1.772,1.612; cy=(top+bot)/2; ry=(top-bot)/2; rx=.074
e=np.sqrt((x/rx)**2+((y-cy)/ry)**2)
w=sm(nr[...,2],.3,.62)*(1-sm(e,.82,1.0))*m*(1-sm(y,1.746,1.757))*(1-sm(-x,.044,.058))*(1-sm(x,.058,.07))
lumc=col.mean(-1); w=w*np.where(y>1.7485,sm(lumc,45,85),1)   # hair that hangs over the brow in the photo stays off the forehead
# skin tone: match the model's cheeks to the photo's cheeks, for the whole body texture
ck=m&(np.abs(np.abs(x)-.04)<.012)&(np.abs(y-1.685)<.012)&(nr[...,2]>.5)
a0=tex[ck].mean(0); a1=col[ck].mean(0); g=a1/a0; print('cheek model',a0.round(),'photo',a1.round(),'gain',g.round(2))
lum=tex.mean(-1,keepdims=True); skin=tex*g
out=skin.copy(); out[m]=(skin*(1-w[...,None])+col*w[...,None])[m]
np.save('w.npy',w); Image.fromarray(np.clip(out,0,255).astype('u1')).save('body_me.png'); Image.fromarray((w*255).astype('u1')).save('wmask.png')
