# Umriss der Haut im Heckfoto p03 je Bildzeile gegen die Messung (Lichtscheibe + Stoßfänger)
import sys; sys.path[:0]=['gen','.']; import numpy as np
from geo import *; import side; from tri import C, project
U=np.load('umriss03.npy'); U=U[np.isfinite(U[:,0])]; U=np.r_[np.load('umriss03l.npy')[::2],U]; U=U[np.unique(U[:,1],return_index=True)[1]]
t,y=np.meshgrid(np.arange(.80,1.14,.002),np.arange(.33,.84,.002),indexing='ij'); P=PATH.pos(t,side.Dfen(t,y),y); uv=project(C['p03'],P.reshape(-1,3))[0].reshape(*t.shape,2); r=[]
for x,v in U:
    q=uv[:,:-1,1]-v; z=uv[:,1:,1]-v; w=np.argwhere(q*z<=0)
    if not len(w): continue
    f=(q/(q-z+1e-12))[w[:,0],w[:,1]]; u=uv[w[:,0],w[:,1],0]*(1-f)+uv[w[:,0],w[:,1]+1,0]*f; i=u.argmin(); a,b=w[i]; r.append((v,x,u[i]-x,t[a,b],y[a,b]))
for q in r[::3]: print('Zeile %.0f Foto %.1f Modell-Foto %+.2f px  t %.3f y %.3f'%q)
r=np.array(r); print('rms %.2f px, max %.2f'%(np.sqrt(np.mean(r[:,2]**2)),abs(r[:,2]).max()))
