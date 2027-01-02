# Welligkeit der Haut im unteren Türbereich: zweite Ableitung entlang t und y der eingebauten Korrektur und der Grundform
import sys; sys.path.insert(0,'gen'); import numpy as np, side as S
t=np.arange(3.60,3.86,.006); 
for y in (.375,.380,.385,.390,.395,.400,.410,.420):
    Y=np.full_like(t,y); a=S.Dfen(t,Y,0.); b=S.Dfen(t,Y)
    f=lambda v: np.abs(np.diff(v,2)).max()*1e3
    print('y %.3f  t-Krümmung Grundform %.2f mm  mit Korrektur %.2f mm   D %s'%(y,f(a),f(b),(b[::6]*1e3).round(1)))
ys=np.arange(.372,.43,.002)
for tt in (3.62,3.70,3.76,3.82):
    a=S.Dfen(np.full_like(ys,tt),ys,0.); b=S.Dfen(np.full_like(ys,tt),ys); print('t %.2f y-Verlauf D'%tt,(b*1e3).round(1)[::2])
