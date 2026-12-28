# Step 1: read each downloaded person, turn their bone weights into ours, make the clothes and hair I add, lay out one picture per person
from rig import *
from PIL import Image,ImageDraw,ImageFilter
Q=lambda p:Image.open(p).convert('RGB')
AW,AH=768,512; CELL=dict(head=(0,0,384,384),top=(384,0,384,384),bot=(0,384,384,128),hair=(384,384,192,128),white=(600,400,150,100))
WUV=[675/AW,450/AH]
def mapb(n):
    n=re.sub(r'_\d+$','',n); s='Left' if n.startswith('Left') else 'Right' if n.startswith('Right') else ''
    if n in BONES and not n.endswith('_End'): return n
    if re.match(r'(Left|Right)Hand',n): return s+'Hand'
    if 'ForeArm' in n: return s+'ForeArm'
    if n.startswith('Neck'): return 'Neck'
    if 'Eye' in n or n.startswith('Head'): return 'Head'
    if n.startswith('LeftToe') or n.startswith('RightToe'): return s+'ToeBase'
    return 'Hips'
def load_(k):
    g=G(f'ppl/{k}/scene.gltf'); sk=g.j['skins'][0]; nm=[g.j['nodes'][i]['name'] for i in sk['joints']]; ib=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); X=np.linalg.inv(ib)[:,:3,3]; B=np.array([BONES.index(mapb(n)) for n in nm]); P={}
    for n,x in zip(nm,X):
        n=re.sub(r'_\d+$','',n)
        if n in BONES and n not in P and not n.endswith('_End'): P[n]=x.copy()
    P['HeadTop_End']=P['Head']+[0,.18,0]; P['Hips'][0]=0
    for s in('Left','Right'): P[s+'Toe_End']=P[s+'ToeBase']+[0,0,.09]
    M={}
    for i,nd in enumerate(g.j['nodes']):
        if 'mesh' in nd:
            q=g.j['meshes'][nd['mesh']]['primitives'][0]; a=q['attributes']; mt=g.j['materials'][q['material']]; v=g.acc(a['POSITION']).astype(float); w=g.acc(a['WEIGHTS_0']); j=g.acc(a['JOINTS_0']).astype(int); D=np.zeros((len(v),len(BONES)))
            for c in range(4): np.add.at(D,(np.arange(len(v)),B[j[:,c]]),w[:,c])
            D/=np.maximum(D.sum(1,keepdims=True),1e-9); t=mt['pbrMetallicRoughness'].get('baseColorTexture'); n=mt['name']; e=dict(v=v,uv=g.acc(a['TEXCOORD_0']).astype(float),f=g.acc(q['indices']).reshape(-1,3).astype(int),w=D,im=Q(f"ppl/{k}/"+g.j['images'][g.j['textures'][t['index']]['source']]['uri']) if t else None)
            if n in M: o=M[n]; e['f']+=len(o['v']); e={x:(np.r_[o[x],e[x]] if x!='im' else o[x]) for x in e}
            M[n]=e
    return M,P
def tex(im,uv):                                        # colour of the picture at each point, softened
    a=np.asarray(im.resize((256,256),Image.LANCZOS).filter(ImageFilter.BoxBlur(1)),float)/255; u=np.clip(uv,0,.999); return a[(u[:,1]*256).astype(int),(u[:,0]*256).astype(int)]
def cell(uv,c,pad=3): x,y,w,h=CELL[c]; u=np.clip(uv,0,1); return np.c_[(x+pad+u[:,0]*(w-2*pad))/AW,(y+pad+u[:,1]*(h-2*pad))/AH]
def paste(A,im,c,pad=3): x,y,w,h=CELL[c]; b=im.resize((w-2*pad,h-2*pad),Image.LANCZOS); A.paste(im.resize((w,h)),(x,y)); A.paste(b,(x+pad,y+pad))
def grey(im,mean=.62,con=1.,lo=0,hi=.97): a=np.asarray(im.convert('L'),float)/255; m=np.median(a); a=np.clip(mean+(a-m)*con*mean/m,lo,hi)*255; return Image.fromarray(a.astype('u1')).convert('RGB')
def part(v,f,w,uv=None,c=(1,1,1),mask=0,tris=0): return dict(v=np.asarray(v,float),f=np.asarray(f,int),w=w,uv=np.tile(WUV,(len(v),1)) if uv is None else uv,c=np.tile(c,(len(v),1)).astype(float) if np.ndim(c)==1 else c,mask=mask,tris=tris)
def near(v,V,W,k=4):
    from scipy.spatial import cKDTree
    d,i=cKDTree(V).query(v,k=k); d=d.reshape(len(v),-1); i=i.reshape(len(v),-1); h=1/(d+1e-4); h/=h.sum(1,keepdims=True); return (W[i]*h[...,None]).sum(1)
