# Bild des Spiels über dem (entzerrten) Foto: neben.py aus.png "bild foto x0 y0 x1 y1 k" ...
import sys, json, numpy as np, cv2
K=json.load(open('kam.json')); A=[]
for j in sys.argv[2:]:
    n,f,x0,y0,x1,y1,k=j.split(); x0,y0,x1,y1,k=map(float,(x0,y0,x1,y1,k)); r=cv2.imread(n); c=K[f]; im=cv2.imread(f'../passat/ref/{f}_1920.jpg'); h,w=r.shape[:2]
    u,v=np.meshgrid(x0+(np.arange(w)+.5)/k,y0+(np.arange(h)+.5)/k); x,y=(u-c['cx'])/c['f'],(v-c['cy'])/c['f']; d=1+c['k1']*(x*x+y*y); p=cv2.remap(im,(x*d*c['f']+c['cx']-.5).astype(np.float32),(y*d*c['f']+c['cy']-.5).astype(np.float32),cv2.INTER_CUBIC)
    A.append(np.vstack([r,p]))
W=max(a.shape[1] for a in A); A=[cv2.resize(a,(W,int(a.shape[0]*W/a.shape[1])),interpolation=cv2.INTER_AREA) for a in A]
H=[A[i:i+2] for i in range(0,len(A),2)]; Z=[]
for q in H:
    if len(q)==1: q.append(np.zeros_like(q[0]))
    m=max(a.shape[0] for a in q); Z.append(np.hstack([np.vstack([a,np.zeros((m-a.shape[0],W,3),np.uint8)]) for a in q]))
cv2.imwrite(sys.argv[1],np.vstack(Z)); print(np.vstack(Z).shape)
