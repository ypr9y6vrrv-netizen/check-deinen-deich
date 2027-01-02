import numpy as np, cv2, sys
from felge3 import *
from scipy.optimize import least_squares
def alle(q4,d): return np.concatenate([norm(sek(q4[w],d,ST[w][0])) for w in range(4)],2)
if __name__=='__main__':
    np.set_printoptions(suppress=True,precision=3,linewidth=150); d=np.array([.02,0,0]); q=Q.copy(); ref=norm(sek(q[0],d,ST[0][0])).mean(2); g=np.linspace(0,2*np.pi/5,145)[:-1]
    for w in (2,1,3):
        c=[]
        for a in g: p=q[w].copy(); p[6]=a; c.append((norm(sek(p,d,ST[w][0])).mean(2)*ref).mean())
        q[w,6]=g[np.argmax(c)]; print('Rad',w,'Winkel %.1f°'%np.degrees(q[w,6]),'Übereinstimmung %.2f'%(max(c)/ref.std()/norm(sek(q[w],d,ST[w][0])).mean(2).std())); ref=(ref+norm(sek(q[w],d,ST[w][0])).mean(2)*.7)/1.7
    wt=np.repeat(W,5)[None,None]
    def F(x):
        qq=x[:28].reshape(4,7); V=alle(qq,x[28:]); m=(V*wt).sum(2,keepdims=True)/wt.sum(); dq=qq-q
        return np.r_[((V-m)*wt).ravel()/np.sqrt(V.size),(dq[:,:2]/.5*.03).ravel(),dq[:,2]/.02*.03,dq[:,3]/.03*.03,dq[:,4]/.04*.03,dq[:,5]/.03*.03,dq[0,6]*10,(x[29:])/.03*.02]
    x=np.r_[q.ravel(),d]; n=26*30*20; print('Streuung vorher %.3f'%np.sqrt((F(x)[:n]**2).sum())); s=least_squares(F,x,x_scale=np.r_[np.tile([.5,.5,.01,.03,.03,.02,.03],4),.01,.02,.02],max_nfev=20); x=s.x; print('nachher %.3f'%np.sqrt((F(x)[:n]**2).sum())); print(x[:28].reshape(4,7)); print('Tiefe mm bei r=45,70,100,140,180:',(tiefe(np.array([.045,.07,.1,.14,.18]),x[28:])*1000).round(1)); np.save('felge.npy',x)
