# Feinform der Seite aus der Schattierung zweier Fotos (weißer Lack, bedeckter Himmel): Korrektur K(t,y) der Haut, so dass beide Fotos die gleiche Form ergeben
import sys,os; sys.path.append(os.path.abspath('.')); sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, cv2, scipy.sparse as S_, scipy.sparse.linalg as SL, time
import side; from geo import *; import lines as L; from tri import C, project
side.korr=lambda t,y: np.zeros(np.broadcast(t,y).shape)      # Grundform ohne Korrektur
dt,dy=.006,.004; tg=np.arange(.798,5.080,dt); yg=np.arange(.330,1.062,dy); T,Y=np.meshgrid(tg,yg,indexing='ij'); n,m=T.shape; NN=n*m
D0=side.Dfen(T,Y); P0=PATH.pos(T,D0,Y); e=side.onorm(T.ravel(),Y.ravel()).reshape(n,m,3)
def sh(n): x,y,z=n.T; return np.c_[0*x+1,x,y,z,x*y,y*z,x*z,x*x-z*z,3*y*y-1]
def sh3(n): x,y,z=n.T; return np.c_[sh(n),x*y*z,y*(5*y*y-3),x*(5*y*y-1),z*(5*y*y-1),y*(x*x-z*z),x*(x*x-3*z*z),z*(3*x*x-z*z)]
def feat(N,d): c=np.clip(-(N*d).sum(1),0,1); return np.c_[sh(N),sh3(d+2*c[:,None]*N)*(.04+.96*(1-c)**5)[:,None]]
def nrm(K):
    P=P0+K[...,None]*e; A=np.gradient(P,dt,axis=0); B=np.gradient(P,dy,axis=1); N=np.cross(A,B); N/=np.linalg.norm(N,axis=-1)[...,None]; return np.where((N*e).sum(-1)[...,None]<0,-N,N)
PH={}
for ph in ('p02','p03'):
    z=np.load(f'sch_{ph}.npz'); mats=list(z['mats']); H,W=z['L'].shape; gut=np.isin(z['mi'],[mats.index(q) for q in mats if q=='paint' or 'weiss' in q or 'white' in q or 'hilti' in q or 'schrift' in q]); gut=cv2.erode(gut.astype(np.uint8),np.ones((5,5),np.uint8))>0
    from tri import ray; ey,_=ray(C[ph],[[W/2,H/2]]); ey=np.atleast_2d(ey)[0]; Lb=cv2.GaussianBlur(z['L'].astype(np.float32),(0,0),1.0); Pa=z['Pa']; gr_=gut
    def abtasten(K,Lb=Lb,Pa=Pa,gut=gr_,ph=ph,ey=ey,W=W,H=H):
        P=(P0+K[...,None]*e).reshape(-1,3); uv=project(C[ph],P)[0]; ix=np.clip(np.round(uv-.5).astype(int),0,[W-1,H-1]); inn=(uv[:,0]>3)&(uv[:,0]<W-4)&(uv[:,1]>3)&(uv[:,1]<H-4); d=P-ey; d/=np.linalg.norm(d,axis=1)[:,None]; c=-(nrm(K).reshape(-1,3)*d).sum(1)
        vis=inn&gut[ix[:,1],ix[:,0]]&(np.linalg.norm(Pa[ix[:,1],ix[:,0]]-P,axis=1)<.050)&(c>.10); q_=(uv.astype(np.float32)-.5).reshape(n,m,2); return vis,cv2.remap(Lb,q_[...,0],q_[...,1],cv2.INTER_LINEAR).ravel().astype(float),d
    # Blech ausserhalb der Seite stützt das Licht
    Pq,Nq,wq=z['P'],z['N'],z['w']; rest=~((Pq[:,0]<-.70)&(Pq[:,2]>-1.75)&(Pq[:,2]<2.03)&(Pq[:,1]<1.06)); k=np.random.default_rng(1).choice(np.where(rest&(wq>.2))[0],60000); okm=z['ok']
    PH[ph]=dict(ab=(lambda K,f=abtasten,ph=ph: (lambda v,Lo,d: (v&~maske[ph],Lo,d))(*f(K))),Xr=feat(Nq[k],z['d'][k]),Lr=z['L'][okm][k],wr=wq[k])
