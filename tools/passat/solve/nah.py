# Nahansichten (Parallelprojektion): nah.py out.pkl [zebra] "eye|look|w|h|k" … -> ma.png
import sys; sys.path.insert(0,'gen'); import zeb, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
f=lambda s:[float(x) for x in s.split(',')]; a=sys.argv[1:]; out=a.pop(0); z=a[0]=='zebra'
if z: a.pop(0)
im=[]
for i,j in enumerate(a): e,l,w,h,k=j.split('|'); n='/dev/shm/nah%d.png'%i; zeb.orth(out,n,f(e),f(l),float(w),float(h),float(k),zebra=z); im.append(cv2.imread(n))
W=2; R=[]
for i in range(0,len(im),W):
    r=im[i:i+W]; h=max(x.shape[0] for x in r); r=[cv2.copyMakeBorder(x,0,h-x.shape[0]+6,0,6,cv2.BORDER_CONSTANT) for x in r]; R.append(np.hstack(r))
w=max(r.shape[1] for r in R); cv2.imwrite('ma.png',np.vstack([cv2.copyMakeBorder(r,0,0,0,w-r.shape[1],cv2.BORDER_CONSTANT) for r in R]))
