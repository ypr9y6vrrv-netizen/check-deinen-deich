import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import rear as R
from rear import *
np.set_printoptions(linewidth=200,suppress=True,precision=1)
print('TS %.4f'%TS,'Anschluss oben: E',R._eq[:3].round(4).tolist(),'D',R._ed[:3]*1e3,'Fläche',R._GT[:4].round(4),R._GY[:4].round(4),R._GD[:4]*1e3)
for t in (5.38,5.42,5.46,5.50,5.56,5.70,5.90,TE): q=np.r_[-.02,-.01,-.004,np.linspace(0,QH,12)]; P=bmpS(np.full(len(q),t),q)[0]; print('t %.2f x %.3f'%(t,P[0,0]),' '.join('(%.1f,%.1f)'%(a*1e3,b*1e3) for a,b in zip(P[:,1],P[:,2])))
