import sys,os; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np
from tri import C,ray
from geo import FLD
TAIL=FLD['tail']
def hit(ph,P,h=0.):
    """Pixel auf die um h nach außen versetzte Heckfläche: (x, y)"""
    e,d=ray(C[ph],np.array(P,float)); h=np.broadcast_to(h,len(d)); k=(2.40-e[2])/d[:,2]
    for _ in range(25):
        X=e+d*k[:,None]; f=lambda x,y: TAIL(np.abs(x),y); z=f(X[:,0],X[:,1]); s=1e-3; gx=(f(X[:,0]+s,X[:,1])-z)/s; gy=(f(X[:,0],X[:,1]+s)-z)/s; w=np.sqrt(1+gx**2+gy**2); g=X[:,2]-z-h*w; dg=d[:,2]-gx*d[:,0]-gy*d[:,1]; k=k-g/dg
    return np.c_[X[:,0],X[:,1]]
if __name__=='__main__':
    pr=lambda n,P,h: print(n,' '.join(f'({a:.4f},{b:.4f})' for a,b in hit('p03',P,h)))
    q=lambda L:[(1500+a/8,282+b/8) for a,b in L]
    pr('Kappe außen unten h=.012',q([(165,210),(160,240),(170,270),(200,300),(240,318),(300,325),(380,318),(440,300)]),.012)
    pr('Kappe Grat h=.030',q([(235,115),(270,165),(310,200),(350,212),(420,205),(485,190),(500,182),(533,180)]),.030)
    pr('Kappe oben h=.024',q([(235,115),(300,113),(380,112),(425,122)]),.024)
    pr('Arm Grat',q([(485,190),(600,184),(700,178),(900,170),(1100,172),(1230,181),(1265,187)]),np.array([.030,.029,.028,.026,.023,.020,.018]))
    pr('Arm oben',q([(425,115),(600,108),(800,106),(1000,112),(1150,120),(1230,135),(1265,175)]),np.array([.026,.025,.024,.022,.020,.018,.016]))
    pr('Arm unten',q([(440,300),(470,285),(600,260),(800,238),(1000,228),(1180,224),(1240,210),(1265,190)]),np.array([.012,.012,.012,.013,.013,.013,.014,.016]))
    pr('Blatt oben h=.016',q([(1265,165),(1640,165)]),.016); pr('Blattkante',q([(1265,195),(1640,188)]),.016); pr('Gummi unten h=.001',q([(1200,245),(1600,238),(1670,240)]),.001); pr('Endkappe',q([(1640,152),(1700,155),(1715,185),(1710,205),(1650,190)]),.016)
    pr('Dichtung h=.002',q([(155,215),(100,300),(80,340),(105,410)]),.002)
