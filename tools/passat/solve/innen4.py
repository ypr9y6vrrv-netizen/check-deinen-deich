import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray
from innen3 import strahl
np.set_printoptions(suppress=True,precision=3,linewidth=160)
q=np.load('kam39.npy')
def z39(u,z): e,d=strahl(q,u); return e+d*((z-e[2])/d[:,2])[:,None]
def y39(u,y): e,d=strahl(q,u); return e+d*((y-e[1])/d[:,1])[:,None]
def r(ph,u,z=None,x=None,y=None):
    e,d=ray(C[ph],np.atleast_2d(np.array(u,float))); e=np.ravel(e); i,v=(2,z) if z is not None else (0,x) if x is not None else (1,y); return e+d*((v-e[i])/d[:,i])[:,None]
if __name__=='__main__':
    print('Haube Instrumente p02 bei z=-.72:\n',r('p02',[(905,318),(920,314),(940,305),(965,296),(990,291),(1010,290),(1030,289.5),(1050,291.5),(1070,296),(1085,302),(1100,310),(1113,320)],z=-.72))
    print('p03 Instrumentenhaube bei z=-.72\n',r('p03',[(322,340),(335,328),(345,324.5),(360,322),(370,323),(385,329),(398,337)],z=-.72))
    print('p03 Oberkante Tafel bei z=-.80\n',r('p03',[(345,320),(365,310),(380,309),(400,306),(430,297),(460,291),(480,288)],z=-.8))
    print('p02 Vorderkante Tafel (Scheibe) bei z=-.95\n',r('p02',[(600,311),(860,317),(905,318),(1000,329),(1060,331)],z=-.95))
    for n,u in (('Lüftung oben',[(735,432),(915,450),(1185,455),(1830,478)]),('Lüftung unten/Dekor oben',[(718,520),(1185,524),(1850,545)]),('Dekor unten',[(720,583),(1190,586),(1855,592)]),('Anzeige',[(805,572),(1145,576),(1138,757),(816,757)]),('Blende',[(762,565),(1190,588),(1160,765),(780,760)]),('Klima',[(838,785),(1103,785),(1098,868),(848,870)]),('Kombi',[(200,520),(260,425),(400,412),(600,420),(700,470),(735,520),(715,585)]),('Handschuhfach',[(1200,760),(1260,690),(1830,650),(1660,800)]),('Ende rechts',[(1828,478),(1858,592),(1850,700)])): print(n,'\n',z39(np.array(u,float),-.64))
    for n,u in (('Sitz Beifahrer vorn',[(1185,1030),(1400,1010),(1630,1008)]),('Sitz Fahrer vorn',[(190,1160),(450,1130),(720,1130)])): print(n,'\n',y39(np.array(u,float),.56))
    for n,u in (('Konsole oben',[(843,965),(1115,965),(1110,1140),(868,1140),(840,1180),(1170,1180),(880,1440),(1210,1440)]),): print(n,'\n',y39(np.array(u,float),.60))
    print('Spiegel',z39(np.array([(770,20),(1215,40),(1190,140),(800,110)],float),-.33))
    print('Kopfstützen hinten p03 (z=1.47)\n',r('p03',[(1277,290),(1290,255),(1310,246),(1390,246),(1412,258),(1420,290)],z=1.47))
