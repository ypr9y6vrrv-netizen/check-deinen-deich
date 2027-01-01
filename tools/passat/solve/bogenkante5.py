# Radlaufkante räumlich: p02 (Übergang Umschlag/Haut) und p03 (Außenkante), ohne Annahme über die Hautform
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
import fugeC2 as F; from geo import *; import side as S
im=cv2.cvtColor(cv2.imread('ref/p03_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32)
# p03: Außenkante zeilenweise vom Scheitel abwärts
B=[]; x=147.
for r in np.arange(470,596,2.):
    xs=np.arange(x-6,x+9,.125); v=cv2.remap(im,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; k=np.where((v[:-1]<110)&(v[1:]>=110))[0]
    if len(k): j=k[-1]; x=xs[j]+(110-v[j])/(v[j+1]-v[j])*.125; B.append((x,r))
B=np.array(B); print('p03-Kante',B[::8].round(1).tolist())
xo={556:1148.5,564:1155.2,572:1160.7,580:1165.5,590:1170.1,600:1174.3,610:1178.3,620:1180.6,630:1183.0,640:1185.1,650:1186.7,660:1188.0,670:1188.9,678:1189.6}; xi={556:1146.0,564:1152.9,572:1158.4,580:1160.8,590:1164.9,600:1168.8,610:1172.2,620:1175.3,630:1177.8,640:1180.0,650:1181.7,660:1183.3,670:1184.3,678:1185.1}
for nm,d in (('Außenkante p02',xo),('Innenkante p02',xi)):
    A=np.array([(x,r) for r,x in d.items()]); R=F.raum(A,B,14,400)
    R=np.array(R).T; np.save("bogenkante5_%s.npy"%nm[:2],R); print(nm)
    for q in R: t,y,D=q[:3]; print('   t %.4f y %.4f  D %.1f mm   Modellhaut %.1f mm   Strahlabstand %.2f mm'%(t,y,D*1e3,float(S.Dfen(np.array([t]),np.array([y]))[0])*1e3,q[3]))