def skirtw(v,top,hip,bot,knee,Wn,share=(.8,.12),soft=.05):   # cloth below the waist: hips above, each side follows its own leg
    o=Wn.copy(); W=np.zeros_like(Wn); s=np.clip((v[:,0]/soft+1)/2,0,1); s=s*s*(3-2*s); t=np.clip((hip-v[:,1])/(hip-bot),0,1); h=share[0]*(1-t)**1.5+share[1]; k=np.clip((knee+.12-v[:,1])/.24,0,1)*.9
    for n,a in(('Left',s),('Right',1-s)): W[:,BONES.index(n+'UpLeg')]=a*(1-h)*(1-k); W[:,BONES.index(n+'Leg')]=a*(1-h)*k
    W[:,BONES.index('Hips')]=h; b=np.clip((top-v[:,1])/(top-hip),0,1)[:,None]; return o*(1-b)+W*b
def grid(n,m,close=False): return [t for i in range(n-1) for j in range(m if close else m-1) for t in((i*m+j,(i+1)*m+j,i*m+(j+1)%m),(i*m+(j+1)%m,(i+1)*m+j,(i+1)*m+(j+1)%m))]
class Hit:                                             # shoot a ray at the dressed body, farthest hit
    def __init__(s,V,F): s.a=V[F[:,0]]; s.b=V[F[:,1]]-s.a; s.c=V[F[:,2]]-s.a
    def __call__(s,o,d,df):
        o=np.array(o,float); d=np.array(d,float); p=np.cross(d,s.c); e=(s.b*p).sum(1); e[abs(e)<1e-12]=1e-12; t=o-s.a; u=(t*p).sum(1)/e; q=np.cross(t,s.b); v=(q@d)/e; r=(s.c*q).sum(1)/e; r=r[(u>=0)&(v>=0)&(u+v<=1)&(r>0)]; return r.max() if len(r) else df
def lady_head(M,tone):                                 # face picture: browner skin, quiet lips, dark parted hair
    a=np.asarray(M['AvatarHead']['im'],float)/255; H=a.max(2); hair=(a[...,0]<.62)&(a[...,0]-a[...,2]<.42); y,x=np.mgrid[0:1024,0:1024]/1024.; hz=(y>.42)&((abs(x-.5)>.2)|(y>.86)); hair=Image.fromarray(((hair&hz)*255).astype('u1')).filter(ImageFilter.GaussianBlur(9)); global WIDE; WIDE=np.asarray(Image.fromarray(np.pad(np.asarray(hair),((0,200),(200,200)),mode='edge')).filter(ImageFilter.BoxBlur(42)),float)[:1024,200:1224]/255; hm=np.clip(np.asarray(hair,float)/255*1.9-.35,0,1)[...,None]
    pink=np.clip(((a[...,0]-a[...,1])-.42)/.2,0,1)[...,None]; a=a*(1-pink)+a.mean(2,keepdims=True)*np.array([1.18,.72,.68])*pink; sk=np.median(a[180:330,400:620].reshape(-1,3),0); a=a*(np.array(tone)/sk); a=a*(1-hm)+hm*np.array([.075,.055,.045])*(.6+.8*np.asarray(M['AvatarHead']['im'].convert('L'),float)[...,None]/255)
    return Image.fromarray((np.clip(a,0,1)*255).astype('u1')),np.clip(np.array(tone)/sk,0,2),hm[...,0]