maske={}
for ph,Z_ in (('p02',[(1.99,2.30,.855,1.01)]),('p03',[(2.00,2.62,.835,1.01),(1.70,1.96,.70,.80)])):
    g=np.zeros((n,m),bool)
    for a_,b_,c_,d_ in Z_+[(2.745,3.045,.825,.925),(3.745,4.045,.868,.968)]: g|=(T>a_)&(T<b_)&(Y>c_)&(Y<d_)
    maske[ph]=g.ravel()
# Differenzenoperatoren
ex=lambda k: S_.diags([np.ones(k)],[0]); d1=lambda k,h: (lambda A: (A.__setitem__((0,slice(0,2)),[-1/h,1/h]),A.__setitem__((k-1,slice(k-2,k)),[-1/h,1/h]),A.tocsr())[2])(S_.diags([-np.ones(k-1)/(2*h),np.ones(k-1)/(2*h)],[-1,1]).tolil())
d2=lambda k,h: S_.diags([np.ones(k-2),-2*np.ones(k-2),np.ones(k-2)],[0,1,2],shape=(k-2,k))/(h*h)
Gt,Gy=S_.kron(d1(n,dt),ex(m)).tocsr(),S_.kron(ex(n),d1(m,dy)).tocsr(); Stt,Syy=S_.kron(d2(n,dt),ex(m)).tocsr(),S_.kron(ex(n),d2(m,dy)).tocsr(); Sty=S_.kron(d1(n,dt),d1(m,dy)).tocsr()
P2_=lambda Q: np.asarray([p[:2] for p in Q],float)
# Stützlinien: dort wurde die Tiefe aus mehreren Fotos trianguliert
anker=np.full(NN,1/.0035)
def stuetz(Q,sig=.0015,r=.006):
    Q=np.asarray(Q,float)[:,:2]; i=np.round((Q-[tg[0],yg[0]])/[dt,dy]).astype(int); g=(i[:,0]>=0)&(i[:,0]<n)&(i[:,1]>=0)&(i[:,1]<m); a=anker.reshape(n,m); a[i[g,0],i[g,1]]=1/sig
for q in (L.SEAMR,[q for q in L.HGAP if q[0]>1.80],L.APS): stuetz(sp(P2_(q),.003),.0012)
_oeff=[]
for q in ():      # die Radlaufkanten sind jetzt gemessen (BQ), keine Stütze mehr auf der Grundform
    Q=sp(P2_(q),.003); i=np.round((Q-[tg[0],yg[0]])/[dt,dy]).astype(int); g=(i>=0).all(1)&(i[:,0]<n)&(i[:,1]<m); j=i[g,0]*m+i[g,1]; anker[j]=1/.002; _oeff+=j.tolist()
# Knickkanten: Stärke (Neigungssprung) als eigene Unbekannte entlang der Linie
def rampe(s,w): return np.where(s<=-w,0,np.where(s>=w,s,(s+w)**2/(4*w)))
def knick(line,sdfs,w,step,reich):
    f,(a0,a1,b0,b1)=sdfs; P=sp(P2_(line),.004); lb=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; kn=np.linspace(0,lb[-1],int(round(lb[-1]/step))+1); t_,y_=T.ravel(),Y.ravel(); g=(t_>a0)&(t_<a1)&(y_>b0)&(y_<b1); i=np.where(g)[0]; s_=f.ev(t_[i],y_[i]); i=i[s_>-w]; s_=s_[s_>-w]; i,s_=i[s_<reich],s_[s_<reich]
    from scipy.spatial import cKDTree
    l=lb[cKDTree(P).query(np.c_[t_[i],y_[i]])[1]]; u=l/(kn[1]-kn[0]); k=np.clip(u.astype(int),0,len(kn)-2); v=u-k; r=rampe(s_,w)
    return S_.csr_matrix((np.r_[r*(1-v),r*v],(np.r_[i,i],np.r_[k,k+1])),shape=(NN,len(kn))),kn
