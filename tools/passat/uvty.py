# Bildpunkte eines Fotos auf die Haut werfen: uvty.py foto u,v ... -> (t, y)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import numpy as np; from side import fend; from tri import C, project; from scipy.optimize import least_squares
def uvty(ph, uv, t0=.8, y0=.65, S=fend): return least_squares(lambda q: project(C[ph], S(np.array([q[0]]), np.array([q[1]]), 0., True))[0][0] - uv, [t0, y0], diff_step=1e-5).x
if __name__ == '__main__':
    for q in sys.argv[2:]: print(q, uvty(sys.argv[1], np.array([float(v) for v in q.split(',')])).round(4))
