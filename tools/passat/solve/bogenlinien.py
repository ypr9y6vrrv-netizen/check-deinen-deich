# gemessene Radlaufkanten (bogenfit.npz) als neue Linien ARF, ARF2, ARR, ARR2 in gen/lines.py eintragen
import numpy as np, re, sys
sys.path.insert(0,'gen'); from shapely.geometry import LineString
z=np.load('bogenfit.npz'); R=.0025; v=R*(1-np.sin(np.pi/4))
def linie(q,mit):     # gemessen wurde die Mitte der Rundung, die Linie liegt am Ende der Rundung
    p=q[:,:2]; d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; n=np.c_[-d[:,1],d[:,0]]; n*=np.sign(((np.array(mit)-p)*n).sum(1))[:,None]; return p+n*v
V=linie(z['vorn'],(1.479,.325)); H=linie(z['hinten'],(4.265,.325)); S=LineString([(1.15,.6485),(1.20,.6465),(1.30,.6434)]).intersection(LineString(V)); S=(S.x,S.y) if S.geom_type=='Point' else list(S.geoms)[0].coords[0]; print('Naht trifft Radlauf bei',np.round(S,4))
i=np.argmax(V[:,0]<S[0]); A=np.r_[[(1.8556,.3149)],V[:i:3],[S]]; B=np.r_[[S],V[i+1::3],[(1.0955,.322),(1.0918,.2932)]] if V[-1,1]>.325 else np.r_[[S],V[i+1::3],[(1.0918,.2932)]]
T=LineString([(4.65,.6755),(4.492,.652),(4.46,.6472)]).intersection(LineString(H)); T=(T.x,T.y); j=int(np.argmax(H[:,0]>T[0])); print('Naht hinten',np.round(T,4)); C=np.r_[H[:j:3],[T]]; D=np.r_[[T],H[j+2::3]]
D=D[D[:,1]>.352]; h=np.load('bogen3d_hh.npy'); h=h[(h[:,1]<.345)&(h[:,3]<.5)][:,:2]; D=np.r_[D,h]
f=lambda Q:'['+', '.join('(%.4f, %.4f)'%tuple(q[:2]) for q in Q)+']'
s=open('gen/lines.py').read()
for k,Q in (('ARF',A),('ARF2',B),('ARR',C),('ARR2',D)): s,c=re.subn(r'(?m)^%s = \[.*\]$'%k,lambda m:'%s = %s'%(k,f(Q)),s); assert c==1,k
s,c=re.subn(r'\(1\.2513, \.6454\)\]\n','(%.4f, %.4f)]\n'%S,s,count=1); print('SEAMF-Ende ersetzt',c)
s,c=re.subn(r'(?m)^SEAMR = \[\(4\.492, \.652\)','SEAMR = [(%.4f, %.4f)'%T,s); print('SEAMR-Anfang',c)
open('gen/lines.py','w').write(s)
