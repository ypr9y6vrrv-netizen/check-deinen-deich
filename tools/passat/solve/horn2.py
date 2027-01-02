from horn import *
g1,s1=fein('p02',[(1137,357),(1150,353.5),(1163,347),(1172,339.5),(1176,333),(1181,324)],w=4,sg=1.2,mode='edge-',smooth=3); print('p02 Kante',g1[::5].round(1).tolist(),s1[::5].round(0))
for m in ('edge+','edge-'):
    g2,s2=fein('p00',[(1072,298.7),(1060,297.5),(1048,295),(1037,290),(1029,283.5),(1021,274)],w=4,sg=1.2,mode=m,smooth=3); print('p00',m,g2[::5].round(1).tolist(),s2[::5].round(1))
