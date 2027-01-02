import sys; src=open('formlicht.py').read().split("if __name__=='__main__':")[0]; ns={'__name__':'f'}; exec(compile(src,'formlicht.py','exec'),ns); import numpy as np
z5=np.load('formlicht.npz'); kg=ns['ges'](z5['K'],z5['J']); D0,tg,yg,L=ns['D0'],ns['tg'],ns['yg'],ns['L']; D=D0+kg
for t in map(float,sys.argv[1:] or (.87,.90,.94,.98,1.02,1.06,1.10,1.14,1.20)):
    i=int(round((t-tg[0])/.006)); hg=np.interp(t,[q[0] for q in L.HGAP],[q[1] for q in L.HGAP]); o=[]
    for y in np.arange(hg,hg-.075,-.006): o.append('%.3f:%.0f/%.0f'%(y,np.interp(y,yg,D0[i])*1e3,np.interp(y,yg,D[i])*1e3))
    print('t %.2f  y:D alt/neu mm  '%t,' '.join(o))
