# zoom.py aus k "foto x0 y0 x1 y1" ... : Ausschnitte mit Bildpunkt-Lineal nebeneinander
import sys,cv2,numpy as np,os
def crop(ph,x0,y0,x1,y1,k,hi=True,gam=1.):
    f=f'ref/{ph}_3840.jpg'; s=2
    if not (hi and os.path.exists(f)): f=f'ref/{ph}_1920.jpg'; s=1
    a=cv2.imread(f); c=a[int(y0*s):int(y1*s),int(x0*s):int(x1*s)]; c=cv2.resize(c,(int((x1-x0)*k),int((y1-y0)*k)),interpolation=cv2.INTER_CUBIC)
    if gam!=1: c=(255*(c/255.)**gam).astype(np.uint8)
    st=10 if k>=5 else 20 if k>=2.5 else 50
    for g in range(int(np.ceil(x0/st))*st,int(x1)+1,st): X=int((g-x0)*k); cv2.line(c,(X,0),(X,7),(0,255,255),1); cv2.putText(c,str(g),(X+2,18),0,.38,(0,255,255),1); cv2.putText(c,str(g),(X+2,18),0,.38,(0,0,255),1) if 0 else None
    for g in range(int(np.ceil(y0/st))*st,int(y1)+1,st): Y=int((g-y0)*k); cv2.line(c,(0,Y),(7,Y),(0,255,255),1); cv2.putText(c,str(g),(9,Y+4),0,.38,(0,255,255),1)
    cv2.putText(c,ph,(c.shape[1]-40,c.shape[0]-8),0,.5,(0,255,0),1); return c
if __name__=='__main__':
    k=float(sys.argv[2]); g=float(os.environ.get('GAM','1')); I=[crop(q.split()[0],*map(float,q.split()[1:5]),k if len(q.split())<6 else float(q.split()[5]),gam=g) for q in sys.argv[3:]]; h=max(i.shape[0] for i in I); cv2.imwrite(sys.argv[1],np.concatenate([np.pad(i,((0,h-i.shape[0]),(0,5),(0,0))) for i in I],1)); print(h,sum(i.shape[1]+5 for i in I))
