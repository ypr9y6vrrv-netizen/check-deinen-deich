# Hinterkante der Haube: gemessene Bildkante in p02/p00/p23 gegen die Kante des Modells
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d, map_coordinates
from tri import C, ray, project
from top import HOOD, WIND, sp
def spalte(ph,X,y0,w=5,sg=.8,sign=-1,hi=True):
    """zu jeder Bildspalte die Zeile mit dem stärksten Helligkeitssprung nahe y0(x)"""
    import os; f=f'ref/{ph}_3840.jpg'; k=2. if os.path.exists(f) else 1.; I=cv2.cvtColor(cv2.imread(f if k==2 else f'ref/{ph}_1920.jpg'),cv2.COLOR_BGR2GRAY).astype(float); d=.1; e=np.arange(-w,w+1e-9,d); R=[];S=[]
    for x in X:
        y=y0(x)+e; v=sum(map_coordinates(I,[(y+.5)*k-.5,np.full(len(y),(x+q+.5)*k-.5)],order=1) for q in np.linspace(-1.5,1.5,7))/7; g=gaussian_filter1d(v,sg/d,order=1)/d*(-sign if 0 else 1); g=g*sign if sign else np.abs(g); i=np.argmax(g); R.append(y[i]); S.append(g[i])
    return np.array(R),np.array(S)
if __name__=='__main__':
    gp=sp([(-.972,.7412),(-1.007,.712),(-1.019,.685),(-1.025,.64),(-1.034,.559),(-1.0475,.433),(-1.0655,.28),(-1.079,.154),(-1.0925,.064),(-1.095,0)],.02)
    P=np.c_[-gp[:,1],HOOD(gp[:,0],gp[:,1]),gp[:,0]]; M=P*[-1,1,1]; P=np.r_[P,M[::-1][1:]]
    for ph in ('p02','p00','p23'):
        uv=project(C[ph],P if ph!='p00' else P)[0]; o=np.argsort(uv[:,0]); U=uv[o]; X=np.linspace(U[0,0]+2,U[-1,0]-2,26); f=lambda x: np.interp(x,U[:,0],U[:,1]); 
        for sgn in (1,-1):
            r,s=spalte(ph,X,f,w=6,sign=sgn); print(ph,'Sprung',sgn); print('  ',' '.join('%d:%+.1f(%.0f)'%(x,a-f(x),b) for x,a,b in zip(X,r,s)))
