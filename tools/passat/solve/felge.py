# Felge aus vier kleinen Radansichten (zwei Vorschaubilder) zusammenrechnen: fünfzählige Symmetrie, Tiefenprofil gemeinsam
import numpy as np, cv2, sys
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates, gaussian_filter1d, spline_filter
R0=.2155                                                 # Außenkante der hellen Felgenkante (Horn 16 Zoll)
IM={k:cv2.imread(f'th/{k}.jpg').astype(float) for k in (167,168)}; G={k:spline_filter(v.mean(2),order=3) for k,v in IM.items()}; GC={k:[spline_filter(v[...,c],order=3) for c in range(3)] for k,v in IM.items()}
# Startwerte: Bild, Mitte, waagrechte/senkrechte Halbachse (Pixel), Blickrichtung der Achse im Bild (+1 = Achse zeigt nach rechts)
ST=[(167,247.9,183.2,19.8,33.0,-1),(167,53.4,152.0,12.2,25.0,-1),(168,275.0,183.3,18.85,32.0,1),(168,458.6,152.8,10.9,24.6,1)]
def dreh(y,p,g):
    cy,sy,cp,sp,cg,sg=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(g),np.sin(g)
    return np.array([[cg,-sg,0],[sg,cg,0],[0,0,1]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])
def tiefe(r,d): x=np.clip(1-r/R0,0,1); return -(d[0]*x+d[1]*x**2+d[2]*x**3)        # negativ = nach innen versetzt
def punkte(q,r,th,d):
    """Bildpunkte für Radius/Winkel (Rad in der Ebene x nach vorn, y oben, Achse +z zum Betrachter)"""
    M=dreh(*q[3:6])*np.exp(q[2]); X=np.stack([r*np.cos(th),-r*np.sin(th),np.broadcast_to(tiefe(r,d),np.broadcast(r,th).shape)],-1)@M.T; return X[...,0]+q[0],X[...,1]+q[1]
nr,nt=26,30; r=np.linspace(.045,.2105,nr)[:,None,None]; t0=np.linspace(0,2*np.pi/5,nt,endpoint=False)[None,:,None]; k5=(np.arange(5)*2*np.pi/5)[None,None,:]
def sekt(q,d,im,chan=None):
    u,v=punkte(q,r,t0+k5+q[6],d); return map_coordinates(G[im] if chan is None else GC[im][chan],[v,u],order=3,prefilter=False)
def norm(V): V=V-V.mean((0,1),keepdims=True); return V/(V.std((0,1),keepdims=True)+1e-6)
def start():
    Q=[]
    for im,cx,cy,a,b,s in ST: Q.append([cx,cy,np.log(b/R0),s*np.arccos(a/b),.10,0.,0.])
    return np.array(Q)
if __name__=='__main__':
    Q=start(); d=np.array([.03,.0,.0])
    # Winkellage: gröbste Übereinstimmung zum ersten Rad
    best=None; ref=norm(sekt(Q[0],d,167)).mean(2)
    for w in range(1,4):
        c=[]
        for a in np.linspace(0,2*np.pi/5,73)[:-1]: q=Q[w].copy(); q[6]=a; c.append((norm(sekt(q,d,ST[w][0])).mean(2)*ref).mean())
        Q[w,6]=np.linspace(0,2*np.pi/5,73)[np.argmax(c)]; print('Rad',w,'Start',np.degrees(Q[w,6]).round(1),'Korrelation %.2f'%max(c))
    def F(x):
        q=x[:28].reshape(4,7); dd=x[28:]; V=np.concatenate([norm(sekt(q[w],dd,ST[w][0])) for w in range(4)],2); m=V.mean(2,keepdims=True); m=(m+m[:,::-1]*0)/1; rs=(V-m).ravel()/np.sqrt(V.size); Q0=start(); pr=np.r_[(q[:,:2]-Q0[:,:2]).ravel()*.02,(q[:,2]-Q0[:,2])*.5,(q[:,3]-Q0[:,3])*.2,(q[:,4]-.1)*.3,q[:,5]*.3,q[0,6]*0,(dd[1:])*1.5]; return np.r_[rs,pr]
    x=np.r_[Q.ravel(),d]; print('Streuung vorher %.3f'%np.sqrt((F(x)[:-27]**2).sum()))
    s=least_squares(F,x,x_scale=np.r_[np.tile([1,1,.02,.05,.05,.02,.05],4),.01,.01,.01],max_nfev=25); x=s.x; print('nachher %.3f'%np.sqrt((F(x)[:-27]**2).sum())); np.set_printoptions(suppress=True,precision=3,linewidth=150); print(x[:28].reshape(4,7)); print('Tiefe mm bei r=45,70,100,140,180:',(tiefe(np.array([.045,.07,.1,.14,.18]),x[28:])*1000).round(1)); np.save('felge.npy',x)
    V=np.concatenate([norm(sekt(x[:28].reshape(4,7)[w],x[28:],ST[w][0])) for w in range(4)],2); m=V.mean(2); print('Korrelation je Rad',[round(float((V[:,:,5*w:5*w+5].mean(2)*m).mean()/V[:,:,5*w:5*w+5].mean(2).std()/m.std()),2) for w in range(4)])
