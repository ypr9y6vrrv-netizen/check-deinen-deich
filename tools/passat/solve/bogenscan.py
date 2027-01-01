# Radlaufkanten vorn und hinten: je Foto quer zur Linie abtasten: Ecke Haut/Umschlag (erster Abfall) und Ecke Umschlag/schwarz; Ecken räumlich bestimmen
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
import fugeC2 as F; from geo import *; import side as S; from tri import C, project
import lines as Ln
IM={p:cv2.cvtColor(cv2.imread('ref/%s_3840.jpg'%p),cv2.COLOR_BGR2GRAY).astype(np.float32) for p in ('p02','p03')}
def px(ph,P): q=project(C[ph],np.atleast_2d(P)); q=np.array(q[0]) if isinstance(q,tuple) else np.array(q); return q.reshape(-1,2) if q.shape[-1]==2 else q.T
def scan(ph,Q,rad,a=12,b=16):
    """Q (t,y)-Linie; rad = Radmitte (t,y): Richtung nach innen. Gibt Bildpunkte der Ecke und der Schwarzgrenze"""
    P=S.fend(Q[:,0],Q[:,1])[0]; u=px(ph,P); M=px(ph,S.fend(np.array([rad[0]]),np.array([rad[1]]))[0])[0]; d=np.gradient(u,axis=0); n=np.c_[-d[:,1],d[:,0]]; n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; n*=np.sign(((M-u)*n).sum(1))[:,None]
    s=np.arange(-a,b,.125); E,I=[],[]
    for p,m in zip(u,n):
        X=p+s[:,None]*m; v=cv2.remap(IM[ph],(X[:,0]*2+.5).astype(np.float32)[None],(X[:,1]*2+.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0]; v=np.convolve(np.pad(v,2,'edge'),np.ones(5)/5,'valid')
        # Schwarzgrenze: erster Punkt unter 45 % des Hautwerts; Ecke: letzter Punkt davor über 84 %
        L=np.median(v[:24]); k=np.where(v<.40*L)[0]
        if L<90 or not len(k): E.append([np.nan]*2); I.append([np.nan]*2); continue
        k=k[0]; L1=np.median(v[max(0,k-60):max(1,k-36)]) if k>60 else L; j=np.where(v[:k]>.84*max(L1,.75*L))[0]; j=j[-1] if len(j) else k; E.append(p+s[j]*m); I.append(p+s[k]*m)
    return u,np.array(E),np.array(I)
if __name__=='__main__':
    vorn=sp(Ln.ARF,.008); vorn=vorn[vorn[:,0]<1.47]; vorn=np.r_[vorn,sp(Ln.ARF2,.008)[1:]] if vorn[-1,0]>1.25 else vorn; vorn=vorn[vorn[:,1]>.315]
    hint=sp(Ln.ARR,.008); hv=hint[hint[:,0]<4.24]; hh=np.r_[hint[hint[:,0]>=4.24],sp(Ln.ARR2,.008)[1:]]
    for nm,Q,rad in (('vorn, vorderer Teil',vorn,(1.479,.325)),('hinten, vorderer Teil',hv,(4.265,.325)),('hinten, hinterer Teil',hh,(4.265,.325))):
        print('---',nm); u2,E2,I2=scan('p02',Q,rad); u3,E3,I3=scan('p03',Q,rad); ab=lambda E,u: np.linalg.norm(E-u,axis=1)
        sg=lambda E,ph: (lambda M:(((E-px(ph,S.fend(Q[:,0],Q[:,1])[0]))*(M-E)).sum(1)>0)*2-1)(px(ph,S.fend(np.array([rad[0]]),np.array([rad[1]]))[0])[0])
        for i in range(0,len(Q),4): print('t %.4f y %.4f  p02 Ecke %+.1f schwarz %+.1f | p03 Ecke %+.1f schwarz %+.1f px'%(*Q[i],ab(E2,u2)[i]*sg(E2,'p02')[i],ab(I2,u2)[i]*sg(I2,'p02')[i],ab(E3,u3)[i]*sg(E3,'p03')[i],ab(I3,u3)[i]*sg(I3,'p03')[i]))
        g2,g3=np.isfinite(E2[:,0]),np.isfinite(E3[:,0])
        np.savez('bogenscan_%s.npz'%nm.split(',')[0]+('' if 'vorderer' in nm else ''),Q=Q,E2=E2,I2=I2,E3=E3,I3=I3) if 'vorderer' in nm else np.savez('bogenscan_hh.npz',Q=Q,E2=E2,I2=I2,E3=E3,I3=I3)
