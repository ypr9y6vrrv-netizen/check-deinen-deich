# Diffusor: eindeutige Eckpunkte aus p03 und p12 räumlich, Vergleich mit der Modellfläche
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, rear as R
from tri import C, ray, project
f3=lambda X,Y:(1150+X/7.437-.5,735+Y/7.437-.5); f12=lambda X,Y:(800+X/7.437-.5,885+(Y-751.6)/7.437-.5)
PT={'Rückstrahler links':((160,163),(235,960)),'Rückstrahler rechts oben':((1890,12),(1668,865)),'Rückstrahler rechts unten':((1820,105),(1605,935)),'Blende innen links unten':((140,425),(222,1205)),'Blende Schenkel innen oben':((1590,185),(1370,995)),'Blende Schenkel aussen oben':((1745,172),(1525,1000)),'Grenze Lack/Leiste':((130,160),(187,948)),'Blende innen links oben':((330,252),(345,1018))}
def schnitt(a,b):
    ea,da=ray(C['p03'],np.array([a])); eb,db=ray(C['p12'],np.array([b])); ea,eb=np.atleast_2d(ea)[0],np.atleast_2d(eb)[0]; da,db=da[0]/np.linalg.norm(da[0]),db[0]/np.linalg.norm(db[0]); w=ea-eb; c=da@db; s,u=np.linalg.solve([[1,-c],[c,-1]],[-da@w,-db@w]); P,Q=ea+s*da,eb+u*db; return (P+Q)/2,np.linalg.norm(P-Q)*1e3
if __name__=='__main__':
    for off in ((1.7,-1.1),(0,0)):
        print('Versatz p12',off)
        for n,(a,b) in PT.items():
            P,l=schnitt(f3(*a),np.array(f12(*b))-off); t,D=PATH.td(np.array([P[0]]),np.array([P[2]])); Y=np.array([P[1]]); print('  %-28s x %.3f y %.4f z %.3f  t %.4f D %.1f  Strahl %.1f   Modell Ddif %.1f'%(n,*P,t[0],D[0]*1e3,l,R.Ddif(t,Y)[0]*1e3))
