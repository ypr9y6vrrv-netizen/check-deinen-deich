# Umriss unterhalb der Leiste (p02 links, p12 rechts) als Bildkante messen
import eckkante as E, numpy as np
E.ROH={'p02':(1,[(534,1863.0),(537,1861.8),(543,1859.1),(550,1857.2),(560,1855.0),(570,1849.8),(575,1848.1),(580,1844.5),(585,1840.4),(590,1835.0),(595,1829.0),(600,1823.5),(605,1817.5),(608,1814)]),'p12':(-1,[(884,1599),(890,1598),(900,1597.5),(910,1595),(920,1591.5),(927,1588),(935,1587),(940,1586),(946,1583),(951,1579.5),(954,1575)])}
if __name__=='__main__':
    R={}
    for ph in E.ROH:
        o=E.messen(ph); R[ph]=o; print(ph); [print('  v %.0f  Kante %.2f  abgelesen %.1f  roh %.1f  Kontrast %.0f'%(r[0],r[1],r[2],r[4],r[3])) for r in o[::2]]
    np.savez('eckunten.npz',**R)
