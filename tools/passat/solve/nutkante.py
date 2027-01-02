# Nut zwischen Türunterkante und Leiste: dunkle Linie in p02 und p03, Ober- und Unterkante in mm über LEI
from fugeA import *
def nut(ph,t,y0,D):
    I=cv2.cvtColor(cv2.imread(f'ref/{ph}_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); P=PATH.pos(t,D,y0); uv=project(C[ph],P)[0]; u=np.arange(-9,9.01,.1); V=map_coordinates(I,[(uv[:,1][:,None]+u+.5)*2-.5,np.repeat((uv[:,0][:,None]+.5)*2-.5,len(u),1)],order=1); V=gaussian_filter1d(V,1.5,axis=0); o=[];w=[];tief=[]
    for v in V:
        k=int(np.argmin(v+2.5*np.abs(u+1))); lo=v[k]; a=np.median(v[max(k-45,0):max(k-20,1)]); b=v[k:k+35].max(); i=k
        while i>0 and v[i]<(lo+a)/2: i-=1
        j=k
        while j<len(v)-1 and v[j]<(lo+b)/2: j+=1
        o.append(u[i]); w.append(u[j]); tief.append((lo,a,b))
    return uv,np.array(o),np.array(w),np.array(tief)
t=np.linspace(2.05,3.66,18); y0=side.LEI(t)+.006; D=side.dLEI(t)+.0005; R={}
for ph in ('p02','p03'):
    uv,o,w,T=nut(ph,t,y0,D); Q=[]
    for e in (o,w):
        q=uv+np.c_[0*e,e]; er,d=ray(C[ph],q); er=np.atleast_2d(er)[0]; yy=y0.copy()
        for _ in range(8): X=PATH.pos(t,D,yy); m=(((X-er)*d).sum(1))[:,None]*d+er; yy=yy+(m-X)[:,1]
        Q.append((yy-side.LEI(t))*1e3)
    R[ph]=(Q,T)
print('  t     Türkante p02 p03     Leistenkante p02 p03  (mm über LEI)   Helligkeit Nut/Tür/Leiste p02 | p03')
for i in range(len(t)): print('%.3f   %+.1f %+.1f    %+.1f %+.1f     %s | %s'%(t[i],R['p02'][0][0][i],R['p03'][0][0][i],R['p02'][0][1][i],R['p03'][0][1][i],R['p02'][1][i].round(),R['p03'][1][i].round()))
