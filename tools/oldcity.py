"""Rumi Gate, Hussainabad and Chowk: turns tools/osm/oldcity.json (one OpenStreetMap extract, bbox 80.9010,26.8640,
80.9200,26.8780) into ../oldmap.js, which adds to the map of mapdata.js.  Run after bake.py: python oldcity.py"""
import json,math,os,random
from track import xy
R=random.Random(1784)
s=open('../js/mapdata.js',encoding='utf8').read(); D=json.loads(s[s.index('window.LKO=')+11:].strip().rstrip(';'))
E=json.load(open('osm/oldcity.json',encoding='utf8'))['elements']
N={e['id']:xy(e) for e in E if e['type']=='node'}
W=[(e['id'],e.get('tags',{}),[N[k] for k in e['nodes'] if k in N]) for e in E if e['type']=='way']
P2=lambda a:[(a[i],a[i+1]) for i in range(0,len(a),2)]
flat=lambda p:[round(v,1) for q in p for v in q]
def rdp(p,e):
    if len(p)<3: return p
    a,b=p[0],p[-1];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy);m,k=0,0
    for i in range(1,len(p)-1):
        d=abs((p[i][0]-a[0])*dy-(p[i][1]-a[1])*dx)/l if l>1e-6 else math.dist(p[i],a)
        if d>m:m,k=d,i
    return rdp(p[:k+1],e)[:-1]+rdp(p[k:],e) if m>e else [a,b]
def inside(p,r):
    c=False
    for a,b in zip(r,r[1:]+r[:1]):
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: c=not c
    return c
def seg(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1];l=dx*dx+dy*dy;t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)) if l else 0
    return math.dist(p,(a[0]+dx*t,a[1]+dy*t))
def step(p,d):
    o=[]
    for a,b in zip(p,p[1:]):
        n=max(1,math.ceil(math.dist(a,b)/d)); o+=[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n)]
    return o+[p[-1]]

# --- where the streets get full detail: the heritage street, Chowk, and Mahatma Gandhi Road from the metro line
import heapq
G={}
for i,(w,o,a,n) in enumerate(D['roads']):
    if o>1: continue
    p=[(round(x),round(z)) for x,z in P2(a)]
    for q,r in zip(p,p[1:]):
        if q!=r: G.setdefault(q,[]).append(r);G.setdefault(r,[]).append(q)
L=P2(D['line'])[::10]
st=min(G,key=lambda k:math.dist(k,(-1433,-4521)));best={st:0};pv={};h=[(0,st)];end=None
while h:
    d,u=heapq.heappop(h)
    if d>best[u]: continue
    if min(math.dist(u,q) for q in L)<150: end=u;break
    for v in G[u]:
        e=d+math.dist(u,v)
        if e<best.get(v,1e9): best[v]=e;pv[v]=u;heapq.heappush(h,(e,v))
mg=[end]
while mg[-1] in pv: mg.append(pv[mg[-1]])
spine=[mg+[(-1491,-4487),(-1633,-4531),(-1715,-4559),(-1772,-4568),(-1826,-4609),(-1920,-4646),(-2027,-4706),(-2190,-4781),(-2301,-4838),(-2380,-4877),(-2560,-4960)],
       [(-1920,-4616),(-1872,-4261),(-1864,-3972)],[(-2204,-4787),(-2249,-4382),(-2086,-3960)],[(-2064,-3975),(-1897,-4432)]]
spine=[rdp(p,4) for p in spine]
HER=[(-1420,-4500),(-1640,-4530),(-1770,-4585),(-1920,-4640),(-2190,-4790),(-2440,-4910),(-2600,-4985)]        # paved with setts
her=lambda p:min(seg(p,a,b) for a,b in zip(HER,HER[1:]))
core=lambda p:min(seg(p,a,b) for l in spine[1:]+[spine[0][len(mg):]] for a,b in zip(l,l[1:]))
sp=lambda p:min(seg(p,a,b) for l in spine for a,b in zip(l,l[1:]))

