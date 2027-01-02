from kamfit import *
c=np.load('p11_cam.npy'); from p11 import X as X0,U as U0; c=least_squares(lambda q: np.r_[(project(q,X0)[0]-U0).ravel(),(q[7:9]-[960,720])/4.,q[9]/.01],c,x_scale=[.05,.05,.05,.1,.1,.1,50,20,20,.02],loss='soft_l1').x; print(c[6:].round(3),eye(c).round(3),np.abs(project(c,X0)[0]-U0).round(1).tolist())
use=[(n,1) for n in ('Klappenfuge','Trennfuge','Leuchte innen','Leuchte oben','Leuchte unten','Klappenfuge oben','Stossfaengernaht','Tankklappe','gapC')]+[('Leuchte innen',-1)]
pr=lambda q: np.r_[(q[7:9]-[960,720])/8.,q[9]/.015]
c1,M=fit('p11',c,None,use[:6]+[use[9]],wins=(16,10,6),prior=pr,verbose=False)
c1,M=fit('p11',c1,None,use,wins=(14,8,5,4),prior=pr); np.save('p11_cam2.npy',c1)