def scalp(h,hm,off=.013):                              # hair grown out of the painted scalp
    u=np.clip(h['uv'],0,.999); m=hm[(u[:,1]*1024).astype(int),(u[:,0]*1024).astype(int)]; wd=WIDE[(u[:,1]*1024).astype(int),(u[:,0]*1024).astype(int)]; v=h['v']; f=h['f']; N=np.zeros_like(v); n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    _,gi=np.unique(v.round(5),axis=0,return_inverse=True); gi=gi.ravel(); S=np.zeros((gi.max()+1,3))
    for i in range(3): np.add.at(S,gi[f[:,i]],n)
    N=S[gi]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; ww=np.zeros(gi.max()+1); np.add.at(ww,gi,wd); mm=np.zeros(gi.max()+1); ct=np.zeros(gi.max()+1); np.add.at(mm,gi,m); np.add.at(ct,gi,1); m=(mm/ct)[gi]; wd=(ww/ct)[gi]; keep=(m[f]>.6).all(1); part_=np.clip(abs(v[:,0])/.014,0,1)*.6+.4; front=v[:,2]>.02
    vv=v+N*(np.clip((wd-.55)/.4,0,1)*off*np.where(front,part_,1)-.0006+.002*np.clip((wd-.4)/.2,0,1))[:,None]; ff=f[keep]; us,inv=np.unique(ff,return_inverse=True); vv=vv[us]; a=np.arctan2(vv[:,0],vv[:,2]+.02); return vv,inv.reshape(-1,3),cell(np.c_[(a/6.2832+.5)*.98,np.clip((vv[:,1]-vv[:,1].min())/(np.ptp(vv[:,1])+1e-9),0,1)],'hair')
def tube(pts,rad,n=9,flat=1.,uvc='hair'):
    pts=np.array(pts,float); V=[]; m=len(pts)
    for i in range(m):
        t=pts[min(i+1,m-1)]-pts[max(i-1,0)]; t/=np.linalg.norm(t); a=np.cross(t,[1,0,0]); a/=np.linalg.norm(a); b=np.cross(a,t)
        for j in range(n): q=j/n*2*np.pi; V.append(pts[i]+(b*np.cos(q)+a*np.sin(q)*flat)*rad[i])
    V=np.array(V); c0,c1=len(V),len(V)+1; V=np.r_[V,[pts[0]],[pts[-1]]]; F=grid(m,n,True)+[(c0,(j+1)%n,j) for j in range(n)]+[(c1,(m-1)*n+j,(m-1)*n+(j+1)%n) for j in range(n)]; uv=np.r_[[[j/n,i/m] for i in range(m) for j in range(n)],[[.5,0],[.5,1]]]; return V,F,cell(uv,uvc)
def onebone(n,b): W=np.zeros((n,len(BONES))); W[:,BONES.index(b)]=1; return W
def strands(): 
    a=np.asarray(Q('ppl/modern/textures/haircut_baseColor.png').convert('L').resize((192,128)),float); a=a/a.mean(); return Image.fromarray(np.clip(150*a**.8,60,250).astype('u1')).convert('RGB')
def base(): A=Image.new('RGB',(AW,AH),'white'); paste(A,strands(),'hair'); ImageDraw.Draw(A).rectangle([580,384,768,512],fill='white'); return A
def eyes(M,names):
    o=[]
    for n in names: 
        e=M[n]; c=tex(e['im'],e['uv']); o.append(part(e['v'],e['f'],e['w'],c=np.clip(c*.92,0,1),tris=70))
    return o
