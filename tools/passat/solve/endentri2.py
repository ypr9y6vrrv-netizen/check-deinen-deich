from fugeC2 import *
A=[(1683.3,598.9),(1684.2,602.2),(1682,612.8),(1678.9,623.3),(1674.4,635.6),(1667.8,648.9),(1659.4,662.2)]; B=[(663.6,711.5),(663.9,713.9),(664.4,726.7),(667.8,737.8),(672.2,750),(678.3,763.3),(684.4,775.6)]
t,y,D,l=raum(A,B,n=33)
for i in range(0,len(t),2): print('   t %.4f y %.4f D %.4f  Leiste %.4f  Strahlabstand %.1f'%(t[i],y[i],D[i],float(side.Dlow(t[i],y[i])),l[i]))
# Innenkante der Umkantung (nur p03): Tiefe bei reiner Querwand (gleiches z wie die Außenkante)
Q=[(667.8,710.6),(671.9,725),(678.3,743.3),(685.6,758.9),(694.4,773.9)]; e,d=ray(C['p03'],np.array(Q)); e=np.atleast_2d(e)[0]; P=PATH.pos(t,D,y)
for q,dd in zip(Q,d):
    best=min(((lambda s: (abs((e+dd*s)[1]-P[i][1]),s,i))((P[i][2]-e[2])/dd[2]) for i in range(len(P)))); X=e+dd*best[1]; print('   Innenkante',q,' y %.3f  x %.4f (Außenkante x %.4f) → Tiefe %.0f mm'%(X[1],X[0],P[best[2]][0],(X[0]-P[best[2]][0])*1e3))
