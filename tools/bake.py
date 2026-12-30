"""Turns OpenStreetMap extracts (tools/osm/*.json) into ../mapdata.js for the game.  Run: python bake.py"""
import json,math,os,random
from track import *
import line
R=random.Random(1857)
C=line.C; ST=line.ST
def load(n):
    f='osm/%s.json'%n
    return json.load(open(f,encoding='utf8'))['elements'] if os.path.exists(f) else []
def geo(g): return [xy(p) for p in g if p]
def rdp(p,e):
    if len(p)<3: return p
    a,b=p[0],p[-1];dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy)
    m,k=0,0
    for i in range(1,len(p)-1):
        d=abs((p[i][0]-a[0])*dy-(p[i][1]-a[1])*dx)/l if l>1e-6 else math.dist(p[i],a)
        if d>m:m,k=d,i
    return rdp(p[:k+1],e)[:-1]+rdp(p[k:],e) if m>e else [a,b]
def ring(p,e=2):
    if len(p)>3 and math.dist(p[0],p[-1])<.5:p=p[:-1]
    if len(p)<4:return p
    h=len(p)//2
    return rdp(p[:h+1],e)[:-1]+rdp(p[h:]+[p[0]],e)[:-1]
def flat(p): return [round(v,1) for q in p for v in q]
# --- spatial hash of the centreline
G={}
for i,p in enumerate(C): G.setdefault((int(p[0]//200),int(p[1]//200)),[]).append(i)
def near(p,rad=1):
    b=(1e9,-1);k=(int(p[0]//200),int(p[1]//200))
    for i in range(-rad,rad+1):
        for j in range(-rad,rad+1):
            for q in G.get((k[0]+i,k[1]+j),()):
                d=math.dist(p,C[q])
                if d<b[0]:b=(d,q)
    return b
def join(ws):
    ws=[w[:] for w in ws if len(w)>1];out=[]
    while ws:
        r=ws.pop();go=True
        while go and math.dist(r[0],r[-1])>1:
            go=False
            for i,w in enumerate(ws):
                if math.dist(w[0],r[-1])<1: r+=w[1:]
                elif math.dist(w[-1],r[-1])<1: r+=w[::-1][1:]
                else: continue
                ws.pop(i);go=True;break
        out.append(r)
    return out
def area(p): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1])))/2
def inside(p,r):
    c=False
    for a,b in zip(r,r[1:]+r[:1]):
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]: c=not c
    return c
# --- roads
W0={'trunk':11,'primary':10,'secondary':9,'tertiary':7}
roads=[]
for e in load('roads'):
    if e['type']!='way':continue
    t=e['tags'];p=rdp(geo(e['geometry']),1.2)
    if t.get('tunnel')=='yes':continue
    w=W0[t['highway']]
    if t.get('oneway')!='yes' and t['highway'] in('trunk','primary'): w+=4
    roads.append(dict(p=p,w=w,o=1 if t.get('oneway')=='yes' else 0,n=t.get('name','')))
