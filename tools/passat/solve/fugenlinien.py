# endgültige Fugenlinien auf der neuen Haut → gen/fugen.json
from fugeA import *; import json
z=np.load('fugen3d.npz'); O={}
for k in 'ABC':
    q=z[k]; G=np.c_[q[:,0],q[:,1]]
    if k=='C':       # oben sieht nur p03 die Fuge deutlich: Sehstrahl auf die neue Haut legen
        g=np.c_[np.interp(q[:,1],*np.asarray(side.GC,float)[np.argsort(np.asarray(side.GC,float)[:,1])][:,[1,0]].T),q[:,1]]; uv,val=linie('p03',g); R=auf('p03',uv,g); a=np.interp(q[:,1],R[:,1],R[:,0])+.0013*2.0*0; w=np.clip((q[:,1]-.62)/.08,0,1); G[:,0]=q[:,0]*(1-w)+a*w; print('C Übergang: Unterschied beider Wege mm',((a-q[:,0])*1e3)[(q[:,1]>.55)&(q[:,1]<.72)][::8].round(1)); m=val>25; G=G[m|(G[:,1]<.95)]
    G[:,0]=gaussian_filter1d(G[:,0],2.0); O[k]=G[::3].round(5).tolist(); alt=np.asarray({'A':side.GA,'B':side.GB,'C':side.GC}[k],float); alt=alt[np.argsort(alt[:,1])]; d=(G[:,0]-np.interp(G[:,1],alt[:,1],alt[:,0]))*1e3; print('Fuge',k,len(O[k]),'Punkte, Verschiebung gegen bisher mm',d[::14].round(1).tolist())
json.dump(O,open('gen/fugen.json','w'))
