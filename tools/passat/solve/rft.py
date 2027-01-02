import sys,os; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, json
from tri import C,ray
from scipy.interpolate import CubicSpline
from railfit import TR
J=json.load(open('gen/rail.json')); X=CubicSpline(J['z'],J['xc'])
def onx(ph,P,dx):
    e,d=ray(C[ph],np.array(P,float)); z=np.zeros(len(d))+.8
    for _ in range(30): x=-(X(np.clip(z,-.15,1.82))+dx); k=(x-e[0])/d[:,0]; z=e[2]+d[:,2]*k
    return np.c_[z,e[1]+d[:,1]*k]
for ph in ('p02','p03'):
    print(ph,'T',onx(ph,TR['T'][ph],-.0114).round(4).tolist()); print(ph,'G',onx(ph,TR['G'][ph],.0111).round(4).tolist())
