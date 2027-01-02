# Verlängerung der Haut nach unten: Umriss des Stoßfängers in p03 (Zeilen 614-630) und Ecke am Radlauf
import sys,json; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S
from tri import C, project
from scipy.interpolate import PchipInterpolator
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
U=np.load('umriss03.npy'); U=np.r_[U[U[:,1]<622],[(51.0,625.5),(51.6,628.5),(52.1,630.4)]]; k=np.array([.5,.80,.90,.97,1.03,1.075,1.0965,1.12]); form=np.array([0,0,.75,1,1,.45,0,0]); y0=np.array([.277,.277,.277,.2775,.283,.289,.289,.289])
t=np.linspace(.78,1.0965,160); w=np.linspace(0,1,40)
def um_(A,e): S._un=PchipInterpolator(k,form*A+np.r_[0,0,0,0,0,0,e,0]); yb=np.interp(t,k,y0); T=t[:,None]+0*w; Y=yb[:,None]*(1-w)+.36*w; return px('p03',PATH.pos(T.ravel(),S.Dfen(T.ravel(),Y.ravel()),Y.ravel()))
def mess(A,e=-.0008,zeigen=False):
    u=um_(A,e); r=[]
    for z in (608,614,618,622,626,628.5):
        m=np.abs(u[:,1]-z)<.6; r.append(u[m,0].min()-np.interp(z,U[:,1],U[:,0]))
    return np.array(r)
for A in (0,.003,.0045,.006): print('A %.1f mm'%(A*1e3),mess(A).round(2))
A=float(sys.argv[1]) if len(sys.argv)>1 else .0045; d=json.load(open('gen/lippe.json')); e=form*A+np.r_[0,0,0,0,0,0,-.0008,0]; d['unten']=np.c_[k,e].round(5).tolist(); json.dump(d,open('gen/lippe.json','w')); print(d['unten'])
