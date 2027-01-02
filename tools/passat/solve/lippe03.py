# Umriss der Frontlippe im Heckfoto p03 gegen das Modell, dazu die Ecken am Radlauf in beiden Fotos
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, front as F
from tri import C, project
U=np.array([(51.6,634.7),(52.3,637.2),(53.9,640.8),(56.4,645.6),(58.9,650.8),(61.6,654.9),(64.6,659.5),(68.0,664.0),(71.6,669.0),(74.8,673.5)])
t=np.arange(.70,1.095,.005); u=np.linspace(0,1,80); Tm=t[:,None]+0*u; Ym=F.LBOT(t)[:,None]*(1-u)+F.LTOP(t)[:,None]*u; P=F.lipS(Tm.ravel(),Ym.ravel())[0]; q=np.array(project(C['p03'],P)[0]).reshape(-1,2)
for r in np.arange(634,675,3.):
    i=np.where(np.abs(q[:,1]-r)<.5)[0]
    if not len(i): print('Zeile',r,'kein Modell'); continue
    j=i[np.argmin(q[i,0])]; x=np.interp(r,U[:,1],U[:,0]); print('Zeile %d Foto %.1f Modell %.1f (%+.1f px) bei t %.3f y %.4f'%(r,x,q[j,0],q[j,0]-x,Tm.ravel()[j],Ym.ravel()[j]))
for n,tt,y,D,a,b in (('Ecke Stoßfänger',1.0971,.2892,10.5,(942.1,816.0),(62.6,630.8)),('Lippe oben',1.0954,.2823,3.8,(938.6,819.8),(65.6,633.8)),('Lippe vorn',1.0972,.2753,7.4,(940.9,824.1),(64.1,637.2)),('Kante oben',1.0951,.2554,3.3,(938.4,836.8),(66.2,645.6)),('Kante',1.0967,.2513,-.5,(937.6,838.7),(68.0,647.6))):
    f=S.Dfen if n[0]=='E' else F.Dlip; print('%-16s gemessen D %.1f  Modell %.1f'%(n,D,1e3*f(np.array([tt]),np.array([y]))[0]))