def knickt(yl,w,step,t0,t1,reich):
    t_,y_=T.ravel(),Y.ravel(); s_=yl(t_)-y_; kn=np.linspace(t0,t1,int(round((t1-t0)/step))+1); i=np.where((s_>-w)&(s_<reich)&(t_>=t0)&(t_<=t1))[0]; u=(t_[i]-t0)/(kn[1]-kn[0]); k=np.clip(u.astype(int),0,len(kn)-2); v=u-k; r=rampe(s_[i],w)*np.clip((reich-s_[i])/(.5*reich),0,1)*(lambda q: q*q*(3-2*q))(np.clip((t_[i]-t0)/.07,0,1))*(lambda q: q*q*(3-2*q))(np.clip((t1-t_[i])/.07,0,1))
    return S_.csr_matrix((np.r_[r*(1-v),r*v],(np.r_[i,i],np.r_[k,k+1])),shape=(NN,len(kn))),kn
rk=np.load('radkante.npz'); RK={}
for nm,mit,t0,t1 in (('vorn',(1.4905,.325),14,179),('hinten',(4.2765,.325),8,168)):
    q=rk[nm]; g=(np.degrees(q[:,0])>=t0)&(np.degrees(q[:,0])<=t1)&(q[:,1]>.3); print(nm,'Kante gültig von %.0f bis %.0f Grad'%tuple(np.degrees(q[g,0][[0,-1]]))); RK[nm]=np.c_[mit[0]+q[g,1]*np.cos(q[g,0]),mit[1]+q[g,1]*np.sin(q[g,0]),q[g,2]]
_bf=np.load('bogenfit.npz'); _ec=np.array([[1.0995,.3320,.0125],[1.0995,.3340,.0127]])      # Ecke der Schürze am Radlauf: D 10,5 mm bei y .289 (lippe3d.py)
for nm,q in (('vorn',_bf['vorn']),('hinten',_bf['hinten'][::-1])): RK[nm]=np.c_[q[:,:2],q[:,2]+.0007-side.Dfen(q[:,0],q[:,1])]      # neu gemessene Kanten (bogenfit.py)
from scipy.spatial import cKDTree
nah=np.minimum(*[cKDTree(q[:,:2]).query(np.c_[T.ravel(),Y.ravel()])[0] for q in RK.values()]); breit=np.interp(nah,[.05,.25],[1/.020,1/.0035]); anker=np.where(anker>400,np.where((nah<.07)&~np.isin(np.arange(NN),_oeff),breit,anker),breit); ziel=np.zeros(NN); rand=((T<.890)&(Y<.70))|(T<.816)|((Y>1.030)&(T>4.58)); anker=np.where(rand.ravel(),1/.0010,anker)
anker=np.where((T>4.935).ravel(),np.maximum(anker,np.interp(T.ravel(),[4.935,5.00,5.05],[1/.0035,1/.0030,1/.0006])),anker)      # Leuchte und Heckecke sind aus mehreren Fotos vermessen: dorthin läuft die Korrektur glatt aus
for q in RK.values():
    Q=np.c_[np.interp(np.linspace(0,1,900),np.linspace(0,1,len(q)),q[:,0]),np.interp(np.linspace(0,1,900),np.linspace(0,1,len(q)),q[:,1]),np.interp(np.linspace(0,1,900),np.linspace(0,1,len(q)),q[:,2])]; i=np.round((Q[:,:2]-[tg[0],yg[0]])/[dt,dy]).astype(int); g=(i>=0).all(1)&(i[:,0]<n)&(i[:,1]<m); j=i[g,0]*m+i[g,1]; anker[j]=1/.0010; ziel[j]=Q[g,2]
