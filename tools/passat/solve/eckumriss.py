# Umriss der hinteren Ecken in p02 (links), p12 (rechts), p03 (rechts): Bildkante je Zeile gegen den Berührpunkt der Modellfläche
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S, rear as R
from tri import C, project
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
t=np.linspace(4.66,5.62,321); q=np.linspace(-.17,.26,216); T,Q=np.meshgrid(t,q,indexing='ij'); P=R._bp(T,Q)
def modell(ph,s,vv,P=P):
    u=px(ph,P*[s,1,1]); o=[]
    for v in vv:
        i=np.where(abs(u[:,1]-v)<1.2)[0]
        if not len(i): o.append((np.nan,)*5); continue
        j=i[np.argmax(u[i,0])]; o.append((u[j,0],T.ravel()[j],Q.ravel()[j],P[j,1],P[j,2]))
    return np.array(o)
def bild(ph):
    import os; f='ref/%s_3840.jpg'%ph; k=2.; 
    if not os.path.exists(f): f='ref/%s_1920.jpg'%ph; k=1.
    return cv2.imread(f).astype(np.float32),k
if __name__=='__main__':
    for ph,s in (('p02',1),('p12',-1),('p03',-1)):
        u=px(ph,P*[s,1,1]); a,b=u[:,1].min(),u[:,1].max(); print(ph,'Bereich',u.min(0).round(0),u.max(0).round(0)); vv=np.linspace(a+4,b-4,10); [print('  v %.0f u %.1f t %.3f q %.3f y %.3f z %.3f'%(v,*m)) for v,m in zip(vv,modell(ph,s,vv))]
