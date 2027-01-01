# nur den Schacht bauen (schnell), zum Ausprobieren
import sys,os,pickle,time; os.chdir('./gen'); sys.path[:0]=['.','..']
t=time.time(); import front; from front import *; from nebel import *
out=Out(); bl=sp(BLKO,.006); wt=sp(WTOP,.008); nebel(out,2.8e-4,bl,wt); print(out.stat() if hasattr(out,'stat') else {k:sum(len(x[2]) for x in v) for k,v in out.g.items()}, round(time.time()-t,1),'s'); pickle.dump(out,open('../out_nb.pkl','wb'))