lk=np.load('lampkante3d.npz')['neu']; lk=lk[(lk[:,0]>.882)|(lk[:,1]<.72)][:-2]; lq=np.r_[0,np.cumsum(np.linalg.norm(np.diff(lk[:,:2],axis=0),axis=1))]; ls=np.linspace(0,lq[-1],500); LK=np.stack([np.interp(ls,lq,lk[:,i]) for i in range(4)],1); i=np.round((LK[:,:2]-[tg[0],yg[0]])/[dt,dy]).astype(int); g=(i>=0).all(1)&(i[:,0]<n)&(i[:,1]<m); kd_=cKDTree(LK[:,:2]); ld,_=kd_.query(np.c_[T.ravel(),Y.ravel()]); _hy=np.interp(T.ravel(),[q[0] for q in L.HGAP],[q[1] for q in L.HGAP]); _ly=np.interp(T.ravel(),lk[:20,0],lk[:20,1]); strf=(T.ravel()<1.125)&(Y.ravel()<_hy+.002)&(Y.ravel()>_ly+.004); weich=np.where(strf,1.,np.interp(ld,[.004,.016],[.10,.5])*np.interp(ld,[.03,.08],[1.,2.])); anker=np.where((ld<.05)&(T.ravel()<1.16)&(anker<400),np.minimum(anker,1/.02),anker)
anker=np.where(((T>.890)&(T<1.16)&(Y<.64)).ravel()&(anker<400),np.minimum(anker,1/.015),anker)      # Seite des Stoßfängers: Umriss aus p03 führt
# LINSE: die Scheibe setzt den Kotflügel oben glatt fort; innen gibt es keine Schattierung, dort führen Ränder, Umriss (p03) und Glätte
import shapely; _lp=shapely.Polygon([p[:2] for p in L.LAMP_O]).buffer(0); _in=shapely.contains_xy(_lp,T.ravel(),Y.ravel()); _dr=shapely.distance(shapely.points(T.ravel(),Y.ravel()),_lp.exterior); _ob=(ld<.030)&(Y.ravel()>np.interp(T.ravel(),[.85,1.0,1.13],[.735,.740,.744]))&(T.ravel()<1.122)
weich=np.where(_ob,1.,weich); anker=np.where(_in&(_dr>.008)&(T.ravel()>.822),np.interp(T.ravel(),[.822,.86],[1/.004,1/.06]),anker)
F3=np.load('fugen3d.npz'); FE=np.load('fugenend.npz'); zw=lambda q,a,b: q[(q[:,1]>a)&(q[:,1]<b)][:,:3]; FQ3=np.concatenate([zw(F3['A'],.40,.905),zw(F3['B'],.395,.922),zw(F3['C'],.43,.70),FE['E']])
HF=np.load('haubfuge.npz'); _hm=(HF['t']>.853)&(HF['t']<1.80); HQ=np.c_[HF['t'],HF['K'][:,1],HF['D']-side.Dfen(HF['t'],HF['K'][:,1])][_hm][::3]; HW=1/np.interp(HQ[:,0],[1.60,1.80],[.0006,.0015])      # Haubenfuge räumlich gemessen (haubfuge.py)
ts=np.arange(1.9,4.9,.006); WQ=np.concatenate([np.c_[ts,side.BLf(ts)-.006,np.interp(ts,[1.95,3.06,4.1],[3.5,-2.5,-1.])*1e-3],FE['W'],np.c_[ts,side.TOR(ts),np.interp(ts,[1.95,3.06,4.0,4.3],[3.1,-1.9,0,0])*1e-3]])
def eben(Q,w):
    """bilineare Auswertung auf dem Gitter"""
    u=(Q-[tg[0],yg[0]])/[dt,dy]; a=np.floor(u).astype(int); f=u-a; k=np.arange(len(Q)); return S_.csr_matrix((np.r_[(1-f[:,0])*(1-f[:,1]),(1-f[:,0])*f[:,1],f[:,0]*(1-f[:,1]),f[:,0]*f[:,1]]*np.tile(w,4),(np.tile(k,4),np.r_[a[:,0]*m+a[:,1],a[:,0]*m+a[:,1]+1,(a[:,0]+1)*m+a[:,1],(a[:,0]+1)*m+a[:,1]+1])),shape=(len(Q),NN))
