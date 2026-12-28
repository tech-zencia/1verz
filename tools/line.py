import json,math
from track import *
def chain(ids,start):
    out=[start]
    for i in ids:
        g=W[i]
        if math.dist(g[0],out[-1])>math.dist(g[-1],out[-1]): g=g[::-1]
        out+=[p for p in g if math.dist(p,out[-1])>.5]
    return out
A=chain([858376212,858337544,858337543,610019335,915382988,915382989,1050738579,1050738578,1455737113],(-4500,7063))
B=chain([1455737114,858376203,858337547,588271863,687548295,687493151,508447546,1455737112],(-4400,7058))
def resample(p,d):
    out=[p[0]];acc=0;a=p[0]
    for b in p[1:]:
        L=math.dist(a,b)
        while acc+L>=d:
            t=(d-acc)/L; a=(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t); out.append(a); L=math.dist(a,b); acc=0
        acc+=L; a=b
    return out
def smooth(p,sig):
    r=int(3*sig); w=[math.exp(-k*k/2/sig/sig) for k in range(-r,r+1)]; out=[]
    n=len(p)
    for i in range(n):
        rr=min(r,i,n-1-i); ws=w[r-rr:r+rr+1]; q=sum(ws)
        out.append(tuple(sum(ws[k+rr]*p[i+k][c] for k in range(-rr,rr+1))/q for c in(0,1)))
    return out
def proj(p,L):
    best=(1e9,0,0);s=0
    for a,b in zip(L,L[1:]):
        dx,dy=b[0]-a[0],b[1]-a[1];l=math.hypot(dx,dy)
        t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l/l)); d=math.dist(p,(a[0]+t*dx,a[1]+t*dy))
        if d<best[0]: best=(d,s+t*l,((p[0]-a[0])*dy-(p[1]-a[1])*dx)/l)
        s+=l
    return best
RA=resample(A,10)
C=[]
for p in RA:   # centreline = midway between both tracks
    d,s,side=proj(p,B)
    acc=0
    for a,b in zip(B,B[1:]):
        l=math.dist(a,b)
        if acc+l>=s: t=(s-acc)/l; q=(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);break
        acc+=l
    C.append(((p[0]+q[0])/2,(p[1]+q[1])/2) if d<30 else p)
C=resample(smooth(resample(C,10),3),10)
ST=[]
for e in E:
    if e['type']=='node':
        p=xy(e); d,s,_=proj(p,C); gA=proj(p,A)[0]; gB=proj(p,B)[0]
        ST.append([s,e['tags'].get('name'),e['tags'].get('name:hi'),round(d,1),round(proj(C[min(int(s/10),len(C)-1)],A)[0]+proj(C[min(int(s/10),len(C)-1)],B)[0],1)])
ST.sort(key=lambda a:a[0])
if __name__=='__main__':
    import sys; sys.stdout.reconfigure(encoding='utf8')
    print(len(C)*10)
    for a,b in zip(ST,[None]+ST): print(round(a[0]),round(a[0]-(b[0] if b else 0)),*a[1:])
    R=[]
    for i in range(3,len(C)-3):
        a,b,c=C[i-3],C[i],C[i+3]
        cr=abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))
        R.append((round(math.dist(a,b)*math.dist(b,c)*math.dist(a,c)/2/max(cr,1e-6)),i*10))
    print('min radii',sorted(R)[:25])
    for n,p in(('portalS',(-300,-294)),('portalN',(994,-2345)),('airportportal',(-4971,7068))): print(n,round(proj(p,C)[1]))
