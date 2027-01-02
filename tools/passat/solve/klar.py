# Ausschnitt mit örtlich angehobenem Kontrast: klar.py aus.png k "foto x0 y0 x1 y1 [k]" ...
import sys,cv2,numpy as np
from zoom import crop
def eq(c,cl=3.): l=cv2.cvtColor(c,cv2.COLOR_BGR2LAB); l[...,0]=cv2.createCLAHE(cl,(4,4)).apply(l[...,0]); return cv2.cvtColor(l,cv2.COLOR_LAB2BGR)
if __name__=='__main__':
    k=float(sys.argv[2]); I=[eq(crop(q.split()[0],*map(float,q.split()[1:5]),k if len(q.split())<6 else float(q.split()[5]))) for q in sys.argv[3:]]; h=max(i.shape[0] for i in I); cv2.imwrite(sys.argv[1],np.concatenate([np.pad(i,((0,h-i.shape[0]),(0,5),(0,0))) for i in I],1)); print(h,sum(i.shape[1]+5 for i in I))
