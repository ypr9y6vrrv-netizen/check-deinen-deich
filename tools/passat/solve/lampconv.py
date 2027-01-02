# Leuchtendetails (auf der alten Heckfläche abgelesen) entlang der Sehstrahlen von p03 auf die neue Fläche übertragen
import sys,pickle,json,re,numpy as np
from skin import *
old=pickle.load(open('skin_v2.pkl','rb'))['tail']; new=pickle.load(open('skin.pkl','rb'))['tail']
v=lambda f,x,y: float(f.val(np.array([abs(x)]),np.array([y]))[0])
E=np.array([-5.32,1.45,9.02])
def conv(x,y):
    P=np.array([-x,y,v(old,x,y)]); r=P-E; k=1.
    for _ in range(30): Q=E+r*k; k-=(Q[2]-v(new,Q[0],Q[1]))/r[2]
    Q=E+r*k; return -Q[0],Q[1]
if __name__=='__main__':
    xs=np.array([.38,.42,.46,.50,.54,.58,.61]); ys=np.array([.86,.88,.90,.92,.94,.96,.98])
    print('TAIL neu-alt mm')
    for y in ys[::-1]: print(y,' '.join('%+.1f'%((v(new,x,y)-v(old,x,y))*1000) for x in xs))
    print('dx/dy mm')
    for y in ys[::-1]: print(y,' '.join('%+.1f/%+.1f'%tuple((np.array(conv(x,y))-[x,y])*1000) for x in xs))
