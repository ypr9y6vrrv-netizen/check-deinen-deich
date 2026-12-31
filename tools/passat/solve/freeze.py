# gelöste Flächen und Messlinien in eine einzige Datei einfrieren (ohne Fotos, ohne Kameras)
import json, pickle, numpy as np
from skin import R, F, td, GAPS; from base import BASE; from dat import X, E; from geo import FOLDS
q = pickle.load(open('skin.pkl', 'rb')); q['ring'] = pickle.load(open('ring.pkl', 'rb')); out = {'plan': BASE, 'folds': FOLDS, 'fields': {}}
for n, f in q.items(): out['fields'][n] = dict(s=[float(f.s[0]), float(f.s[-1]), len(f.s)], sub=f.sub, rows=np.round(f.rows * 1e5).astype(int).tolist(), D=np.round(f.D * 1e5).astype(int).tolist())
c = {}
for k, v in R.items(): c[k] = np.round(v, 5).tolist()
for g, (y, t, e, D) in json.load(open('gapx.json')).items(): c['gap' + g] = np.round(np.c_[t, y][::14], 5).tolist()
for k in ('archF', 'archR'): P, n = F[k]; c[k] = np.round(P[n > 1], 5).tolist()
out['curves'] = c; out['points'] = {k: np.round(np.asarray(v), 5).tolist() for k, v in {**{k: v for k, v in X.items()}, **E}.items()}
json.dump(out, open('gen/measured.json', 'w'), separators=(',', ':')); import os; print(os.path.getsize('gen/measured.json'))
