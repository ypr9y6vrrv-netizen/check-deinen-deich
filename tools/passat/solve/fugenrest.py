# Rest der Türfugen: Hauttiefe gegen die räumliche Messung und Lage in beiden Fotos
from fugeA import *
z=np.load('fugen3d.npz')
for k in 'ABC':
    q=z[k]; G={'A':side.GA,'B':side.GB,'C':side.GC}[k]; G=np.asarray(G,float); yy=q[:,1]; K=side.Dfen(q[:,0],yy)-side.Dfen(q[:,0],yy,0.); r=(K-q[:,2])*1e3; print('Fuge',k,'Haut minus Messung mm:',' '.join('%.2f:%+.1f'%(yy[i],r[i]) for i in range(0,len(yy),12)))
    g=np.c_[np.interp(yy,G[:,1],G[:,0]),yy]
    for ph in ('p02','p03'):
        uv,val=linie(ph,g); P=PATH.pos(g[:,0],side.Dring(g[:,0],yy)-.0013,yy); p=project(C[ph],P)[0]; T=np.gradient(uv,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; e=(p-uv); s=e[:,0]*-T[:,1]+e[:,1]*T[:,0]; print('    ',ph,'px:',' '.join('%.2f:%+.1f'%(yy[i],s[i]) if val[i]>8 else '%.2f: – '%yy[i] for i in range(0,len(yy),12)))
