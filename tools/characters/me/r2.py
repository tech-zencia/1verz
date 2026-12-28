from lib import *
import sys
d=load(); OV={0:'body_me.png',5:'look_me.png',3:'hair_me.png',4:'hair_me.png'}; SKIP={1,2}
def render(S,cx,ytop,span,view,ymin):
    o=np.zeros((S,S,3))+np.array([70,90,110.]); zb=np.full((S,S),-1e9); sc=S/span
    for k in range(len(d['parts'])):
        if k in SKIP: continue
        v,uv,f,n,im,p=part(d,k)
        if k in OV: im=Image.open(OV[k]).convert('RGBA')
        if im is None: continue
        ff=f[(v[f][:,:,1]>ymin).all(1)]
        if not len(ff): continue
        X=v[:,0] if view==0 else -v[:,2] if view==1 else v[:,0]*.7-v[:,2]*.7; Z=v[:,2] if view==0 else v[:,0] if view==1 else v[:,2]*.7+v[:,0]*.7
        P2=np.stack([(X-cx)*sc+S/2,(ytop-v[:,1])*sc,Z],1); fi,bc=raster(P2,ff,S,S); m=fi>=0; z=(bc*P2[ff[fi]][...,2]).sum(-1); UV=(bc[...,None]*uv[ff[fi]]).sum(-2); c=sample(im,UV); m&=z>zb
        if p['mode']!='OPAQUE': m&=c[...,3]>100
        nn=(bc[...,None]*n[ff[fi]]).sum(-2); L=np.array([.3,.4,.85]) if view==0 else np.array([-.6,.4,.6]); sh=np.clip(.55+.5*np.abs(nn@(L/np.linalg.norm(L))),0,1.05)
        zb[m]=z[m]; o[m]=(c[...,:3]*sh[...,None])[m]
    return np.clip(o,0,255).astype('u1')
A=render(700,0,1.80,.30,0,1.5); B_=render(700,0,1.80,.30,2,1.5); C=render(700,0,1.80,.30,1,1.5)
Image.fromarray(np.concatenate([A,B_,C],1)).save('me_head.png')
F=render(700,0,1.92,2.0,0,-1); Image.fromarray(F).save('me_full.png')
