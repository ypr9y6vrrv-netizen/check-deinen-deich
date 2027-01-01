# Umriss des Scheinwerfers: Linie um die in p02 gemessenen Abstände (Lackkante minus halber Spalt) versetzen und auf die Grundform zurückrechnen
import sys; sys.path[:0]=['gen','.']; import numpy as np
from geo import *; import side, lines as L
from tri import C, project
from scipy.optimize import least_squares
ALT=side._orig['LAMP_O']
OFF=np.array([(.538,.713,0),(.56,.716,-.5),(.60,.721,-1.0),(.65,.726,-1.1),(.70,.731,-1.05),(.737,.734,-.75),(.77,.7365,-.5),(.80,.7385,-.4),(.83,.741,-.1),(.851,.743,.45),(.872,.744,.45),(.893,.747,.1),(.915,.749,-.1),(.935,.751,-.25),(.957,.752,-.35),(.979,.754,-.25),(1.0,.755,-.1),(1.021,.756,.05),(1.043,.757,.15),(1.063,.758,.2),(1.085,.759,0),(1.105,.758,-.55),(1.126,.753,-.7),(1.130,.739,0),(1.116,.723,0),(1.100,.708,-.5),(1.084,.693,-1.05),(1.067,.678,-1.45),(1.050,.663,-1.75),(1.032,.651,-1.75),(1.015,.639,-1.7),(.996,.627,-1.1),(.975,.619,-.1),(.956,.614,.6),(.934,.611,.9),(.913,.608,1.15),(.892,.606,1.5),(.872,.604,1.9),(.851,.602,2.25),(.829,.599,2.35),(.806,.596,2.5),(.784,.593,2.45),(.762,.590,2.35),(.740,.586,2.05),(.720,.583,1.45),(.700,.579,.85),(.678,.576,.55),(.659,.582,.5),(.64,.592,.2),(.62,.602,0),(.49,.65,0)])
lam=np.array(sp(L.LAMP_O,.002))[:,:2]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(lam,axis=0),axis=1))]
from scipy.spatial import cKDTree
k=cKDTree(lam).query(OFF[:,:2])[1]; k[0]=0; k[-1]=len(lam)-1 if k[-1]<k[-2] else k[-1]; assert (np.diff(k)>0).all(),k
from scipy.interpolate import PchipInterpolator
of=PchipInterpolator(np.r_[s[k],s[-1]] if k[-1]<len(lam)-1 else s[k],np.r_[OFF[:,2],0] if k[-1]<len(lam)-1 else OFF[:,2])(s)
P=PATH.pos(lam[:,0],side.Dfen(lam[:,0],lam[:,1]),lam[:,1]); uv=project(C['p02'],P)[0]; T=np.gradient(uv,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[T[:,1],-T[:,0]]; mi=uv.mean(0); fl=np.sign(((uv-mi)*N).sum(1)); N*=np.sign(np.median(fl)); Z=uv+N*of[:,None]; np.save('/dev/shm/lampz.npy',Z)
def zurueck(z,t0,form):
    f=lambda q: np.ravel(project(C['p02'],PATH.pos(np.array([q[0]]),side.Dfen(np.array([q[0]]),np.array([q[1]]),form),np.array([q[1]])))[0])-z
    return least_squares(lambda q: f(q),t0,x_scale=[1e-2,1e-2],diff_step=1e-5).x
# Stützpunkte: die alten, dazu engere an der Hinter- und Unterkante
ix=sorted(set([int(np.argmin(np.hypot(*(lam-np.array(side.L.LAMP_O[0][:2])).T)))]+[int(v) for v in np.linspace(0,len(lam)-1,58)])); neu=[]
c1=int(np.argmin(np.hypot(*(lam-(.678,.5758)).T))); ix=sorted(set([i for i in ix if abs(i-c1)>3]+[c1]))
for i in ix: q=zurueck(Z[i],lam[i],0.); neu.append((round(float(q[0]),4),round(float(q[1]),4))+((1,) if i in (0,c1) else ()))
print('LAMP_O =',neu)
s_=open('gen/lines.py').read(); a=s_.index('LAMP_O = ['); b=s_.index('\n',a); z_='LAMP_O = ['+', '.join('(%s)'%', '.join(('%.4f'%v).rstrip('0').rstrip('.') for v in q) for q in neu)+']'
if 'schreib' in sys.argv: open('gen/lines.py','w').write(s_[:a]+z_+s_[b:])
