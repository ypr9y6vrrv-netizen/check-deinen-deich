import os,sys,runpy,numpy as np
g=runpy.run_path('formlicht.py'); globals().update({k:v for k,v in g.items() if not k.startswith('__')})
z=np.load('formlicht.npz'); K=ges(z['K'],z['J'])
for ph,q in PH.items(): q['vis'],q['Lo'],q['d']=q['ab'](K)
N=nrm(K); N0=nrm(0*K); X=(P0+K[...,None]*e)
for t in map(float,sys.argv[1:]):
    i=int(round((t-tg[0])/dt)); print('t',t)
    for j in range(0,m,3):
        if not any(q['vis'][i*m+j] for q in PH.values()): continue
        s='  y%.3f |x|%.1f K%+5.1f Neig.alt%+5.1f neu%+5.1f '%(yg[j],-X[i,j,0]*1e3,K[i,j]*1e3,np.degrees(np.arcsin(N0[i,j,1])),np.degrees(np.arcsin(N[i,j,1])))
        for ph,q in PH.items():
            k=i*m+j; s+=' %s %s'%(ph,'%3d/%3d'%(1e3*q['Lo'][k],1e3*(feat(N[i,j:j+1],q['d'][k:k+1])@z['a_'+ph])[0]) if q['vis'][k] else '  -    ')
        print(s)