def bits(M,n,tris,tint=1.): e=M[n]; return part(e['v'],e['f'],e['w'],c=np.clip(tex(e['im'],e['uv'])*tint,0,1),tris=tris)
OUT={}
def save(k,parts,P,A,**kw): A.save(f'at_{k}.png'); OUT[k]=dict(parts=parts,P=P,**kw); print(k,[(len(p['f']),p['tris']) for p in parts])
def gent(k,P,M,topim,top_t=750,bot_t=520,botmask=3,botmean=.72):
    A=base(); paste(A,M['AvatarHead']['im'],'head'); paste(A,topim,'top'); paste(A,grey(M['outfit_bottom']['im'],botmean,.8),'bot'); h,t,b=M['AvatarHead'],M['outfit_top'],M['outfit_bottom']
    save(k,[part(h['v'],h['f'],h['w'],cell(h['uv'],'head'),tris=820),*eyes(M,['AvatarLeftEyeball','AvatarRightEyeball']),part(t['v'],t['f'],t['w'],cell(t['uv'],'top'),mask=1,tris=top_t),part(b['v'],b['f'],b['w'],cell(b['uv'],'bot'),mask=botmask,tris=bot_t),bits(M,'AvatarBody',420),bits(M,'outfit_shoes',200)],P,A)
M,P=load_('teen'); gent('polo',P,M,grey(M['outfit_top']['im'],.82,.9))
M,P=load_('big'); im=M['outfit_top']['im']; a=np.asarray(im,float)/255; g_=a.mean(2); a=np.clip(.42+.58*g_/.95,0,1); gent('big',P,M,Image.fromarray((a*255).astype('u1')).convert('RGB'))
M,P=load_('formal'); A=base(); h=M['Wolf3D_Skin']; s0=np.median(np.asarray(h['im'],float)[300:340,60:120].reshape(-1,3),0)/255; h['im']=Image.fromarray((np.clip(np.asarray(h['im'],float)/255*(np.array([.6,.42,.31])/s0),0,1)*255).astype('u1')); paste(A,h['im'],'head'); paste(A,grey(M['Wolf3D_Outfit_Top']['im'],.86,1.),'top'); paste(A,grey(M['Wolf3D_Outfit_Bottom']['im'],.72,1.),'bot'); t,b,hr=M['Wolf3D_Outfit_Top'],M['Wolf3D_Outfit_Bottom'],M['Wolf3D_Hair']; e=M['Wolf3D_Eye']; sk=np.median(np.asarray(h['im'],float)[300:340,60:120].reshape(-1,3),0)/255; bd=M['Wolf3D_Body']
print('formal skin',sk.round(2)); save('formal',[part(h['v'],h['f'],h['w'],cell(h['uv'],'head'),tris=1000),part(e['v'],e['f'],e['w'],c=np.clip(tex(e['im'],e['uv'])**1.6*[1,.82,.66],0,.85),tris=160),part(hr['v'],hr['f'],hr['w'],cell(hr['uv'],'hair'),mask=2,tris=300),part(t['v'],t['f'],t['w'],cell(t['uv'],'top'),mask=1,tris=800),part(b['v'],b['f'],b['w'],cell(b['uv'],'bot'),mask=3,tris=520),part(bd['v'],bd['f'],bd['w'],c=sk*.95,tris=420),part(M['Wolf3D_Outfit_Footwear']['v'],M['Wolf3D_Outfit_Footwear']['f'],M['Wolf3D_Outfit_Footwear']['w'],c=(.1,.075,.06),tris=200)],P,A)
# ---- women
TONE=(.70,.49,.36); M,P=load_('modern'); him,ratio,hm=lady_head(M,TONE); h,t,b=M['AvatarHead'],M['outfit_top'],M['outfit_bottom']; sv,sf,suv=scalp(h,hm); HW=h['w']
def lady(A,tris=900): paste(A,him,'head'); return [part(h['v'],h['f'],h['w'],cell(h['uv'],'head'),tris=tris),*eyes(M,['AvatarLeftEyeball','AvatarRightEyeball']),part(sv,sf,near(sv,h['v'],HW,1),suv,mask=2,tris=330)]
arms=bits(M,'AvatarBody',420,1.); arms['c'][:]=np.clip(np.array(TONE)*.97,0,1)
# jeans and printed top, long hair
A=base(); L=lady(A); paste(A,grey(t['im'],.5,.9,.2),'top'); paste(A,grey(b['im'],.75,.8),'bot'); hc=M['haircut']
save('jeans',[*L,dict(part(hc['v'],hc['f'],hc['w'],mask=2,tris=620),shell=1),part(t['v'],t['f'],t['w'],cell(t['uv'],'top'),mask=1,tris=650),part(b['v'],b['f'],b['w'],cell(b['uv'],'bot'),mask=3,tris=520),arms,bits(M,'outfit_shoes',180)],P,A)
# kurti, leggings and dupatta (clothes made here)
r=np.random.RandomState(4); K=Image.new('L',(768,768),205); d=ImageDraw.Draw(K)
for i in range(13):
    for j in range(13):
        x,y=(i+.5*(j%2))*59+20,j*59+20
        for a in range(5): q=a*1.2566; d.ellipse([x+np.cos(q)*7-4.2,y+np.sin(q)*7-4.2,x+np.cos(q)*7+4.2,y+np.sin(q)*7+4.2],fill=250)
        d.ellipse([x-2.5,y-2.5,x+2.5,y+2.5],fill=170); d.line([x,y+10,x+5,y+20],fill=242,width=3)
