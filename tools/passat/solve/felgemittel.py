# gemitteltes, geradegestelltes Felgenbild (Sektor über alle Räder, danach 5-fach ausgerollt)
import numpy as np, cv2
from felge import *
x=np.load('felge.npy'); Q=x[:28].reshape(4,7); d=x[28:]; W=np.array([1.,.55,1.,.5]); n=900; R=.235; g=(np.arange(n)+.5)/n*2*R-R; X,Y=np.meshgrid(g,-g); rr=np.hypot(X,Y); th=np.arctan2(Y,X); S=0; A=0; E=[]
for w in range(4):
    for k in range(5):
        u,v=punkte(Q[w],rr,th+k*2*np.pi/5+Q[w,6],d); b=np.stack([map_coordinates(GC[ST[w][0]][c],[v,u],order=3,prefilter=False) for c in range(3)],-1).clip(0,255); S=S+b*W[w]; A+=W[w]; E.append(b)
    
M=S/A; np.save('felgemittel.npy',M); cv2.imwrite('felgemittel.png',M.clip(0,255).astype(np.uint8)); B=cv2.GaussianBlur(M,(0,0),9); U=(M+1.6*(M-B)).clip(0,255); one=np.mean(E[:5],0); cv2.imwrite('z.png',np.concatenate([M,U],1).astype(np.uint8))
