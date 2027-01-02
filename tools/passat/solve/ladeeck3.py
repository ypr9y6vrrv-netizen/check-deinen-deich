# Ecke: Stoßfängerkante E = Klappenkante + Spalt g quer + h' nach hinten (Entformungsrichtung); h' je Höhe aus p03, p11, p20
import sys; sys.path.insert(0,'gen'); import numpy as np
from ladefit import *
L=np.load('ladeecke.npz'); T,n1,Nt=L['T'],L['n1'],L['Nt']; np.set_printoptions(linewidth=200,suppress=True,precision=1); kk=np.where(T[:,1]>.601)[0]
VB=dict(p03=(-.4,-.1),p11=(-.6,.3),p20=(1.1,-1.0))      # Kameraversatz im Bild, aus der Klappenkante (klapploes.py)
def mess(i):
    A=[];w=[];n_=[]
    for ph,se,c0 in PH:
        X=z[ph+'_E']-VB[ph]; a=pj(ph,np.array([T[i],T[i+1],T[i]+[.001,0,0],T[i]+[0,.001,0],T[i]+[0,0,.001],T[i]+n1[i]*1e-3]),se); t=a[1]-a[0]; t/=np.linalg.norm(t); n=np.array([-t[1],t[0]]); n*=np.sign(n@(a[5]-a[0])); m=(X-a[0])@t; j=np.where(abs(m)<9)[0]
        if len(j)<2: continue
        o=j[np.argsort(m[j])]; A.append([(a[k]-a[0])@n for k in (2,3,4)]); w.append(np.interp(0,m[o],((X[o]-a[0])@n))); n_.append(ph)
    return np.array(A),np.array(w),n_
if __name__=='__main__':
    for y0 in (.69,.685,.68,.675,.67,.665,.66,.655,.65,.645,.64,.635,.63,.625,.62,.615,.61,.606):
        i=kk[abs(T[kk,1]-y0).argmin()]; A,w,n_=mess(i)
        if len(w)<1: continue
        o='y %.3f T %s n1 %s '%(T[i,1],(T[i]*1e3).round(0),n1[i].round(2))
        for g in (.0038,.0047): r=w-A@(n1[i]*g*1e3); b=A[:,2]; W=1/np.array([dict(p03=.5,p11=.4,p20=.5)[q] for q in n_])**2; h=(W*b*r).sum()/((W*b*b).sum()+1/25.**2); o+='| g %.1f: h %.1f Rest %s '%(g*1e3,h,(r-b*h))
        print(o,n_,'px je mm nach hinten',b.round(2))
