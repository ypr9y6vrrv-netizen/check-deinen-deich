# Umriss p23 und Querschnitte über der Leuchte nach der Formrechnung
import sys; sys.argv=['x']
from lampspitze2 import *
import runpy
z5=np.load('formlicht.npz'); tg,yg=z5['tg'],z5['yg']; side.korr=lambda t,y: np.zeros(np.broadcast(t,y).shape)
import importlib, types
src=open('formlicht.py').read().split("if __name__=='__main__':")[0]; ns={'__name__':'f'}; exec(compile(src,'formlicht.py','exec'),ns)
kg=ns['ges'](z5['K'],z5['J']); P0,e,Y,T=ns['P0'],ns['e'],ns['Y'],ns['T']; P=P0+kg[...,None]*e; UR=np.load('p23umriss.npz')
for k,s in (('l',-1),('r',1)):
    uv=project(C['p23'],P[:190].reshape(-1,3)*np.array([s,1,1]))[0]; U=uv[:,0]*s; Q=UR[k]; o=[]
    for v in range(658,1100,14):
        g=np.where(np.abs(uv[:,1]-v)<2.2)[0]
        if len(g)<3: continue
        d=U[g]-np.interp(uv[g,1],Q[:,1],Q[:,0])*s; i=g[np.argmax(d)]; o.append('%d:%+.1f(t%.2f y%.2f)'%(v,-d.max(),T.ravel()[i],Y.ravel()[i]))
    print(k,' '.join(o))
def schnitt(t):
    i=int(round((t-tg[0])/.006)); hg=np.interp(t,[q[0] for q in L.HGAP],[q[1] for q in L.HGAP]); j=np.arange(len(yg)); y=yg; r=[]
    for a in np.arange(.70,hg+.004,.008): r.append('%.3f:%.0f/%.0f'%(a,-np.interp(a,y,P0[i,:,0])*1e3,-np.interp(a,y,P[i,:,0])*1e3))
    print('t %.2f Haubenfuge y %.3f |x| alt/neu: '%(t,hg),' '.join(r))
for t in (.86,.92,.98,1.04,1.10,1.20,1.40,1.55): schnitt(t)
