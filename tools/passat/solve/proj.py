import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, project
def pr(ph,P): return project(C[ph],np.atleast_2d(np.array(P,float)))[0]
if __name__=='__main__':
    for n,P in (('sensI L',(-.319,.561,2.499)),('sensI R',(.319,.561,2.499))):
        print(n,{p:pr(p,P)[0].round(1).tolist() for p in ('p03','p11','p12','p20')})
