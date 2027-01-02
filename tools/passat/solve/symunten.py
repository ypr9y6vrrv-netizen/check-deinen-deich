from symline import *
B=np.array([(.50,.6135),(.478,.6045),(.455,.6005),(.43,.5995),(.40,.5990),(.20,.5975),(0.001,.5965)])
Q,N,T,u=resample(B,26)
print('Fuge unten: y je x'); R={}
for p in ('p03','p12'):
    for s in (-1,1): e,g=find(p,s,Q,N,T,tailM,'dark',.008); R[p,s]=(Q+N*e[:,None],g)
for i in range(0,26,2): print('  x %.3f '%Q[i,0],' '.join('%s%s (%.4f,%.4f) %.0f'%(k[0],'L' if k[1]<0 else 'R',*R[k][0][i],R[k][1][i]) for k in R))
K=np.array([(.3812,.660),(.3617,.645),(.353,.6365),(.337,.631),(.318,.628),(.285,.6266),(.2,.6265),(0.001,.6265)])
Q,N,T,u=resample(K,26); print('Muldenkante unten'); R={}
for p in ('p03','p12'):
    for s in (-1,1): e,g=find(p,s,Q,N,T,tailM,'edge-' if p=='p12' else 'edge-',.006); R[p,s]=(Q+N*e[:,None],g)
for i in range(0,26): print('  x %.3f '%Q[i,0],' '.join('%s%s (%.4f,%.4f) %.1f'%(k[0],'L' if k[1]<0 else 'R',*R[k][0][i],R[k][1][i]) for k in R))
