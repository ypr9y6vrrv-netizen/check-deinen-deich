import sys; sys.path.insert(0,'gen')
import numpy as np
from fuge import A,B,abst,MIR
from tri import C, project, ray
from side import *; import lines as L
np.set_printoptions(suppress=True,linewidth=170,precision=4)
def schnitt(ph,uv,dd):
    """Sehstrahlen mit der Kotflügelfläche (um dd(t) Meter nach innen versetzt) schneiden -> Raumpunkte"""
    e,d=ray(C[ph],uv); k=np.full(len(d),7.5)
    for it in range(60):
        P=e+d*k[:,None]; t,y,o=td(P); f=o-Dfen(t,y)-dd(t); P2=e+d*(k+1e-3)[:,None]; t2,y2,o2=td(P2); g=(o2-Dfen(t2,y2)-dd(t2)-f)/1e-3; k=k-np.clip(f/np.where(np.abs(g)<.05,.05*np.sign(g+1e-12),g),-.05,.05)
    return e+d*k[:,None],f
if __name__=='__main__':
    hg=sp([q for q in L.HGAP if q[0]<1.9],.004)
    for nm,dd in (('0',lambda t:0*t),('-4 mm',lambda t: np.interp(t,[1.70,1.76,1.80,1.86,1.886],[0,-.002,-.004,-.004,0]))):
        P,f=schnitt('p02',A,dd); t,y,_=td(P); r=abst(project(C['p00'],P*MIR)[0],B); print(nm); 
        for i in range(0,len(A),12): j=np.argmin(np.hypot(hg[:,0]-t[i],hg[:,1]-y[i])); print(A[i].round(1),'t %.4f y %.4f  (z %.3f) alt-Abst %.1f mm   p00 %.2f px  rest %.1e'%(t[i],y[i],P[i,2],np.hypot(hg[j,0]-t[i],hg[j,1]-y[i])*1000,r[i],f[i]))
    print([tuple(round(float(v),4) for v in q) for q in L.HGAP if q[0]>1.5])
