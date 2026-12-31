# gemessene Punkte und Linien (linke Wagenseite, m)
import json, pickle, numpy as np
R = {k: np.array(v[0]) for k, v in json.load(open('rows.json')).items()}; R['tgGapU'] = np.array(json.load(open('tgGapU2.json'))); RC = {k: np.array(v[1]) for k, v in json.load(open('rows.json')).items()}
F = pickle.load(open('f3.pkl', 'rb')); S2 = pickle.load(open('s2.pkl', 'rb')); X, CAM = S2['X'], S2['C']
E = dict(sensO=(-.740,.520,-2.040), towUL=(-.519,.504,-2.198), towLR=(-.447,.438,-2.232), hlLowOut=(-.855,.652,-1.829), lipArchT=(-.894,.284,-1.784), lipArchB=(-.845,.181,-1.772), lipKink1=(-.852,.275,-1.899), lipKink2=(-.866,.264,-1.954), wingEnd=(-.856,.291,-1.913),
 reflIT=(-.377,.425,2.495), reflIB=(-.396,.408,2.495), reflO=(-.702,.420,2.359), recT=(-.527,.795,2.387), recB=(-.364,.641,2.416), tgCor=(-.465,.603,2.377), creG=(-.603,.798,2.358))
PLAN = [(0,-2.262),(.15,-2.260),(.303,-2.252),(.447,-2.232),(.519,-2.203),(.60,-2.150),(.68,-2.092),(.74,-2.040),(.80,-1.955),(.855,-1.845),(.89,-1.74),(.912,-1.63)]
