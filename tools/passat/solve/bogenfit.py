# Radlaufkanten vorn und hinten: glatte Raumkurve (Lage in der Haut + Tiefe) aus den Kantenpunkten beider Fotos, dazu Breite des lackierten Umschlags
import sys; sys.path.insert(0,'gen'); import numpy as np
from scipy.optimize import least_squares
from scipy.interpolate import BSpline
from geo import *; import side as S; from tri import C, project
import lines as Ln, bogenscan as B
ALT=dict(ARF=list(map(tuple,np.load('bogen_alt.npz')['ARF'])),ARF2=list(map(tuple,np.load('bogen_alt.npz')['ARF2'])),ARR=list(map(tuple,np.load('bogen_alt.npz')['ARR'])),ARR2=list(map(tuple,np.load('bogen_alt.npz')['ARR2']))) if __import__('os').path.exists('bogen_alt.npz') else None
if ALT is None: np.savez('bogen_alt.npz',ARF=np.array([p[:2] for p in Ln.ARF]),ARF2=np.array([p[:2] for p in Ln.ARF2]),ARR=np.array([p[:2] for p in Ln.ARR]),ARR2=np.array([p[:2] for p in Ln.ARR2])); ALT={k:list(map(tuple,np.load('bogen_alt.npz')[k])) for k in ('ARF','ARF2','ARR','ARR2')}
px=B.px; res={}
for nm,Q0,mit in (('vorn',ALT['ARF']+ALT['ARF2'][1:],(1.479,.325)),('hinten',ALT['ARR']+ALT['ARR2'][1:],(4.265,.325))):
    Q=sp(Q0,.008); Q=Q[Q[:,1]>.318]; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; s=l/l[-1]; d=np.gradient(Q,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; n=np.c_[-d[:,1],d[:,0]]; n*=np.sign(((np.array(mit)-Q)*n).sum(1))[:,None]      # n: zur Radmitte
    nk=20; kn=np.r_[[0]*3,np.linspace(0,1,nk-2),[1]*3]; BM=BSpline.design_matrix(np.clip(s,0,1-1e-9),kn,3).toarray(); k=BM.shape[1]; D0=S.Dfen(Q[:,0],Q[:,1])
    dat={}
    for ph in ('p02','p03'):
        u,E,I=B.scan(ph,Q,mit); u2,E2,I2=B.scan(ph,Q,mit,a=4); g=~np.isfinite(E[:,0]); E[g],I[g]=E2[g],I2[g]
        vorderseite=Q[:,0]<mit[0]
        if ph=='p03' and nm=='vorn': E[vorderseite&(Q[:,1]<.60)]=E2[vorderseite&(Q[:,1]<.60)]; I[vorderseite&(Q[:,1]<.60)]=I2[vorderseite&(Q[:,1]<.60)]
        t_=np.gradient(u,axis=0); t_/=np.linalg.norm(t_,axis=1)[:,None]; m=np.c_[-t_[:,1],t_[:,0]]; m*=np.sign(((px(ph,S.fend(np.array([mit[0]]),np.array([mit[1]]))[0])-u)*m).sum(1))[:,None]; e=((E-u)*m).sum(1); i_=((I-u)*m).sum(1); med=np.array([np.nanmedian(e[max(0,j-5):j+6]) if np.isfinite(e[max(0,j-5):j+6]).any() else np.nan for j in range(len(e))]); ok=np.isfinite(e)&(np.abs(e-med)<1.2); dat[ph]=(u,m,e,i_,ok)
    pos=lambda a,b: PATH.pos((Q+n*(BM@a)[:,None])[:,0],BM@b,(Q+n*(BM@a)[:,None])[:,1])
    b0=np.linalg.lstsq(BM,D0,rcond=None)[0]
    def f(v):
        a,b=v[:k],v[k:]; P=pos(a,b); R=[]
        for ph in dat: u,m,e,_,ok=dat[ph]; r=((px(ph,P)-u)*m).sum(1)-e; R.append(r[ok]/.35)
        R+= [(b-b0)/.006, np.diff(a,2)/.0025, np.diff(b-b0,2)/.0018, a/.05]; return np.concatenate(R)
    v=least_squares(f,np.r_[np.zeros(k),b0],loss='soft_l1',x_scale=.005,max_nfev=40).x; a,b=v[:k],v[k:]; neu=Q+n*(BM@a)[:,None]; Dn=BM@b; P=pos(a,b)
    print('===',nm); 
    for ph in dat: u,m,e,_,ok=dat[ph]; r=((px(ph,P)-u)*m).sum(1)-e; print('  ',ph,'Punkte %d  Rest Median %.2f px  90%% %.2f px'%(ok.sum(),np.median(np.abs(r[ok])),np.quantile(np.abs(r[ok]),.9)))
    # Tiefe des Umschlags aus der Schwarzgrenze, je nach Seite aus dem Foto, das sie zeigt
    N=S.onorm(neu[:,0],neu[:,1]); w=np.full(len(Q),np.nan); nb=px  
    for ph,g in (('p03',Q[:,0]<mit[0]-.06),('p02',Q[:,0]>mit[0]+.06)):
        u,m,_,i_,ok=dat[ph]; f0=((px(ph,P)-u)*m).sum(1); f1=((px(ph,P-N*.005)-u)*m).sum(1); h=(i_-f0)/((f1-f0)/.005); w[g]=np.where(np.isfinite(h)&(np.abs(f1-f0)>.25),h,np.nan)[g]
    res[nm]=np.c_[neu,Dn,w]
    for j in range(0,len(Q),5): print('  t %.4f y %.4f (alt %.4f %.4f, nach innen %+.1f mm)  D %.1f (Haut %.1f)   Umschlag %.1f mm'%(*neu[j],*Q[j],(BM@a)[j]*1e3,Dn[j]*1e3,float(S.Dfen(neu[j:j+1,0],neu[j:j+1,1])[0])*1e3,w[j]*1e3))
np.savez('bogenfit.npz',**res)