# --- roads: drop the two side passages through the wing of the gate; mark the ones paved with setts; add lanes
drop=[];cob=[]
for i,(w,o,a,n) in enumerate(D['roads']):
    p=P2(a)
    if o>1: continue
    m=step(p,10)
    if (all(math.dist(q,(-1758,-4578))<48 for q in p) or all(math.dist(q,(-1782,-4588))<24 for q in p)) and not any(math.dist(q,g)<2 for q in p for g in((-1757.7,-4562.7),(-1771.6,-4568.4))): drop.append(i);continue
    if w<9 and max(her(q) for q in m)<62: cob.append(i)
WD={'residential':5,'living_street':4.4,'unclassified':5.5}
roads=[]; TAL=next(p for i,t,p in W if i==214215449)
for i,t,p in W:
    k=t.get('highway')
    if k in WD and len(p)>1 and any(inside(q,TAL) or math.dist(q,(-2184,-4878))<14 for q in step(p,4)): continue        # drawn across the tank
    if k in WD and len(p)>1 and t.get('tunnel')!='yes' and min(sp(q) for q in p)<330:
        roads.append([WD[k],1 if t.get('oneway')=='yes' else 0,flat(rdp(p,.8)),t.get('name','')])
allr=[(r[0]/2,P2(r[2])) for i,r in enumerate(D['roads']) if r[1]<2 and i not in drop]+[(r[0]/2,P2(r[2])) for r in roads]
rg={}
for w,p in allr:
    for q in step(p,6): rg.setdefault((int(q[0]//30),int(q[1]//30)),[]).append((*q,w))
def clear(x,z,r):
    k=(int(x//30),int(z//30))
    return all((x-a)**2+(z-b)**2>(r+w)**2 for i in(-1,0,1) for j in(-1,0,1) for a,b,w in rg.get((k[0]+i,k[1]+j),()))

# --- parks and water
green=[];water=[];keep=[]
for i,t,p in W:
    if len(p)<4: continue
    nm=t.get('name:en') or t.get('name','')
    if t.get('leisure')=='park': green.append([flat(rdp(p[:-1],1)),'park',nm])
    elif t.get('natural')=='water': water.append(flat(rdp(p[:-1],1.5)))
    if t.get('leisure') or t.get('natural')=='water' or t.get('landuse') in('basin','grass','Mosque','farmland') or t.get('historic'): keep.append(p[:-1])
keep.append([(-2350,-4835),(-2160,-4740),(-2110,-4900),(-2190,-5040),(-2420,-4960)]);keep.append([(-1830,-4650),(-1935,-4690),(-1945,-4600),(-1880,-4550),(-1830,-4550)])       # clock tower, tank, picture gallery
keep.append([(-1420,-4470),(-1660,-4560),(-1700,-4640),(-1840,-4650),(-1900,-4480),(-1830,-4240),(-1660,-4190),(-1450,-4350)])

for r_ in D['roads']+roads:                                  # nothing in the middle of roundabouts
    p=P2(r_[2])
    if len(p)>4 and math.dist(p[0],p[-1])<1: keep.insert(0,p[:-1])

# --- woods: where satellite pictures show the ground hidden by trees.  Outlines read off by eye, metres from two fixed points
A=lambda *q:[(-1764.7+(a-610)*.4545,-4565.6+(b-440)*.4545) for a,b in q]
B=lambda *q:[(-1649+(a-815)*.909,-4477+(b-600)*.909) for a,b in q]
WOOD=[A((318,322),(380,362),(432,402),(470,478),(560,528),(600,540),(640,512),(775,530),(796,572),(785,640),(750,640),(640,632),(590,680),(600,730),(690,720),(690,745),(640,790),(560,800),(520,900),(330,900),(312,640),(300,520),(292,400)),
 A((352,96),(440,100),(505,120),(492,200),(452,280),(390,262),(302,222),(318,160)), A((515,262),(640,282),(720,308),(790,372),(850,412),(842,428),(792,392),(716,328),(620,300),(500,292)),
 A((925,262),(1060,185),(1230,170),(1330,190),(1330,250),(1210,235),(1100,250),(1030,300),(1012,420),(925,402)), A((1000,592),(1190,640),(1130,720),(1060,860),(960,900),(880,850),(950,770),(985,700)),
 A((770,92),(960,80),(960,150),(860,182),(770,150)), B((505,110),(560,95),(680,172),(622,300),(545,282),(482,182)), B((322,0),(440,0),(470,100),(525,262),(548,292),(520,300),(432,240),(385,170),(396,330),(345,322)),
 B((230,300),(330,330),(470,402),(470,440),(380,440),(340,400),(280,400),(215,330)), B((880,550),(960,570),(930,640),(890,690)), B((1000,300),(1080,330),(1090,440),(1060,560),(1000,590),(1030,480)), B((560,560),(640,600),(640,900),(560,900),(545,700)),
 B((290,590),(370,585),(350,620),(290,690)), B((110,700),(230,680),(330,690),(320,712),(200,715),(120,740))]
# monuments and the views of them stay clear: (from, to, metres)
CLEAR=[((-1751,-4599),(-1778,-4532),13),((-1728,-4547),(-1478,-4468),9),((-1645,-4556),(-1526,-4519),13),((-1713,-4443),(-1621,-4413),11),((-1757,-4276),(-1682,-4249),34),((-1767,-4412),(-1756,-4360),25),((-1547,-4612),(-1547,-4611),36),
 ((-1649,-4477),(-1667,-4430),30),((-1680,-4400),(-1711,-4300),40),((-1640,-4540),(-1637,-4500),12),((-2160,-4800),(-2190,-4880),42),((-2262,-4912),(-2262,-4911),64),((-2236,-4985),(-2230,-4990),30),((-2378,-4932),(-2378,-4931),19),((-2428,-4901),(-2470,-4875),20),((-2580,-4775),(-2500,-4900),34)]
bare=lambda x,z:any(seg((x,z),a,b)<r for a,b,r in CLEAR)
# the open cobbled ground: before the gate, past the Imambara, and the avenue on to the clock tower
PLAZA=[A((330,300),(520,292),(620,300),(716,328),(792,392),(842,430),(910,456),(1010,488),(1240,566),(1236,596),(1000,540),(890,506),(780,482),(690,470),(640,500),(560,512),(480,470),(432,396),(380,356)),
 [(-1826,-4640),(-1826,-4585),(-1880,-4604),(-1918,-4622),(-2015,-4668),(-2190,-4756),(-2300,-4812),(-2318,-4838),(-2300,-4852),(-2196,-4804),(-2015,-4711),(-1905,-4664)]]
COURT=[(-1420,-4470),(-1660,-4560),(-1700,-4640),(-1840,-4650),(-1900,-4480),(-1830,-4240),(-1660,-4190),(-1450,-4350)]; keep+=WOOD+PLAZA
CAMPUS=next(p for i,t,p in W if i==212500773)[:-1]          # the medical university: old halls under big trees

# --- mapped buildings (the monuments themselves are modelled in oldcity.js)
MINE={45743889,212500738,212500740,212500767,214215447,1269878461}
blds=[];occ={}
def put(x,z,r,row=-1): occ.setdefault((int(x//40),int(z//40)),[]).append((x,z,r,row))
def free(x,z,r,row=-2):
    k=(int(x//40),int(z//40))
    return all(o==row or (x-a)**2+(z-b)**2>(r+c)**2 for i in(-1,0,1) for j in(-1,0,1) for a,b,c,o in occ.get((k[0]+i,k[1]+j),()))
for i,t,p in W:
    if 'building' not in t or i in MINE or len(p)<4: continue
    p=p[:-1];c=(sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p))
    if inside(c,COURT) or math.dist(c,(-2428,-4900))<15 or math.dist(c,(-1582,-4541))<40 or math.dist(c,(-2574,-4793))<12: continue
    lv=t.get('building:levels','');h=int(lv)*3.3 if lv.isdigit() else R.choice([7,10,10,13]);nm=t.get('name:en') or t.get('name','')
    blds.append([flat(p),round(h,1),nm])
    for q in step(p+[p[0]],10): put(*q,7)
    put(*c,12)
LN=[(q[0],q[1]) for q in P2(D['line'])]
g=D['gen']
for i in range(0,len(g),7): put(g[i],g[i+1],max(g[i+2],g[i+3])*.55)
for a,_,_ in D['blds']:
    for q in step(P2(a)+P2(a)[:1],10): put(*q,8)
KD=[(k,min(q[0] for q in k),max(q[0] for q in k),min(q[1] for q in k),max(q[1] for q in k)) for k in keep+[P2(q[0]) for q in D['green']]+[P2(q) for q in D['water']]]
def dry(x,z): return not any(a-4<x<b+4 and c-4<z<d+4 and any(inside((x+u,z+v),k) for u,v in((0,0),(5,0),(-5,0),(0,5),(0,-5))) for k,a,b,c,d in KD)

# --- houses: an old, dense city.  Narrow fronts shoulder to shoulder along every street, then lanes of them behind
gen=[];trees=[]
def house(x,z,w,d,f,rot,row=-2):
    r=max(w,d)*.5
    c,s_=math.cos(rot),math.sin(rot); q=[(x+s_*u*d/2-c*v*w/2,z+c*u*d/2+s_*v*w/2) for u in(-1,0,1) for v in(-1,0,1)]
    if min(math.dist((x,z),l) for l in LN[::6])<150 or any(not clear(a,b,1.7) or not dry(a,b) for a,b in q) or any(not free(a,b,1.2,row) for a,b in q): return False
    gen.extend([round(x,1),round(z,1),round(w,1),round(d,1),f,round(rot,3),R.randrange(6)])
    for a,b in q: put(a,b,min(w,d)*.3,row)
    put(x,z,min(w,d)*.42,row); return True
rows=0
for w,p in sorted(allr,key=lambda q:-q[0]):
    if min(sp(q) for q in p)>230: continue
    for t in(-1,1):
        for a,b in zip(p,p[1:]):
            rows+=1
            l=math.dist(a,b)
            if l<5: continue
            tx,tz=(b[0]-a[0])/l,(b[1]-a[1])/l;u=1.5
            while u<l-3:
                fr=R.uniform(5.5,10.5) if w<4.6 else R.uniform(7,14); dp=R.uniform(9,15); m=(a[0]+tx*(u+fr/2),a[1]+tz*(u+fr/2)); old=core(m)<260
                if sp(m)>215 or u+fr>l+4: u+=fr;continue
                n=w+(1.75 if w<3 else 2.7 if old else 6.4)+dp/2
                if old or R.random()<.8: house(m[0]-tz*t*n,m[1]+tx*t*n,dp,fr,R.choices([2,3,4,5],[4,7,4,1])[0],math.atan2(tx,tz),rows)
                u+=fr+(.15 if old and R.random()<.85 else R.uniform(1.5,6))
            for q in range(int(l//19)):
                m=(a[0]+tx*(q+.5)*19,a[1]+tz*(q+.5)*19)
                for row in range(1,8 if core(m)<215 else 4):
                    if sp(m)<215 and R.random()<.8:
                        n=w+10+row*14.5+R.uniform(-1.5,1.5);house(m[0]-tz*t*n,m[1]+tx*t*n,R.uniform(10,13.5),R.uniform(10,16),R.choices([2,3,4],[5,5,2])[0],math.atan2(tx,tz)+R.uniform(-.05,.05))
# --- trees: in the parks, and along the lawns
for a,k,nm in green:
    p=P2(a);x0,x1=min(q[0] for q in p),max(q[0] for q in p);z0,z1=min(q[1] for q in p),max(q[1] for q in p)
    for _ in range(min(260,int((x1-x0)*(z1-z0)/170))):
        x,z=R.uniform(x0,x1),R.uniform(z0,z1)
        if inside((x,z),p) and clear(x,z,2) and free(x,z,2.5) and not bare(x,z) and not any(inside((x,z),q) for q in PLAZA): trees+=[round(x),round(z)];put(x,z,2)
for p in WOOD:
    x0,x1=min(q[0] for q in p),max(q[0] for q in p);z0,z1=min(q[1] for q in p),max(q[1] for q in p)
    for _ in range(int((x1-x0)*(z1-z0)/14)):
        x,z=R.uniform(x0,x1),R.uniform(z0,z1)
        if inside((x,z),p) and clear(x,z,1.5) and free(x,z,2.9) and not bare(x,z) and not any(inside((x,z),q) for q in PLAZA): trees+=[round(x),round(z)];put(x,z,2.9)
for _ in range(3000):
    x,z=R.uniform(-1834,-959),R.uniform(-4525,-3684)
    if inside((x,z),CAMPUS) and min(math.dist((x,z),l) for l in LN[::6])>90 and clear(x,z,2) and free(x,z,3.4) and not bare(x,z): trees+=[round(x),round(z)];put(x,z,3.6)
for _ in range(3600):                                        # shade between the houses
    l=R.choice(spine);a,b=R.choice(list(zip(l,l[1:])));u=R.random();x,z=a[0]+(b[0]-a[0])*u+R.uniform(-190,190),a[1]+(b[1]-a[1])*u+R.uniform(-190,190)
    if clear(x,z,1.8) and dry(x,z) and free(x,z,2.4) and not bare(x,z): trees+=[round(x),round(z)];put(x,z,3)
# --- Chowk bazaar: the lane from Gol Darwaza to Akbari Gate and the two lanes off it.  Runs last with its own numbers, so
# every house made above stays where it was
R=random.Random(1857);BZ0=len(gen)
MAIN=next(r[2] for r in roads if tuple(r[2][:2])==(-2077.8,-3942.1) or math.dist(r[2][:2],(-2078,-3942))<2); MAIN=P2(MAIN)
def after(p,d):                                              # the line without its first d metres
    for i,(a,b) in enumerate(zip(p,p[1:])):
        l=math.dist(a,b)
        if d<l: return [(a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l)]+p[i+1:]
        d-=l
BAZ=[after(MAIN,16)[:-3],[(-2203,-3908),(-2179,-3901),(-2163,-3929),(-2156,-3935),(-2143,-3932),(-2141,-3936),(-2121,-3930)],[(-2126,-3977),(-2133,-3968),(-2145,-3947),(-2206,-3979),(-2237,-3986),(-2250,-3983)]]
for a,b in zip(BAZ[0],BAZ[0][1:]):
    l=math.dist(a,b);tx,tz=(b[0]-a[0])/l,(b[1]-a[1])/l
    for t in(-1,1):
        rows+=1;u=1.
        while u<l-3:
            fr=R.uniform(5,8.5);dp=R.uniform(9,13);m=(a[0]+tx*(u+fr/2),a[1]+tz*(u+fr/2));n=4.25+dp/2
            house(m[0]-tz*t*n,m[1]+tx*t*n,dp,fr,R.choices([2,3,4],[4,6,3])[0],math.atan2(tx,tz),rows);u+=fr+.15
        for q in range(int(l//11)):
            m=(a[0]+tx*(q+.5)*11,a[1]+tz*(q+.5)*11)
            for row in range(1,8):
                n=12.5+row*13+R.uniform(-1.5,1.5);house(m[0]-tz*t*n,m[1]+tx*t*n,R.uniform(9,12),R.uniform(8.5,10.5),R.choices([2,3,4],[5,5,2])[0],math.atan2(tx,tz)+R.uniform(-.06,.06))
tal=next(p for i,t,p in W if i==214215449)[:-1]
out=dict(heritage=flat(HER),talab=flat(rdp(tal,3) if 0 else tal[::2]),spine=[flat(p) for p in spine],drop=drop,cob=cob,roads=roads,green=[[flat(p),'wood',''] for p in WOOD]+green+[[flat(rdp(CAMPUS,1)),'campus','']],plaza=[flat(p) for p in PLAZA],bazaar=[flat(p) for p in BAZ],bz0=BZ0,water=water,blds=blds,gen=gen,trees=trees)
open('../js/oldmap.js','w',encoding='utf8').write('// Map data (c) OpenStreetMap contributors, ODbL. Generated by tools/oldcity.py\nwindow.LKOLD='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n'+open('oldcity_merge.js',encoding='utf8').read())
print({k:len(v) for k,v in out.items() if k!='bz0'},'houses',len(gen)//7,os.path.getsize('../js/oldmap.js')//1024,'KB',mg[0],[D['roads'][i][2][:2] for i in drop])
