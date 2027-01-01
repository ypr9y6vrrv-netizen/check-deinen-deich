# Leuchtendetails, Trennfuge und Umriss auf die neuen Flächen übertragen und in gen/ schreiben
import re,json,pickle,numpy as np
from lampconv import conv
from skin import *
E3=np.array([-5.32,1.45,9.02])
ro=pickle.load(open('ring_v2.pkl','rb')); rn=pickle.load(open('ring.pkl','rb')); tn=pickle.load(open('skin.pkl','rb'))['tail']
f1=lambda f,t,y: float(f.val(np.array([t]),np.array([y]))[0])
def pos(f,t,y): d=f1(f,t,y); c,n=PATH.at(np.array([t])); p=(c+n*d)[0]; return np.array([-p[0],y,p[1]])
def cring(t,y):
    P=pos(ro,t,y); r=P-E3; r/=np.linalg.norm(r); u=np.array([t,y])
    for _ in range(12):
        F=lambda u: np.cross(r,pos(rn,*u)-E3); a=F(u); h=1e-4; J=np.c_[(F(u+[h,0])-a)/h,(F(u+[0,h])-a)/h]; u=u-np.linalg.lstsq(J,a,rcond=None)[0]
    return u
mx=[0,0]
def rep(m):
    a,b=float(m.group(1)),float(m.group(2))
    if 4.9<a<5.4 and .8<b<1.01: q=cring(a,b); mx[0]=max(mx[0],abs(q-[a,b]).max()); return '(%.4f, %.4f)'%tuple(q)
    if .37<a<.64 and .84<b<1.01: q=conv(a,b); mx[1]=max(mx[1],abs(np.array(q)-[a,b]).max()); return '(%.4f, %.4f)'%tuple(q)
    return m.group(0)
p='gen/lampr.py'; s=open('gen_bak1/lampr_v2.py').read(); i=s.index('    # --- äußerer Teil'); h,b=s[:i],s[i:]
b=re.sub(r'\((\d*\.\d+), (\d*\.\d+)\)',rep,b); print('größte Verschiebung mm Ring/Klappe',np.array(mx)*1000)
# Rippen und Stege der Klappe (Dreiergruppen)
g=lambda x,y: conv(x,y)[0]
b=b.replace('((.5735, .5400, 9), (.5300, .4910, 10))','((%.4f, %.4f, 9), (%.4f, %.4f, 10))'%tuple(g(x,.91) for x in (.5735,.5400,.5300,.4910)))
b=b.replace('((.590, .866, .884), (.576, .866, .884), (.562, .866, .884), (.548, .868, .884))','(%s)'%', '.join('(%.4f, %.3f, .884)'%(g(x,.875),y) for x,y in ((.590,.866),(.576,.866),(.562,.866),(.548,.868))))
# Trennfuge
ss=np.array(json.load(open('sym_split.json'))); ss=ss[(ss[:,1]<.957)&(ss[:,1]>.858)][::-1][:,:2]; X=np.r_[[(.6124,.9934),(.6117,.9870),(.6120,.9800),(.6134,.9720),(.6142,.9640)],ss,[(.6064,.8528)]]
z=tn.val(X[:,0],X[:,1]); t,d=td(np.c_[-X[:,0],X[:,1],z])[::2]; spl='['+', '.join('(%.4f, %.4f)'%q for q in zip(t,X[:,1]))+']'; splx='['+', '.join('(%.4f, %.4f)'%tuple(q) for q in X)+']'
h=re.sub(r'SPL = \[.*?\]\n',lambda m:'SPL = '+spl+'\n',h); open(p,'w').write(h+b)
# Umriss in der Klappe
li=np.array(json.load(open('sym_li.json'))); li=li[(li[:,0]<.598)]; L=LineString(li).simplify(.00025) if 0 else li[::5]
q=np.r_[L,li[-1:]]; lam='[(.6124, .9934, 1), '+', '.join('(%.4f, %.4f)'%tuple(v) for v in q)+', (.6064, .8528, 1)]'
p='gen/tail.py'; s=open(p).read(); s=re.sub(r'LAMP_I = \[.*?\]( +#[^\n]*)',lambda m:'LAMP_I = '+lam+m.group(1)+'\nSPLX = '+splx+'      # Trennfuge Klappe/Seitenleuchte (|x|, y)' if 'SPLX' not in s else 'LAMP_I = '+lam+m.group(1),s,count=1); open(p,'w').write(s); print('SPL',spl); print('LAMP_I',lam)
p='gen/lines.py'; s=open('gen_bak1/lines_v2.py').read()
s=s.replace('(5.1495, .9993), (5.235, .9984), (5.3025, .9966), (5.415, .9912)','(5.1495, .9990), (5.235, .9976), (%.4f, .9934), (5.415, .9880)'%t[0]).replace('(5.397, .8544), (5.352, .8521), (5.235, .85), (5.10, .849), (5.046, .8477, 1), (5.0235, .8805), (4.9988, .9165), (4.9695, .957)]','(5.397, .8556), (%.4f, .8528), (5.235, .8515), (5.10, .8505), (5.0466, .8492, 1), (5.0246, .8813), (4.9999, .9173), (4.9706, .9577)]'%t[-1]); open(p,'w').write(s)
