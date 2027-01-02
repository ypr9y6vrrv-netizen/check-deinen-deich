# Telefonzeile, Webadresse (Tür hinten) und kleiner HILTI-Schriftzug (Heckklappe) im Nutzerfoto vermessen
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.interpolate import LinearNDInterpolator
from PIL import Image, ImageDraw, ImageFont
from logofit import rects, decke, voll, Yl, K, cam, project, inv, gitter, PATH, Dfen
def maske(txt,font,px=160):
    f=ImageFont.truetype(font,px); b=f.getbbox(txt); im=Image.new('L',(b[2]-b[0],b[3]-b[1]),0); ImageDraw.Draw(im).text((-b[0],-b[1]),txt,font=f,fill=255); return np.asarray(im,float)/255
def fit(box,ty,cov,g0,namen,W_=None,sig=.14):
    I=Yl[box[2]:box[3],box[0]:box[1]]; h,w=I.shape; gx,gy=np.meshgrid(np.linspace(-1,1,w),np.linspace(-1,1,h)); n=6; W_=np.ones((h,w)) if W_ is None else W_; W_=W_.ravel()
    def bild(x): u=(ty[:,0]-x[0])/x[2]; v=(ty[:,1]-x[1]-x[4]*(ty[:,0]-x[0]))/x[3]; C=cov(u,v,x).reshape(h*n,w*n); return gaussian_filter(C,sig*n,mode='nearest').reshape(h,n,w,n).mean((1,3))
    def res(x,aus=False):
        C=bild(x); A=np.stack([np.ones_like(C),gx,gy,gx*gy,C],-1).reshape(-1,5); k=np.linalg.lstsq(A*W_[:,None],I.ravel()*W_,rcond=None)[0]; r=(A@k-I.ravel())*W_; return (r,k) if aus else r/12
    r=least_squares(res,g0,x_scale=[.01,.01,.02,.005,.01],loss='soft_l1',diff_step=3e-3); rr,k=res(r.x,True); print('%-34s rms %.2f Kontrast %.0f | t0 %.4f y0 %.4f B %.4f H %.4f Stg %.4f'%(namen,np.sqrt((rr**2).mean()),k[4],*r.x)); return r.x,I,(I+rr.reshape(h,w)),np.sqrt((rr**2).mean())
if __name__=='__main__':
    O=[]; B='/usr/share/fonts/truetype/'; import glob
    F=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if any(q in f for q in ('LiberationSans-Bold.ttf','LiberationSans-Regular.ttf','DejaVuSans-Bold.ttf','LiberationSansNarrow-Bold.ttf'))]
    for txt,box,g0 in (('0800-888 55 22',(132,170,76,86),[3.200,.742,.575,.050,.060]),('www.hilti.de',(132,164,83,92),[3.203,.665,.495,.050,.060])):
        q,sh,n=gitter(*box); ty=inv(3.05,3.95,.56,.90)(q); best=None
        for f in F:
            M=maske(txt,f); mh,mw=M.shape; cov=lambda u,v,x: map_coordinates(M,[(1-v)*mh-.5,u*mw-.5],order=1,mode='constant')
            x,I,Mo,e=fit(box,ty,cov,g0,txt+' '+f.split('/')[-1][:-4]); 
            if best is None or e<best[3]: best=(x,I,Mo,e)
        O+= [best[1],best[2]]
    from tail import tailS
    X,Y=np.meshgrid(np.arange(-.70,-.20,.004),np.arange(.74,.92,.004)); P=tailS(-X.ravel(),Y.ravel(),0,True); uv=(project(cam,P)[0]+.5)/K; f_=LinearNDInterpolator(uv,np.c_[X.ravel(),Y.ravel()]); z=np.load('logo_x.npy')[6:]; R=rects(voll(z))
    for box in ((279,297,75,82),):
        q,sh,n=gitter(*box); xy=f_(q); x,I,Mo,e=fit(box,xy,lambda u,v,x: decke(R,u,v,.002/x[2],.002/x[3]),[-.545,.808,.246,.035,.0],'Heck HILTI'); O+=[I,Mo]
    w=max(o.shape[1] for o in O); cv2.imwrite('z.png',cv2.resize(np.clip(np.concatenate([np.pad(o,((0,1),(0,w-o.shape[1]))) for o in O],0)*1.15,0,255).astype(np.uint8),None,fx=18,fy=18,interpolation=cv2.INTER_NEAREST))
