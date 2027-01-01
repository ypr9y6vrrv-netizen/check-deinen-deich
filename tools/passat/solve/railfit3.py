import railfit2 as R
from railfit2 import *
R.TR.clear(); R.TR.update({k:{p:v for p,v in d.items() if len(v)} for k,d in json.load(open('rails.json')).items()}); TR=R.TR
# ein gemeinsamer Grundriss xc(z), feste Querabstände der drei Linien
def cur3(s):
    x=CubicSpline(K,s[:n])(ZZ); a,b,c=s[n:n+3]; yT=CubicSpline(K,s[n+3:2*n+3])(ZZ); yG=CubicSpline(K,s[2*n+3:3*n+3])(ZZ); xT,xG,xB=x-a,x+b,x+c
    return {'T':(xT,yT),'G':(xG,yG),'B':(xB,ROOF(ZZ,xB))},s[3*n+3:].reshape(len(PH),2),x
SO={'p02':.35,'p03':.35,'p12':.8,'p23':4.}; OM={'p02':0,'p03':0,'p12':-2.,'p23':0}
def res3(s,out=False):
    c,off,xc=cur3(s); r=[]; rep={}
    for k in 'TGB':
        x,y=c[k]; P=np.c_[-x,y,ZZ]
        for ph,L in TR[k].items():
            uv=project(C[ph],P)[0]+off[PH.index(ph)]; L=np.array(L); L=L[(L[:,0]>SL[ph][0])&(L[:,0]<SL[ph][1])]; o=np.argsort(uv[:,0]); v=np.interp(L[:,0],uv[o,0],uv[o,1]); g=np.interp(L[:,0],uv[o,0],np.gradient(uv[o,1],uv[o,0])); e=(v-L[:,1])/np.sqrt(1+g*g); r.append(e/.5/np.sqrt(max(len(e),1)/12)); rep[k,ph]=e
    r.append(np.diff(xc,2)[::4]/(np.diff(ZZ)[0]**2)*.25); r.append(np.diff(c['T'][1],3)[::4]*3e5); r.append(np.diff(c['G'][1],3)[::4]*3e5); r.append((s[n:n+3]-[.010,.012,.006])/.005); r.append(((off-np.array([[OM[p],0] for p in PH]))/np.array([[SO[p]] for p in PH])).ravel())
    return rep if out else np.concatenate(r)
if __name__=='__main__':
    s0=np.r_[x0,.01,.012,.006,yT,yG,np.zeros(8)]; S=least_squares(res3,s0,x_scale='jac',max_nfev=15); S=least_squares(res3,S.x,x_scale='jac',loss='soft_l1',max_nfev=10); s=S.x; c,off,xc=cur3(s); rep=res3(s,True); print(S.status,round(S.cost,1),'Abstände a b c',(s[n:n+3]*1e3).round(1))
    print('Versatz',dict(zip(PH,off.round(2).tolist()))); [print(k,'rms %.2f max %.2f'%(np.sqrt((e**2).mean()),abs(e).max())) for k,e in rep.items()]
    for z in (-.14,-.1,-.05,0,.1,.3,.5,.8,1.1,1.4,1.6,1.7,1.78): i=abs(ZZ-z).argmin(); print(f'{z:5.2f} xc {xc[i]*1e3:6.1f}',*(f'{k} {c[k][0][i]*1e3:6.1f} {c[k][1][i]*1e3:6.1f} |' for k in 'TGB'))
    json.dump(dict(z=ZZ[::6].tolist(),xc=xc[::6].tolist(),yT=c['T'][1][::6].tolist(),yG=c['G'][1][::6].tolist(),abc=s[n:n+3].tolist(),off=off.tolist()),open('gen/rail.json','w'))
