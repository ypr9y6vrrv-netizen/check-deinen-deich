# Tafel der Frontlippe (gen/lippe.json): Kanten in Hautkoordinaten mit Tiefe, Zierrille, Kante am Radlauf; alle Linien liegen im Foto p02 auf ihren Bildlinien
import sys,json; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S, front as F
from tri import C, project
from scipy.interpolate import PchipInterpolator, UnivariateSpline
px=lambda P: np.array(project(C['p02'],P)[0]).reshape(-1,2)
def auf(f,uv,g):
    """Flächenkoordinaten (t,y) der Bildpunkte uv auf der Fläche f"""
    q=np.array(g,float).copy(); h=2e-4
    for _ in range(12):
        a=px(f(q[:,0],q[:,1])); b=(px(f(q[:,0]+h,q[:,1]))-a)/h; c=(px(f(q[:,0],q[:,1]+h))-a)/h; r=uv-a; d=b[:,0]*c[:,1]-b[:,1]*c[:,0]; s=np.c_[(r[:,0]*c[:,1]-r[:,1]*c[:,0])/d,(b[:,0]*r[:,1]-b[:,1]*r[:,0])/d]; q+=np.clip(s,-.012,.012)
    print('   Restfehler %.3f px'%np.abs(uv-px(f(q[:,0],q[:,1]))).max()); return q
L=np.load('lippefit.npz'); Z=np.load('lippe02.npz'); d=json.load(open('gen/lippe.json')); haut=lambda t,y: PATH.pos(t,S.Dfen(t,y),y)
if 'top' in d: sys.exit('lippe.json enthält die Tafel schon: vorher auf {"unten":…} zurücksetzen')
ta=np.r_[np.linspace(0,.48,25),np.linspace(.51,1.0965,70)]; al=ta<.50; V={}
neig=np.interp(ta,[0,.50,.62,.95,1.03,1.0965],[0,0,40,40,34,27])            # Neigung der hellen Oberseite gegen die Senkrechte (Helligkeit in p02)
fl=np.interp(ta,[.50,.72,.80,.88,.95,1.03,1.08,1.0965],[10,32,32,27,23,18,14,14])     # Neigung der Fläche darunter
for k,f in (('top',F.LTOP),('mid',F.LMID),('ril',F.LCRE),('bot',F.LBOT)):
    y=f(ta); D=F.Dlip(ta,y); q=L[k]; y=np.where(al,y,np.interp(ta,q[:,0],q[:,1])); D=np.where(al,D,np.interp(ta,q[:,0],q[:,2])); V[k]=[y,D]
g=np.clip((ta-.50)/.10,0,1)
V['top'][1]=V['top'][1]*(1-g)+g*(V['mid'][1]-np.tan(np.radians(neig))*(V['top'][0]-V['mid'][0])); DRf=V['mid'][1]-np.tan(np.radians(fl))*(V['mid'][0]-V['ril'][0]); V['ril'][1]=V['ril'][1]*(1-g)+g*(.5*V['ril'][1]+.5*DRf)
for k in V:
    for i in (0,1): s_=UnivariateSpline(ta,V[k][i],k=3,s=len(ta)*((2.5e-4 if i==0 else 6e-4)**2)); V[k][i]=s_(ta)
# nach Glättung und Tiefenänderung wieder auf die Bildlinien setzen
from lippefit_linien import P2
for k in V:
    y,D=V[k]; yn=y.copy(); M=P2[k]
    for _ in range(4):
        u=px(PATH.pos(ta,D,yn)); w=px(PATH.pos(ta,D,yn+1e-3)); sl=np.interp(u[:,0]+.5,M[:,0],M[:,1])-np.interp(u[:,0]-.5,M[:,0],M[:,1]); f=u[:,1]-np.interp(u[:,0],M[:,0],M[:,1]); yn-=f/(w[:,1]-u[:,1]-sl*(w[:,0]-u[:,0]))*1e-3
    gg=np.clip((ta-.45)/.10,0,1); s_=UnivariateSpline(ta,y*(1-gg)+yn*gg,k=3,s=len(ta)*(1.6e-4)**2); V[k][0]=s_(ta)
for k in V: d[k]=np.c_[ta,*V[k]].round(5).tolist()
d['rille']=[[0,0],[.40,0],[.50,1],[1.12,1]]; json.dump(d,open('gen/lippe.json','w'))
for i in range(25,len(ta),9): print('t %.2f '%ta[i],' '.join('%s y%.4f D%+.1f'%(k,V[k][0][i],V[k][1][i]*1e3) for k in V))
