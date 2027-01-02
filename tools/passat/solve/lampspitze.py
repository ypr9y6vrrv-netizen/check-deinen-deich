# Lage der oberen Leuchtenkante und des Kotflügelumrisses: Foto p23 (von vorn, beide Seiten) gegen die Sehstrahlen von p02
import sys,os; sys.path.append(os.path.abspath('.')); sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, cv2; import side; from geo import *; import lines as L; from tri import C, project, ray
from scipy.ndimage import map_coordinates, gaussian_filter
np.set_printoptions(suppress=True,linewidth=170,precision=2)
def fang(Q,win,quer=True,sm=1.2,dunkel=False):
    """Punkte auf die Bildkante (oder dunkle Linie) ziehen, quer zur Linie"""
    I=cv2.imread('ref/p23_3840.jpg').astype(np.float32); I=np.stack([gaussian_filter(I[...,c],sm) for c in range(3)],-1); Q=np.array(Q,float); q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; s=np.linspace(0,q[-1],max(6,int(q[-1]/6))); P=np.c_[np.interp(s,q,Q[:,0]),np.interp(s,q,Q[:,1])]; T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; u=np.arange(-win,win+.01,.25); out=[]
    for p,m in zip(P,N):
        w=p+m*u[:,None]; v=np.stack([map_coordinates(I[...,c],[(w[:,1]+.5)*2-.5,(w[:,0]+.5)*2-.5],order=1,mode='nearest') for c in range(3)],-1)
        g=-v.sum(1) if dunkel else np.linalg.norm(np.gradient(v,u,axis=0),axis=1); i=int(np.argmax((g-g.min())*(1-.5*(u/win)**2))); out.append(p+m*u[i])
    return np.array(out)
SIL={'l':[(193.7,655.5),(183.1,675.7),(165.8,693.9),(154.3,706.4),(135.1,727.5),(112.1,752.4),(96.8,771.6),(86.2,785.0),(81.4,794.6),(73.7,811.9),(66.1,833.0),(58.4,852.2),(53.6,871.4),(48.8,890.6),(44.9,907.8),(42.1,923.2),(39.2,940.0)],
     'r':[(1740.4,671.8),(1759.6,700.6),(1771,710),(1786.4,727.5),(1809.5,750.5),(1828.7,771.6),(1840.2,787),(1847.3,799.4),(1853.6,813.8),(1861.3,831.1),(1868,848.4),(1874.7,867.5),(1880.5,886.7),(1886.2,909.8),(1890,927),(1893.9,943)]}
OB={'l':[(85.5,855),(88.1,863.7),(90,875.2),(94.8,888.7),(102.5,902.1),(114,913.6),(127.5,923.2),(142.8,931.8),(151,934.5)],'r':[(1853.0,850),(1854.2,863.7),(1853.6,875.2),(1849.8,888.7),(1842.1,900.2),(1828.7,911.7),(1813.3,921.3),(1804.5,925.8)]}
if __name__=='__main__':
    S={k:fang(v,4.) for k,v in SIL.items()}; O={k:fang(v,2.5,dunkel=True,sm=.8) for k,v in OB.items()}
    for n,A,B in (('Umriss',SIL,S),('Oberkante',OB,O)):
        for k in 'lr': q=B[k]; print(n,k,' '.join(f'({a:.1f},{b:.1f})' for a,b in q[::2]))
    np.savez('p23kanten.npz',sl=S['l'],sr=S['r'],ol=O['l'],or_=O['r'])
    im=cv2.imread('ref/p23_3840.jpg'); k=7; T=[]
    for (x0,y0,x1,y1),kk in (((20,620,200,1000),'l'),((1740,620,1920,1000),'r')):
        a=cv2.resize(im[y0*2:y1*2,x0*2:x1*2],None,fx=k/2,fy=k/2,interpolation=cv2.INTER_CUBIC); a=(255*(a/255.)**.6).astype(np.uint8)
        for Q,c in ((S[kk],(0,255,0)),(O[kk],(0,0,255))):
            for x,y in Q: cv2.circle(a,(int((x-x0+.0)*k),int((y-y0)*k)),3,c,-1)
        T.append(a)
    cv2.imwrite('ma.png',np.hstack(T))
