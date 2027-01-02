# Endgültige Lage der Ladekante E und der Klappenkante T -> gen/lade.json
import sys; sys.path.insert(0,'gen'); import json; from ladefit import *
S=z['PS']; S=S[np.argsort(S[:,0])]; Sx=lambda x: np.c_[x,np.interp(x,S[:,0],S[:,1]),np.interp(x,S[:,0],S[:,2])]
HY=([.626,.630,.634,.640,.645,.650,.655,.660,.665,.670,.676,.684,.692],[28.5,27.,25.,21.,17.3,14.3,11.,7.8,6.3,5.2,4.,2.,0.]); L_=np.load('ladeecke.npz'); T_,n_=L_['T'],L_['n1']; kk=np.where(T_[:,1]>.601)[0]; hy=HY; ec=[]      # h: Überstand nach hinten (ladeeck3.py)
for y0 in np.r_[.722:.6335:-.006]: i=kk[abs(T_[kk,1]-y0).argmin()]; ec.append(T_[i]+n_[i]*.0042+np.array([0,0,np.interp(T_[i,1],*hy)*1e-3]))
ec=np.r_[ec,[(-.5085,.6155,2.4200),(-.4980,.6078,2.4340),(-.4847,.6010,2.4480),(-.4690,.5968,2.4575),(-.4516,.5948,2.4625)]]
x=np.linspace(-.43,0,30); m=Sx(x)+[0,.012,-.008]; E0,_=rs(np.r_[ec,m],260); from scipy.ndimage import gaussian_filter1d as G; E0=np.stack([G(E0[:,i],3,mode='nearest') for i in range(3)],1); E0[-1,0]=0
te=nz(np.gradient(E0,axis=0)); up=np.array([0,1.,0]); f1=nz(np.cross(te,[0,0,1.])); f1*=np.sign(f1[:,1])[:,None]; f2=nz(np.cross(te,f1)); f2*=np.sign(f2[:,2])[:,None]; KE=Kurve(E0,f1,f2,26)
# Kamera-Versatz je Foto entlang der Schulterkante (Mittelwert in Abschnitten, quer zur Linie), sonst Null
V={}
for ph,se,c0 in PH: d,_,_=abst(z[ph+'_S'],pj(ph,S,se),np.array(c0)); u=z[ph+'_S'][:,0]; o=np.argsort(u); V[ph]=(u[o],G(d[o],8))
VB=dict(p03=np.array((-.4,-.1)),p11=np.array((-.6,.3)),p20=np.array((1.1,-1.0))); WE={}; M={}
for ph,se,c0 in PH:
    X=z[ph+'_E']; X=X[X[:,0]>dict(p03=0,p11=380,p20=310)[ph]]; u0,u1=pj(ph,np.array([(-.42,.593,2.466),(-.465,.597,2.458)]),se)[:,0]; w=np.clip((X[:,0]-u0)/(u1-u0),0,1); M[ph]=(X-w[:,None]*VB[ph],np.interp(X[:,0],*V[ph])*(0 if ph=='p20' else 1)*(1-w)); WE[ph]=w
def rest(x):
    P=KE(x*1e-3); G_=np.r_[P,(P*[-1,1,1])[::-1][1:]]; return {ph:abst(M[ph][0],pj(ph,G_,se),np.array(c0))[0]-M[ph][1] for ph,se,c0 in PH},P
def F(x):
    r,_=rest(x[:52]); q=[]
    for ph,d in r.items(): d=(d-x[52+'p03 p11 p20'.split().index(ph)]*(1-WE[ph]))/dict(p03=.5,p11=.5,p20=.6)[ph]; q.append(d/np.sqrt(1+(d/3)**2)*np.sqrt(60/len(d)))
    a,b=x[:26],x[26:52]; we=1+2*ss(.632,.645,np.interp(KE.k,KE.u,KE.P[:,1])); q+=[a*.35*we,b*.25*we,np.diff(a,2)*1.5,np.diff(b,2)*np.r_[np.full(9,1.),np.full(15,6.)],[a[-1]-a[-2],b[-1]-b[-2]],x[52:]/[.15,.5,.5]]; return np.concatenate(q)
s=least_squares(F,np.zeros(55),max_nfev=25); r,P=rest(s.x[:52]); np.set_printoptions(linewidth=200,suppress=True,precision=1)
print('Versatz',s.x[52:].round(2)); 
for (ph,d),v in zip(r.items(),s.x[52:]): d=d-v*(1-WE[ph]); print(ph,'rms %.2f'%np.sqrt((d**2).mean()),'Ecke->Mitte',d[np.argsort(-M[ph][0][:,0] if ph!='p03' else M[ph][0][:,0])][::max(1,len(d)//16)])
print('Korrektur hoch',s.x[:26],'\nKorrektur nach hinten',s.x[26:52])
L=np.load('ladeecke.npz'); T=L['T']; t,y,D=td(P); ok=np.r_[True,np.diff(t)>1e-5]; Q=Sx(P[:,0]); 
for i in range(0,260,13): print((P[i]*1e3).round(1),'t %.4f y %.4f D %.1f'%(t[i],y[i],D[i]*1e3),'über S %.1f vor S %.1f'%((P[i,1]-Q[i,1])*1e3,(Q[i,2]-P[i,2])*1e3))
T0=z['PT']; T0=T0 if T0[0,1]<T0[-1,1] else T0[::-1]; d=np.array([np.interp(0,[0],[0])]); k=np.argsort(T[:,1])
json.dump(dict(E=[[float(v) for v in p] for p in P],T=[[float(v) for v in p] for p in T]),open('gen/lade.json','w')); print('T: y-Mitte %.4f (vorher %.4f)'%(T[abs(T[:,0]).argmin(),1],T0[abs(T0[:,0]).argmin(),1]))
