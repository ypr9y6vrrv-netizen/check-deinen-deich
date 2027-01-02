import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
import top as T
from top import *
from tri import C, project
z=np.linspace(-2.10,-.99,60); K=T._HF.line(2,-2.11,-.988,120); xk=np.interp(z,K[:,0],K[:,1]); P=np.c_[-xk,HOOD(z,xk),z]
im=cv2.imread('ref/p23_3840.jpg'); O=[]
for m in (1,-1):
    U=project(C['p23'],P*[m,1,1])[0]; lo=U.min(0)-[16,8]; hi=U.max(0)+[16,8]; x0,y0=[int(v) for v in lo]; x1,y1=[int(v) for v in hi]; k=4.; c=im[y0*2:y1*2,x0*2:x1*2]; l=cv2.cvtColor(c,cv2.COLOR_BGR2LAB); l[...,0]=cv2.createCLAHE(4,(4,4)).apply(l[...,0]); c=cv2.resize(cv2.cvtColor(l,cv2.COLOR_LAB2BGR),None,fx=k/2,fy=k/2,interpolation=cv2.INTER_CUBIC); g=c.copy(); q=((U-[x0,y0])*k).astype(np.int32); cv2.polylines(g,[q.reshape(-1,1,2)],False,(0,0,255),1)
    for i in range(0,60,6): cv2.circle(g,tuple(int(v) for v in q[i]),4,(0,255,255),1)
    for b in (c,g):
        for u in range((x0//20+1)*20,x1,20): cv2.putText(b,str(u),(int((u-x0)*k),12),0,.42,(0,255,255),1); cv2.line(b,(int((u-x0)*k),14),(int((u-x0)*k),22),(0,255,255),1)
        for v in range((y0//20+1)*20,y1,20): cv2.putText(b,str(v),(0,int((v-y0)*k)),0,.42,(0,255,255),1)
    O.append(np.concatenate([c,g],1)); print(m,x0,y0,x1,y1,O[-1].shape)
h=max(o.shape[0] for o in O); cv2.imwrite('z.png',np.concatenate([np.pad(o,((0,h-o.shape[0]),(0,6),(0,0))) for o in O],1))
