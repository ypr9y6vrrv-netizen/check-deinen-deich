# Korrekturfeld dD(t,y) der hinteren Stoßfängerecke aus den Umrissen in p02, p12, p03 (Tensor-Spline, geglättet)
import sys
from eckumriss import *
from scipy.interpolate import RectBivariateSpline, BSpline
import json
TK=np.array([4.78,4.90,5.0,5.08,5.16,5.24,5.34,5.48]); YK=np.array([.395,.415,.432,.447,.462,.478,.494,.512,.532,.555,.580,.602,.622,.645,.680,.730,.790,.850])
def hut(x,K):                                                # stückweise kubisch (Catmull-Rom) auf ungleichmäßigen Knoten -> Gewichte
    x=np.clip(np.asarray(x,float).ravel(),K[0],K[-1]); B=np.zeros((len(x),len(K)))
    from scipy.interpolate import PchipInterpolator, CubicSpline
    for i in range(len(K)): e=np.zeros(len(K)); e[i]=1; B[:,i]=CubicSpline(K,e,bc_type='natural')(x)
    return B
def feld(G,t,y): t,y=np.broadcast_arrays(np.asarray(t,float),np.asarray(y,float)); a,b=hut(t,TK),hut(y,YK); return np.einsum('ij,jk,ik->i',a,G,b).reshape(t.shape)
if __name__=='__main__':
    R.dEck=lambda t,y: 0*np.asarray(t,float); P=R._bp(T,Q)                # Ausgangsform ohne Korrektur
    z=np.load('eckkante.npz'); u=np.load('eckunten.npz'); G=np.zeros((len(TK),len(YK))); cf={'p02':.44,'p12':.523,'p03':.585}; off={'p02':-2.4,'p12':-.15,'p03':0.}; sg={'p02':1.2,'p12':.45,'p03':.35}
    n=len(TK)*len(YK)
    for it in range(4):
        Tf=T.ravel(); n_=PATH.pos(Tf,0*Tf+1,0*Tf)-PATH.pos(Tf,0*Tf,0*Tf); P2=P+n_*feld(G,Tf,P[:,1])[:,None]; A,b,rep=[],[],{}
        for ph,s in (('p02',1),('p12',-1),('p03',-1)):
            o=z[ph]; o=o[(ph!='p12')|(o[:,0]>=700)]; M=modell(ph,s,o[:,0],P2); d=M[:,0]+off[ph]-o[:,1]; rep[ph]=np.c_[o[:,0],d,M[:,1],M[:,3]]
            for (tt,_,yy),dd in zip(M[:,1:4],d): A.append(np.outer(hut(tt,TK)[0],hut(yy,YK)[0]).ravel()*cf[ph]*1e3/sg[ph]); b.append((feld(G,np.array([tt]),np.array([yy]))[0]*cf[ph]*1e3-dd)/sg[ph])
        def reg(i,w): r=np.zeros(n); [r.__setitem__(j,v*w) for j,v in i]; A.append(r); b.append(0.)
        N=len(YK)
        import lines as L_; sm=np.array([q[:2] for q in L_.SEAMR],float); ts=np.linspace(4.8,5.04,13); ys=np.interp(ts,sm[:,0],sm[:,1])
        for a_,b_ in zip(ts,ys): A.append(np.outer(hut(a_,TK)[0],hut(b_,YK)[0]).ravel()/.0003); b.append(0.)
        for i in range(len(TK)):
            for j in range(N):
                reg([(i*N+j,1)],1/(.0002 if i in (0,len(TK)-1) or j in (0,1,N-1) else .0004 if YK[j]>=.67 else .004))
                if 0<i<len(TK)-1: h0,h1=TK[i]-TK[i-1],TK[i+1]-TK[i]; f=2/(h0+h1); reg([((i-1)*N+j,f/h0),(i*N+j,-f/h0-f/h1),((i+1)*N+j,f/h1)],1/.35)
                if 0<j<N-1: h0,h1=YK[j]-YK[j-1],YK[j+1]-YK[j]; f=2/(h0+h1); reg([(i*N+j-1,f/h0),(i*N+j,-f/h0-f/h1),(i*N+j+1,f/h1)],1/12.)
        x=np.linalg.lstsq(np.array(A),np.array(b),rcond=None)[0]; G=x.reshape(len(TK),N)
        print(it,{k:'rms %.2f max %.2f px'%(np.sqrt((v[:,1]**2).mean()),abs(v[:,1]).max()) for k,v in rep.items()})
    for ph,v in rep.items(): print(ph,' '.join('%.3f:%+.1f'%(r[3],r[1]) for r in v[::4]))
    print('mm'); print('      '+' '.join('%5.3f'%y for y in YK)); [print('%.2f '%t,' '.join('%+5.1f'%(1e3*v) for v in r)) for t,r in zip(TK,G)]
    json.dump({'t':TK.tolist(),'y':YK.tolist(),'D':np.round(G,6).tolist()},open('gen/ecke.json','w'))
