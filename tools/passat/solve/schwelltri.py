# Schwellerleiste an den Türfugen A, B, C: Kanten aus p02 und p03 räumlich bestimmen, gegen das Modell
from fugeA import *
F={'A Nut oben (LEI)':((1218.6,737.5),(218.7,654.5)),'A Knick (KNI)':((1219.8,741.7),(218.3,657.7)),'A Kante (SCO)':((1219.4,753.0),(220.3,668.4)),'A unten (SCU)':((1221.9,765.0),(229.6,679.7)),
   'B Tür/Nut':((1502.3,650.0),(450.3,679.8)),'B Nut oben (LEI)':((1501.3,651.7),(451.4,682.9)),'B Knick (KNI)':((1503.2,656.0),(450.0,686.5)),'B Kante (SCO)':((1502.0,667.0),(452.3,697.5)),'B unten (SCU)':((1494.9,680.0),(460.9,710.0)),
   'C Nut oben (LEI)':((1651.3,608.3),(622.9,704.6)),'C Knick (KNI)':((1652.2,611.5),(620.5,708.0)),'C Kante (SCO)':((1648.0,621.7),(618.0,719.0))}
def schnitt(a,b):
    ea,da=ray(C['p02'],np.array([a],float)); eb,db=ray(C['p03'],np.array([b],float)); ea,eb=np.atleast_2d(ea)[0],np.atleast_2d(eb)[0]; da,db=da[0],db[0]; w=ea-eb; M=np.array([[da@da,-da@db],[da@db,-db@db]]); s=np.linalg.solve(M,[-w@da,-w@db]); X,Y=ea+da*s[0],eb+db*s[1]; return (X+Y)/2,X-Y
Kn={'LEI':side.LEI,'KNI':side.KNI,'SCO':side.SCO,'SCU':side.SCU}; dK={'LEI':side.dLEI,'KNI':side.dKNI,'SCO':side.dSCO,'SCU':side.dSCU}
for n,(a,b) in F.items():
    X,d=schnitt(a,b); t,D=PATH.td(np.array([X[0]]),np.array([X[2]])); k=n.split('(')[-1].strip(')') if '(' in n else None; s='%-20s x %.4f y %.4f z %.4f  t %.4f D %.4f  Strahlabstand %.1f mm (dy %+.1f)'%(n,*X,t[0],D[0],np.linalg.norm(d)*1e3,d[1]*1e3)
    if k: s+='   Modell y %.4f D %.4f → Messung minus Modell: y %+.1f mm, D %+.1f mm'%(float(Kn[k](t[0])),float(dK[k](t[0])),(X[1]-float(Kn[k](t[0])))*1e3,(D[0]-float(dK[k](t[0])))*1e3)
    else: s+='   Modell Tür D %.4f → %+.1f mm'%(float(side.Dring(t,np.array([X[1]]))[0]),(D[0]-float(side.Dring(t,np.array([X[1]]))[0]))*1e3)
    print(s)
