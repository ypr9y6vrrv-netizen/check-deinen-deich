# Kamera des Nutzerfotos (348 x 167) aus bekannten Punkten des vermessenen Modells
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2, pickle
from scipy.optimize import least_squares
from ba import project, look, eye
from rear import *
K=1920/348.
a=cv2.imread('foto.png'); cv2.imwrite('ref/uu_1920.jpg',cv2.resize(a,(1920,921),interpolation=cv2.INTER_CUBIC),[cv2.IMWRITE_JPEG_QUALITY,97])
r1=lambda t,y,d=0.: PATH.pos(np.array([t]),Dfen(np.array([t]),np.array([y]))+d,np.array([y]))[0]
g=pickle.load(open('out_dk.pkl','rb')).g; V=np.concatenate([v[0] for v in g[[k for k in g if k[0]=='plateR'][0]]]); print('Kennzeichen',V.round(4).tolist()); xs=V[:,0]; ys=V[:,1]
cor=lambda sx,sy: V[np.argmax(sx*xs+sy*ys)]
Q=[('Leuchtenspitze',r1(4.967,.9615),(248.2,70.3),1),('Spoilerecke',(-.5821,1.33,1.9427),(248.0,38.3),1),('Scheibe unten links',(-.6625,1.0555,float(TAIL(.6625,1.0555))),(260.7,61.8),1),('Fensterspitze',r1(4.7525,1.1435),(237.7,53.7),1),
 ('Kz ol',cor(-1,1),(293.5,79.5),1),('Kz or',cor(1,1),(315.5,76.8),1),('Kz ul',cor(-1,-1),(296.5,91.2),1),('Kz ur',cor(1,-1),(316.2,86.8),1),('VW hinten',PT['badgeR'],(306.8,68.6),1),('Nabe h',(-.878,.322,1.393),(201.8,116.8),.7),('Nabe v',(-.878,.322,-1.393),(53.5,106.),.7),
 ('Stoßf. unten',r1(4.6935,.2645),(228.,125.),1),('Schweller h',r1(3.8955,.2495),(177.5,121.5),.7),('Griff h',r1(3.8865,.9172,.02),(175.,72.0),.7),('Griff v',r1(2.895,.87,.02),(118.2,73.6),.7)]
X=np.array([q[1] for q in Q],float); U=np.array([q[2] for q in Q])*K-.5; W=np.array([q[3] for q in Q])
best=None
for f0 in (2500,4000,7000):
    for ex,ez in ((-5.,6.),(-9,9.),(-4,8.)):
        s=f0/2500*.6; c0=look((ex*s-1,1.7,ez*s),(-.3,.75,.6),f0,960,460)[:10]; c0=np.r_[c0,0][:10]
        fun=lambda c: np.r_[((project(c,X)[0]-U)*W[:,None]).ravel()/3,(c[7]-960)/150,(c[8]-460)/150,c[9]/.01]
        r=least_squares(fun,c0,x_scale=[.02,.02,.02,.1,.1,.1,100,50,50,.02],loss='soft_l1',max_nfev=400)
        if best is None or r.cost<best.cost: best=r
c=best.x; e=(project(c,X)[0]-U)/K; print('Kosten',round(best.cost,2),'f %.0f c %.0f %.0f k1 %.3f'%tuple(c[6:10]),'Auge',eye(c).round(3))
for q,d in zip(Q,e): print('  %-20s %+.2f %+.2f px (Nutzerbild)'%(q[0],*d))
np.save('kam_uu.npy',c)
