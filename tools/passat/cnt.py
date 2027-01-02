import sys, time; from mesh import Out; import side
A, ang, As, q = map(float, sys.argv[1:]); o = Out(); t = time.time(); side.side(o, A=A, ang=ang, As=As, q=q); print(A, ang, As, q, round(time.time() - t, 1), 's', o.tris(), [len(q[2]) for q in o.g[('paint', 'B')]])
