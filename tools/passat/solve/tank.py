import sys,os; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np
from tri import C,ray
from side import ring, PATH
def hitR(ph,P,t0=4.35):
    """Pixel auf die rechte Seitenfläche (gespiegelt auf links gerechnet): (t, y)"""
    e,d=ray(C[ph],np.array(P,float)); e=e*[-1,1,1]; d=d*[-1,1,1]; k=(-.90-e[0])/d[:,0]; h=1e-4
    for _ in range(30):
        X=e+d*k[:,None]; t,dd=PATH.td(X[:,0],X[:,2]); S,n=ring(t,X[:,1]); g=((X-S)*n).sum(1); k=k-g/(d*n).sum(1)
    X=e+d*k[:,None]; t,dd=PATH.td(X[:,0],X[:,2]); return np.c_[t,X[:,1]]
O=[(1264.1,455.6),(1265.6,451.3),(1269.4,448.8),(1277.5,446.6),(1293.8,444.4),(1310,442.8),(1321.3,442.3),(1330,443.8),(1338.8,447.8),(1350,455.6),(1361.3,464.4),(1372.5,474),(1381.3,482.5),(1386.3,488.1),(1387.3,491.3),(1385.6,497.5),(1383.5,506.3),(1383.1,515),(1384.4,523.8),(1386.9,535),(1387.8,542.5),(1386.9,548.1),(1383.8,552.5),(1377.5,555.6),(1365,559),(1350,562.5),(1338.8,564.8),(1330,565.6),(1321.9,564),(1315,560.3),(1307.5,553.1),(1298.8,542.5),(1290,530),(1286.5,523.8),(1286.9,516.3),(1288.1,506.9),(1284.4,498.1),(1278.8,487.5),(1271.3,474.4),(1266.3,465)]
if __name__=='__main__':
    R=hitR('p20',O); print(' '.join(f'({a:.4f},{b:.4f})' for a,b in R))
    # Gegenprobe C-Fuge in p20
    print('C-Fuge p20', hitR('p20',[(1377,420),(1383.5,437),(1402,464),(1418,481),(1417.5,500)]).round(4).tolist()); import lines as L; from geo import CUR; print('Modell gapC', CUR['gapC'][::4].round(4).tolist() if 'gapC' in CUR else '')
