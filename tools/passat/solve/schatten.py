# Flächenvergleich über die Schattierung: schatten.py foto [netz.pkl]  →  sch_<foto>.npz + sch_<foto>.png (Foto | Modell | Abweichung)
# Weißer Lack unter bedecktem Himmel leuchtet fast nur nach seiner Neigung. Aus allen Lackpunkten wird das Umgebungslicht bestimmt, danach zeigt die Restabweichung Formfehler.
import sys,os,pickle; sys.path.append(os.path.abspath('.')); sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, cv2
from tri import C, ray
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
ph=sys.argv[1]; o=pickle.load(open(sys.argv[2] if len(sys.argv)>2 else 'out_bk.pkl','rb')); VV=[];NN=[];FF=[];MM=[];n=0; mats=sorted({k[0] for k in o.g})
for (m,s),L in o.g.items():
    for V,N,F,_ in L:
        for sx in ((1,-1) if s=='B' else (1,)): VV.append(V*[sx,1,1]);NN.append(N*[sx,1,1]);FF.append(F+n);MM.append(np.full(len(F),mats.index(m)));n+=len(V)
V=np.concatenate(VV).astype(float);N=np.concatenate(NN).astype(float);F=np.concatenate(FF);M=np.concatenate(MM); s=rs.EmbreeScene(); TriangleMesh(s,V.astype(np.float32),F.astype(np.int32))
im=cv2.imread(f'ref/{ph}_3840.jpg') if os.path.exists(f'ref/{ph}_3840.jpg') else cv2.imread(f'ref/{ph}_1920.jpg'); im=cv2.resize(im,(1920,round(im.shape[0]*1920/im.shape[1])),interpolation=cv2.INTER_AREA); H,W=im.shape[:2]
g=im.astype(float)/255; g=np.where(g<=.04045,g/12.92,((g+.055)/1.055)**2.4); g=g@[.114,.587,.299]
yy,xx=np.mgrid[0:H,0:W]; px=np.c_[xx.ravel()+.5,yy.ravel()+.5]; E,D=ray(C[ph],px); E=np.broadcast_to(np.atleast_2d(E),D.shape).astype(np.float32); D=D.astype(np.float32)
pr=np.full(len(px),-1,int); uv=np.zeros((len(px),2))
for a in range(0,len(px),400000): h=s.run(E[a:a+400000],D[a:a+400000],output=True); pr[a:a+400000]=h['primID']; uv[a:a+400000]=np.c_[h['u'],h['v']]
pr=np.where(pr>2**31,-1,pr); ok=(pr>=0)&(M[pr]==mats.index('paint')); T=F[pr[ok]]; u,v=uv[ok].T; Nn=N[T[:,0]]*(1-u-v)[:,None]+N[T[:,1]]*u[:,None]+N[T[:,2]]*v[:,None]; Nn/=np.linalg.norm(Nn,axis=1)[:,None]; d=D[ok]/np.linalg.norm(D[ok],axis=1)[:,None]; P=V[T[:,0]]*(1-u-v)[:,None]+V[T[:,1]]*u[:,None]+V[T[:,2]]*v[:,None]
c=np.clip(-(Nn*d).sum(1),0,1); R=d+2*c[:,None]*Nn; Fr=.04+.96*(1-c)**5
def sh(n): x,y,z=n.T; return np.c_[0*x+1,x,y,z,x*y,y*z,x*z,x*x-z*z,3*y*y-1]
def sh3(n): x,y,z=n.T; return np.c_[sh(n),x*y*z,y*(5*y*y-3),x*(5*y*y-1),z*(5*y*y-1),y*(x*x-z*z),x*(x*x-3*z*z),z*(3*x*x-z*z)]
X=np.c_[sh(Nn),sh3(R)*Fr[:,None]]; L=g.ravel()[ok]; er=cv2.erode(ok.reshape(H,W).astype(np.uint8),np.ones((5,5),np.uint8)).ravel()[ok]>0; w=er*(L<.97)*1.; lam=1e-3*np.trace(X.T@X)/len(X)*np.eye(X.shape[1])*len(X)*1e-3
for k in range(12): a=np.linalg.solve((X*w[:,None]).T@X+lam,(X*w[:,None]).T@L); r=L-X@a; sg=1.48*np.median(abs(r[w>0])); w=er*(L<.97)/np.maximum(1,(abs(r)/(1.5*sg))**2)
pred=X@a; print(ph,'Punkte',ok.sum(),'Streuung',round(sg,4),'mittlere Helligkeit',round(np.median(L),3))
al=pr>=0; Ta=F[pr[al]]; ua,va=uv[al].T; Pa=np.zeros((H*W,3),np.float32); Pa[al]=V[Ta[:,0]]*(1-ua-va)[:,None]+V[Ta[:,1]]*ua[:,None]+V[Ta[:,2]]*va[:,None]; mi=np.full(H*W,-1,np.int16); mi[al]=M[pr[al]]
full=lambda v,b=0.: (lambda z: (z.__setitem__(ok,v),z.reshape(H,W))[1])(np.full(H*W,b)); np.savez('sch_'+ph,ok=ok.reshape(H,W),pred=full(pred),L=g,N=Nn,P=P,a=a,sg=sg,Pa=Pa.reshape(H,W,3),mi=mi.reshape(H,W),mats=np.array(mats),R=R,Fr=Fr,d=d,w=w)
enc=lambda l: np.clip(np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-6)**(1/2.4)-.055),0,1)*255
A=enc(g); B=enc(full(pred)); Dl=np.where(ok.reshape(H,W),128+(enc(g)-enc(full(pred)))*4,90); cv2.imwrite(f'sch_{ph}.png',np.vstack([A,B,np.clip(Dl,0,255)]).astype(np.uint8))
