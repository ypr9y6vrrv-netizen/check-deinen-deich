# Enden der Türfugen (unten: Nut, oben: Fensterlinie) räumlich bestimmen; schreibt fugenend.npz (Stützpunkte t,y,K) und aktualisiert gen/fugen.json
from fugeC2 import *; from fugeU import S_ ; import json
W_=.0013; E=[]; ob={'B':([(1475.5,313.9),(1481.0,318.5),(1482,322),(1482.8,327),(1483.7,332),(1485,337),(1486.6,342),(1489.3,348)],[(495.3,341.3),(488,346.2),(484.8,351),(482.3,355),(479.3,360),(476,365),(472.2,370),(468,375)])}
js=json.load(open('/dev/shm/fugen_vor_ende.json')); un={}
for k in 'ABC':
    A,B=S_[k]; t,y,D,l=raum(A,B,n=40); m=l<1.; t,y,D=t[m],y[m],D[m]; K=D+W_-side.Dfen(t,y,0.); un[k]=(t,y,K); g=(y>side.LEI(t)+.020)&(y>.334); E.append(np.c_[t,y,K][g]); G=np.array(js[k]); o=np.argsort(y); j=G[:,1]>y.max()+.004; G=np.r_[np.c_[t,y][o],G[j]]
    if k in ob:
        t2,y2,D2,l2=raum(*ob[k],n=40); m=l2<1.3; t2,y2,D2=t2[m],y2[m],D2[m]; g=(y2<.985); E.append(np.c_[t2,y2,D2+W_-side.Dfen(t2,y2,0.)][g]); o=np.argsort(y2); G=np.r_[G[G[:,1]<y2.min()-.004],np.c_[t2,y2][o]]
    i=np.r_[True,np.diff(G[:,1])>.0012]; G=G[i]; G[1:-1,0]=(G[:-2,0]+2*G[1:-1,0]+G[2:,0])/4; js[k]=G.round(5).tolist(); d=np.diff(G[:,0])*1e3; print('Fuge',k,len(G),'Punkte y %.4f–%.4f  größter Sprung %.1f mm'%(G[0,1],G[-1,1],abs(d).max()),' K unten',(K[(y>.334)][::6]*1e3).round(1).tolist())
json.dump(js,open('gen/fugen.json','w'))
h={k:np.interp(float(side.LEI(tt))+.0215,un[k][1][::-1],un[k][2][::-1]) for k,tt in (('A',1.957),('B',3.042),('C',3.729))}; print('K am unteren Türrand mm',{k:round(v*1e3,1) for k,v in h.items()})
ts=np.arange(1.9,3.76,.006); E2=np.c_[ts,side.LEI(ts)+.0215,np.interp(ts,[1.957,3.042,3.729],[h['A'],h['B'],h['C']])]
np.savez('fugenend.npz',E=np.concatenate(E),W=E2)
