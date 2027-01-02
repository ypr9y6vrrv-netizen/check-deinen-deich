# Schwellerbereich mit Modell-Linien (Fugen unten, Kanten der Leiste)
import sys; sys.path.insert(0,"gen"); import numpy as np, cv2; from geo import *; import side as S, lines as L; sys.path.append('.'); from tri import C, project
sm=lambda Q: np.array([q[:2] for q in Q],float)
def pz(ph,G): G=np.asarray(G,float); return project(C[ph],S.low.pos(G[:,0],G[:,1]) if hasattr(S.low,'pos') else S.low(G[:,0],G[:,1])[0])[0]
tt=np.linspace(1.89,4.0,200); LN=[(np.c_[tt,S.LEI(tt)],(0,200,255)),(np.c_[tt,S.LEI(tt)-.0052],(0,255,255)),(np.c_[tt,S.KNI(tt)],(0,255,0)),(np.c_[tt,S.SCO(tt)],(255,120,0)),(np.c_[tt,S.SCU(tt)],(255,0,255)),(sm(sp(L.GA_LOW,.004)),(0,0,255)),(sm(sp(L.GC_LOW,.004)),(0,0,255)),(np.array([(3.0405,.345),(3.0405,.285)]),(0,0,255))]
LN+=[(sm(sp([(1.885, .2508), (1.8845, .262), (1.8800, .2775), (1.8720, .2930), (1.858, .3095)], .005)),(255,255,0)),(sm(sp([(3.8745, float(S.LEI(3.874)) + .004), (3.8737, .349), (3.8715, .33), (3.871, .3113), (3.8735, .296), (3.879, .2817), (3.888, .264), (3.8955, .2495)],.005)),(255,255,0)),(np.c_[tt,S.SCO(tt)+.007],(200,0,120)),(np.c_[tt,S.SCO(tt)+.002],(120,0,200))]
T=[]
for z in sys.argv[1:]:
    f,x0,y0,x1,y1,k=z.split(); x0,y0,x1,y1,k=map(float,(x0,y0,x1,y1,k)); im=cv2.imread(f'ref/{f}_3840.jpg'); a=cv2.resize(im[int(y0*2):int(y1*2),int(x0*2):int(x1*2)],None,fx=k/2,fy=k/2,interpolation=cv2.INTER_CUBIC); a=np.clip(255*(a/255.)**.7,0,255).astype(np.uint8); b=a.copy()
    for G,c in LN: q=((pz(f,G)-[x0,y0])*k).round(); q=np.clip(q,-9000,9000).astype(int); cv2.polylines(b,[q.reshape(-1,1,2)],False,c,1,cv2.LINE_AA)
    T.append(np.vstack([a,b]))
h=max(t.shape[0] for t in T); T=[np.vstack([t,np.zeros((h-t.shape[0],t.shape[1],3),np.uint8)]) for t in T]; cv2.imwrite('ma.png',np.hstack(T)); print(np.hstack(T).shape)
