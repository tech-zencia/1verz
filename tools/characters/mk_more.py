# More movements for the figures -> anim-more.js. Same 27 bones and number packing as anim.js (conv.py).
#   python -I tools/characters/mk_more.py <folder with the Mixamo .fbx files> anim-more.js
# The files are Mixamo downloads: FBX Binary, Without Skin, 30 fps ("In Place" ticked for the walking ones). They are not kept in the project.
# Each row: clip name, Mixamo file name, keys per second, kind, options.
#   kind: 'loop' plays round and round in place; 'once' plays once from where the figure stands;
#         'go' is a once clip that travels: the steady drift is taken out and kept as "move" (metres: right, up, forward)
#   options: max = longest stretch kept (seconds; a cut loop is blended back into its start), at = stand where that clip ends,
#            end = the clip ends at the figure's spot instead of starting there, still = one held pose taken from the frame with the highest hands
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE,'conv.py')).read().split("out={'bones'")[0])
LIST=[
 # fighting
 ('fightIdle','Fighting Idle',15,'loop',{}),('punch','Punching',30,'once',{}),('hook','Hook Punch',30,'once',{}),('kick','Mma Kick',30,'once',{}),('roundhouse','Roundhouse Kick',30,'once',{}),
 ('block','Center Block',15,'once',{}),('hit','Head Hit',30,'once',{}),('knocked','Knocked Out',15,'once',{}),('getUp','Getting Up',15,'once',{}),
 # moving
 ('sprint','Fast Run',30,'loop',{}),('jog','Jogging',30,'loop',{}),('crouchWalk','Crouched Walking',30,'loop',{}),('crouchIdle','Crouching Idle',10,'loop',{}),
 ('strafeL','Left Strafe Walk',30,'loop',{}),('strafeR','Right Strafe Walk',30,'loop',{}),('walkBack','Walking Backwards',30,'loop',{}),('climb','Climbing Up Wall',15,'go',{}),
 ('fall','Falling Idle',15,'loop',{}),('landHard','Hard Landing',15,'once',{}),('roll','Sprinting Forward Roll',30,'go',{}),
 # sitting and resting
 ('sit','Stand To Sit',15,'once',{}),('sitIdle','Sitting Idle',10,'loop',{'at':'sit'}),('sitHigh','Seated Idle',10,'loop',{}),('sitClap','Sitting Clap',15,'loop',{'at':'sit'}),('stand','Sit To Stand',15,'once',{'end':1,'from':'sit'}),
 ('sitGround','Sitting Idle (1)',10,'loop',{'max':8}),('lean','Leaning On A Wall',10,'loop',{}),('lie','Sleeping Idle',10,'loop',{'max':8}),
 # everyday
 ('wave','Waving',15,'once',{}),('talk','Talking',15,'loop',{}),('phone','Talking On Phone',10,'loop',{'max':9}),('text','Texting While Standing',10,'loop',{'max':8}),('clap','Clapping',15,'loop',{}),
 ('cheer','Cheering',15,'once',{}),('point','Pointing',15,'once',{}),('salute','Salute',15,'once',{}),('handsUp','Cheering',15,'once',{'still':1}),('pickUp','Picking Up',15,'once',{}),
 ('push','Pushing',30,'loop',{}),('door','Opening Door Inwards',15,'once',{}),('look','Look Around',10,'once',{'max':8}),('yawn','Yawn',10,'once',{}),('dance','Hip Hop Dancing',15,'loop',{}),
]
d,dst=sys.argv[1:3]; ref=None; REFO=None; REFC=0; out={}; miss=[]; END={}
for k,f,fps,kind,o in LIST:
    p=os.path.join(d,f+'.fbx')
    if not os.path.exists(p): miss.append(f); continue
    O,n=load(p,fps); B=[b for b in KEEP if b in O]
    if len(B)!=len(KEEP): print('!! bones missing in',f,[b for b in KEEP if b not in O]); continue
    off=np.array([O[b]['t'][0] for b in B[1:]]); sc=O['Hips']['s']
    if ref is None: ref=off
    dev=float(np.abs(off-ref).max())
    leg=float(np.linalg.norm(O['LeftLeg']['t'][0])+np.linalg.norm(O['LeftFoot']['t'][0])); hip=O['Hips']['t'].copy(); FT=('LeftToeBase','RightToeBase','LeftFoot','RightFoot')
    if abs(leg-88.9)<.5 and REFO is None: REFO={b:O[b]['t'][0].copy() for b in O}; REFC=min(world(O,b,i)[0][1] for b in FT[:2] for i in range(n))
    if abs(leg-88.9)>=.5:   # a file made with another Mixamo body (shorter legs): lift or lower the hips so the feet clear the ground as they do in the file
        lowS=np.array([min(world(O,b,i)[0][1] for b in FT) for i in range(n)]); O2={b:dict(O[b],t=np.tile(REFO[b],(n,1)) if b!='Hips' and b in REFO else O[b]['t']) for b in O}
        lowR=np.array([min(world(O2,b,i)[0][1] for b in FT) for i in range(n)]); hip[:,1]+=(lowS-lowS.min())-(lowR-REFC)
    q=np.stack([O[b]['q'] for b in B],1)
    for i in range(1,n):   # keep neighbouring keys on the same side, so blending between them takes the short way
        fl=(q[i]*q[i-1]).sum(1)<0; q[i][fl]*=-1
    if o.get('still'):
        hand=np.array([min(world(O,'LeftHand',i)[0][1],world(O,'RightHand',i)[0][1]) for i in range(n)]); i=int(np.argmax(hand)); q=q[[i,i]]; hip=hip[[i,i]]; n=2
    m=int(o.get('max',0)*fps)+1
    if o.get('max') and n>m:
        q=q[:m].copy(); hip=hip[:m].copy(); n=m
        if kind=='loop':   # blend the cut end back into the start
            b=min(n//3,int(.8*fps))
            for j in range(b):
                w=(j+1)/b; i=n-b+j; w=w*w*(3-2*w); a=q[i]; s=np.where((a*q[0]).sum(1,keepdims=True)<0,-1,1); a=a*(1-w)+q[0]*s*w; q[i]=a/np.linalg.norm(a,axis=1,keepdims=True); hip[i]=hip[i]*(1-w)+hip[0]*w
    c={'fps':fps,'n':n,'lp':1 if kind=='loop' else 0}
    if kind=='loop':
        dr=hip[-1]-hip[0]; hip[:,0]-=np.linspace(0,dr[0],n); hip[:,2]-=np.linspace(0,dr[2],n)   # a loop must close; a leftover drift (not "In Place") is taken out
        hip[:,0]-=hip[:,0].mean(); hip[:,2]-=hip[:,2].mean()
        if abs(dr[0])+abs(dr[2])>5: c['drift']=[round(float(x)/100,2) for x in dr]
        if o.get('at'): hip[:,0]+=END[o['at']][0]; hip[:,2]+=END[o['at']][2]
    else:
        e=-1 if o.get('end') else 0; hip[:,0]-=hip[e,0]; hip[:,2]-=hip[e,2]
        if o.get('from'): s=END[o['from']]-hip[0]; w=np.linspace(1,0,n)**2; hip[:,0]+=s[0]*w; hip[:,2]+=s[2]*w   # start where that clip ended
        if kind=='go': dr=hip[-1]-hip[0]; hip-=np.outer(np.linspace(0,1,n),dr); c['move']=[round(float(x)/100,2) for x in dr]
    END[k]=hip[-1].copy()
    c['q']=base64.b64encode((q*32767).round().astype('<i2').tobytes()).decode(); c['h']=[round(float(x),1) for x in hip.reshape(-1)]; out[k]=c
    print('%-11s %-24s n=%-4d %4.1fs hips y %5.1f..%5.1f start %6.1f %6.1f end %6.1f %6.1f leg %.1f %s'%(k,f,n,(n-1)/fps,hip[:,1].min(),hip[:,1].max(),hip[0,0],hip[0,2],hip[-1,0],hip[-1,2],leg,c.get('move',c.get('drift',''))))
js='/* More movements for the figures (fighting, moving, sitting, everyday), sampled from Mixamo by tools/characters/mk_more.py.\n   lp: 1 = plays round and round. move: how far a travelling clip carries the figure (metres: right, up, forward). Played with HERO.play(name). */\nObject.assign(ANIM.clips, '+json.dumps(out,separators=(',',':'))+');\n'
open(dst,'w').write(js); print(len(out),'clips',len(js),'bytes'); print('not found:',miss)
