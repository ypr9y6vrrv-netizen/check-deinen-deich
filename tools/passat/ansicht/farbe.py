# mittlere Farbe an denselben Stellen in Spielbild und Foto: farbe.py bild foto x0 y0 k  name:x,y[,r] ...
import sys, json, numpy as np, cv2
K=json.load(open('kam.json')); n,f=sys.argv[1:3]; x0,y0,k=map(float,sys.argv[3:6]); a=cv2.imread(n)[:,:,::-1].astype(float); im=cv2.imread(f'../passat/ref/{f}_1920.jpg')[:,:,::-1].astype(float); c=K[f]
for j in sys.argv[6:]:
    m,q=j.split(':'); q=list(map(float,q.split(','))); x,y=q[:2]; r=q[2] if len(q)>2 else 6; u,v=(x-c['cx'])/c['f'],(y-c['cy'])/c['f']; d=1+c['k1']*(u*u+v*v); px,py=u*d*c['f']+c['cx'],v*d*c['f']+c['cy']
    g=a[int((y-r-y0)*k):int((y+r-y0)*k)+1,int((x-r-x0)*k):int((x+r-x0)*k)+1].reshape(-1,3).mean(0); p=im[int(py-r):int(py+r)+1,int(px-r):int(px+r)+1].reshape(-1,3).mean(0); print(m.ljust(14),'Spiel',g.round().astype(int),'Foto',p.round().astype(int))
