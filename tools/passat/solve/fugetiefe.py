# Tiefe der Haut an den Türfugen: gleicher Fugenpunkt in p02 und p03 → Abstand Haut / Fuge
from fugeA import *
Gg={'A':(side.GA,.385,.922),'B':(side.GB,.36,.99),'C':(side.GC,.40,1.035)}
for k in 'ABC':
    z=np.load(f'fuge_{k}.npz'); a,b=z['p02'],z['p03']; yy=np.arange(.40,1.0 if k!='A' else .91,.03); o=[]
    for y in yy:
        i,j=np.argmin(abs(a[:,1]-y)),np.argmin(abs(b[:,1]-y)); t2,t3=np.interp(y,a[:,1],a[:,0]),np.interp(y,b[:,1],b[:,0]); P2=PATH.pos(np.array([t2]),side.Dring(np.array([t2]),np.array([y])),np.array([y]))[0]; P3=PATH.pos(np.array([t3]),side.Dring(np.array([t3]),np.array([y])),np.array([y]))[0]
        e2,d2=ray(C['p02'],project(C['p02'],P2[None])[0]); e3,d3=ray(C['p03'],project(C['p03'],P3[None])[0]); e2,e3=np.atleast_2d(e2)[0],np.atleast_2d(e3)[0]; d2,d3=d2[0],d3[0]
        # Schnitt in der waagerechten Ebene
        M=np.array([[d2[0],-d3[0]],[d2[2],-d3[2]]]); s=np.linalg.solve(M,[e3[0]-e2[0],e3[2]-e2[2]]); X2,X3=e2+d2*s[0],e3+d3*s[1]; X=(X2+X3)/2; t,D=PATH.td(np.array([X[0]]),np.array([X[2]])); D_=float(side.Dring(t,np.array([y]))[0]); D0_=float(side.Dfen(t,np.array([y]),0.)[0]); o.append('%.2f: %+.1f (K %+.1f, dy %.1f) t%.4f'%(y,(D[0]-D_)*1e3,(float(side.Dfen(t,np.array([y]))[0])-D0_)*1e3,(X2[1]-X3[1])*1e3,t[0]))
    print('Fuge',k,'wahre Haut minus Modell (mm), eingebaute Korrektur K:'); print('   '+'\n   '.join(' | '.join(o[i:i+4]) for i in range(0,len(o),4)))
