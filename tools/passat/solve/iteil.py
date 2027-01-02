# Innenraumteile einzeln bauen und Dreiecke zählen, Fehler mit Zeile zeigen
import sys,os,traceback; sys.path.insert(0,os.path.abspath('gen')); os.chdir('gen')
import innen; from mesh import Out
for n in (sys.argv[1:] or ['tafel','lenkrad','konsole','tueren','saeulen','himmel','laderaum']):
    o=Out()
    try: getattr(innen,n)(o); t=o.tris(); print(n,sum(t.values()),t)
    except Exception: print(n,'FEHLER'); print(''.join(traceback.format_exc().splitlines(True)[-5:])[:900])
