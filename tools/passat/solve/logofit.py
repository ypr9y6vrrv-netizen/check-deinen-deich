# HILTI-Schriftzug an der Tür: Lage, Größe und Buchstabenmaße aus den Helligkeiten des Nutzerfotos
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter
from ba import project
from side import *
K=1920/348.; a=cv2.imread('foto.png').astype(float); Yl=a@[.114,.587,.299]; cam=np.load('kam_uu.npy')
def inv(t0,t1,y0,y1):
    """Bildpunkt -> (t,y) durch Umkehren eines feinen Gitters"""
    from scipy.interpolate import LinearNDInterpolator
    T,Y=np.meshgrid(np.arange(t0,t1,.008),np.arange(y0,y1,.006)); P=PATH.pos(T.ravel(),Dfen(T.ravel(),Y.ravel())+.0005,Y.ravel()); uv=(project(cam,P)[0]+.5)/K; return LinearNDInterpolator(uv,np.c_[T.ravel(),Y.ravel()])
def gitter(x0,x1,y0,y1,n=6): g=lambda a,b: (np.arange((b-a)*n)+.5)/n+a; U,V=np.meshgrid(g(x0,x1),g(y0,y1)); return np.c_[U.ravel(),V.ravel()],U.shape,n
def rects(p):
    a1,a2,a3,b1,b2,a4,a5,a6,a7,a8,b3,a9,a10,b4,a11,a12,a13=p
    return [(0,a1,0,1),(a1,a2,b1,b2),(a2,a3,0,1),(a4,a5,0,1),(a6,a7,0,1),(a7,a8,0,b3),(a9,a10,b4,1),(a11,a12,0,b4),(a13,1,0,1)]
def decke(R,u,v,eu,ev): s=lambda x,e: np.clip(x/e+.5,0,1); return np.maximum.reduce([np.minimum.reduce([s(u-r[0],eu),s(r[1]-u,eu),s(v-r[2],ev),s(r[3]-v,ev)]) for r in R])
def voll(z):
    """gleiche Balkenbreite s und gleiche Lücke g: z = (s, g, Fuß Ende, T Anfang, T-Stamm, b1, b2, b3, b4)"""
    s_,g,a8,a9,a11,b1,b2,b3,b4,hw=z; a13=1-s_; a10=a13-g; a1=s_; a2=s_+hw; a3=a2+s_; a4=a3+g; a5=a4+s_; a6=a5+g; a7=a6+s_; return np.array([a1,a2,a3,b1,b2,a4,a5,a6,a7,a8,b3,a9,a10,b4,a11,a11+s_,a13])
if __name__=='__main__':
    box=(72,123,77,93); q,sh,n=gitter(*box); ty=inv(1.80,3.10,.50,.87)(q); I=Yl[box[2]:box[3],box[0]:box[1]]; h,w=I.shape; gx,gy=np.meshgrid(np.linspace(-1,1,w),np.linspace(-1,1,h)); bad=np.zeros((h,w),bool); bad[:3,:6]=True; W_=np.where(bad,0,1.).ravel()
    z0=np.array([.078,.020,.66,.58,.705,.28,.74,.48,.54,.135]); best=None
    for frei in (False,True):
        for g1 in (.015,.025,.035) if not frei else (0,):
            g0=np.array([2.003,.576,.949,.1344,.0597,.45]) if not frei else best[1][:6]; z_=z0.copy(); z_[1]=g1; p0=z_ if not frei else voll(best[1][6:]); F=(lambda z: z) if frei else voll
            def bild(x): t0,y0,W,H,sl,sg=x[:6]; u=(ty[:,0]-t0)/W; v=(ty[:,1]-y0-sl*(ty[:,0]-t0))/H; C=decke(rects(F(x[6:])),u,v,.003/W,.003/H).reshape(sh); return gaussian_filter(C,abs(sg)*n,mode='nearest').reshape(h,n,w,n).mean((1,3))
            def res(x,aus=False):
                C=bild(x); A=np.stack([np.ones_like(C),gx,gy,gx*gy,gx**2,gy**2,C,C*gx,C*gy],-1).reshape(-1,9); k=np.linalg.lstsq(A*W_[:,None],I.ravel()*W_,rcond=None)[0]; rr=(A@k-I.ravel())*W_; return (rr,k,C) if aus else np.r_[rr/12,(x[6:]-p0)/(.04 if not frei else .015),(x[5]-.5)/.2]
            r=least_squares(res,np.r_[g0,p0],x_scale=np.r_[.01,.01,.02,.01,.01,.1,np.full(len(p0),.01)],loss='soft_l1',diff_step=2e-3); x=r.x; rr,k,C=res(x,True); rms=np.sqrt((rr**2).mean())
            if frei or best is None or rms<best[0]: best=(rms,x,k,rr,F)
            print('frei' if frei else 'gleich','Lücke0',g1,'rms %.2f'%rms,'t0 %.4f y0 %.4f B %.4f H %.4f Stg %.4f Unsch %.2f'%tuple(x[:6]),x[6:].round(3).tolist())
        if not frei: np.save('logo_x.npy',best[1]); M0=(I+best[3].reshape(h,w)); R0=best[3]
    M=I+best[3].reshape(h,w); cv2.imwrite('z.png',cv2.resize(np.clip(np.concatenate([I,M0,M,128+R0.reshape(h,w)*2],0),0,255).astype(np.uint8),None,fx=14,fy=14,interpolation=cv2.INTER_NEAREST))
