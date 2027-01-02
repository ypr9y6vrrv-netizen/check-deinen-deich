# Trennfuge der Rückleuchte räumlich bestimmen
from symline import *
import sys
c=[(.6139,.974),(.6140,.964),(.6137,.949),(.6123,.934),(.6116,.924),(.6114,.910),(.6097,.895),(.6083,.885),(.6070,.870),(.6067,.855)]
if len(sys.argv)>1: c=json.load(open('split_c.json'))
A,sa=solve(c,['p03','p12','p20'],name='Leuchtenfuge',n=30,w=.007,drop=[('p20',-1)],so=.5,off={'p12':(1.3,.4)})
A=np.array(A); from scipy.interpolate import UnivariateSpline as U
y=A[:,1]; o=np.argsort(y); f=[U(y[o],A[o,i],s=len(y)*.0007**2) for i in (0,2)]; yy=np.linspace(.857,.974,13); P=np.c_[f[0](yy),yy,f[1](yy)]; json.dump(P.tolist(),open('sym_split.json','w')); json.dump(P[:,:2].tolist(),open('split_c.json','w')); print(P.round(4).tolist())
