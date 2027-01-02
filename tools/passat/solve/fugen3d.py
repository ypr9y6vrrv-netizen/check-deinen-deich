# Türfugen als Raumkurven: Lage t(y) und Hauttiefe (gegen die Grundform) so, dass die dunkle Linie in p02 und p03 liegt
from fugeA import *
WIRK=.0013      # die dunkle Linie einer gerundeten Fuge erscheint so tief unter der Haut
Gg={'A':(side.GA,.385,.922),'B':(side.GB,.36,.99),'C':(side.GC,.40,1.035)}; OUT={}
start={'A':[(1.9738,.9171),(1.9646,.8981),(1.9592,.8813),(1.9525,.8629),(1.9483,.8461),(1.9457,.8310),(1.9463,.8182),(1.9428,.8089),(1.9426,.7984),(1.9420,.7845),(1.9405,.7624)]}
for k,(G,y0,y1) in Gg.items():
    G=np.asarray(G,float)[:,:2]; G=G[np.argsort(G[:,1])]; yy=np.arange(y0,y1,.003); t=np.interp(yy,G[:,1],G[:,0])
    if k in start: o=np.array(start[k])[::-1]; m=yy>o[0,1]; t[m]=np.interp(yy[m],o[:,1],o[:,0])
    g=np.c_[t,yy]; D={ph:linie(ph,g) for ph in ('p02','p03')}; kn=np.linspace(y0,y1,int(round((y1-y0)/.045))+1); kd=np.linspace(y0,y1,int(round((y1-y0)/.075))+1); n=len(kn)
    tk=PchipInterpolator(G[:,1],G[:,0],extrapolate=True) if False else None
    def kurve(x): a=CubicSpline(kn,x[:n],bc_type='natural')(yy); d=CubicSpline(kd,x[n:],bc_type='natural')(yy)*1e-3; return a,d
    ref={ph:(lambda uv: (uv,np.gradient(uv,axis=0)/np.linalg.norm(np.gradient(uv,axis=0),axis=1)[:,None]))(D[ph][0]) for ph in D}
    def res(x,voll=False):
        a,d=kurve(x); P=PATH.pos(a,side.Dfen(a,yy,0.)+d-WIRK,yy); r=[]
        for ph in ('p02','p03'):
            uv=project(C[ph],P)[0]; L_,T=ref[ph]; e=(uv-L_); q=e[:,0]*-T[:,1]+e[:,1]*T[:,0]; w=np.clip((D[ph][1]-5)/20,0,1)
            if k=='C' and ph=='p02': w=w*(yy<.80)
            r.append(q*w if not voll else (q,w))
        if voll: return r
        return np.r_[np.arctan(r[0]/.8)*.8,np.arctan(r[1]/.8)*.8,np.diff(x[n:],2)*.25,(x[n:])*.01]
    x0=np.r_[np.interp(kn,yy,t),np.zeros(len(kd))]; s=least_squares(res,x0,x_scale=np.r_[np.full(n,1e-3),np.ones(len(kd))]); a,d=kurve(s.x); r=res(s.x,True); print('Fuge',k,'Rest px p02 %.2f p03 %.2f (Median)'%tuple(np.median(abs(q[w>.3])) for q,w in r)); print('   y: t, Haut gegen Grundform mm  ',' | '.join('%.2f: %.4f %+.1f'%(yy[i],a[i],d[i]*1e3) for i in range(0,len(yy),12)))
    OUT[k]=np.c_[a,yy,d,np.clip((D['p02'][1]-5)/20,0,1)*((yy<.80) if k=='C' else 1)]
np.savez('fugen3d.npz',**OUT)
