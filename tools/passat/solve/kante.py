# Muldenkante räumlich: symmetrische Punkte (±a, y, z) aus p03 und p12, Kante je Zeile über den stärksten Helligkeitssprung
import sys,json; sys.path.insert(0,'gen')
import numpy as np, cv2
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.optimize import least_squares
from tri import C,project
from hilf import tailM
W=[(.797,.531),(.762,.4905),(.724,.4495),(.688,.412),(.66,.376),(.645,.355)]; W.sort(); wy,wx=np.array(W).T
Y=np.arange(.645,.7901,.005); im={p:cv2.cvtColor(cv2.imread(f'ref/{p}_1920.jpg'),cv2.COLOR_BGR2GRAY).astype(float) for p in ('p03','p12')}; OB={}
for p in im:
    for s in (-1,1):
        r=[]
        for y in Y:
            a=s*np.interp(y,wy,wx)+(.007 if s>0 else .003)+np.arange(-.016,.016,.0004); v=0
            for dy in (-.004,-.002,0,.002,.004):
                da=s*(np.interp(y+dy,wy,wx)-np.interp(y,wy,wx)); uv=project(C[p],tailM(a+da,np.full(len(a),y+dy),0.,True))[0]; v=v+map_coordinates(im[p],[uv[:,1],uv[:,0]],order=1)
            g=gaussian_filter1d(v/5,6,order=1)*(-s)   # Mulde heller als der Rand
            g=g*(1 if p=='p03' or True else -1); i=np.argmax(g); r.append((a[i],g[i])); 
        OB[p,s]=np.array(r)
print('y      '+'  '.join(f'{p} {"L" if s<0 else "R"}' for p,s in OB))
for i,y in enumerate(Y):
    if i%3==0: print('%.3f '%y,'  '.join('%+.4f(%.1f)'%tuple(OB[k][i]) for k in OB))
UV={k:project(C[k[0]],tailM(v[:,0],Y,0.,True))[0] for k,v in OB.items()}
def F(q,full=False):
    n=len(Y); a,z=q[:n],q[n:2*n]; o=q[2*n:2*n+4].reshape(2,2); R=[]
    for j,p in enumerate(('p03','p12')):
        for s in (-1,1):
            # Kante als Linie: nur der Abstand quer zur Linie zählt
            uv=project(C[p],np.c_[s*a,Y,z])[0]+o[j]; L=UV[p,s]; t=np.gradient(L,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; R.append((uv-L)@np.zeros(2) if 0 else (uv-L)[:,0]*(-t[:,1])+(uv-L)[:,1]*t[:,0])
    if full: return R
    w=[1,1,.6,.6]; return np.concatenate([r*k for r,k in zip(R,w)]+[np.diff(z,3)*2e4,np.diff(a,3)*1e4,o[0]/.35,o[1]/1.2])
q0=np.r_[np.interp(Y,wy,wx),[float(tailM(a,y,0.,True)[2]) for a,y in zip(np.interp(Y,wy,wx),Y)],0,0,0,0]
r=least_squares(F,q0,x_scale='jac',loss='soft_l1'); n=len(Y); a,z=r.x[:n],r.x[n:2*n]; zt=np.array([float(tailM(b,y,0.,True)[2]) for b,y in zip(a,Y)]); R=F(r.x,True)
print('Versatz',r.x[2*n:].round(2),'rms px',[round(float(np.sqrt((v**2).mean())),2) for v in R])
for i in range(0,n,3): print('y %.3f  a %.4f  z %.4f  TAIL %.4f  Unterschied %+.1f mm'%(Y[i],a[i],z[i],zt[i],(z[i]-zt[i])*1000))
json.dump([[float(b),float(y),float(c)] for b,y,c in zip(a,Y,z)],open('kante.json','w'))
