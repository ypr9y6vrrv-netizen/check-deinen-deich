# Helligkeitsverlauf quer über die Frontlippe in p02: Oberkante, Ende der hellen Oberseite, dunkler Strich, heller Strich, Unterkante
import numpy as np, cv2
Z=np.load('lippe02.npz'); im=cv2.cvtColor(cv2.imread('ref/p02_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); im=cv2.GaussianBlur(im,(0,0),.7)
f=lambda n,x: np.interp(x,Z[n][:,2],Z[n][:,3]); R=[]
for x in list(np.arange(345,930,15.))+[932,934,936,938]:
    a,m,c,b=(f(n,x) for n in ('top','mid','cre','bot')); ys=np.arange(a-7,b+5,.1); X=[x+d for d in (-.6,0,.6)]; v=np.mean([cv2.remap(im,np.full((1,len(ys)),q*2+.5,np.float32),(ys*2+.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0] for q in X],0); g=np.gradient(v,.1)
    w=lambda p,q:(ys>p)&(ys<q); ar=lambda s,mm,s_: ys[np.where(s)[0][np.argmax(s_*mm[s])]]
    o=ar(w(a-5,a+4),g,1); hell=ar(w(o,c-3),v,1); cre=ar(w(c-5,c+4),v,1); dunk=ar(w(cre-6,cre),v,-1); e=ar(w(hell,dunk-.5),g,-1) if dunk-.5>hell+.3 else np.nan; u=ar(w(b-6,b+5),g,-1)
    R.append((x,o,hell,e,dunk,cre,u)); print('x %.0f  Oberkante %.1f (Modell %+.1f)  hellste %.1f  Ende hell %.1f (Modell %+.1f)  dunkel %.1f  Strich %.1f (Modell %+.1f)  unten %.1f (Modell %+.1f)  Werte hell %.0f fläche %.0f dunkel %.0f strich %.0f'%(x,o,a-o,hell,e,m-e,dunk,cre,c-cre,u,b-u,np.interp(hell,ys,v),np.interp((e+dunk)/2,ys,v),np.interp(dunk,ys,v),np.interp(cre,ys,v)))
np.save('lippescan.npy',np.array(R))
