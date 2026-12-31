# Prüfbilder: show.py foto x0 y0 x1 y1 k aus teile... (teile: Funktionsnamen aus parts)
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import mesh, pickle
if __name__ == '__main__':
    from view import Scene, compare, CAM, MAT
    a = sys.argv; out = pickle.load(open(os.environ.get('OUT', '/tmp/claude-0/s/647633779765/scratchpad/passat/out.pkl'), 'rb')); S = Scene()
    MAT.update({'comb': (.46, .48, .52), 'lampG': (.20, .20, .22), 'paint': (.62, .02, .05), 'matt': (.045, .045, .05), 'gloss': (.02, .02, .024), 'seal': (.02, .02, .022), 'liner': (.012, .012, .014), 'redlens': (.42, .01, .02), 'led': (.95, .95, .95), 'silver': (.6, .62, .66), 'clear': (.5, .52, .55), 'plate': (.85, .85, .85), 'inner': (.10, .10, .11), 'lensR': (.20, .01, .02), 'lampK': (.07, .005, .012), 'lampD': (.02, .008, .01), 'tail': (.95, .10, .06), 'tail2': (.95, .16, .10), 'tail3': (.35, .02, .03), 'lampW': (.80, .82, .84), 'reflex': (.6, .05, .04), 'mirror': (.7, .72, .75), 'plateF': (.85, .85, .87), 'plateR': (.85, .85, .87), 'lampK2': (.10, .11, .12), 'trim': (.12, .12, .125), 'mglas': (.55, .60, .66)}); hide = set(filter(None, os.environ.get('HIDE', '').split(',')))
    for (m, sd), L in out.g.items():
        if m in hide: continue
        for V, N, F, uv in L: S.add(V, F, N, m, sd == 'B')
    S.build(); os.chdir('/tmp/claude-0/s/647633779765/scratchpad/passat'); jobs = ' '.join(a[1:]).split('/')
    for j in jobs: q = j.split(); compare(S, q[0], tuple(map(float, q[1:5])), float(q[5]), q[6], stack='h' if len(q) > 7 else 'v')
