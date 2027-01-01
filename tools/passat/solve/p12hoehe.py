# Senkrechter Versatz der Kamera p12 (und p03) an bekannten waagerechten Fugen am Heck: Leistenfuge oben, Nut unten, Klappenfuge
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S, rear as R, lines as L
from eckumriss import bild, px
def dunkel(ph,u,v0,w=6,hell=False):
    im,k=bild(ph); g=cv2.GaussianBlur(cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),.4*k); ys=np.arange(v0-w,v0+w+.01,.1); a=np.mean([cv2.remap(g,np.full((len(ys),1),(u+d)*k+(k-1)/2,np.float32),(ys*k+(k-1)/2).astype(np.float32)[:,None],cv2.INTER_LINEAR)[:,0] for d in (-1,0,1)],0); j=a.argmax() if hell else a.argmin(); return ys[j],a[j],np.median(a)
for ph in ('p12','p03'):
    for s in (1,-1):
        if ph=='p03' and s<0: continue
        for n,f,o in (('Fuge oben',R.ST1,.0012),('Nut unten',R.ST2,0.)):
            r=[]
            for t in (4.68,4.75,4.82,4.9,4.98,5.06,5.14):
                T,Y=np.array([t]),np.array([float(f(t))+o]); u=px(ph,PATH.pos(T,R.Dlw(T,Y),Y)*[s,1,1])[0]; v,a,m=dunkel(ph,*u); r.append('%.0f:%+.1f(%.0f/%.0f)'%(u[0],v-u[1],a,m))
            print(ph,'links' if s>0 else 'rechts',n,' '.join(r))
