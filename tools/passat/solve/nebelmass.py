# Nebelscheinwerfer in p02: Helligkeitsprofile je Spalte (Koordinaten: ganze Zahl = Pixelmitte im 1920er Bild)
import sys; sys.path[:0]=['gen','.']; import numpy as np, cv2
im=cv2.cvtColor(cv2.imread('ref/p02_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(float)
for x in (595,600,606,612,620,630,640,655,670,690,710,730,750,770,790,805,815,822,830,838,846):
    c=im[:, int(2*x)-1:int(2*x)+3].mean(1); v=np.arange(745,822,.5); s=np.array([c[int(round(2*q+.5))-0] for q in v]); d=np.gradient(cv2.GaussianBlur(s[:,None],(1,5),.9)[:,0],.5)
    K=[(round(float(v[i]),1),int(d[i])) for i in range(1,len(v)-1) if abs(d[i])>3.2 and abs(d[i])>=abs(d[i-1]) and abs(d[i])>abs(d[i+1])]
    print(x,'Kanten',K)
