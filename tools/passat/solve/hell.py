# aufgehellte Ausschnitte mit Raster: hell.py [weiss=150] "foto x0 y0 x1 y1 k" …  -> ma.png
import sys, os, cv2, numpy as np
out=[]; W=150.
for a_ in sys.argv[1:]:
    if a_.startswith('weiss='): W=float(a_[6:]); continue
    ph,x0,y0,x1,y1,k=a_.split(); x0,y0,x1,y1=map(int,(x0,y0,x1,y1)); k=float(k)
    f=next(f for f in ('ref/%s_3840.jpg'%ph,'ref/%s_1920.jpg'%ph) if os.path.exists(f)); im=cv2.imread(f); s=im.shape[1]/1920.
    a=im[int(y0*s):int(y1*s),int(x0*s):int(x1*s)].astype(np.float32); a=255*np.clip(a/W,0,1)**.5; a=cv2.resize(a.astype(np.uint8),(int((x1-x0)*k),int((y1-y0)*k)),interpolation=cv2.INTER_CUBIC)
    st=10 if k>=5 else 20
    for x in range((x0+st-1)//st*st,x1,st): X=int((x-x0)*k); cv2.line(a,(X,0),(X,8),(0,0,255),1); cv2.putText(a,str(x),(X+2,20),0,.42,(0,0,255),1)
    for y in range((y0+st-1)//st*st,y1,st): Y=int((y-y0)*k); cv2.line(a,(0,Y),(8,Y),(0,0,255),1); cv2.putText(a,str(y),(10,Y+4),0,.42,(0,0,255),1)
    out.append(a)
h=max(a.shape[0] for a in out); out=[cv2.copyMakeBorder(a,0,h-a.shape[0],0,10,cv2.BORDER_CONSTANT) for a in out]; m=np.hstack(out); cv2.imwrite('ma.png',m); print(m.shape)
