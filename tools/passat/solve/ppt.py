# Punkte (t,y) der Seitenfläche in Fotos abbilden: ppt.py t y [d]
import sys
from proj import pr
import numpy as np
from geo import PATH, FLD
from side import Dfen
t,y=float(sys.argv[1]),float(sys.argv[2]); d=float(sys.argv[3]) if len(sys.argv)>3 else 0
P=PATH.pos(np.array([t]),Dfen(np.array([t]),np.array([y]))-d,np.array([y]))[0]; print(P.round(4),{p:pr(p,P)[0].round(1).tolist() for p in ('p02','p03','p12')},'rechts',{p:pr(p,P*[-1,1,1])[0].round(1).tolist() for p in ('p11','p20','p24','p08','p00')})
