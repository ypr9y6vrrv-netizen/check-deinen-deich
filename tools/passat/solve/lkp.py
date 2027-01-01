src=open('formlicht.py').read().split("if __name__=='__main__':")[0]; ns={'__name__':'f'}; exec(compile(src,'formlicht.py','exec'),ns); import numpy as np
z5=np.load('formlicht.npz'); kg=ns['ges'](z5['K'],z5['J']); LK=ns['LK']; tg,yg=ns['tg'],ns['yg']
i=np.round((LK[:,:2]-[tg[0],yg[0]])/[.006,.004]).astype(int)
for q,(a,b) in list(zip(LK,i))[::25]: print('t %.3f y %.3f soll %+.1f ist %+.1f  anker %.0f ziel %+.1f'%(q[0],q[1],(q[2]-q[3])*1e3,kg[a,b]*1e3,ns['anker'][a*ns['m']+b],ns['ziel'][a*ns['m']+b]*1e3))
