# schwarzer Spalt zwischen Türleiste und Schweller: Ober- und Unterkante in p02 und p03, daraus Höhe (Tiefe aus den Fugenpunkten A, B, C)
from fugeA import *
Dm=lambda t: np.interp(t,[1.9866,3.0444,3.68],[-.0231,-.0387,-.0300])
def spalt(ph,t,y0):
    I=cv2.cvtColor(cv2.imread(f'ref/{ph}_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); P=PATH.pos(t,Dm(t),y0); uv=project(C[ph],P)[0]; u=np.arange(-9,9.01,.1); V=map_coordinates(I,[(uv[:,1][:,None]+u+.5)*2-.5,np.repeat((uv[:,0][:,None]+.5)*2-.5,len(u),1)],order=1); V=gaussian_filter1d(V,1.0,axis=0); o=[];w=[]
    for v in V:
        k=int(np.argmin(v+3*np.abs(u))); lo=v[k]; a=v[max(k-30,0):k].max() if k>3 else lo; b=v[k:k+30].max(); ha,hb=(lo+a)/2,(lo+b)/2
        i=k
        while i>0 and v[i]<ha: i-=1
        j=k
        while j<len(v)-1 and v[j]<hb: j+=1
        o.append(u[i]); w.append(u[j])
    return uv,np.array(o),np.array(w),V
t=np.linspace(2.05,3.58,18); y0=side.SCO(t); R={}
for ph in ('p02','p03'):
    uv,o,w,V=spalt(ph,t,y0); Q=[]
    for e in (o,w):
        q=uv+np.c_[0*e,e]; er,d=ray(C[ph],q); er=np.atleast_2d(er)[0]
        # Höhe auf der Ebene im Abstand Dm
        yy=y0.copy()
        for _ in range(8):
            X=PATH.pos(t,Dm(t),yy); w_=X-er; m=((w_*d).sum(1))[:,None]*d+er; yy=yy+(m-X)[:,1]
        Q.append(yy)
    R[ph]=Q
print('  t     SCO     Oberkante p02 p03      Unterkante p02 p03   (mm gegen SCO)'); 
for i in range(len(t)): print('%.3f  %.4f   %+.1f %+.1f    %+.1f %+.1f'%(t[i],y0[i],*((np.array([R['p02'][0][i],R['p03'][0][i],R['p02'][1][i],R['p03'][1][i]])-y0[i])*1e3)))
