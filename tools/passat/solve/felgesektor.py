# Halbsektor: Spiegelachse des Speichenpaars suchen, spiegeln, groß ausgeben mit mm-Raster
import numpy as np, cv2
from scipy.ndimage import map_coordinates
Z=np.load('felgerelief.npz'); n=900; R=.235; px=lambda X,Y:((X+R)/(2*R)*n-.5,(R-Y)/(2*R)*n-.5)
def S(F,r,t): u,v=px(r*np.cos(t),r*np.sin(t)); return map_coordinates(F,[v,u],order=3)
r=np.linspace(.05,.205,80)[:,None]; f=np.linspace(0,np.pi/5,73)[None]; g5=np.arange(5)*2*np.pi/5
def mittel(F,b): return np.mean([S(F,r,b+f+k) for k in g5],0),np.mean([S(F,r,b-f+k) for k in g5],0)
B=np.radians(np.arange(60,132,.25)); C=[]
for b in B: p,q=mittel(Z['m'],b); C.append(np.corrcoef(p.ravel(),q.ravel())[0,1])
i=np.argsort(C)[::-1][:3]; print('Spiegelachse',np.degrees(B[i]).round(2),np.array(C)[i].round(3)); 
b=B[i[0]]
# welche Achse trägt die Schraubenlöcher? dort ist es bei r=56 mm dunkel
for q in (b,b+np.pi/5): print('Achse %.1f°'%np.degrees(q),'Helligkeit bei r=56:',np.mean([S(Z['m'],np.array([.056]),np.array([q+k])) for k in g5]).round(1))
b0=min((b,b+np.pi/5),key=lambda q:np.mean([S(Z['m'],np.array([.056]),np.array([q+k])) for k in g5])); np.save('felgeachse.npy',b0)
tx,ty=Z['tx'],Z['ty']; W,H=.115,.235; k=5200; X,Y=np.meshgrid(np.arange(int(W*k))/k-.008,H-.005-np.arange(int((H-.005)*k))/k); rr=np.hypot(X,Y); ph=np.arctan2(X,Y)       # ph: Winkel von der Achse nach rechts
def feld(F,sg=1): return (np.mean([S(F,rr,b0-ph+q) for q in g5],0)+sg*np.mean([S(F,rr,b0+ph+q) for q in g5],0))/2
m=feld(Z['m']); 
def dreh(sgn):
    o=0
    for q in g5:
        a=b0-sgn*ph+q; u=S(tx,rr,a); v=S(ty,rr,a); rot=np.pi/2-(b0+q); c,s=np.cos(rot),np.sin(rot); X2,Y2=c*u-s*v,s*u+c*v; o=o+np.stack([sgn*X2,Y2],-1)/5
    return o
T=(dreh(1)+dreh(-1))/2; np.savez('felgesektor.npz',m=m,T=T,k=k,H=H)
def bild(F,a,b): im=cv2.cvtColor((a+b*F).clip(0,255).astype(np.uint8),cv2.COLOR_GRAY2BGR); [cv2.line(im,(int((x/1000+.008)*k),0),(int((x/1000+.008)*k),im.shape[0]),(0,200,255) if x%50==0 else (90,90,0),1) for x in range(0,110,10)]; [cv2.line(im,(0,int((H-.005-y/1000)*k)),(im.shape[1],int((H-.005-y/1000)*k)),(0,200,255) if y%50==0 else (90,90,0),1) for y in range(10,230,10)]; [cv2.putText(im,str(y),(2,int((H-.005-y/1000)*k)-2),0,.45,(0,255,255),1) for y in range(20,230,20)]; return im
U=m+1.5*(m-cv2.GaussianBlur(m,(0,0),22)); cv2.imwrite('z.png',np.concatenate([bild(U,0,1.1),bild(T[...,0],128,2.),bild(T[...,1],128,2.)],1))
