# Fichas del banco DSO cuyo parche o campo vecino toca una de las dieciocho galaxias o de sus cinco compañeras posibles.
# Uso: python3 scripts/spike_886_banco.py. Sin red.
import json,glob,math,os
from spike_886_angulos import LISTA
L=[l.split('\t') for l in LISTA.split('\n')]
G=[(x[1],float(x[4]),float(x[5]),float(x[6])/2) for x in L]    # radio: 4 r_e
import gen_galaxias as g
for c in g.lee_tsv(g.SRC_DEBILES)+g.lee_mb(g.SRC_DEBILES_MB):
    k=(g.limpia_nombre(c[0]),g.limpia_nombre(c[1]))
    if set(k)&{'UGC 6292','MCG 5-27- 36','MCG 5-27- 37','IC 1478','UGC 12485','MCG 0-12- 54'}:
        G.append((k[0] or k[1],g.sex_a_grados(c[2],True),g.sex_a_grados(c[3],False),120.))
F=[x for x in (json.load(open(f)) for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','simulador_ocular/dso/*.json'))) if 'ladoArcmin' in x]
print(len(F),'fichas,',sum('vecino' in f and bool(f['vecino']) for f in F),'con vecino;',len(G),'galaxias')
n=0; cerca=[]
for f in F:
    for q,caja,lado in (('parche',f,f['ladoArcmin']),('vecino',f.get('vecino') or None,(f.get('vecino') or {}).get('ladoArcmin'))):
        if not caja: continue
        for nom,ra,dec,r in G:
            dx=abs((ra-caja['ra']+180)%360-180)*math.cos(math.radians(caja['dec']))*60; dy=abs(dec-caja['dec'])*60
            d=max(dx,dy)-lado/2-r/60
            cerca.append((d,f['nombre'],q,nom))
            n+= d<=0
print('tocadas:',n); print('las cinco más cercanas (arcmin desde el borde):'); [print('  %.1f %s %s %s'%x) for x in sorted(cerca)[:5]]
