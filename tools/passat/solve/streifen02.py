# Helligkeit im Streifen zwischen Haubenfuge und Leuchte: Foto p02 gegen Vorhersage
import sys; src=open('formlicht.py').read().split("if __name__=='__main__':")[0]; ns={'__name__':'f'}; exec(compile(src,'formlicht.py','exec'),ns); import numpy as np
L,T,Y,tg,yg=ns['L'],ns['T'],ns['Y'],ns['tg'],ns['yg']; hg=np.interp(tg,[q[0] for q in L.HGAP],[q[1] for q in L.HGAP])
for f in sys.argv[1:]:
    z5=np.load(f); kg=ns['ges'](z5['K'],z5['J']); q=ns['PH']['p02']; v,Lo,d=q['ab'](kg); N=ns['nrm'](kg).reshape(-1,3); pr=ns['feat'](N,d)@z5['a_p02']; v=v.reshape(T.shape); Lo=Lo.reshape(T.shape); pr=pr.reshape(T.shape); print(f,'K max',(kg.max()*1e3).round(1)); D=ns['D0']+kg
    for t in (.90,.94,.98,1.02,1.06,1.10,1.14,1.20,1.30):
        i=int(round((t-tg[0])/.006)); o=[]
        for y in np.arange(hg[i]-.006,hg[i]-.075,-.006):
            j=int(round((y-yg[0])/.004)); o.append('%s/%.2f(%.1f)'%('%.2f'%Lo[i,j] if v[i,j] else ' -- ',pr[i,j],(D[i,j]-D[i,j+1])*250))
        print('  t %.2f foto/rechnung(dD/dy) '%t,' '.join(o))
