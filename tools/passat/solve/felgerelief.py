# Neigung der Speichenflächen aus der Helligkeit je Drehlage (Himmel oben = hell): erste Harmonische über die Sektoren
import numpy as np, cv2
from felge import *
x=np.load('felge.npy'); Q=x[:28].reshape(4,7); d=x[28:]; n=900; R=.235; g=(np.arange(n)+.5)/n*2*R-R; X,Y=np.meshgrid(g,-g); rr=np.hypot(X,Y); th=np.arctan2(Y,X); rows=[]; B=[]
for w,wt in ((0,1.),(1,.5),(2,1.),(3,.45)):
    for k in range(5):
        a=k*2*np.pi/5+Q[w,6]; u,v=punkte(Q[w],rr,th+a,d); b=map_coordinates(G[ST[w][0]],[v,u],order=3,prefilter=False).clip(0,255); B.append(cv2.GaussianBlur(b,(0,0),2)*wt); rows.append(np.array([1,np.cos(a-np.pi/2),-np.sin(a-np.pi/2)])*wt)
A=np.array(rows); B=np.array(B); P=np.linalg.pinv(A); C=np.tensordot(P,B,1); m,tx,ty=C       # Neigungsrichtung (tx,ty) in der Radebene
np.savez('felgerelief.npz',m=m,tx=tx,ty=ty); amp=np.hypot(tx,ty); hue=((np.degrees(np.arctan2(ty,tx))%360)/2).astype(np.uint8); H=np.stack([hue,np.full_like(hue,255),(amp*2.2).clip(0,255).astype(np.uint8)],-1); I1=cv2.cvtColor(H,cv2.COLOR_HSV2BGR)
# radiale und tangentiale Neigung
er=(tx*np.cos(th)+ty*np.sin(th)); et=(-tx*np.sin(th)+ty*np.cos(th)); T=(128+et*1.5).clip(0,255).astype(np.uint8); Rr=(128+er*1.5).clip(0,255).astype(np.uint8)
cv2.circle(I1,(45,45),38,(255,255,255),1)
for a in range(0,360,10): c=cv2.cvtColor(np.uint8([[[a//2,255,255]]]),cv2.COLOR_HSV2BGR)[0,0]; cv2.circle(I1,(int(45+30*np.cos(np.radians(a))),int(45-30*np.sin(np.radians(a)))),5,tuple(int(v) for v in c),-1)
cv2.imwrite('z.png',np.concatenate([cv2.cvtColor(m.clip(0,255).astype(np.uint8),cv2.COLOR_GRAY2BGR),cv2.cvtColor(T,cv2.COLOR_GRAY2BGR),cv2.cvtColor(Rr,cv2.COLOR_GRAY2BGR)],1))
