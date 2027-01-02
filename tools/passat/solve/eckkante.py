# Bildkante der hinteren Ecken zeilenweise (Unterteilpixel), geführt von abgelesenen Stützpunkten; Differenz zum Modell
from eckumriss import *
from scipy.ndimage import gaussian_filter, median_filter
ROH={'p02':(1,[(341,1855.1),(360,1857.6),(380,1859.5),(400,1861.1),(420,1862.4),(440,1863.4),(460,1864.7),(470,1865.2),(480,1864.7),(490,1863.9),(500,1864.1),(505,1864.7),(512.5,1866.1),(517.5,1866.3),(525,1865.5)]),
     'p12':(-1,[(660,1583.6),(680,1586.4),(700,1589),(720,1591),(740,1593),(760,1594.8),(780,1596),(800,1597.6),(820,1598),(830,1597.1),(840,1596.1),(850,1596.2),(860,1596.6),(870,1598),(875,1599.3),(880,1599.7)]),
     'p03':(-1,[(440,1841.3),(460,1842),(480,1842.4),(500,1842.5),(520,1842.5),(530,1844),(540,1848),(550,1852),(560,1856),(570,1860),(580,1863),(590,1864),(600,1864.6),(611,1865),(620,1865.2),(640,1864.7),(650,1865),(660,1865.8),(668,1866.8),(675,1865.8)])}
def messen(ph):
    s,K=ROH[ph]; K=np.array(K,float); im,k=bild(ph); im=np.stack([gaussian_filter(im[...,c],(1.2*k,.25*k)) for c in range(3)],-1); out=[]
    for v in np.arange(K[0,0],K[-1,0]+.1,2.):
        g=np.interp(v,K[:,0],K[:,1]); xs=np.arange(g-9,g+9.01,.1); f=np.stack([cv2.remap(im[...,c].astype(np.float32),(xs*k+(k-1)/2).astype(np.float32)[None],np.full((1,len(xs)),v*k+(k-1)/2,np.float32),cv2.INTER_LINEAR)[0] for c in range(3)],-1)
        a=f[(xs>g-7)&(xs<g-2.5)].mean(0); b=f[(xs>g+2.)&(xs<g+6)].mean(0); w=(f-a)@(b-a)/max(1e-6,((b-a)**2).sum()); j=np.where((w[:-1]<.5)&(w[1:]>=.5))[0]; j=j[np.argmin(abs(xs[j]-g))] if len(j) else None
        x=xs[j]+(.5-w[j])/(w[j+1]-w[j])*.1 if j is not None else np.nan; out.append((v,x if abs(x-g)<2.6 else np.nan,g,np.linalg.norm(b-a)))
    o=np.array(out); m=np.isfinite(o[:,1]); z=np.interp(o[:,0],o[m,0],o[m,1]); z=median_filter(z,5,mode='nearest'); z=np.convolve(np.pad(z,2,mode='edge'),[.1,.2,.4,.2,.1],'valid'); return np.c_[o[:,0],z,o[:,2],o[:,3],o[:,1]]
if __name__=='__main__':
    R_={}
    for ph,(s,K) in ROH.items():
        o=messen(ph); M=modell(ph,s,o[:,0]); R_[ph]=np.c_[o,M]; print(ph,'Kante-Ablesung Mittel %.2f Streuung %.2f'%(np.mean(o[:,1]-o[:,2]),np.std(o[:,1]-o[:,2])))
        for r in R_[ph][::5]: print('  v %.0f Kante %.2f (abgelesen %.1f, roh %.1f, Kontrast %.0f)  Modell %.2f  Differenz %+.2f px  t %.3f y %.3f'%(r[0],r[1],r[2],r[4],r[3],r[5],r[5]-r[1],r[6],r[8]))
    np.savez('eckkante.npz',**R_)
