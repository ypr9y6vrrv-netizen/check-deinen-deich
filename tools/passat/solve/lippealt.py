# Linien der Frontlippe mit dem bisherigen Modell ins Foto p02 rechnen (Ablesekontrolle) -> lippe02.npz
import sys,os; sys.path.insert(0,'/dev/shm/gen_alt'); os.chdir('/dev/shm/gen_alt'); import numpy as np
from geo import *; import side as S, front as F
W='./'; sys.path.insert(1,W); os.chdir(W)
from tri import C, project
import cv2
ae=np.array([(1.0915,.2893),(1.0925,.2806),(1.0918,.2554),(1.0897,.2470),(1.0850,.2100),(1.081,.1798)])
t=np.arange(0,1.0901,.01); Z={}
for n,f,sf in (('top',F.LTOP,F.lipS),('mid',F.LMID,F.lipS),('cre',F.LCRE,F.lipS),('bot',F.LBOT,F.lipS)): y=f(t); Z[n]=np.c_[t,y,np.array(project(C['p02'],sf(t,y)[0])[0]).reshape(-1,2)]
q=resamp(ae,60,0) if 'resamp' in globals() else ae; Z['ae']=np.c_[q,np.array(project(C['p02'],F.lipS(q[:,0],q[:,1])[0])[0]).reshape(-1,2)]
g=np.array(F.GROOVE)[:,:2]; Z['gro']=np.c_[g,np.array(project(C['p02'],F.fend(g[:,0],g[:,1])[0])[0]).reshape(-1,2)]
for n,q in (('wbot',F.WBOT.pts(0,.9595,80)),('wtop',np.array(F.WTOP)[:,:2]),('bevo',np.array(F.BEVO)[:,:2]),('blko',np.array(F.BLKO)[:,:2])): Z[n]=np.c_[q,np.array(project(C['p02'],F.fend(q[:,0],q[:,1])[0])[0]).reshape(-1,2)]
np.savez('lippe02.npz',**Z); im=cv2.imread('ref/p02_3840.jpg'); B=[]
for x0,y0,x1,y1,k in ((860,800,960,900,9),(600,850,860,960,5)):
    M=cv2.resize(im[int(y0*2):int(y1*2),int(x0*2):int(x1*2)],None,fx=k/2,fy=k/2,interpolation=cv2.INTER_CUBIC)
    for n,c in (('top',(0,0,255)),('mid',(0,160,0)),('cre',(255,0,0)),('bot',(200,0,200)),('ae',(0,140,255)),('gro',(160,160,0))): cv2.polylines(M,[np.round((Z[n][:,2:]-[x0,y0])*k*8).astype(np.int32)],False,c,1,cv2.LINE_AA,3)
    B.append(M)
w=max(b.shape[1] for b in B); cv2.imwrite('ma.png',np.vstack([cv2.copyMakeBorder(b,0,6,0,w-b.shape[1],cv2.BORDER_CONSTANT) for b in B]))