rail=[rdp(geo(e['geometry']),1) for e in load('rail') if e['type']=='way']
# --- water / green
water=[];green=[];named=[]
for e in load('nat')+load('natrel'):
    t=e.get('tags',{})
    if e['type']=='relation': rs=join([geo(m['geometry']) for m in e.get('members',[]) if m.get('role')=='outer' and 'geometry' in m])
    elif 'geometry' in e: rs=[geo(e['geometry'])]
    else: continue
    if 'waterway' in t:
        if t['waterway']=='canal': roads.append(dict(p=rdp(rs[0],2),w=9,o=2,n=t.get('name','')))
        elif t.get('name'): roads.append(dict(p=rdp(rs[0],2),w=0,o=3,n=t['name']))
        continue
    for r in rs:
        if len(r)<4 or area(r)<400:continue
        if t.get('natural')=='water': water.append(ring(r,2.5))
        else:
            if min(near(q,3)[0] for q in r[::max(1,len(r)//12)])>1200: continue
            green.append((ring(r),t.get('leisure'),t.get('name:en') or t.get('name','')))
# --- buildings from OSM
blds=[];occ={}
def put(x,z,r):
    occ.setdefault((int(x//60),int(z//60)),[]).append((x,z,r))
def free(x,z,r):
    k=(int(x//60),int(z//60))
    return all((x-a)**2+(z-b)**2>(r+c)**2 for i in(-1,0,1) for j in(-1,0,1) for a,b,c in occ.get((k[0]+i,k[1]+j),()))
stn=[C[min(len(C)-1,int(s[0]/10))] for s in ST]
for e in load('bld'):
    if e['type']!='way':continue
    t=e['tags']; p=geo(e['geometry'])[:-1]; a=area(p)
    if len(p)<3 or a<25 or t['building'] in('train_station','roof') and not t.get('name'): continue
    c=(sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p))
    n=t.get('name:en') or t.get('name','')
    if min(near(q)[0] for q in p)<9.5: continue            # metro stations are modelled by the game itself
    h=float(t['building:levels'])*3.3 if t.get('building:levels','').isdigit() else 0
    if not h: h={'house':6.5,'school':10,'college':12,'commercial':13}.get(t['building'],R.choice([7,10,10,13,16]))
    r=max(math.dist(q,c) for q in p)
    blds.append([flat(p),round(h,1),n]); put(*c,min(r,55))
    if r>40:
        for q in line.resample(p+[p[0]],25): put(*q,12)
# --- landmarks to call out while driving
seen=set();marks=[]
def mark(n,c,maxd):
    d,i=near(c,3)
    if n and n not in seen and d<maxd: seen.add(n); marks.append([i*10,1 if line.proj(c,C)[2]<0 else -1,n])
KEEP=('Charbagh','Terminal 3','Vidhan','GPO','Raj Bhawan','Phoenix','Quila','Chapel','Hindi Bhawan','Canning','Isabella','Lok Bhawan','Akashvani','Metro Depot','Jama Masjid')
for b in blds:
    if any(k in b[2] for k in KEEP): mark(b[2],(b[0][0],b[0][1]),400)
for r,k,n in green:
    if area(r)>25000: mark(n,(sum(q[0] for q in r)/len(r),sum(q[1] for q in r)/len(r)),500)
marks.sort()
# --- road / rail / water masks for generated buildings
rg={}
for r in roads:
    if r['o']==3:continue
    for q in line.resample(r['p'],8) if len(r['p'])>1 else []: rg.setdefault((int(q[0]//40),int(q[1]//40)),[]).append((*q,r['w']/2))
for r in rail:
    for q in line.resample(r,8): rg.setdefault((int(q[0]//40),int(q[1]//40)),[]).append((*q,5))
yard=[geo(e['geometry']) for e in E if e['type']=='way' and e['tags'].get('service')=='yard']
for r in yard:
    for q in line.resample(r,8): rg.setdefault((int(q[0]//40),int(q[1]//40)),[]).append((*q,5))
def clear(x,z,r):
    k=(int(x//40),int(z//40))
    return all((x-a)**2+(z-b)**2>(r+w+1.5)**2 for i in(-1,0,1) for j in(-1,0,1) for a,b,w in rg.get((k[0]+i,k[1]+j),()))
polys=[(r,min(q[0] for q in r),max(q[0] for q in r),min(q[1] for q in r),max(q[1] for q in r)) for r in water+[g[0] for g in green]]
def dry(x,z): return not any(a-9<x<b+9 and c-9<z<d+9 and any(inside((x+i,z+j),r) for i,j in((0,0),(9,0),(-9,0),(0,9),(0,-9))) for r,a,b,c,d in polys)
gen=[];trees=[]
for i in range(2,len(C)-2):
    p=C[i];q=C[i+1];l=math.dist(p,q);tx,tz=(q[0]-p[0])/l,(q[1]-p[1])/l
    dens=1 if 5000<i*10<21600 else .75
    if i*10<1700: dens=.18                                    # airfield end is open land
    for side in(-1,1):
        for row in range(7):
            if R.random()>dens*(.95-.07*row):continue
            n=side*(19+row*19+R.uniform(-3,6)); u=R.uniform(-5,5)
            x,z=p[0]+tx*u-tz*n,p[1]+tz*u+tx*n
            w,d=R.uniform(9,17),R.uniform(9,16);r=max(w,d)*.56
            if near((x,z))[0]<r+8 or not free(x,z,r*.92) or not clear(x,z,r*.8) or not dry(x,z):continue
            f=R.choices([2,3,4,5,7,10],[3,6,6,3,1.2,.5] if row<3 else [5,7,3,1,.3,.1])[0]
            gen.append([round(x),round(z),round(w,1),round(d,1),f,round(math.atan2(tx,tz)+R.uniform(-.04,.04),2),R.randrange(6)]);put(x,z,r)
        for _ in range(2):
            n=side*R.uniform(13,130); x,z=p[0]-tz*n,p[1]+tx*n
            if near((x,z))[0]>11 and free(x,z,2.2) and clear(x,z,1.2) and not any(inside((x,z),w) for w in water): trees.append((round(x),round(z)));put(x,z,1.5)
for r,k,n in green:
    if k=='stadium':continue
    a=area(r);x0,x1=min(q[0] for q in r),max(q[0] for q in r);z0,z1=min(q[1] for q in r),max(q[1] for q in r)
    for _ in range(min(160,int((x1-x0)*(z1-z0)/420))):
        x,z=R.uniform(x0,x1),R.uniform(z0,z1);m=near((x,z),3)[0]
        if 11<m<600 and inside((x,z),r) and clear(x,z,1.5) and free(x,z,2.5): trees.append((round(x),round(z)));put(x,z,2)
names={'Chaudhary Charan Singh International Airport':('CCS Airport','चौधरी चरण सिंह हवाई अड्डा'),'Charbagh Railway Station':('Charbagh','चारबाग'),'KD Singh Babu Stadium':('KD Singh Babu Stadium','के.डी. सिंह बाबू स्टेडियम'),'Alambagh':('Alambagh','आलमबाग')}
out=dict(line=flat(C),stations=[[round(s[0]),*names.get(s[1],(s[1],s[2]))] for s in ST],
 roads=[[r['w'],r['o'],flat(r['p']),r['n']] for r in roads if len(r['p'])>1],rail=[flat(r) for r in rail],yard=[flat(rdp(r,.5)) for r in yard],
 water=[flat(r) for r in water if len(r)>2],green=[[flat(r),k,n] for r,k,n in green if len(r)>2],blds=blds,gen=[v for g in gen for v in g],trees=[v for t in trees for v in t],marks=marks)
open('../js/mapdata.js','w',encoding='utf8').write('// Map data (c) OpenStreetMap contributors, ODbL. Generated by tools/bake.py\nwindow.LKO='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
print({k:len(v) for k,v in out.items()},os.path.getsize('../js/mapdata.js')//1024,'KB'); print(json.dumps(marks))
