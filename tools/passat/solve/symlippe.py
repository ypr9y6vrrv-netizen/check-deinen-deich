from symline import *
from tail import CREASE
xs=np.linspace(.002,.52,60); O={'p12':(1.3,.4)}
for nm,phs in (('p03',['p03']),('p03+p12',['p03','p12'])):
    L,s=solve(np.c_[xs,CREASE(xs)+.001],phs,mode='edge-',name='Lippe '+nm,n=40,w=.006,so=.5,off=O)
json.dump(np.c_[L[:,:3],s].tolist() if np.ndim(s) else L.tolist(),open('sym_lippe.json','w'))
