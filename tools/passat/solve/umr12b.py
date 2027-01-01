# Umriss vorderer Kotflügel in p12: Foto gegen Modell je Zeile; schreibt /dev/shm/u12.npy (x,y des Fotoumrisses)
import sys,os; sys.argv=['x']; exec(open('formlicht.py').read().split("if __name__=='__main__':")[0].replace("print(","(lambda *a,**k: None)("))
from spur2 import bild
g,s=bild('p12'); g=cv2.GaussianBlur(g,(0,0),.5)
def umr(k,ph='p12',n0=None):
    P=(P0+k[...,None]*e); sel=(tg>.95)&(tg<2.3); uv=project(C[ph],P[sel].reshape(-1,3))[0]; U=uv[:,0].reshape(sel.sum(),m); V=uv[:,1].reshape(sel.sum(),m); rows=np.arange(612,800,2); X=np.full(len(rows),np.nan); Z=np.full(len(rows),np.nan); Y_=np.full(len(rows),np.nan)
    for j,v in enumerate(rows):      # entlang jeder Gitterspalte (t fest) die Stelle mit Bildzeile v suchen, davon das kleinste u
        b=None
        for i in range(0,V.shape[0]):
            q=V[i]; w=np.where((q[:-1]-v)*(q[1:]-v)<=0)[0]
            for a in w:
                f=(v-q[a])/(q[a+1]-q[a]+1e-12); u=U[i,a]+(U[i,a+1]-U[i,a])*f
                if b is None or u<b[0]: b=(u,P[sel][i,a,2],P[sel][i,a,1])
        if b: X[j],Z[j],Y_[j]=b
    return rows,X,Z,Y_
z0=np.load('/dev/shm/fl_haube1.npz'); z1=np.load('formlicht.npz'); r,X0,Z0,Y0=umr(ges(z0['K'],z0['J'])); r,X1,Z1,Y1=umr(ges(z1['K'],z1['J'])); M=[]
for v,x in zip(r,X1):
    o=np.arange(-5,5.01,.1); row=cv2.remap(g,((x+o)*s+(s-1)/2)[None].astype(np.float32),np.full((1,len(o)),v*s+(s-1)/2,np.float32),cv2.INTER_LINEAR)[0]; lo=np.median(row[:12]); hi=row[40:].max() if v>690 else np.median(row[-15:]); th=(lo+hi)/2; w=np.where((row[:-1]<th)&(row[1:]>=th))[0]; M.append(x+o[w[0]]+.1*(th-row[w[0]])/(row[w[0]+1]-row[w[0]]) if len(w) else np.nan)
M=np.array(M); pass
import builtins
for i in range(0,len(r),4): builtins.print(r[i],'Foto %.1f  alt %+.1f neu %+.1f px   z %.2f y %.3f'%(M[i],X0[i]-M[i],X1[i]-M[i],Z1[i],Y1[i]))
