from fugeC2 import *; import json
A=[(1183.8,384.6),(1185.5,386.3),(1187,387.5),(1188,392),(1189.75,400),(1192.4,409),(1194.3,415)]; B=[(249.8,357.8),(247,359.6),(244,361.5),(241.5,366),(238.8,371),(236,376),(231.5,384)]
t,y,D,l=raum(A,B,n=41); G=np.asarray(side.GA,float); K=D+.0013-side.Dfen(t,y,0.)
for i in range(0,len(t),3): print('   t %.4f y %.4f D %.4f  Haut %.4f (mit Rundung %.4f)  Linie jetzt %.4f  Strahlabstand %.1f  K %.1f (eingebaut %.1f)'%(t[i],y[i],D[i],float(side.Dfen(t[i:i+1],y[i:i+1])[0]),float(side.Dring(t[i:i+1],y[i:i+1])[0]),np.interp(y[i],G[:,1],G[:,0]),l[i],K[i]*1e3,(float(side.Dfen(t[i:i+1],y[i:i+1])[0])-float(side.Dfen(t[i:i+1],y[i:i+1],0.)[0]))*1e3))
if 'schreib' in sys.argv and __name__=='__main__':
    m=l<1.2; o=np.argsort(y[m]); N=np.c_[t[m],y[m]][o]; js=json.load(open('gen/fugen.json')); G=np.array(js['A']); G=np.r_[G[G[:,1]<N[0,1]-.004],N]; H=[G[0]]; [H.append(g) for g in G[1:] if g[1]-H[-1][1]>.0012]; G=np.array(H); G[1:-1,0]=(G[:-2,0]+2*G[1:-1,0]+G[2:,0])/4; js['A']=G.round(5).tolist(); json.dump(js,open('gen/fugen.json','w')); print('geschrieben, Ende',G[-3:].round(4).tolist())
