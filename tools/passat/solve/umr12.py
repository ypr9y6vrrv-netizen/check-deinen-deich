# Umriss des vorderen linken Kotflügels in p12 (Blick von hinten) und örtlicher Versatz über die Türfuge A
import sys; sys.path[:0]=['gen','.']; import numpy as np, cv2
from spur2 import *; from geo import *; import side
from tri import C,project
g,s=bild('p12'); g=cv2.GaussianBlur(g,(0,0),.5); print('Bildbreite',g.shape,s)
F3=np.load('fugen3d.npz'); A=F3['A']; A=A[(A[:,1]>.42)&(A[:,1]<.90)]; P=PATH.pos(A[:,0],A[:,2] if A.shape[1]>2 and abs(A[:,2]).max()>.02 else side.Dfen(A[:,0],A[:,1]),A[:,1]); u=project(C['p12'],P)[0]
M=spur('p12',u[::6],ds=1.5,w=3.5,it=2,mit=7); from scipy.spatial import cKDTree
d=np.interp(M[:,1],u[np.argsort(u[:,1]),1],u[np.argsort(u[:,1]),0]); print('Fuge A in p12: gemessen-Modell (px) je Höhe',[(int(y),round(x-m,1),round(c,3)) for x,y,c,m in zip(M[::8,0],M[::8,1],M[::8,2],d[::8])])
# Umriss: je Zeile von links kommend Übergang dunkel -> hell
R=[]
for v in range(606,800,2):
    x=np.arange(345,470,.25); row=cv2.remap(g,((x*s+(s-1)/2)[None]).astype(np.float32),np.full((1,len(x)),v*s+(s-1)/2,np.float32),cv2.INTER_LINEAR)[0]
    dr=np.gradient(row,x); i=np.argmax(dr); R.append((x[i],v,dr[i]))
R=np.array(R); np.save('/dev/shm/u12.npy',R); print(np.round(R[::6],2).tolist())
