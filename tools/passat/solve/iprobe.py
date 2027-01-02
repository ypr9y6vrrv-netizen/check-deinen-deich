import sys,os; sys.path.insert(0,os.path.abspath('gen')); os.chdir('gen')
from innen import *
import top as T
g=lambda v: np.round(np.asarray(v,float),4).tolist()
for t in (2.06,2.3,2.6,2.9,3.2,3.9,4.3,4.7,4.85): print('t',t,'rahmen v0..1',[g(T.frameS(np.array([t]),np.array([v]))[0]) for v in (0,.5,1)])
for z in (-.36,0,.5,1,1.5,1.9,1.98): print('dach z',z,'x0,.3,.5,.58',[round(float(T.ROOF(z,x)),4) for x in (0,.3,.5,.58)])
for x in (0,.3,.5,.65): print('scheibe x',x,[g(T.windS(np.array([x]),np.array([z]))[0]) for z in (-.95,-.7,-.4)])
for t,y in ((3.1,1.0),(3.1,1.2),(3.1,1.35),(2.2,1.0),(4.0,1.1),(4.6,1.1),(2.1,.97),(4.1,1.04)): print('glas',t,y,g(glassS(np.array([t]),np.array([y]))[0]), 'innen45', g(glassS(np.array([t]),np.array([y]),-.045)[0]))
for y in (.99,1.1,1.2,1.3,1.36): print('heckscheibe y',y,[g(T.tailS(np.array([x]),np.array([y]))[0]) for x in (0,.3,.5)])
print('ZL',[round(float(vorn.ZL(x)),4) for x in (0,.3,.6,.72)])
print(Q1,C1,A1,A2)
