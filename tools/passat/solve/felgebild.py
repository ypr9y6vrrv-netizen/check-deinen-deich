import numpy as np, cv2, sys
from felge import *
def bild(q,d,im,n=420,R=.235):
    g=(np.arange(n)+.5)/n*2*R-R; X,Y=np.meshgrid(g,-g); rr=np.hypot(X,Y); th=np.arctan2(Y,X); u,v=punkte(q,rr,th,d); return np.stack([map_coordinates(GC[im][c],[v,u],order=3,prefilter=False) for c in range(3)],-1).clip(0,255)
if __name__=='__main__':
    d=np.array([float(a) for a in sys.argv[1].split(',')]) if len(sys.argv)>1 else np.array([.04,0,0]); Q=np.load(sys.argv[2]) if len(sys.argv)>2 else start(); Q=Q[:28].reshape(4,7); O=[]
    for w in range(4):
        b=bild(Q[w],d,ST[w][0]).astype(np.uint8).copy(); [cv2.circle(b,(210,210),int(r_/.235*210),(0,255,255),1) for r_ in (R0,)]; O.append(b)
    cv2.imwrite('z.png',np.concatenate([np.concatenate(O[:2],1),np.concatenate(O[2:],1)],0))
