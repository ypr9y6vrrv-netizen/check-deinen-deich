# Ausschnitte mit Koordinatenraster, örtlich im Kontrast gespreizt: lupe.py "foto x0 y0 x1 y1 k" …
import sys, cv2, numpy as np
T=[]
for z in sys.argv[1:]:
    f,x0,y0,x1,y1,k=z.split(); x0,y0,x1,y1,k=map(float,(x0,y0,x1,y1,k)); im=cv2.imread(f'ref/{f}_3840.jpg'); a=im[int(y0*2):int(y1*2),int(x0*2):int(x1*2)]; a=cv2.resize(a,None,fx=k/2,fy=k/2,interpolation=cv2.INTER_CUBIC); L=cv2.cvtColor(a,cv2.COLOR_BGR2LAB); L[...,0]=cv2.createCLAHE(3.,(3,3)).apply(L[...,0]); a=cv2.cvtColor(L,cv2.COLOR_LAB2BGR); st=5 if k>=10 else 10
    for x in range(int(np.ceil(x0/st))*st,int(x1),st): cv2.line(a,(int((x-x0)*k),0),(int((x-x0)*k),7),(0,0,255),1); cv2.putText(a,str(x),(int((x-x0)*k)+2,16),0,.38,(0,0,255),1)
    for y in range(int(np.ceil(y0/st))*st,int(y1),st): cv2.line(a,(0,int((y-y0)*k)),(7,int((y-y0)*k)),(0,0,255),1); cv2.putText(a,str(y),(9,int((y-y0)*k)+4),0,.38,(0,0,255),1)
    T.append(a)
h=max(t.shape[0] for t in T); T=[np.vstack([t,np.zeros((h-t.shape[0],t.shape[1],3),np.uint8)]) for t in T]; cv2.imwrite('ma.png',np.hstack(T)); print(np.hstack(T).shape)
