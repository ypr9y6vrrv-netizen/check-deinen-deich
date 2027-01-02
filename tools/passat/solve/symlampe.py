from symline import *
from tail import LAMP_I
OFF={'p12':(1.3,.4)}; kw=dict(so=.5,off=OFF); D20=('p20',-1)
sp_=[(.6180,.9985),(.6135,.95),(.609,.90),(.607,.87),(.6064,.855)]
A,sa=solve(sp_,['p03','p12','p20'],name='Leuchtenfuge',n=30,w=.011,drop=[D20],**kw)
L=sp(LAMP_I,.004); L=L[(L[:,0]<.600)]
B,sb=solve(L,['p03','p20'],mode='edge+',name='Leuchtenrand',n=60,w=.006,drop=[D20],so=.5)
xs=np.linspace(.002,.385,40); C_,sc=solve(np.c_[xs,0*xs+.979],['p03','p12','p20'],mode='edge-',name='Knicklinie oben',n=30,w=.008,drop=[D20],**kw)
json.dump([A.tolist(),B.tolist(),C_.tolist()],open('sym_lampe.json','w'))
