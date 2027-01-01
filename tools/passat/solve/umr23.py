# Kotflügelumriss in p23: Abweichung je Bildzeile (neue/alte Form)
import sys,os; sys.argv=['x']; exec(open('formlicht.py').read().split("if __name__=='__main__':")[0].replace("print(","(lambda *a,**k: None)("))
for f in ('/dev/shm/fl_vor_haube.npz','formlicht.npz'):
    z=np.load(f); J=z['J']; k=ges(z['K'],J)
    P=(P0+k[...,None]*e)[:190]; Pv=(P0+(k+1e-3)[...,None]*e)[:190]; print(f)
    for kk,s in (('l',-1),('r',1)):
        fa=np.array([s,1,1]); uv=project(C['p23'],P.reshape(-1,3)*fa)[0]; U=uv[:,0]*s; Q=UR[kk]; R=[]
        for v in range(600,830,12):
            g=np.where(np.abs(uv[:,1]-v)<2.2)[0]; g=g[Y[:190].ravel()[g]>.60]
            if len(g)<3: continue
            xs=np.interp(uv[g,1],Q[:,1],Q[:,0])*s; d_=U[g]-xs; i=g[np.argmax(d_)]; p=P.reshape(-1,3)[i]; R.append('%d:%+.1f(z%.2f y%.3f)'%(v,d_.max(),p[2],p[1]))
        print('  ',kk,' '.join(R))
