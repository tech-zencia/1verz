from lib import *
d=load()
v,uv,f,n,im,p=part(d,5); a=np.asarray(im.convert('RGB')).astype(float); im.convert('RGB').resize((512,512)).save('look0.png')
mx=a.max(-1); mn=a.min(-1); sat=(mx-mn)/(mx+1); lum=a.mean(-1)
white=np.clip((lum-150)/50,0,1)*np.clip((.22-sat)/.1,0,1)        # the tee and the studs stay
dark=np.stack([lum*.20+8,lum*.20+8,lum*.215+10],-1)
out=a*white[...,None]+dark*(1-white[...,None]); Image.fromarray(np.clip(out,0,255).astype('u1')).save('look_me.png')
v,uv,f,n,im,p=part(d,3); h=np.asarray(im).astype(float); h[...,:3]=h[...,:3]*np.array([.62,.55,.5]); Image.fromarray(np.clip(h,0,255).astype('u1')).save('hair_me.png')