BQ=np.concatenate([_bf['vorn'][:,:3],_bf['hinten'][:,:3],_ec]); BQ=BQ[BQ[:,1]>yg[0]+.001]; BQ[:,2]+=.0007-side.Dfen(BQ[:,0],BQ[:,1])      # Radlaufkanten räumlich gemessen (bogenfit.py)
Lz=np.interp(ls,lq,lk[:,2])-side.Dfen(LK[:,0],LK[:,1]); LR=S_.vstack([eben(LK[:,:2],np.full(len(LK),1/.0006)),eben(FQ3[:,:2],np.full(len(FQ3),1/.0007)),eben(WQ[:,:2],np.full(len(WQ),1/.0025)),eben(BQ[:,:2],np.full(len(BQ),1/.0003)),S_.diags(HW)@eben(HQ[:,:2],np.ones(len(HQ)))]).tocsr(); Lb_=np.r_[Lz/.0006,FQ3[:,2]/.0007,WQ[:,2]/.0025,BQ[:,2]/.0003,HQ[:,2]*HW]
import top
_t=np.arange(.858,1.22,.004); _y=np.interp(_t,[q[0] for q in L.HGAP],[q[1] for q in L.HGAP]); _p=PATH.pos(_t,side.Dfen(_t,_y),_y); _x,_z=-_p[:,0]-.010,_p[:,2]; _h=2e-3; Hx=(top.HOOD(_z,_x+_h)-top.HOOD(_z,_x-_h))/(2*_h); Hz=(top.HOOD(_z+_h,_x)-top.HOOD(_z-_h,_x))/(2*_h); _nb=np.c_[Hx,0*Hx+1,-Hz]; _e=side.onorm(_t,_y); SOL=-1/(_nb*_e).sum(1)        # dD/dy der Haubenfläche am Rand
FQ=[np.c_[_t,_y-v] for v in (.006,.012)]; FR=S_.vstack([ (eben(q+[0,.004],np.ones(len(q)))-eben(q-[0,.004],np.ones(len(q))))/.008/.06 for q in FQ]).tocsr(); Fb=np.concatenate([(SOL-(side.Dfen(q[:,0],q[:,1]+.004)-side.Dfen(q[:,0],q[:,1]-.004))/.008)/.06 for q in FQ]); _fw=float(os.environ.get('FUGE','0')); FR=FR*_fw; Fb=Fb*_fw; print('Haubenneigung am Rand dD/dy',SOL[::12].round(2),' Kotflügel bisher',((side.Dfen(_t,_y-.008)-side.Dfen(_t,_y-.016))/.008)[::12].round(2))
# Kotflügelumriss in p23 (beide Seiten): äußerster Hautpunkt je Bildzeile soll auf der Bildkante liegen
UR=dict(np.load('p23umriss2.npz')); UR['l']=UR['l'][UR['l'][:,1]>675]
UNTER=Y<np.interp(T,[q[0] for q in L.HGAP if q[0]<1.87],[q[1] for q in L.HGAP if q[0]<1.87])-.003; S23=float(os.environ.get('S23','.0005')); S12=float(os.environ.get('S12','.0010')); B23=float(os.environ.get('B23','0'))
def umriss(kg):
    P=(P0+kg[...,None]*e)[:190]; Pv=(P0+(kg+1e-3)[...,None]*e)[:190]; J_,W_=[],[]
    for k,s in (('l',-1),('r',1)):
        f=np.array([s,1,1]); uv=project(C['p23'],P.reshape(-1,3)*f)[0]; uw=project(C['p23'],Pv.reshape(-1,3)*f)[0]; U=uv[:,0]*s; zl=np.round(uv[:,1]).astype(int); Q=UR[k]
        for v in (range(677,838,2) if k=='l' else range(673,771,2)):
            g=np.where(np.abs(uv[:,1]-v)<2.2)[0]; g=g[(Y[:190].ravel()[g]>.60)&UNTER[:190].ravel()[g]]
            if len(g)<3: continue
            # Zeilenversatz der Gitterpunkte über die örtliche Umrissneigung ausgleichen
            xs=np.interp(uv[g,1],Q[:,1],Q[:,0])*s; d_=U[g]-xs-B23; i=g[np.argmax(d_)]; J_.append(i); W_.append(-d_.max()*1e-3/max((uw[i,0]-uv[i,0])*s-np.interp(uw[i,1],Q[:,1],Q[:,0])*s+np.interp(uv[i,1],Q[:,1],Q[:,0])*s,.3))
    return np.array(J_),np.array(W_)
