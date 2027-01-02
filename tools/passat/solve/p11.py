# Kamera von p11 aus vermessenen Punkten der Karosserie
import sys; sys.path.insert(0,'gen')
import numpy as np, pickle
from scipy.optimize import least_squares
from ba import project, look, eye, rot
from tail import *
T=lambda x,y: np.array([x,y,float(TAIL(abs(x),y))]); Rg=lambda t,y: (lambda P: np.array([-P[0],P[1],P[2]]))(ring(np.array([t]),np.array([y]),0,True)[0])
G=CUR['tgGapU']; gx=PchipInterpolator(G[:,1],-G[:,0]); gz=PchipInterpolator(G[:,1],G[:,2])
cr=lambda X,Y: (X/1.05,288+Y/1.05)
P=[('Lampe Spitze innen',T(.3777,.9066),cr(677,396)),('Trennung unten',T(.6064,.8528),cr(895,462)),('Trennung oben',T(.6124,.9934),cr(921,318)),('Lampe Spitze vorn',Rg(4.967,.9615),cr(1179,337)),('Lampe Ecke unten vorn',Rg(5.0466,.8492),cr(1150,457)),
 ('Knick/Fuge rechts',T(.6002,.7978),cr(887,513)),('Mulde rechts',T(.5381,.799),cr(815,514)),('Mulde links',T(-.5381,.799),cr(90,436)),('Klappe Ecke oben',np.array([float(gx(1.0502)),1.0502,float(gz(1.0502))]),cr(1041,260)),('Viertelfuge unten',np.array([float(gx(.9995)),.9995,float(gz(.9995))]),cr(1043,308)),
 ('Sensor innen r',np.array([.319,.561,2.499]),cr(591,729)),('Sensor innen l',np.array([-.319,.561,2.499]),cr(155,661)),('Lampe l Spitze',T(-.3777,.9066),cr(158,349)),('Lampe l Trennung unten',T(-.6064,.8528),cr(59,384))]
X=np.array([p[1] for p in P]); U=np.array([p[2] for p in P])
def solve(X,U,g=None,w=1.,free=10):
    best=None
    for e in ([(2.2,1.5,5.2),(1.6,1.6,4.6),(3,1.6,6)] if g is None else [None]):
        c=look(np.array(e),np.array([.2,.85,2.2]),1500.,960.,720.) if g is None else g; c=np.r_[c,0.] if len(c)<10 else c
        pr=np.array([960,720,0]); f=lambda q: np.r_[((project(q,X)[0]-U)*np.reshape(w,(-1,1))).ravel(),(q[7:9]-pr[:2])/60.,q[9]/.03]
        r=least_squares(f,c,x_scale=[.05,.05,.05,.1,.1,.1,50,20,20,.02],loss='soft_l1',max_nfev=400)
        if best is None or r.cost<best.cost: best=r
    return best.x
if __name__=='__main__':
    c=solve(X,U); e=project(c,X)[0]-U; print('f %.0f c %.0f %.0f k %.3f eye'%tuple(c[6:10]),eye(c).round(3))
    for p,d in zip(P,e): print('%-24s %+5.1f %+5.1f'%(p[0],*d))
    np.save('p11_cam.npy',c)
