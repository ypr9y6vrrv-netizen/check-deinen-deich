import sys; sys.argv=['x']
exec(open('lampspitze2.py').read().split("if __name__")[0])
from scipy.ndimage import maximum_filter
# Umriss des Modells je Bildzeile: alle Hautpunkte abbilden, äußerster Punkt je Zeile
def umriss(H,s):
    t,y,P,N=H; uv=project(C['p23'],P.reshape(-1,3)*np.array([s,1,1]))[0]; return uv.reshape(*t.shape,2)
for nm,mit in (('alt',False),('neu',True)):
    H=haut(mit); t,y,P,N=H
    for k,s in (('l',-1),('r',1)):
        Q=z['s'+k]; uv=umriss(H,s); out=[]
        # feiner abtasten: Interpolation der Haut
        import scipy.ndimage as nd
        U=nd.zoom(uv[...,0],4,order=1); V=nd.zoom(uv[...,1],4,order=1); T_=nd.zoom(t,4,order=1); Y_=nd.zoom(y,4,order=1)
        for q in Q[1::3]:
            g=np.abs(V-q[1])<.6
            if not g.any(): continue
            u=U[g]; i=np.argmin(u) if k=='l' else np.argmax(u); out.append('%.0f: %+.1f px (t%.2f y%.2f)'%(q[1],(q[0]-u[i])*(-1 if k=='l' else 1),T_[g][i],Y_[g][i]))
        print(nm,k,' | '.join(out))
