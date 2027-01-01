# aktuelle Trennfuge (x,y,z) in die Fotos zeichnen und vergrößern
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from tri import C, project
from tail import TAIL
S=np.array([(.6190,.9990),(.6183,.9965),(.6150,.975),(.6137,.95),(.6121,.925),(.6100,.90),(.6078,.875),(.6064,.8515)]) if len(sys.argv)<2 else np.array(eval(sys.argv[1]))
X=np.c_[S[:,0],S[:,1],TAIL(S[:,0],S[:,1])] if S.shape[1]==2 else S
out=[]
for ph,sd,k in (('p03',-1,8),('p03',1,8),('p20',1,4),('p12',-1,10),('p12',1,10)):
    uv,_=project(C[ph],X*[sd,1,1]); im=cv2.imread(f'ref/{ph}_1920.jpg'); c=uv.mean(0); hw,hh=300/k,420/k; x0,y0=int(c[0]-hw),int(c[1]-hh); cr=im[y0:y0+int(2*hh),x0:x0+int(2*hw)]; cr=cv2.resize(cr,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); q=((uv-[x0,y0]+.5)*k)
    cv2.polylines(cr,[np.int32(q*8)],False,(0,255,0),1,cv2.LINE_AA,3)
    for p in q: cv2.circle(cr,tuple(np.int32(p)),3,(0,255,255),1)
    for g in range(0,int(2*hw)+1,10 if k>4 else 20): cv2.putText(cr,str(x0+g),(int(g*k),10),0,.35,(0,0,255),1); cv2.line(cr,(int(g*k),12),(int(g*k),18),(0,0,255),1)
    for g in range(0,int(2*hh)+1,10 if k>4 else 20): cv2.putText(cr,str(y0+g),(0,int(g*k)+4),0,.35,(0,0,255),1)
    cv2.putText(cr,ph+('L' if sd<0 else 'R'),(520,820),0,.6,(0,255,0),1); out.append(cr[:840,:600])
cv2.imwrite('ma.png',np.concatenate([np.pad(o,((0,840-o.shape[0]),(0,604-o.shape[1]),(0,0))) for o in out],1))
