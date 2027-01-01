from symline import *
from top import *
y0=PchipInterpolator([0,.15,.30,.45,.60,.68],[.979,.979,.9795,.981,.983,.984])
xs=np.linspace(.002,.60,70); D=[('p20',-1)]
for nm,phs in (('p03 p11',['p03','p11']),('p03 p11 p20',['p03','p11','p20'])):
    A,s=solve(np.c_[xs,y0(xs)],phs,mode='edge-',name='Knick oben '+nm,n=36,w=.012,drop=D,so=.6)
json.dump(np.array(A).tolist(),open('sym_oben.json','w'))
