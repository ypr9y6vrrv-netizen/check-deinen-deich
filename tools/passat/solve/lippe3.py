# Kanten der Frontlippe auch in p03 abtasten und mit p02 räumlich schneiden -> lippe3.npz
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
import fugeC2 as FC; from geo import *; import side as S, front as F
im=cv2.cvtColor(cv2.imread('ref/p03_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); im=cv2.GaussianBlur(im,(0,0),.6)
def prof(x,y0,y1):
    ys=np.arange(y0,y1,.05); v=np.mean([cv2.remap(im,np.full((1,len(ys)),(x+d)*2+.5,np.float32),(ys*2+.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0] for d in (-.3,0,.3)],0); return ys,v,np.gradient(v,.05)
TOP,MID,STR=[],[],[]
for x in np.arange(53.,66.1,.5):
    ya=np.interp(x,[53,66],[634.3,634.9]); ys,v,g=prof(x,ya-4.5,ya+6); h=ys[(abs(ys-ya)<2)][v[abs(ys-ya)<2].argmax()]; a=ys[(ys<h)&(ys>h-3)]; o=a[g[(ys<h)&(ys>h-3)].argmax()]; b=ys[(ys>h)&(ys<h+4)]; u=b[g[(ys>h)&(ys<h+4)].argmin()]; TOP.append((x,o)); MID.append((x,u)); s=''
    print('x %.1f  Oberkante %.1f  hellste %.1f  Ende hell %.1f'%(x,o,h,u))
for x in np.arange(58.,69.1,.5):
    ya=np.interp(x,[58,68],[645.9,647.6]); ys,v,g=prof(x,ya-5,ya+4); m=abs(ys-ya)<1.6; h=ys[m][v[m].argmax()]; k=(ys<h)&(ys>h-3); d=ys[k][v[k].argmin()]; e=ys[(ys>d)&(ys<h)]; e=e[g[(ys>d)&(ys<h)].argmax()] if len(e) else np.nan; STR.append((x,h)); print('x %.1f dunkel %.1f Wechsel %.1f Strich %.1f  (%.0f → %.0f)'%(x,d,e,h,v[k].min(),v[m].max()))
R=np.load('lippescan.npy'); R=R[R[:,0]>=800]; np.savez('lippe3.npz',top=TOP,mid=MID,strich=STR)
def zeig(n,A,B):
    A,B=np.array(A,float),np.array(B,float); q=np.array(FC.raum(A,B,14,900)).T; print(n); [print('   t %.4f y %.4f D %.1f  Strahl %.1f'%(a,b,c*1e3,d)) for a,b,c,d in q if d<3]
gl=lambda A: np.c_[np.array(A)[:,0],np.convolve(np.pad(np.array(A)[:,1],2,mode='edge'),np.ones(5)/5,'valid')]
g=lambda c: np.c_[R[:,0],R[:,c]][np.abs(R[:,c]-np.median(np.abs(R[:,c])))>-1]
zeig('Strich',np.r_[g(5)[R[:,0]<937],[(937.6,838.3)]],gl(STR)[:-2])
mi=R[:,3]-R[:,1]; ok=(mi>2)&(mi<9); zeig('Ende hell',np.c_[R[ok,0],R[ok,3]],gl(MID)[:-3]); zeig('Oberkante',np.r_[np.c_[R[:,0],R[:,1]]],gl(TOP))
