from symline import *
from tail import LAMP_I
from scipy.interpolate import UnivariateSpline
L=sp(LAMP_I,.003); L=L[(L[:,0]<.603)]
B,sb=solve(L,['p03','p20'],mode='edge+',name='Leuchtenrand',n=150,w=.006,drop=[('p20',-1)],so=.5)
json.dump(B.tolist(),open('sym_li.json','w')); print('max sigma',max(sb)*1000)

Q,N,_,u=resample(L,150); B=np.array(B); e=((B[:,:2]-Q)*N).sum(1); from scipy.ndimage import gaussian_filter1d as G; e=G(e,3)-.0015; P=Q+N*e[:,None]; json.dump(P.tolist(),open('sym_li.json','w')); print(np.round(np.c_[P,e*1000],4)[::6].tolist())