A=base(); L=lady(A); paste(A,K.convert('RGB'),'top'); D=Image.new('L',(384,128),228); dd=ImageDraw.Draw(D)
for y in(5,12,19): dd.line([0,y,384,y],fill=140 if y==12 else 250,width=3); dd.line([0,127-y,384,127-y],fill=140 if y==12 else 250,width=3)
for x in range(8,384,24): dd.ellipse([x-3,40+x%48-3,x+3,40+x%48+3],fill=255); dd.ellipse([x+7,78-x%48+12-3,x+13,78-x%48+12+3],fill=255)
paste(A,D.convert('RGB'),'bot')
Va=np.r_[t['v'],b['v']]; ang=np.arange(28)/28*2*np.pi; dirs=np.c_[np.sin(ang),np.cos(ang)]; ys=np.r_[1.16,1.1,1.04,.98,.92,.86,.78,.7,.62,.55,.5]; SV=[];SU=[]; prev=None
for i,y in enumerate(ys):
    s=Va[(abs(Va[:,1]-y)<.035)&(abs(Va[:,0])<.3)]; R=(s[:,[0,2]]@dirs.T).max(0); R=np.maximum(R,prev-.004) if prev is not None else R; prev=R; k=np.clip((1.02-y)/.52,0,1); p=dirs*(R+.004+.008*min(1,i/2)+.045*k)[:,None]; w_=1+.02*k*np.sin(ang*7); 
    for j in range(29): q=j%28; SV.append([p[q,0]*w_[q],y,p[q,1]*w_[q]-.0]); SU.append([j/28*.97+.01,.02+(1.16-y)/1.0])
