# Frontlippe räumlich: Tiefe D(t) der vier Kanten (oben, Ende der hellen Oberseite, Zierrille, unten) aus p02-Linien, p03-Linien und p03-Umriss -> lippefit.npz
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, front as F
from tri import C, project
from scipy.optimize import least_squares
from scipy.ndimage import median_filter, gaussian_filter1d
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
R=np.load('lippescan.npy'); Z=np.load('lippe02.npz'); z3=np.load('lippe3.npz')
def linie(col,x0,x1,erg,n,lim=1.2):
    """Abtastwerte aus p02 säubern; außerhalb des gemessenen Bereichs gilt die bisherige Linie"""
    g=(R[:,0]>=x0)&(R[:,0]<=x1)&np.isfinite(R[:,col]); x,y=R[g,0],R[g,col]; m=median_filter(y,5,mode='nearest'); k=abs(y-m)<lim; x,y=x[k],y[k]; a=Z[n][:,2:]; v=a[a[:,0]<x[0]-12]; return np.r_[v,np.c_[x,y],np.array(erg,float).reshape(-1,2)]
P2={'top':linie(1,600,932,[(938.6,819.8)],'top'),'mid':linie(3,690,934,[(940.9,824.9)],'mid'),'ril':None,'bot':linie(6,600,915,[(920.4,883.7)],'bot')}
g=(R[:,0]>=720)&(R[:,0]<=934); st=np.c_[R[g,0],(R[g,4]+R[g,5])/2]; a=Z['cre'][:,2:]; P2['ril']=np.r_[a[a[:,0]<700]-[0,.55],st,[(937.9,837.7)]]      # Grenze dunkel/hell in der Rille
for k in P2: q=P2[k]; i=np.argsort(q[:,0]); q=q[i]; P2[k]=np.c_[q[:,0],q[:,1]]
T0,T1=.50,1.0965; kn=np.r_[.50,.58,.66,.74,.80,.85,.90,.94,.98,1.02,1.06,T1]; NM=('top','mid','ril','bot'); ENDE={'top':1.0954,'mid':1.0972,'ril':1.0960,'bot':1.0850}
from scipy.interpolate import PchipInterpolator, CubicSpline
alt={'top':lambda t:F.Dlip(t,F.LTOP(t)),'mid':lambda t:F.Dlip(t,F.LMID(t)),'ril':lambda t:F.Dlip(t,F.LCRE(t)),'bot':lambda t:F.Dlip(t,F.LBOT(t))}
yalt={'top':F.LTOP,'mid':F.LMID,'ril':F.LCRE,'bot':F.LBOT}
def kurve(k,d,t):
    """Raumpunkte der Kante k bei Tiefe D(t): Höhe so, dass die Kante im Foto p02 auf ihrer Linie liegt"""
    D=CubicSpline(kn,d,bc_type='natural')(t); y=yalt[k](t); L=P2[k]
    for _ in range(4):
        u=px('p02',PATH.pos(t,D,y)); w=px('p02',PATH.pos(t,D,y+1e-3)); sl=np.interp(u[:,0]+.5,L[:,0],L[:,1])-np.interp(u[:,0]-.5,L[:,0],L[:,1]); f=u[:,1]-np.interp(u[:,0],L[:,0],L[:,1]); df=(w[:,1]-u[:,1]-sl*(w[:,0]-u[:,0])); y=y-f/df*1e-3
    return D,y,PATH.pos(t,D,y)
U=np.array([(51.6,634.7),(52.3,637.2),(53.9,640.8),(56.4,645.6),(58.9,650.8),(61.6,654.9),(64.6,659.5),(68.0,664.0),(71.6,669.0)])
XM={'top':(53.8,.35),'mid':(51.75,.2),'ril':(55.5,.25)}
B3={'top':z3['top'][6:],'mid':z3['mid'][3:-4],'ril':np.c_[z3['strich'][2:-4,0],z3['strich'][2:-4,1]-1.0]}
tt=np.linspace(.50,T1,200); d0={k:alt[k](np.minimum(kn,1.09)) for k in NM}
def rest(x,voll=False):
    d={k:x[i*len(kn):(i+1)*len(kn)] for i,k in enumerate(NM)}; r=[]; K={}
    for k in NM:
        t=np.linspace(.50,ENDE[k],200); D,y,P=kurve(k,d[k],t); u=px('p03',P); K[k]=(t,D,y,P,u)
        if k in XM: r.append([(-.12*np.log(np.exp(-(u[:,0]-u[:,0].min())/.12).mean())*0+u[:,0].min()-XM[k][0])/XM[k][1]])      # äußerster Punkt der Kante im Heckfoto
        e=d[k]-d0[k]; r.append(e[:5]/np.array([.0003,.0010,.0025,.005,.010])); h=np.diff(kn); r.append((np.diff(e)[1:]/h[1:]-np.diff(e)[:-1]/h[:-1])*.05/.0035)
    # Umriss in p03: äußerster Punkt je Zeile über Kanten und ebene Zwischenflächen
    u=np.concatenate([K[a][4]*(1-w)+K[b][4]*w for a,b in (('top','mid'),('mid','ril'),('ril','bot')) for w in np.linspace(0,1,21)]) if 0 else None
    A=[]
    for a,b in (('mid','ril'),('ril','bot')):
        for w in np.linspace(0,1,15): A.append(px('p03',K[a][3]*(1-w)+K[b][3]*w))
    A=np.array(A).reshape(-1,2)
    for r_ in np.arange(636.5,668,2.5):
        m=np.exp(-((A[:,1]-r_)/.5)**2)>.3; X=np.interp(r_,U[:,1],U[:,0]); s=A[m,0]; r.append([(-.15*np.log(np.exp(-(s-X)/.15).sum()/max(1,1))+.25 if len(s) else 3.)/.35])
    # Enden am Radlauf
    for k,D in (('top',.0038),('mid',.0074),('ril',.0014)): r.append([(d[k][-1]-D)/.0008])
    for a,b in (('top','mid'),('mid','ril'),('ril','bot')): r.append(((d[a]-d0[a])-(d[b]-d0[b]))/.006)
    r.append([(d['bot'][-1]-d0['bot'][-1])/.006])
    return K if voll else np.concatenate([np.ravel(v) for v in r])
x0=np.concatenate([d0[k] for k in NM]); q=least_squares(rest,x0,x_scale=1e-3,diff_step=1e-3,method='trf',max_nfev=12); print('Kosten',round(float((rest(x0)**2).sum()),1),'->',round(float(2*q.cost),1),q.nfev)
K=rest(q.x,True); np.savez('lippefit.npz',kn=kn,**{k:np.c_[K[k][0],K[k][2],K[k][1]] for k in NM})
for k in NM:
    t,D,y,P,u=K[k]; print(k,'neu-alt:',' '.join('t%.2f D%+.1f(%.1f) y%+.1f'%(t[i],(D[i]-alt[k](np.array([min(t[i],1.09)]))[0])*1e3,D[i]*1e3,(y[i]-yalt[k](np.array([t[i]]))[0])*1e3) for i in range(0,200,22)),'  Umriss min x %.1f bei Zeile %.1f t %.3f'%(u[:,0].min(),u[u[:,0].argmin(),1],t[u[:,0].argmin()]))
