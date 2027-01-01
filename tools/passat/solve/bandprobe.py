import os,runpy,numpy as np
g=runpy.run_path('formlicht.py'); globals().update({k:v for k,v in g.items() if not k.startswith('__')})
z=np.load('formlicht.npz'); K=ges(z['K'],z['J']); N=nrm(0*K).reshape(-1,3); h=.01
for nm,(f,_),line in (('vorn',side.BF,L.BANDF),('hinten',side.BR,L.BANDR)):
    P=sp(P2_(line),.004); lb=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; c=P.mean(0)
    for fr in (.08,.2,.32,.44,.5,.56,.68,.8,.92):
        i=int(fr*len(P)); p=P[i]; tn=P[min(i+3,len(P)-1)]-P[max(i-3,0)]; tn/=np.linalg.norm(tn); nr=np.array([-tn[1],tn[0]]); nr*=np.sign(f.ev(*(p+nr*.01)))
        s=np.arange(-.05,.061,.006); Q=p+s[:,None]*nr; ii=np.round((Q-[tg[0],yg[0]])/[dt,dy]).astype(int); ok=(ii>=0).all(1)&(ii[:,0]<n)&(ii[:,1]<m); ix=ii[:,0].clip(0,n-1)*m+ii[:,1].clip(0,m-1)
        for ph,q in PH.items():
            a=z['a_'+ph]; v=q['vis'][ix]&ok; 
            if v.sum()<8: continue
            base=N[ix]; en=e.reshape(-1,3)[ix]; Tt=np.cross([0,1.,0],en); Tt/=np.linalg.norm(Tt,axis=1)[:,None]; A_=np.gradient(P0,dt,axis=0).reshape(-1,3)[ix]; Tt*=np.sign((Tt*A_).sum(1))[:,None]
            nk_=base-h*(nr[0]*Tt+nr[1]*np.array([0,1.,0])); nk_/=np.linalg.norm(nk_,axis=1)[:,None]; Jn=(feat(nk_,q['d'][ix])@a-feat(base,q['d'][ix])@a)/h
            print(nm,'%.2f t%.2f y%.2f'%(fr,*p),ph,'L',' '.join('%3d'%(1000*x) if o else ' --' for x,o in zip(q['Lo'][ix],v)),'| Modell %d'%(1000*(feat(base[6:7],q['d'][ix][6:7])@a)[0]),'dL/Grad innen %.1f'%(1000*Jn[len(Jn)//2]*np.pi/180))
