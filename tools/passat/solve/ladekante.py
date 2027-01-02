# Ladekante: Kante E (Außenhaut -> Rinne) in p03 und p11 auf der bisherigen Modellfläche suchen; Querschnitte
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import rear as R
from rear import *
from tri import C, project
E3=np.array([(1283,603.5),(1290,607.2),(1300,612.7),(1310,618),(1317,621.5),(1325,625.8),(1330,628),(1340,631.2),(1350,632.8),(1360,633.3),(1370,633.2),(1390,632.3),(1420,630.6),(1450,628.6),(1490,626.4),(1530,624.2)],float)-.5
E11=np.array([(560,953.3),(580,955.2),(600,957.2),(620,959.7),(640,961.5),(660,962.7),(680,963),(690,962.5),(700,960.5),(710,958.2),(720,954.5),(730,950.6),(740,945.5),(750,939.5),(755,936.5),(762,931.5),(775,922.5),(790,910.5),(800,903.8),(808,899)],float)-.5
def pj(ph,P,seite=1): return np.array(project(C[ph],np.asarray(P)*[seite,1,1])[0]).reshape(-1,2)
def treff(ph,uv,seite=1):
    t=np.linspace(5.34,TE,110); q=np.linspace(-.01,QH,140); T,Q=np.meshgrid(t,q,indexing='ij'); P=bmpS(T.ravel(),Q.ravel())[0]; z=pj(ph,P,seite); o=[]
    for p in uv: i=np.linalg.norm(z-p,axis=1).argmin(); o.append((T.ravel()[i],Q.ravel()[i],*P[i],np.linalg.norm(z[i]-p)))
    return np.array(o)
if __name__=='__main__':
    np.set_printoptions(linewidth=200,suppress=True)
    print('Querschnitte (Höhe y, Tiefe z in mm)')
    for t in (5.40,5.44,5.50,5.56,5.70,5.90,TE): q=np.r_[-.02,-.01,np.linspace(0,QH,12)]; P=bmpS(np.full(len(q),t),q)[0]; print('t %.2f x %.3f'%(t,P[0,0]),' '.join('(%.1f,%.1f)'%(a*1e3,b*1e3) for a,b in zip(P[:,1],P[:,2])))
    a=treff('p03',E3); print('p03 E auf der Modellfläche: t,q,x,y,z,Fehler'); print(a.round(4)[:, [0,1,3,4,5]])
    b=treff('p11',E11,-1); print('p11 E'); print(b.round(4)[:, [0,1,3,4,5]])
