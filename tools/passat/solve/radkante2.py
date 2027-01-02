# Kante in den Streifen verfolgen und aus beiden Fotos triangulieren → radkante.npz (t, y, d = Tiefe der Kante vor der bisherigen Haut)
from radkante import *; from scipy.optimize import least_squares; from scipy.ndimage import gaussian_filter1d
def spur(I,ok,weg,i0,fein=5):
    """heller → dunkler Übergang im Streifen von ±4 mm um die abgelesenen Wegpunkte"""
    n,m=I.shape; A=cv2.GaussianBlur(I,(0,0),1.2); w=6; c=np.cumsum(np.pad(A,((0,0),(1,0))),1); G=np.full((n,m),-20.); G[:,w:m-w]=(c[:,w:m-w]-c[:,:m-2*w])/w-(c[:,2*w:-1]-c[:,w:m-w])/w; G=np.clip(G,-5,60); G=cv2.medianBlur(G.astype(np.float32),5).astype(float); G=np.where(cv2.erode(ok.astype(np.uint8),np.ones((1,7)))>0,G,-5)
    mw=np.interp(np.arange(n)+i0,weg[:,0],weg[:,1]); G=np.where(abs(S[None]-mw[:,None])<.004,G-abs(S[None]-mw[:,None])*400,-60); B=np.full((n,m),-1e9); Z=np.zeros((n,m),int); B[0]=G[0]
    for i in range(1,n):
        best=np.full(m,-1e9); arg=np.zeros(m,int)
        for k in range(-fein,fein+1):
            v=np.full(m,-1e9); 
            if k>=0: v[k:]=B[i-1,:m-k]-.5*abs(k)
            else: v[:k]=B[i-1,-k:]-.5*abs(k)
            g=v>best; best[g]=v[g]; arg[g]=k
        B[i]=best+G[i]; Z[i]=arg
    j=int(np.argmax(B[-1])); p=[j]
    for i in range(n-1,0,-1): j=j-Z[i,j]; p.append(j)
    p=np.array(p[::-1]); return S[p],G[np.arange(n),p]
ERG={}
def par(ph,t,y):
    """Verschiebung (dt,dy) des Hautpunkts je Meter Herausstehen, damit er im Foto am selben Bildpunkt bleibt"""
    h=1e-3; f=lambda a,b,d: project(C[ph],PATH.pos(a,side.Dfen(a,b)+d,b))[0]; u0=f(t,y,0.); ud,ut,uy=(f(t,y,h)-u0)/h,(f(t+h,y,0.)-u0)/h,(f(t,y+h,0.)-u0)/h; det=ut[:,0]*uy[:,1]-ut[:,1]*uy[:,0]; return -np.stack([ud[:,0]*uy[:,1]-ud[:,1]*uy[:,0],ut[:,0]*ud[:,1]-ut[:,1]*ud[:,0]],1)/det[:,None]
bild=[]
WEG={('vorn','p02'):(0,[(229,0),(217,70),(234,118),(217,180),(235,225),(273,320),(225,430),(258,530),(243,600),(232,660),(205,700),(160,745),(95,775)]),
 ('vorn','p03'):(611,[(648,292),(740,332),(827,372),(870,420),(950,480),(1006,545),(1000,610),(985,660),(965,710),(935,755)]),
 ('hinten','p02'):(1222,[(1672,40),(1672,100),(1640,150),(1600,190),(1563,235),(1550,290),(1535,330),(1480,400),(1457,470),(1470,545),(1440,585),(1385,620),(1362,650),(1345,690),(1300,725)]),
 ('hinten','p03'):(1833,[(2150,110),(2148,140),(2120,200),(2105,270),(2095,310),(2067,410),(2100,470),(2185,550),(2180,585),(2125,640),(2105,680),(2060,740),(2055,790)])}
for nm,line,(f,_),mit in (('vorn',L.BANDF,side.BF,(1.4905,.325)),('hinten',L.BANDR,side.BR,(4.2765,.325))):
    kur={}
    for ph in ('p02','p03'):
        x0,W_=WEG[nm,ph]; weg=np.array([(y/2,(x-x0-240)/6e3) for x,y in W_]); i0,i1=int(weg[0,0]),int(weg[-1,0]); Q,N_,u,I,ok=streifen(line,f,ph); s,g=spur(I[i0:i1],ok[i0:i1],weg,i0); s=gaussian_filter1d(s,2.5); q=Q[i0:i1]+s[:,None]*N_[i0:i1]; kur[ph]=(q,g); a=np.where(ok,I,I*.35).astype(np.uint8); a=cv2.cvtColor(cv2.resize(a,(len(S)*3,840)),cv2.COLOR_GRAY2BGR)
        for i,(v,gg) in enumerate(zip(s,g)): cv2.circle(a,(int((v+.040)/.0005*3),int((i+i0)*2)),1,(0,255,0) if gg>6 else (0,120,255),-1)
        bild+=[a,np.full((840,8,3),255,np.uint8)]
    th=lambda q: np.arctan2(q[:,1]-mit[1],q[:,0]-mit[0]); kn=np.radians(np.linspace(-5,185,20)); D={ph:(q,par(ph,q[:,0],q[:,1]),np.clip(g,0,20)/20) for ph,(q,g) in kur.items()}; gr=np.radians(np.arange(0,181,1.)); glatt=np.diff(np.eye(len(kn)),2,axis=0)
    def kurv(d,ph): q,s_,g=D[ph]; e_=np.interp(th(q),kn,d); w=q+e_[:,None]*s_; a=th(w); k=np.argsort(a); return np.interp(gr,a[k],np.hypot(*(w-mit).T)[k],left=np.nan,right=np.nan),np.interp(gr,a[k],g[k],left=0,right=0)
    def res(d): (r2,g2),(r3,g3)=kurv(d,'p02'),kurv(d,'p03'); r=(r2-r3)*np.minimum(g2,g3)*1e3; return np.r_[np.where(np.isfinite(r),r,0),(glatt@d)*1e3*1.0,d*1e3*.03]
    fit=least_squares(res,np.full(len(kn),.008),loss='soft_l1',f_scale=1.); d=fit.x; (r2,g2),(r3,g3)=kurv(d,'p02'),kurv(d,'p03'); w2,w3=np.where(np.isfinite(r2),g2,0),np.where(np.isfinite(r3),g3,0); r=np.nansum(np.stack([np.nan_to_num(r2)*w2,np.nan_to_num(r3)*w3]),0)/np.maximum(w2+w3,1e-9)
    print(nm,'Herausstehen mm je 10°:',(np.interp(np.radians(np.arange(0,181,10)),kn,d)*1e3).round(1).tolist()); print('   Restabstand p02-p03 mm je 10°:',((r2-r3)[::10]*1e3).round(1).tolist()); print('   Radius p02',(r2[::10]*1e3).round(1).tolist()); ERG[nm]=np.c_[gr,r,np.interp(gr,kn,d),w2+w3]
    X=PATH.pos(mit[0]+r*np.cos(gr),0*gr,mit[1]+r*np.sin(gr)); ta,ya=mit[0]+r*np.cos(gr),mit[1]+r*np.sin(gr); D0_=side.Dfen(ta,ya); x0_=PATH.pos(ta,D0_,ya)[:,0]; print('   |x| Haut bisher',(-x0_[::10]*1e3).round(0).tolist()); print('   |x| Kante neu  ',(-PATH.pos(ta,D0_+np.interp(gr,kn,d),ya)[::10,0]*1e3).round(0).tolist())
np.savez('radkante.npz',**ERG); cv2.imwrite('ma.png',np.hstack(bild))
