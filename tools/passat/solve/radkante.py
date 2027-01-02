# Knickkante der Radläufe räumlich aus p02 + p03: Streifenbilder quer zur Kante, Kantensuche mit dynamischer Programmierung
import sys,os; sys.path.append(os.path.abspath('.')); sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, cv2
import side; from geo import *; import lines as L; from tri import C, project, ray
side.band=lambda t,y,*a: np.zeros(np.shape(t)); P2_=lambda Q: np.asarray([p[:2] for p in Q],float)
z={p:np.load(f'sch_{p}.npz') for p in ('p02','p03')}; BILD={p:cv2.imread(f'ref/{p}_3840.jpg',0).astype(np.float32) for p in z}
def pos(Q): return PATH.pos(Q[...,0],side.Dfen(Q[...,0],Q[...,1]),Q[...,1])
S=np.arange(-.040,.0601,.0005)
def streifen(line,f,ph,n=420):
    P=sp(P2_(line),.002); lb=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,lb[-1],n); Q=np.c_[np.interp(u,lb,P[:,0]),np.interp(u,lb,P[:,1])]; T_=np.gradient(Q,axis=0); T_/=np.linalg.norm(T_,axis=1)[:,None]; N_=np.c_[-T_[:,1],T_[:,0]]; sg=np.sign(np.median(f.ev(*(Q+N_*.01).T))); N_*=sg
    G=Q[:,None]+S[None,:,None]*N_[:,None]; X=pos(G); uv=project(C[ph],X.reshape(-1,3))[0].reshape(n,len(S),2); im=BILD[ph]; k=im.shape[1]/1920; q=(uv*k-.5).astype(np.float32); I=cv2.remap(im,q[...,0],q[...,1],cv2.INTER_LINEAR)
    H,W=z[ph]['L'].shape; ix=np.round(uv-.5).astype(int); ok=(ix[...,0]>1)&(ix[...,0]<W-2)&(ix[...,1]>1)&(ix[...,1]<H-2); pa=z[ph]['Pa'][ix[...,1].clip(0,H-1),ix[...,0].clip(0,W-1)]; ok&=np.linalg.norm(pa-X,axis=2)<.015; return Q,N_,u,I,ok
if __name__=='__main__':
    o=[]
    for nm,line,(f,_) in (('vorn',L.BANDF,side.BF),('hinten',L.BANDR,side.BR)):
        for ph in ('p02','p03'):
            Q,N_,u,I,ok=streifen(line,f,ph); a=np.where(ok,I,I*.35).astype(np.uint8); a=cv2.cvtColor(cv2.resize(a,(len(S)*3,840)),cv2.COLOR_GRAY2BGR); a[:,int(.040/.0005*3)]=(0,0,255); cv2.putText(a,f'{nm} {ph}',(6,30),0,1,(0,0,255),2); o.append(a); o.append(np.full((840,8,3),255,np.uint8))
    cv2.imwrite('ma.png',np.hstack(o)); print(np.hstack(o).shape)
