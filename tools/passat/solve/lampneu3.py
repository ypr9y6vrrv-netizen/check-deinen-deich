# Scheinwerferlinie: örtlichen Versatz der Kamera p02 an der Oberkante berücksichtigen (einmalig)
import sys; sys.path[:0]=['gen','.']; import numpy as np
from geo import *; import side, lines as L
from tri import C, project
from scipy.optimize import least_squares
ALT=side._orig['LAMP_O']
O02=np.array([-.31,-.70])      # örtlicher Versatz der Kamera p02 (Haubenfuge)
lam=np.array(sp(L.LAMP_O,.002))[:,:2]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(lam,axis=0),axis=1))]
it=int(np.argmin(np.hypot(*(lam-(1.128,.751)).T))); iu=int(np.argmin(np.hypot(*(lam-(1.084,.696)).T))); sm=lambda x:(lambda u:u*u*(3-2*u))(np.clip(x,0,1)); k_=np.arange(len(lam)); w=np.where(k_<=it,sm((lam[:,0]-.80)/.07),sm((s[iu]-s)/(s[iu]-s[it])))
P=PATH.pos(lam[:,0],side.Dfen(lam[:,0],lam[:,1]),lam[:,1]); uv=project(C['p02'],P)[0]; Z=uv-O02*w[:,None]
def zurueck(z,t0,form):
    f=lambda q: np.ravel(project(C['p02'],PATH.pos(np.array([q[0]]),side.Dfen(np.array([q[0]]),np.array([q[1]]),form),np.array([q[1]])))[0])-z
    return least_squares(lambda q: f(q),t0,x_scale=[1e-2,1e-2],diff_step=1e-5).x
# Stützpunkte: die alten, dazu engere an der Hinter- und Unterkante
ix=sorted(set([int(np.argmin(np.hypot(*(lam-np.array(side.L.LAMP_O[0][:2])).T)))]+[int(v) for v in np.linspace(0,len(lam)-1,58)])); neu=[]
c1=int(np.argmin(np.hypot(*(lam-(.678,.575)).T))); ix=sorted(set([i for i in ix if abs(i-c1)>3]+[c1]))
for i in ix: q=zurueck(Z[i],lam[i],0.); neu.append((round(float(q[0]),4),round(float(q[1]),4))+((1,) if i in (0,c1) else ()))
print('LAMP_O =',neu)
s_=open('gen/lines.py').read(); a=s_.index('LAMP_O = ['); b=s_.index('\n',a); z_='LAMP_O = ['+', '.join('(%s)'%', '.join(('%.4f'%v).rstrip('0').rstrip('.') for v in q) for q in neu)+']'
if 'schreib' in sys.argv: open('gen/lines.py','w').write(s_[:a]+z_+s_[b:])
