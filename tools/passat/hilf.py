# Messhilfen: Heckfläche von hinten gesehen (a = nach rechts)
from top import *
tailM = Surf(lambda a, b: tailS.pos(-np.asarray(a, float), b), tailS.ref)
from tail import lowT as _lT
lowM = Surf(lambda a, b: _lT.pos(-np.asarray(a, float), b), _lT.ref)
