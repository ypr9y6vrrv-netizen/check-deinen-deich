# Korrekturkarte, Helligkeit Foto/Modell alt/neu und Querschnitte ansehen: formbild.py → ma.png
import sys,os,runpy; g=runpy.run_path('formlicht.py'); globals().update({k:v for k,v in g.items() if not k.startswith('__')})
z=np.load('formlicht.npz'); K=ges(z['K'],z['J']); f=lambda a: np.clip(np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055),0,1)*255
bild=lambda a: np.flipud(a.reshape(n,m).T); o=[cv2.resize(bild(np.clip(128+K*1e3*16,0,255)).astype(np.uint8),None,fx=2.4,fy=2.0)]
for ph,q in PH.items():
    q['vis'],q['Lo'],q['d']=q['ab'](K)
    for k in (None,0*K,K):
        if k is None: im=np.where(q['vis'],f(q['Lo']),0)
        else: N=nrm(k).reshape(-1,3); im=np.where(q['vis'],f(feat(N,q['d'])@z['a_'+ph]),0)
        o.append(cv2.resize(bild(im).astype(np.uint8),None,fx=2.4,fy=2.0))
for a in o: a[:2]=255
cv2.imwrite('ma.png',np.vstack(o)); print(o[0].shape,len(o))
for t in (1.5,2.1,2.5,2.9,3.3,3.7,4.3,4.7): i=int(round((t-tg[0])/dt)); print('t',t,' '.join('%.2f:%+.1f'%(yg[j],K[i,j]*1e3) for j in range(4,m,12)))
