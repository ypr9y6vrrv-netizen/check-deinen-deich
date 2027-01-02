# Umrisse der Rückleuchte (seitlich gesehen) auf die Bildkante ziehen: waagerechte Suche, stärkster Farbsprung
import numpy as np, cv2, json, os
from scipy.ndimage import map_coordinates, gaussian_filter
def find(ph, L, win=3., horiz=True, n=14, sm=.7, ref=None):
    f=f'ref/{ph}_3840.jpg'; k=2
    if not os.path.exists(f): f=f'ref/{ph}_1920.jpg'; k=1
    I=cv2.imread(f).astype(np.float32); I=np.stack([gaussian_filter(I[...,c],sm*k) for c in range(3)],-1); L=np.array(L,float); q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; t=np.linspace(0,q[-1],n); P=np.c_[np.interp(t,q,L[:,0]),np.interp(t,q,L[:,1])]; T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=np.c_[-T[:,1],T[:,0]]; s=np.arange(-win,win+.01,.1); out=[]
    for p,m in zip(P,N):
        w=p+m*s[:,None]; v=np.stack([map_coordinates(I[...,c],[(w[:,1]+.5)*k-.5,(w[:,0]+.5)*k-.5],order=1,mode='nearest') for c in range(3)],-1); g=np.linalg.norm(np.gradient(v,s,axis=0),axis=1); i=int(np.argmax(g*(1-.06*np.abs(s)))); out.append([*(p+m*s[i]),g[i],s[i]])
    return np.array(out)
Q={'p11 oben':('p11',[(60,532.3),(55,533.6),(50,536.4),(45,540.2),(40,544.5)]),'p11 seite':('p11',[(37.2,549),(37.4,560),(37.3,580),(37.2,600),(37.6,620),(38.6,640)]),
   'p03 oben':('p03',[(1818,345),(1824,348),(1830,351.8),(1835,355.5),(1838.5,358.6)]),'p03 seite':('p03',[(1839.8,363),(1840,380),(1840.2,400),(1840.4,415),(1841,430)]),
   'p12 oben':('p12',[(1557.5,581),(1563,586.5),(1568,592),(1571.5,596.5)]),'p12 seite':('p12',[(1573.4,603),(1574.5,612),(1577,624),(1580,640),(1583.6,656)])}
if __name__=='__main__':
    O={}
    for n,(ph,L) in Q.items():
        a=find(ph,L); O[n]=[ph,a.round(2).tolist()]; print(n); print(' '.join(f'({u:.1f},{v:.1f}|{g:.0f}|{d:+.1f})' for u,v,g,d in a))
    json.dump(O,open('lampsil.json','w'))
    import zoom
    I=[]
    for ph,box,k in (('p11',(25,520,75,655),7),('p03',(1805,335,1855,440),9),('p12',(1545,570,1600,665),10)):
        c=zoom.crop(ph,*box,k)
        for n,(p,a) in O.items():
            if p==ph: [cv2.circle(c,(int(round((u+.0-box[0])*k)),int(round((v-box[1])*k))),2,(0,255,0),-1) for u,v,_,_ in a]
        I.append(c)
    h=max(i.shape[0] for i in I); cv2.imwrite('c1.png',np.concatenate([np.pad(i,((0,h-i.shape[0]),(0,5),(0,0))) for i in I],1))
