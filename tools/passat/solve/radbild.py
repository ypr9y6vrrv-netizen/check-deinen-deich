# Radmodell in den vier Vorschau-Ansichten zeigen: Foto | Modell scharf | Modell in Fotoauflösung
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2, pickle, os
import view
from view import Scene, MAT, env
from felge import dreh, ST, R0
import mesh
def szene(fs):
    S=Scene(); MAT.update({'rim':(.62,.64,.67),'tire':(.03,.03,.032),'disc':(.42,.42,.43),'bolzen':(.05,.05,.05),'dark':(.02,.02,.022),'gloss':(.02,.02,.024),'seal':(.03,.03,.03),'chrome':(.8,.82,.85),'sattel':(.35,.36,.37)})
    for f in fs:
        o=pickle.load(open(f,'rb'))
        for (m,sd),L in o.g.items():
            for V,N,F,uv in L: S.add(V,F,N,m,False)
    S.build(); return S
def zeichne(S,q,w,box,k,ss=2):
    R=dreh(*q[3:6]); s=np.exp(q[2]); x0,y0,x1,y1=box; W,H=int((x1-x0)*k*ss),int((y1-y0)*k*ss); u,v=np.meshgrid(x0-.5+(np.arange(W)+.5)/k/ss,y0-.5+(np.arange(H)+.5)/k/ss); P=np.stack([(u-q[0])/s,(v-q[1])/s,np.ones_like(u)],-1).reshape(-1,3)@R; d=-np.array([0,0,1.])@R
    a=np.load('felgeachse.npy')+q[6]-np.pi/2; c,sn=np.cos(a),np.sin(a)
    def lok(X): X=X*[1,-1,1]; return np.stack([X[...,0]*c+X[...,1]*sn,-X[...,0]*sn+X[...,1]*c,X[...,2]],-1)
    o=lok(P); dd=np.broadcast_to(lok(d),o.shape).copy(); f,a1,b1,t=S.cast(o,dd); hit=f>=0; img=np.full((len(o),3),.25); T=S.f[f[hit]]; u1,v1=a1[hit][:,None],b1[hit][:,None]; n=S.nr[T[:,0]]*(1-u1-v1)+S.nr[T[:,1]]*u1+S.nr[T[:,2]]*v1; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; nm=S.m[f[hit]]
    gn=np.cross(S.v[T[:,1]]-S.v[T[:,0]],S.v[T[:,2]]-S.v[T[:,0]]); bk=(gn*dd[hit]).sum(1)>0; n[(n*dd[hit]).sum(1)>0]*=1
    # zurück in Weltlage: oben ist oben, Himmel von oben
    ca,sa=np.cos(-a),np.sin(-a); wn=np.stack([n[:,0]*c-n[:,1]*sn,n[:,0]*sn+n[:,1]*c,n[:,2]],1); names=S.names; col=np.array([MAT.get(x,(.5,.5,.5)) for x in names])[nm]; met=np.isin(nm,[i for i,x in enumerate(names) if x in('rim','chrome','disc')])
    # Verdeckung grob: Strahl nach oben/außen
    L=[np.array([.2,.75,.63]),np.array([-.5,.5,.7]),np.array([.5,.4,.77]),np.array([0,.95,.3]),np.array([0,.1,1.])]; X=o[hit]+dd[hit]*t[hit][:,None]+n*1e-4; vis=0
    for l in L: l=l/np.linalg.norm(l); ll=np.array([l[0]*c+l[1]*sn,-l[0]*sn+l[1]*c,l[2]]); g,_,_,_=S.cast(X,np.broadcast_to(ll,X.shape).copy()); vis=vis+np.where(g>=0,0,1)*np.clip((n*ll).sum(1),0,1)
    vis=vis/2.4; E=np.clip(.30+.85*wn[:,1]+.35*wn[:,2]*0,.12,1.2); b=np.where(met,(.55*vis+.75*E*np.clip(vis*1.6,0.15,1))*1.05,vis*.9+.03); C=col*b[:,None]; C[bk]=[1,0,1]; img[hit]=C; I=(np.clip(img,0,1)**(1/2.)*255).reshape(H,W,3); return cv2.resize(I.astype(np.float32),None,fx=1/ss,fy=1/ss,interpolation=cv2.INTER_AREA)[:,:,::-1]
if __name__=='__main__':
    S=szene(sys.argv[1].split(',')); Q=np.load('felge.npy')[:28].reshape(4,7); k=14; O=[]
    for w in [int(c) for c in (sys.argv[2] if len(sys.argv)>2 else '02')]:
        q=Q[w].copy(); q[2]+=np.log(1/1.016); q0,q1=q[:2]; bx=(round(q0-24),round(q1-37),round(q0+24),round(q1+37)) if w in(0,2) else (round(q0-16),round(q1-29),round(q0+16),round(q1+29)); M=zeichne(S,q,w,bx,k); im=cv2.imread(f'th/{ST[w][0]}.jpg'); x0,y0,x1,y1=bx; ph=cv2.warpAffine(im,np.float32([[k,0,-x0*k+(k-1)/2],[0,k,-y0*k+(k-1)/2]]),(M.shape[1],M.shape[0]),flags=cv2.INTER_LANCZOS4); kl=cv2.resize(M,((x1-x0),(y1-y0)),interpolation=cv2.INTER_AREA); kl=cv2.resize(kl,(M.shape[1],M.shape[0]),interpolation=cv2.INTER_LANCZOS4); O.append(np.concatenate([ph,M.clip(0,255).astype(np.uint8),kl.clip(0,255).astype(np.uint8)],1))
    h=max(o.shape[0] for o in O); cv2.imwrite('z.png',np.concatenate([np.pad(o,((0,h-o.shape[0]),(0,8),(0,0))) for o in O],1))
