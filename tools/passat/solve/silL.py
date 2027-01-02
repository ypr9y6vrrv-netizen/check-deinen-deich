# Umriss am Rand verfolgen: je Bildzeile stärkster Farbsprung in einem Fenster um eine Vorgabe (waagerechte Suche)
import numpy as np, cv2, os, sys
from scipy.ndimage import map_coordinates, gaussian_filter
def row(ph, L, win=4., sm=1.0, step=6, pen=.05):
    f=f'ref/{ph}_3840.jpg'; k=2
    if not os.path.exists(f): f=f'ref/{ph}_1920.jpg'; k=1
    I=cv2.imread(f).astype(np.float32); I=cv2.cvtColor(I/255.,cv2.COLOR_BGR2Lab); L=np.array(L,float); v=np.arange(L[0,1],L[-1,1]+.1,step); u=np.interp(v,L[:,1],L[:,0]); s=np.arange(-win,win+.01,.1)
    I=np.stack([cv2.GaussianBlur(I[...,c],(0,0),sigmaX=sm*k*.8,sigmaY=sm*k*1.6) for c in range(3)],-1); out=[]
    for a,b in zip(u,v):
        w=np.stack([map_coordinates(I[...,c],[np.full(len(s),(b+.5)*k-.5),(a+s+.5)*k-.5],order=1,mode='nearest') for c in range(3)],-1); g=np.linalg.norm(np.gradient(w,s,axis=0),axis=1); i=int(np.argmax(g*(1-pen*np.abs(s)))); out.append([a+s[i],b,g[i],s[i]])
    return np.array(out)
if __name__=='__main__':
    import zoom
    Q={'p11 Blech':('p11',[(39.6,648),(41,680),(43.5,715),(47.5,750),(50,768)]),'p11 Stoß':('p11',[(47,780),(40,800),(32,820),(25.5,838),(22.2,852),(21.3,870),(22.5,890),(24,910)]),'p03 Blech':('p03',[(1842,441),(1842.6,470),(1843,500),(1843.2,520),(1845.3,532),(1849.5,545),(1854.5,558),(1859,572),(1862,584),(1864,596),(1865.2,615),(1865.5,640)])}
    I=[]; import json; O={}
    for n,(ph,L) in Q.items():
        a=row(ph,L); O[n]=[ph,a[:,:2].round(2).tolist()]; print(n,' '.join(f'({x:.1f},{y:.0f}|{g:.1f}|{d:+.1f})' for x,y,g,d in a))
    for ph,box,k in (('p11',(10,630,80,930),4),('p03',(1825,430,1880,650),5)):
        c=zoom.crop(ph,*box,k)
        for n,(p,a) in O.items():
            if p==ph: [cv2.circle(c,(int(round((u-box[0])*k)),int(round((v-box[1])*k))),2,(0,0,255),-1) for u,v in a]
        I.append(c)
    h=max(i.shape[0] for i in I); cv2.imwrite('c1.png',np.concatenate([np.pad(i,((0,h-i.shape[0]),(0,5),(0,0))) for i in I],1)); json.dump(O,open('silL.json','w'))
