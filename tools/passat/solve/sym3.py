from symline import *
from tail import GAPL,KANTE,CREASE,LAMP_I
OFF={'p12':(1.3,.4)}; kw=dict(so=.5,off=OFF); D20=('p20',-1)
G=sp(GAPL,.004); a=G[(G[:,1]>.715)&(G[:,1]<.849)]; b=G[(G[:,1]<=.715)&(G[:,1]>.6035)]; c=G[(G[:,1]<.6035)]
K=sp(KANTE,.004); ka=K[(K[:,1]<.79)&(K[:,1]>.65)]; kb=K[(K[:,1]<.6283)]
xs=np.linspace(0.002,.52,60); li=np.c_[xs,CREASE(xs)]; R={}
R['fuge o']=solve(a,['p03','p12','p20'],name='Fuge oben',n=24,w=.005,drop=[D20],**kw)
R['fuge u']=solve(b,['p03','p12','p20'],name='Fuge unten',n=40,w=.005,drop=[D20,('p03',-1)],**kw)
R['fuge m']=solve(c,['p03','p12','p20'],name='Fuge Mitte',n=30,w=.005,drop=[D20],**kw)
R['kante']=solve(ka,['p03','p12','p20'],mode='edge+',name='Muldenkante',n=30,w=.006,drop=[D20],**kw)
R['kante m']=solve(kb,['p03','p12','p20'],mode={'p03':'edge-','p12':'edge-','p20':'edge+'},name='Muldenkante Mitte',n=24,w=.008,drop=[D20],**kw)
R['lippe']=solve(li[li[:,0]>.14],['p03','p12','p20'],mode={'p03':'edge-','p12':'edge-','p20':'edge+'},name='Lippe',n=40,w=.008,drop=[D20],**kw)
json.dump({k:np.c_[v[0],v[1]].tolist() for k,v in R.items()},open('sym3.json','w'))
