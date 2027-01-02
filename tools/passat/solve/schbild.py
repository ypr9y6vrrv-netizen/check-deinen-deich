import cv2,numpy as np
a=cv2.imread('sch_p02.png'); b=cv2.imread('sch_p03.png'); h=a.shape[0]//3; hb=b.shape[0]//3; L=[]
for im,H,x0,x1 in ((a,h,250,1750),(b,hb,150,1800)): L.append(np.vstack([cv2.resize(im[i*H+40:(i+1)*H-20,x0:x1],(1300,int((H-60)*1300/(x1-x0))),interpolation=cv2.INTER_AREA) for i in range(3)]))
m=max(x.shape[0] for x in L); cv2.imwrite('ma.png',np.hstack([cv2.copyMakeBorder(x,0,m-x.shape[0],0,4,cv2.BORDER_CONSTANT) for x in L]))
