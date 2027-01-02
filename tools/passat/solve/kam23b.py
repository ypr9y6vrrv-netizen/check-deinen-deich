# Kamera p23 verfeinern: Passpunkte innen + Haubenfuge beidseits (Raumkurve aus p02, p00, p23l, p23r) + Gleichheit der beiden Kotflügelumrisse (Wagen spiegelgleich)
import sys,os; sys.argv=['x']; exec(open('formlicht.py').read().split("if __name__=='__main__':")[0].replace("print(","(lambda *a,**k: None)("))
import builtins; P_=builtins.print
from obs import table; from tri import X as XP, eye
from scipy.optimize import least_squares
from scipy.interpolate import CubicSpline
import haubfuge
# neue Umrisse (umr23neu.py)
UR=dict(np.load('p23umriss2.npz')); UR['l']=UR['l'][UR['l'][:,1]>675]
z=np.load('formlicht.npz'); kg=ges(z['K'],z['J']); Ph=(P0+kg[...,None]*e)[:190]; un=UNTER[:190]; rows=np.arange(677,771,2)
def aussen(cam,s,Q):
    """je Bildzeile: äußerster Hautpunkt (px, nach außen positiv) minus Foto"""
    uv=project(cam,(Ph*[s,1,1]).reshape(-1,3))[0].reshape(190,m,2); U=uv[...,0]*s; V=uv[...,1]; R=np.full(len(rows),np.nan)
    a,b=V[:,:-1],V[:,1:]; ok=un[:,1:]
    for j,v in enumerate(rows):
        w=(a-v)*(b-v)<=0; w&=ok; i,k=np.where(w); f=(v-a[i,k])/(b[i,k]-a[i,k]+1e-12); u=U[i,k]+(U[i,k+1]-U[i,k])*f; R[j]=u.max()-np.interp(v,Q[:,1],Q[:,0])*s
    return R
T=[t for t in table() if t[0]=='p23' and t[1] not in('hlOut','gapHood')]; PI=np.array([XP[t[1]]*np.array([t[2],1,1]) for t in T]); UI=np.array([t[3:] for t in T],float)
S=haubfuge.messen(); h=np.load('haubfuge.npz'); Kh=h['K']; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Kh,axis=0),axis=1))]; kn=np.linspace(0,s[-1],15); u=s; Pk=np.c_[[np.interp(kn,s,Kh[:,i]) for i in range(3)]].T; Tg=np.gradient(Pk,axis=0); Tg/=np.linalg.norm(Tg,axis=1)[:,None]; a_=np.cross(Tg,[0,1.,0]); a_/=np.linalg.norm(a_,axis=1)[:,None]; b_=np.cross(a_,Tg); nk_=len(kn)
def kurve(q): return Kh+CubicSpline(kn,a_*q[:nk_,None]+b_*q[nk_:2*nk_,None])(u)*1e-3
def rest(cam,K,se,M,o):
    uv=project(cam,K*[1 if se<0 else -1,1,1])[0]+o; d,i=cKDTree(uv).query(M[:,:2]); i=np.clip(i,1,len(uv)-2); t=uv[i+1]-uv[i-1]; t/=np.linalg.norm(t,axis=1)[:,None]; w=M[:,:2]-uv[i]; return w[:,0]*-t[:,1]+w[:,1]*t[:,0]
c0=C['p23'].copy(); scal=np.array([.01,.01,.01,.02,.02,.02,20,10,10,.02])
SY=float(os.environ.get('SYM','1'))
def F(q,voll=False):
    cam=c0+q[:10]*scal; g=q[10:10+2*nk_]; o2,o0=q[-4:-2],q[-2:]; K=kurve(g); R=[((project(cam,PI)[0]-UI)/1.2).ravel()]
    gl=[rest(C['p02'],K,-1,S['p02',-1],o2),rest(cam,K,-1,S['p23',-1],0),rest(cam,K,1,S['p23',1],0),rest(C['p00'],K,1,S['p00',1],o0)]
    for r in gl: R.append(np.arctan(r/1.5)*1.5/.4*5/np.sqrt(len(r)))
    l,r=aussen(cam,1,UR['r']),aussen(cam,-1,UR['l']); R.append(np.arctan((l-r)/4)*4/.8*.45*SY); R+= [o2/.5,o0/1.5,np.r_[np.diff(g[:nk_],2),np.diff(g[nk_:],2)]*.2,g*.01,[(cam[9]+.01)/.03,(cam[7]-960)/250,(cam[8]-823)/250]]
    return np.concatenate([np.atleast_1d(x) for x in R]) if not voll else (cam,gl,l,r,K,o2,o0)
q0=np.zeros(10+2*nk_+4); r=least_squares(F,q0,diff_step=1e-4,loss='soft_l1',f_scale=2.); 
for nm,q in (('vorher',q0),('nachher',r.x)):
    cam,gl,l,rr,K,o2,o0=F(q,True); e_=project(cam,PI)[0]-UI; P_(nm,'f %.0f c %.0f %.0f k1 %.3f'%tuple(cam[6:10]),'Auge',eye(cam).round(4),'Passpunkte rms %.2f'%np.sqrt((e_**2).sum(1).mean()),'Fuge',[round(float(np.sqrt(np.mean(x**2))),2) for x in gl],'o',o2.round(2),o0.round(2)); P_('  Umriss Wagen links ',np.round(l[::3],1).tolist()); P_('  Umriss Wagen rechts',np.round(rr[::3],1).tolist()); P_('  Passpunkte',e_.round(1).tolist())
np.save('/dev/shm/kam23b.npy',cam); t_,D_=PATH.td(K[:,0],K[:,2]); P_('Fuge neu-bisher quer/hoch mm',[(round(float(t_[i]),2),round(float((K[i,0]-Kh[i,0])*1e3),1),round(float((K[i,1]-Kh[i,1])*1e3),1)) for i in range(0,len(K),75)]); np.savez('/dev/shm/haubfuge_b.npz',K=K,t=t_,D=D_)