U3=np.load('umriss03.npy'); U3=U3[np.isfinite(U3[:,0])]; U3=np.r_[np.load('umriss03l.npy')[::2],U3]; U3=U3[np.unique(U3[:,1],return_index=True)[1]]; _nv=int(np.argmax(tg>1.12))
def umriss3(kg):
    """Umriss des vorderen Stoßfängers im Heckfoto p03: äußerster Hautpunkt je Zeile auf die Bildkante"""
    P=(P0+kg[...,None]*e)[:_nv].reshape(-1,3); Pv=(P0+(kg+1e-3)[...,None]*e)[:_nv].reshape(-1,3); uv=project(C['p03'],P)[0]; uw=project(C['p03'],Pv)[0]; J_,W_,G_=[],[],[]
    for x,z_ in U3:
        g=np.where(np.abs(uv[:,1]-z_)<2.)[0]
        if len(g)<3: continue
        xs=np.interp(uv[g,1],U3[:,1],U3[:,0]); d_=xs-uv[g,0]; i=g[np.argmax(d_)]; J_.append(i); G_.append(1/.00025 if z_<469 else 1/.0006); W_.append(d_.max()*1e-3/min(uw[i,0]-uv[i,0]-np.interp(uw[i,1],U3[:,1],U3[:,0])+np.interp(uv[i,1],U3[:,1],U3[:,0]),-.12))
    return np.array(J_),np.array(W_),np.array(G_)
U12=np.load('umriss12.npy'); U12=U12[np.isfinite(U12[:,0])&(U12[:,1]>=628)&(U12[:,1]<=790)]; _sl=slice(int(np.argmax(tg>.95)),int(np.argmax(tg>2.0)))
def umriss12(kg):
    """Umriss des vorderen linken Kotflügels im Heckfoto p12: je Zeile liegt der äußerste Hautpunkt auf der Bildkante"""
    P=(P0+kg[...,None]*e)[_sl]; Pv=P+1e-3*e[_sl]; sh=P.shape[:2]; un=UNTER[_sl]; uv=project(C['p12'],P.reshape(-1,3))[0].reshape(*sh,2); uw=project(C['p12'],Pv.reshape(-1,3))[0].reshape(*sh,2); J_,W_=[],[]; sch=np.interp(U12[:,1],U12[:,1],np.gradient(U12[:,0],U12[:,1]))
    for (x,v),st in zip(U12,sch):
        q=uv[:,:-1,1]-v; r=uv[:,1:,1]-v; w=np.argwhere((q*r<=0)&un[:,1:])
        if not len(w): continue
        f=(q/(q-r+1e-12))[w[:,0],w[:,1]]; u=uv[w[:,0],w[:,1],0]*(1-f)+uv[w[:,0],w[:,1]+1,0]*f; i=u.argmin(); a,b=w[i]; b+=int(round(f[i])); dq=uw[a,b]-uv[a,b]; em=dq[0]-st*dq[1]      # Bildweg quer zum Umriss je mm
        J_.append((a+_sl.start)*m+b); W_.append((x-u[i])*1e-3/min(em,-.12))
    return np.array(J_),np.array(W_)
SF={'vorn':side.sdf(RK['vorn'][::-1,:2],[(1.06,.25),(1.94,.25)],(.94,.25),(2.02,.86)),'hinten':side.sdf(RK['hinten'][::-1,:2],[(3.80,.25),(4.75,.25)],(3.70,.25),(4.84,.90))}
KN=[knick(RK['vorn'],SF['vorn'],.004,.09,.20),knick(RK['hinten'],SF['hinten'],.004,.09,.20),knickt(lambda t: side.TOR(np.minimum(t,4.93)),.0035,.20,1.71,5.03,.06)]; Bk=S_.hstack([q[0] for q in KN]).tocsr(); nk=Bk.shape[1]; kn_=[len(q[1]) for q in KN]; print('Knick-Unbekannte',nk)
from scipy.linalg import solveh_banded
def band_(AA,b):
    co=AA.tocoo(); g=co.col>=co.row; k=co.col[g]-co.row[g]; u=int(k.max()); B=np.zeros((u+1,AA.shape[0])); B[u-k,co.col[g]]=co.data[g]; return solveh_banded(B,b,overwrite_ab=True,check_finite=False)
