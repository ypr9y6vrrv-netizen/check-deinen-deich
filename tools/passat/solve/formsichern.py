# Ergebnis der Formrechnung als kleine Datendatei für den Generator
import numpy as np, os
z=np.load('formlicht.npz'); K=np.clip(np.round(z['K']*1e5),-32000,32000).astype(np.int16)
np.savez_compressed('gen/form.npz',tg=z['tg'],yg=z['yg'],K=K,J=z['J'].round(5),kn=z['kn'].round(5),kz=z['kz'],RV=z['RV'].round(5),RH=z['RH'].round(5)); print('form.npz',os.path.getsize('gen/form.npz')//1024,'KB')
