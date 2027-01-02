# feine Linie um das VW-Zeichen im Grill (p02): in welcher Tiefe liegt sie als Kreis um die Zeichenachse?
import sys; sys.path.insert(0,'gen'); import numpy as np; from tri import C, ray; from scipy.optimize import least_squares
Q=np.array([(369.5,572.2),(373.5,578.5),(377.4,589.6),(379.3,605.4),(377.4,621.2),(370.3,637),(360,648),(350.6,652.8)]); B=np.array([0,.616,-2.209]); T,U=np.array([0,.686,-2.193]),np.array([0,.545,-2.216]); v=(T-U)/np.linalg.norm(T-U); n=np.array([0,-v[2],v[1]]); n*=-np.sign(n[2])*1. if n[2]>0 else 1; n=n if n[2]<0 else -n; u=np.cross(v,n); e,d=ray(C['p02'],Q); e=np.atleast_2d(e)[0]
for h in (-.02,-.03,-.04,-.05,-.06,-.07,-.08,-.10,-.12):
    c=B+n*h; s=((c-e)@n)/(d@n); X=e+d*s[:,None]-c; a,b=X@u,X@v; r=np.hypot(a,b); print('Tiefe %.0f mm  Radius %.1f ± %.1f mm  '%(-h*1e3,r.mean()*1e3,r.std()*1e3),(r*1e3).round(1).tolist())
