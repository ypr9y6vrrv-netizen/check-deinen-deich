# Umlaufende Kante der Seitenleuchte räumlich bestimmen: Silhouettenecken und sichtbare Kantenlinie aus p03 (rechts), p11 (links), p12 (rechts)
import sys; sys.path.insert(0,'gen')
import numpy as np, json
from scipy.interpolate import CubicSpline
from scipy.optimize import least_squares
from tri import C, project
from geo import PATH, td
from tail import TAIL, SPLX
import pickle
tk=np.array([4.967,5.05,5.12,5.18,5.24,5.285,5.3225]); tt=np.linspace(tk[0],tk[-1],240)
P1=np.array([[-.6176,.9770,2.3264]]); t1,y1,d1=td(P1); print('Ende an der Trennfuge t,y,d',t1,y1,d1); tk[-1]=t1[0]; tt=np.linspace(tk[0],tk[-1],240)
obs={('p11',1):(np.array([(36.7,546.6),(43.6,549.3),(50.7,552.2),(57.9,554.9)]),'min'),('p03',-1):(np.array([(1839.4,359.9),(1825,359.3)]),'max'),('p12',-1):(np.array([(1573.3-1.3,600.2-.4)]),'max')}
d0=-.0655   # Tiefe an der vorderen Spitze (Blech)
def K(q): n=len(tk); y=CubicSpline(tk,np.r_[.9618,q[:n-2],.9770]); d=CubicSpline(tk,np.r_[q[2*n-4],q[n-2:2*n-4],d1[0]]); return y(tt),d(tt)
from geo import FLD
dtip=float(FLD['ring'](np.array([4.967]),np.array([.9618]))[0]); print('Tiefe Spitze',dtip)
def X(q,s): y,d=K(q); return PATH.pos(tt,d,y)*[s,1,1]
def F(q,full=False):
    R=[]; I={}
    for (ph,s),(P,ext) in obs.items():
        uv=project(C[ph],X(q,s))[0]; i=int(np.argmin(uv[:,0]) if ext=='min' else np.argmax(uv[:,0])); i=min(max(i,1),len(tt)-2); a,b,c=uv[i-1:i+2,0]; o=.5*(a-c)/(a-2*b+c) if abs(a-2*b+c)>1e-12 else 0; u=b-.25*(a-c)*o; v=np.interp(i+o,np.arange(len(tt)),uv[:,1]); R+= [u-P[0,0],(v-P[0,1])*.7]; I[ph]=(tt[i],u-P[0,0],v-P[0,1])
        for p in P[1:]: w=uv[i:]; j=int(np.argmin(np.abs(w[:,0]-p[0]))); R.append((np.interp(p[0],*(w[:,0],w[:,1]) if w[-1,0]>w[0,0] else (w[::-1,0],w[::-1,1]))-p[1])*.7)
    w=project(C['p03'],X(q,1))[0]; P=np.array([(1060,401.4),(1077,401.5),(1094,401.2),(1110,399.2),(1160,392.4),(1180,391.7),(1200,391.5)]); R+=list((np.interp(P[:,0],w[:,0],w[:,1])-P[:,1])*.5); I['p03L']=(np.interp(P[:,0],w[:,0],w[:,1])-P[:,1]).round(1).tolist()
    y,d=K(q); R+= [(q[-1]-dtip)/.002]+list(np.diff(np.r_[.9618,q[:n-2],.9770],3)/.004)+list(np.diff(d[::40],3)/.0025)
    return np.array(R) if not full else I
n=len(tk); q0=np.r_[np.interp(tk[1:-1],[4.967,5.15,5.3225],[.9618,.968,.9770]),FLD['ring'](tk[1:-1],np.interp(tk[1:-1],[4.967,5.15,5.3225],[.9618,.968,.9770]))+.01,dtip]
r=least_squares(F,q0,x_scale=.003); y,d=K(r.x); print('Kosten',r.cost); print({k:np.round(v,2).tolist() for k,v in F(r.x,True).items()}); print('Reste',F(r.x).round(2).tolist())
for t in np.arange(4.967,5.32,.035): Y,D=np.interp(t,tt,y),np.interp(t,tt,d); print('t %.3f  y %.4f  d %+.4f  bisher %+.4f  Unterschied %+.1f mm'%(t,Y,D,FLD['ring'](np.array([t]),np.array([Y]))[0],(D-FLD['ring'](np.array([t]),np.array([Y]))[0])*1000))
json.dump(np.c_[tt,y,d][::8].tolist(),open('lampkante.json','w'))
