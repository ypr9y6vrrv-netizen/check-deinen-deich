import sys,os; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, json
from tri import C,ray
from geo import FLD
ROOF=FLD['roof']; J=json.load(open('gen/rail.json')); OFF=dict(zip(('p02','p03','p12','p23'),J['off']))
def hit(ph,P,h=0.):
    e,d=ray(C[ph],np.array(P,float)-np.array(OFF.get(ph,(0,0)))); k=np.linspace(3,24 if ph=='p12' else 13,6000); out=[]
    for q in d:
        X=e+q*k[:,None]; m=(X[:,2]>-.33)&(X[:,2]<1.88)&(abs(X[:,0])<.66); g=X[:,1]-ROOF(np.clip(X[:,2],-.3,1.86),np.clip(abs(X[:,0]),0,.66))-h; g[~m]=np.nan; i=np.where((g[:-1]>0)&(g[1:]<=0))[0]
        out.append([np.nan]*3 if not len(i) else X[i[0]]+(X[i[0]+1]-X[i[0]])*g[i[0]]/(g[i[0]]-g[i[0]+1]))
    return np.array(out)
if __name__=='__main__':
    print(hit('p02',[(1260,106.5),(1263,108.3),(1266,109.3),(1272,110),(1278,109),(1282.7,106.9)]).round(4)); print(hit('p03',[(1110.5,109.1),(1105,111.3),(1095,112.6),(1085,112.5),(1083.2,112.1)]).round(4)); print(hit('p23',[(1336.8,139.8),(1336.4,141.1),(1330,139.8),(1318.8,137.2)]).round(4)); print(hit('p12',[(892.4,362.7),(884,364.4),(875.9,365.9)]).round(4))