LAM_=float(os.environ.get('GLATT','1')); K=(lambda k: np.pad(k,((0,max(0,n-len(k))),(0,0)))[:n])(np.load(os.environ['START'])['K']) if os.environ.get('START') else np.zeros((n,m)); J=np.zeros(nk)
if os.environ.get('START'):      # Knickstärken des Startwerts auf die neue Teilung übertragen
    _z=np.load(os.environ['START']); _a=np.r_[0,np.cumsum(_z['kz'])]; _b=np.r_[0,np.cumsum(kn_)]
    for i in range(3): _u=np.linspace(0,1,_a[i+1]-_a[i]); J[_b[i]:_b[i+1]]=np.interp(np.linspace(0,1,kn_[i]),_u,_z['J'][_a[i]:_a[i+1]])
sigL=float(os.environ.get('SIG','.02')); licht={}
u5=side.TOR(T)-Y; locker=np.where((u5>-.006)&(u5<.040)&(T>1.78),.30,1.).ravel()*np.where((Y-side.LEI(T)<.13)&(T>1.95)&(T<3.85),.45,1.).ravel()        # unter der Schulterkante und im Türschwung darf die Haut enger gebogen sein
gz=np.interp(nah,[.16,.26],[1.,0.]).reshape(n,m); DB=(D0*gz); nl=(np.interp(nah,[.06,.20],[.35,1.])*weich).reshape(n,m)
ges=lambda K,J: K+(Bk@J).reshape(n,m)
if __name__=='__main__':
  for it in range(int(os.environ.get('N','5'))):
    t0=time.time(); rows=[];rhs=[]; kg=ges(K,J); N=nrm(kg).reshape(-1,3)
    for ph,q in PH.items():
        q['vis'],q['Lo'],q['d']=q['ab'](kg); v=q['vis']; X=feat(N[v],q['d'][v]); XX=np.r_[X,q['Xr']]; LL=np.r_[q['Lo'][v],q['Lr']]; w=np.r_[np.full(v.sum(),60000/v.sum()*1.5),q['wr']]; w0=w.copy(); lam=1e-6*np.trace(XX.T@XX)*np.eye(XX.shape[1])
        for k in range(8): a=np.linalg.solve((XX*w[:,None]).T@XX+lam,(XX*w[:,None]).T@LL); r=LL-XX@a; s=1.48*np.median(abs(r)); w=w0/np.maximum(1,(abs(r)/(1.5*s))**2)
        licht[ph]=a; r=q['Lo'][v]-X@a; h=1e-3; en=e.reshape(-1,3)[v]; Tt=np.cross(np.array([0,1.,0]),en); Tt/=np.linalg.norm(Tt,axis=1)[:,None]; A_=np.gradient(P0,dt,axis=0).reshape(-1,3)[v]; Tt*=np.sign((Tt*A_).sum(1))[:,None]; Ny=np.array([0,1.,0]); c=(N[v]*en).sum(1)[:,None]
        def nn(gt,gy): z=N[v]-gt*c*Tt-gy*c*Ny; return z/np.linalg.norm(z,axis=1)[:,None]
        Jt=(feat(nn(h,0),q['d'][v])@a-X@a)/h; Jy=(feat(nn(0,h),q['d'][v])@a-X@a)/h; w=1/sigL/(1+(r/(3*sigL))**2)**(.5 if it<2 else .8); ii=np.where(v)[0]; E=S_.csr_matrix((np.ones(len(ii)),(np.arange(len(ii)),ii)),shape=(len(ii),NN)); Jm=(S_.diags(w*Jt)@E@Gt+S_.diags(w*Jy)@E@Gy).tocsr(); rows.append(S_.hstack([Jm,Jm@Bk])); rhs.append(w*r+Jm@kg.ravel()); print('  ',ph,'Rest',round(float(np.sqrt(np.mean(r**2))),4),'Median',round(float(np.median(abs(r))),4))
    kk=K.ravel(); by,bt,bq=(Syy@D0.ravel())*gz[:,1:-1].ravel(),(Stt@D0.ravel())*gz[1:-1].ravel(),(Sty@D0.ravel())*gz.ravel(); cy=Syy@kk+by; ct=Stt@kk+bt; wy=1/(3.0*np.sqrt(1+(cy/3.0)**2))**.5*(locker.reshape(n,m)*nl)[:,1:-1].ravel(); wt=1/(.6*np.sqrt(1+(ct/.6)**2))**.5*nl[1:-1].ravel(); Z=lambda r_: S_.csr_matrix((r_,nk))
    for R_,b_ in ((LAM_*S_.diags(wy*.9)@Syy,-LAM_*wy*.9*by),(LAM_*S_.diags(wt*1.6)@Stt,-LAM_*wt*1.6*bt),(LAM_*.7*S_.diags(nl.ravel())@Sty,-LAM_*.7*nl.ravel()*bq)): rows.append(S_.hstack([R_,Z(R_.shape[0])])); rhs.append(b_)
    rows.append(S_.hstack([S_.diags(anker),S_.diags(anker)@Bk])); rhs.append(anker*ziel)
    rows.append(S_.hstack([LR,LR@Bk])); rhs.append(Lb_); rows.append(S_.hstack([FR,FR@Bk])); rhs.append(Fb)
    ju,wu=umriss(kg); E=S_.csr_matrix((np.full(len(ju),1/S23),(np.arange(len(ju)),ju)),shape=(len(ju),NN)); rows.append(S_.hstack([E,E@Bk])); rhs.append((kg.ravel()[ju]+np.clip(wu,-.015,.015))/S23); print('   Umriss p23: Mittel %.1f mm, 90%% %.1f mm'%(np.mean(wu)*1e3,np.percentile(abs(wu),90)*1e3))
    ju,wu=umriss12(kg); E=S_.csr_matrix((np.full(len(ju),1/S12),(np.arange(len(ju)),ju)),shape=(len(ju),NN)); rows.append(S_.hstack([E,E@Bk])); rhs.append((kg.ravel()[ju]+np.clip(wu,-.015,.015))/S12); print('   Umriss p12: Mittel %.1f mm, 90%% %.1f mm'%(np.mean(wu)*1e3,np.percentile(abs(wu),90)*1e3))
    ju,wu,gw=umriss3(kg); E=S_.csr_matrix((gw,(np.arange(len(ju)),ju)),shape=(len(ju),NN)); rows.append(S_.hstack([E,E@Bk])); rhs.append((kg.ravel()[ju]+np.clip(wu,-.03,.03))*gw); print('   Umriss p03: Mittel %.1f mm, 90%% %.1f mm'%(np.mean(wu)*1e3,np.percentile(abs(wu),90)*1e3))
    dj=S_.block_diag([S_.diags([-np.ones(k-1),np.ones(k-1)],[0,1],shape=(k-1,k))*f_ for k,f_ in zip(kn_,(60.,60.,300.))]); rows.append(S_.hstack([S_.csr_matrix((dj.shape[0],NN)),dj])); rhs.append(np.zeros(dj.shape[0])); rows.append(S_.hstack([S_.csr_matrix((nk,NN)),S_.eye(nk)*4.])); rhs.append(np.zeros(nk))
    A=S_.vstack(rows).tocsr(); b=np.concatenate(rhs); A1,A2=A[:,:NN],A[:,NN:]; Ab=(A1.T@A1); B12=(A1.T@A2).toarray(); B22=(A2.T@A2).toarray(); b1,b2=A1.T@b,A2.T@b
    X_=band_(Ab,np.c_[b1,B12]); Jn=np.linalg.solve(B22-B12.T@X_[:,1:],b2-B12.T@X_[:,0]); Kn=(X_[:,0]-X_[:,1:]@Jn).reshape(n,m); g2=ges(Kn,Jn); print(it,'Schritt',round(float(abs(g2-kg).max()*1e3),2),'mm, K von',round(g2.min()*1e3,2),'bis',round(g2.max()*1e3,2),'mm; Knicke Grad',(np.degrees(np.arctan(Jn))).round(1).tolist(),round(time.time()-t0,1),'s',flush=True); K,J=Kn,Jn
    np.savez(os.environ.get('AUS','formlicht.npz'),tg=tg,yg=yg,K=K,J=J,kn=np.concatenate([q[1] for q in KN]),kz=np.array(kn_),RV=RK['vorn'],RH=RK['hinten'],**{'a_'+k:v for k,v in licht.items()})
