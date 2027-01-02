# Kontaktbogen aus Dateien: python blatt.py out.png breite höhe spalten datei...
import sys,cv2,numpy as np
o,w,h,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]); Z=[]
for f in sys.argv[5:]:
    a=cv2.imread(f); 
    if a is None: a=np.zeros((h,w,3),np.uint8)
    k=min(w/a.shape[1],h/a.shape[0]); a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); b=np.zeros((h,w,3),np.uint8); b[:a.shape[0],:a.shape[1]]=a; cv2.putText(b,f.split('/')[-1][:14],(3,h-5),0,.45,(0,255,255),1); Z.append(b)
while len(Z)%n: Z.append(np.zeros((h,w,3),np.uint8))
cv2.imwrite(o,np.concatenate([np.concatenate(Z[i:i+n],1) for i in range(0,len(Z),n)],0))
