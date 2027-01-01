import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from tri import C,project,ray
from tail import TAIL, Fz, zlow
X,Y=np.meshgrid(np.linspace(-.6,.6,601),np.linspace(.60,.80,301)); a=TAIL(np.abs(X),Y); ax=np.abs(X); b=Fz(ax,Y)+np.maximum(0,.6265-Y)*2+np.maximum(0,ax-.5)*.15
g=cv2.resize((a-b).astype(np.float32),None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC); cn,_=cv2.findContours((g>0).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
L=[]
for c in cn:
    c=c[:,0].astype(float); m=(c[:,0]>2)&(c[:,0]<g.shape[1]-3)&(c[:,1]>2)&(c[:,1]<g.shape[0]-3); p=np.c_[-.6+(c[:,0]+.5)/4*.002-.001,.60+((c[:,1]+.5)/4-.5)*.2/300]; 
    for q in np.split(p,np.where(np.diff(m.astype(int))!=0)[0]+1):
        if len(q)>40 and abs(q[:,0]).max()<.595 and q[:,1].min()>.601 and q[:,1].max()<.799: L.append(q)
print(len(L),[q[::max(1,len(q)//14)].round(3).tolist() for q in L][:3])
def draw(ph,x0,y0,x1,y1,k,out,extra=()):
    im=cv2.imread(f'ref/{ph}_1920.jpg')[y0:y1,x0:x1]; im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
    for p in L:
        uv=project(C[ph],np.c_[p,TAIL(np.abs(p[:,0]),p[:,1])])[0]; cv2.polylines(im,[np.int32((uv-[x0,y0]+.5)*k*8)],False,(0,0,255),1,cv2.LINE_AA,3)
    for p in extra:
        uv=project(C[ph],p)[0]; cv2.polylines(im,[np.int32((uv-[x0,y0]+.5)*k*8)],False,(0,200,0),1,cv2.LINE_AA,3)
    cv2.imwrite(out,im)
if __name__=='__main__':
    draw('p03',1260,470,1800,620,3.5,'t1.png'); draw('p12',700,730,1560,900,2.2,'t2.png')