SV=np.array(SV); SF=grid(len(ys),29); Wn=near(SV,t['v'],t['w']); SW=skirtw(SV,1.04,.95,.5,.5,Wn,(.75,.04),.045); hem=np.where((np.arange(len(SV))//29>=len(ys)-1)[:,None],.62,1.)*np.ones((1,3))
kf=t['f'][(t['v'][t['f'],1]>1.0).any(1)]
def sleeve(sg):
    S=P['LeftArm' if sg>0 else 'RightArm']; E=P['LeftForeArm' if sg>0 else 'RightForeArm']; H=P['LeftHand' if sg>0 else 'RightHand']; V=[];n=12; bv=np.r_[M['AvatarBody']['v'],t['v']]; xs=np.linspace(.215,.45,6)
    for i,x in enumerate(xs):
        c=S+(E-S)*((x-abs(S[0]))/(abs(E[0])-abs(S[0]))); s=bv[(abs(bv[:,0]*sg-x)<.02)&(bv[:,1]>1.25)]
        for j in range(n): q=j/n*6.2832; dr=np.array([np.cos(q),np.sin(q)]); rr=max(.03,((s[:,[1,2]]-c[[1,2]])@dr).max()) if len(s) else .05; V.append([x*sg,c[1]+dr[0]*(rr+.005),c[2]+dr[1]*(rr+.005)])
    F=grid(6,n,True); F=[(a,c,b) for a,b,c in F] if sg<0 else F; V=np.array(V); return part(V,F,near(V,np.r_[M['AvatarBody']['v'],t['v']],np.r_[M['AvatarBody']['w'],t['w']]),cell(np.c_[(np.arange(len(V))%n)/n*.4+.1,np.repeat(np.linspace(.1,.35,6),n)],'top'),c=np.repeat([[1,1,1]]*5+[[.62]*3],n,0),mask=1)
hit=Hit(np.r_[t['v'],SV],np.r_[kf,np.array(SF)+len(t['v'])]); O_=np.array([0,1.30,-.02])
def drape(x,s):                                        # s: 0 front low .. shoulder .. down the back, metres
    pass
rows=[]; n=9; W_=.17
path=[]                                                # (x, y, side) centre line: back left end -> shoulder -> front loop -> shoulder -> back right end
bx=.108
for y in np.linspace(.80,1.26,8): path.append((bx,y,'b'))
for q in np.linspace(200,-15,11)[1:-1]: path.append((bx-.0*q,q,'s'))
for a in np.linspace(0,np.pi,11): path.append((bx*np.cos(a),1.265-.115*np.sin(a),'f'))
for q in np.linspace(-15,200,11)[1:-1]: path.append((-bx,q,'s'))
for y in np.linspace(1.26,.80,8): path.append((-bx,y,'b'))
DV=[];DU=[];m=len(path); ln=0
for i,(x,y,k) in enumerate(path):
    for j in range(n):
        u=(j/(n-1)-.5)*W_*(.62+.3*np.clip((1.26-y)/.4,0,1) if k=='b' else .6 if k=='s' else .62+.2*abs(y-1.265)/.115); rip=.007*abs(np.sin(j*1.9+i*.13)); off=.013+rip
        if k=='f': a=np.arctan2(1.265-y,x/bx*.115) ; X=x+np.cos(a)*u; Y=y-np.sin(a)*u; z=hit([X,Y,-.03],[0,0,1],.09); p=[X,Y,-.03+z+off]
        elif k=='b': sx=1 if x>0 else -1; X=x+sx*u; z=hit([X,y,-.03],[0,0,-1],.09); p=[X,y,-.03-z-off-.004]
        else: sx=1 if x>0 else -1; X=x+sx*u; q=np.radians(y); dr=np.array([0,np.sin(q),np.cos(q)]); r_=hit([X,1.30,-.02],dr,.1); p=np.array([X,1.30,-.02])+dr*(r_+off)
        DV.append(p); DU.append([i/(m-1)*.98+.01,j/(n-1)*.96+.02])
DV=np.array(DV); G_=DV.reshape(m,n,3)
for _ in range(3): G_[1:-1]=np.maximum(0,1)*(.25*G_[:-2]+.5*G_[1:-1]+.25*G_[2:])
for i,(x,y,k) in enumerate(path):                      # after smoothing, keep it clear of the body
    for j in range(n):
        q=G_[i,j]
        if k in 'fb' or (k=='s' and (y<40 or y>140)): sg=1 if k=='f' or (k=='s' and y<40) else -1; z=max([hit([q[0]+a,q[1]+b_,-.03],[0,0,sg],0) for a,b_ in((0,0),(.012,0),(-.012,0),(0,.012),(0,-.012))]); q[2]=-.03+sg*max(abs(q[2]+.03) if q[2]*sg>-.03*sg else 0,z+.012)
        elif k=='s': z=max([hit([q[0]+a,1.25,q[2]+b_],[0,1,0],0) for a,b_ in((0,0),(.012,0),(-.012,0),(0,.012),(0,-.012))]); q[1]=max(q[1],1.25+z+.01)
for j in(0,1): G_[-1 if j else 0,:,1]+=.018*np.sin(np.arange(n)*1.3)
DV=G_.reshape(-1,3); DF=grid(m,n); DW=near(DV,t['v'],t['w'],12); arm=[BONES.index(s+x) for s in('Left','Right') for x in('Arm','ForeArm')]; DW[:,BONES.index('Spine2')]+=DW[:,arm].sum(1)*.75; DW[:,arm]*=.25
bun=tube([[0,1.60,-.085],[0,1.603,-.1],[0,1.605,-.122],[0,1.605,-.143],[0,1.603,-.155]],[.03,.045,.05,.038,.015],10)
legg=part(b['v'],b['f'],b['w'],c=(.96,.96,.96),mask=3,tris=430); sandal=bits(M,'outfit_shoes',160); sandal['c'][:]=(.42,.27,.16)
save('kurti',[*L,part(bun[0],bun[1],onebone(len(bun[0]),'Head'),bun[2],mask=2),part(t['v'],kf,t['w'],cell(t['uv'],'top'),mask=1,tris=520),part(SV,SF,SW,cell(np.array(SU),'top'),c=hem,mask=1),sleeve(1),sleeve(-1),part(DV,DF,DW,cell(np.array(DU),'bot'),mask=3),legg,arms,sandal],P,A,stride=.86)
# ---- saree: the scanned cloth and arms, with the head from above
d=np.load('saree_low.npz'); L_=d['L']; key=np.c_[L_,(d['U']*4096).round()].astype(int); _,a0,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); v=d['v'][L_[a0]].astype(float); uv=d['U'][a0]; f=iv.reshape(-1,3)
S={}; dy=-.128; dz=-.035
for n_ in('Neck','Head','HeadTop_End'): S[n_]=P[n_]+[0,dy,dz]
S.update(Hips=np.array([0,.86,.0]),Spine=np.array([0,.97,.01]),Spine1=np.array([0,1.07,.01]),Spine2=np.array([0,1.17,-.005]))
for s_,sg in(('Left',1),('Right',-1)):
    for n_,x,y,z in(('Shoulder',.05,1.27,-.04),('Arm',.15,1.265,-.03),('ForeArm',.2,1.055,-.03),('Hand',.218,.83,.03),('HandMiddle1',.222,.75,.045),('UpLeg',.07,.84,0),('Leg',.075,.45,.0),('Foot',.08,.07,-.02),('ToeBase',.09,.03,.05),('Toe_End',.095,.02,.13)): S[s_+n_]=np.array([sg*x,y,z])
def seg(v,a,b): t=np.clip(((v-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(v-a-t[:,None]*(b-a),axis=1),t
im=Q('saree_bake.png'); a=np.asarray(im,float)/255; px=a[np.clip((uv[:,1]*768).astype(int),0,767),np.clip((uv[:,0]*768).astype(int),0,767)]; skin=(px[:,0]>px[:,2]+.04)&(px[:,0]>.3)
W=np.zeros((len(v),len(BONES))); ix=BONES.index; sp=[('Hips',.86),('Spine',.97),('Spine1',1.07),('Spine2',1.17),('Neck',1.33)]; ysp=np.array([y for _,y in sp])
for i,(n_,y) in enumerate(sp): W[:,ix(n_)]=np.interp(v[:,1],ysp,np.eye(len(sp))[i])
W=skirtw(v,.95,.88,.05,.45,W,(.75,.18),.09)
for s_,sg in(('Left',1),('Right',-1)):                 # the sleeve goes with the upper arm; the scan's own arms are cut away in step 0
    x=v[:,0]*sg; y=v[:,1]; m=np.clip((x-np.interp(y,[1.1,1.16,1.22,1.3],[.16,.15,.14,.12]))/.05,0,1)*(y>1.09)*(v[:,2]>-.12); w=np.zeros_like(W); w[:,ix(s_+'Arm')]=1; W=W*(1-m[:,None])+w*m[:,None]
def move(e,P0,P1):                                      # fit a part made for one skeleton to another, bone by bone
    A0,A1=bind(P0),bind(P1); o=np.zeros_like(e['v'])
    for i,n_ in enumerate(BONES): o+=e['w'][:,[i]]*((e['v']-P0[n_])@A0[n_]@A1[n_].T+P1[n_])
    return o
ft=(v[:,1]<.06)&skin
for s_,sg in(('Left',1),('Right',-1)): q=ft&(v[:,0]*sg>0); W[q]=0; W[q,ix(s_+'Foot')]=.85; W[q,ix('Hips')]=.15
# cloth to grey (coloured per person), skin to the same brown as the face
R_,G2,B_=a[...,0],a[...,1],a[...,2]; sk=np.clip((R_-B_-.03)/.06,0,1)*np.clip((R_-.22)/.1,0,1); sk=np.asarray(Image.fromarray((sk*255).astype('u1')).filter(ImageFilter.MedianFilter(3)),float)/255; lum=a.mean(2); med=np.array([.64,.49,.38]); cloth=np.clip(.6+(lum-.17)*1.1,.3,.97); bord=np.clip((lum-.42)/.25,0,1); out=(cloth[...,None]*np.ones(3))*(1-sk[...,None])+np.clip(a*(np.array(TONE)/med),0,1)*sk[...,None]; blk=(a.sum(2)<.02); out[blk]=.4
print('saree skin',med.round(2)); A=Image.new('RGB',(AW,AH),'white'); hd=Image.new('RGB',(AW,AH),'white')
# this one uses its own layout: cloth 512 square on the left, head 256 on the right
A.paste(Image.fromarray((np.clip(out,0,1)*255).astype('u1')).resize((512,512),Image.LANCZOS),(0,0)); CELL.update(head=(512,0,256,256),hair=(512,384,128,128),white=(650,394,110,110)); WUV[:]=[705/AW,450/AH]; paste(A,him,'head'); paste(A,strands(),'hair')
hb=(px[:,0]<.3)&(px[:,0]>px[:,2]+.02)&(v[:,2]<-.09)&(abs(v[:,0])<.07)&(v[:,1]>1.1)
sv,sf,suv=scalp(h,hm); ey=[M[n_] for n_ in('AvatarLeftEyeball','AvatarRightEyeball')]; T=np.array([0,dy,dz])
hw=near(h['v'],h['v'],HW,1); braid=tube([[0,1.63+dy,-.085+dz],[0,1.61+dy,-.115+dz],[0,1.56+dy,-.125+dz],[0,1.50+dy,-.118+dz],[0,1.44+dy,-.12+dz],[0,1.38+dy,-.125+dz],[0,1.32+dy,-.128+dz],[0,1.26+dy,-.128+dz],[0,1.21+dy,-.125+dz],[0,1.17+dy,-.12+dz]],[.022,.038,.04,.034,.037,.031,.034,.027,.026,.008],8,.8); bw=np.zeros((len(braid[0]),len(BONES))); bt=np.clip((1.46-braid[0][:,1])/.16,0,1); bw[:,ix('Head')]=1-bt; bw[:,ix('Spine2')]=bt
ab=M['AvatarBody']; af=ab['f'][ab['v'][ab['f'],1].min(1)>.6]; av=move(ab,P,S); bang=[]
for s_,sg in(('Left',1),('Right',-1)):                 # gold bangles
    a_,b_=S[s_+'ForeArm'],S[s_+'Hand']; dr=(b_-a_)/np.linalg.norm(b_-a_); u_=np.cross(dr,[0,0,1]); u_/=np.linalg.norm(u_); w_=np.cross(dr,u_); g_=(ab['v'][:,0]*sg>.3); T_=av[g_]
    for t_ in(.8,.86): 
        c_=a_+(b_-a_)*t_; near2=T_[abs((T_-c_)@dr)<.012]; cc=near2.mean(0); r_=np.linalg.norm(near2-cc,axis=1).max()*.93+.004; V_=np.array([cc+(u_*np.cos(q)+w_*np.sin(q))*r_+dr*h_ for h_ in(-.007,.007) for q in np.arange(10)*.62832]); bang.append(part(V_,grid(2,10,True),onebone(20,s_+'ForeArm'),c=(.93,.66,.2)))
save('saree',[part(av,af,ab['w'],c=np.array(TONE)*.97,tris=400),*bang,part(h['v']+T,h['f'],HW,cell(h['uv'],'head'),tris=900),*[part(e['v']+T,e['f'],e['w'],c=np.clip(tex(e['im'],e['uv'])*.92,0,1),tris=70) for e in ey],part(sv+T,sf,near(sv,h['v'],HW,1),suv,mask=2,tris=330),part(braid[0],braid[1],bw,braid[2],mask=2),dict(part(v,f,W,np.c_[uv[:,0]*512/AW,uv[:,1]],mask=4),n=d['n'][L_[a0]])],S,A,stride=.6)
import pickle; pickle.dump(OUT,open('p1.pkl','wb'))
