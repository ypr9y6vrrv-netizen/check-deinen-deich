from fugeC2 import *; import json
A=[(1683.8,271.6),(1686,274.0),(1689,276),(1690.5,279),(1692.3,282),(1694,285.5),(1696.3,289),(1698.5,292.5),(1701,296)]; B=[(779.8,333.5),(777,336.3),(774.7,338.5),(773.5,342),(771.8,346),(770,350.5),(767.5,355.5),(764,360.5),(760,365.5),(757,369.5)]
t,y,D,l=raum(A,B,n=41); G=np.asarray(side.GC,float); K=D+.0013-side.Dfen(t,y,0.)
for i in range(0,len(t),3): print('   t %.4f y %.4f D %.4f  Haut %.4f (mit Rundung %.4f)  Linie jetzt %.4f  Strahlabstand %.1f  K %.1f (eingebaut %.1f)'%(t[i],y[i],D[i],float(side.Dfen(t[i:i+1],y[i:i+1])[0]),float(side.Dring(t[i:i+1],y[i:i+1])[0]),np.interp(y[i],G[:,1],G[:,0]),l[i],K[i]*1e3,(float(side.Dfen(t[i:i+1],y[i:i+1])[0])-float(side.Dfen(t[i:i+1],y[i:i+1],0.)[0]))*1e3))
if 'schreib' in sys.argv:
    m=l<1.2; o=np.argsort(y[m]); N=np.c_[t[m],y[m]][o]; js=json.load(open('gen/fugen.json')); G=np.array(js['C']); G=np.r_[G[G[:,1]<N[0,1]-.012],N]; H=[G[0]]; [H.append(g) for g in G[1:] if g[1]-H[-1][1]>.0012]; G=np.array(H); G[1:-1,0]=(G[:-2,0]+2*G[1:-1,0]+G[2:,0])/4; js['C']=G.round(5).tolist(); json.dump(js,open('gen/fugen.json','w')); print('geschrieben, Ende',G[-3:].round(4).tolist())
if 'schreib' in sys.argv:
    z=np.load('fugenend.npz'); g=(l<1.2)&(y<1.030); Ec=np.c_[t,y,K][g]
    import fugeAoben as FA
    ga=(FA.l<1.2)&(FA.y<.915); Ea=np.c_[FA.t,FA.y,FA.K][ga]; alt=z['E']; alt=alt[~(((alt[:,1]>.87)&(alt[:,0]<2.0))|((alt[:,1]>.98)&(alt[:,0]>4.05)))]; np.savez('fugenend.npz',E=np.concatenate([alt,Ea,Ec]),W=z['W']); print('Stützpunkte',len(alt),len(Ea),len(Ec))
