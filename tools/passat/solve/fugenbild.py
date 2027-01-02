# Fugen A/B/C (neu rot, alt blau) über die Fotos legen: unten und oben
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2, side as S, json; sys.path.append('.'); from tri import C, project
from geo import *
CURA={k:np.asarray(json.load(open('gen/curves.json')) ['gap'+k] if False else S.CUR['gap'+k],float)[:,:2] for k in 'ABC'}
def pz(ph,G): P=PATH.pos(G[:,0],S.Dring(G[:,0],G[:,1]),G[:,1]); return project(C[ph],P)[0]
def aus(ph,x0,y0,x1,y1,k,linien=True):
    im=cv2.imread(f'ref/{ph}_3840.jpg'); a=cv2.resize(im[int(y0*2):int(y1*2),int(x0*2):int(x1*2)],None,fx=k/2,fy=k/2,interpolation=cv2.INTER_CUBIC)
    if linien:
        for G,c in ((S.GA,(0,0,255)),(S.GB,(0,0,255)),(S.GC,(0,0,255)),(CURA['A'],(255,90,0)),(CURA['B'],(255,90,0)),(CURA['C'],(255,90,0))):
            uv=pz(ph,np.asarray(G,float)); q=((uv-[x0,y0])*k).round().astype(int); cv2.polylines(a,[q.reshape(-1,1,2)],False,c,1,cv2.LINE_AA)
    return a
import ast
T=[]
for z in sys.argv[1:]:
    f=z.split(); T.append(aus(f[0],*map(float,f[1:5]),float(f[5])))
h=max(t.shape[0] for t in T); T=[np.vstack([t,np.zeros((h-t.shape[0],t.shape[1],3),np.uint8)]) for t in T]; cv2.imwrite('ma.png',np.hstack(T)); print(T[0].shape,np.hstack(T).shape)
