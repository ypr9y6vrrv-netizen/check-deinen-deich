import numpy as np, cv2, sys
sys.path.insert(0,'gen')
from innen3 import cam
q=np.load('kam39.npy'); e,R,f=cam(q); r=cv2.Rodrigues(R)[0].ravel(); np.save('kam_p39.npy',np.r_[r,-R@e,f,960,720,0.])
