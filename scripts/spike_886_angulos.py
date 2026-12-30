"""Medidas de NED, Siena y PanSTARRS de las dieciocho del #886, en el formato de angulos_886.tsv.

  python3 scripts/spike_886_angulos.py <salida.tsv> [nombre...]
  python3 scripts/spike_886_angulos.py --identidad    qué objeto da NED por PGC y por los otros nombres, y a cuántos ″

Sin nombres, las dieciocho. La fila de HyperLEDA no la escribe: sale de pa_hyperleda.tsv. NED va en serie y
despacio, porque corta por ritmo; Siena y la imagen, en paralelo. Cada respuesta queda en $TMPDIR/spike_886/.
"""
import sys, os, re, json, time, subprocess, hashlib, urllib.parse, math, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
import spike_418_imagen as im
# grupo, nombre, alt, PGC con el que se pregunta a NED, ra, dec, lado del recorte (″)
LISTA='''886	A 1300-17	MCG -3-33- 30	PGC 45084	195.82167	-17.42194	688
886	NGC 848	MCG -2- 6- 36	PGC 8299	32.57250	-10.32000	235
886	MCG 0-12- 51	MCG 0-12- 51	PGC 15620	69.07792	-2.83194	304
886	A 0551+78	UGC 3373	PGC 18181	89.78167	78.50944	350
886	A 0255+05	MCG 1- 8- 27	PGC 11188	44.42292	6.02722	309
886	A 0327-04	MCG -1- 9- 43	PGC 13014	52.58000	-4.24306	164
886	NGC 2744	UGC 4757	PGC 25480	136.16167	18.45722	264
886	A 2022+05	UGC 11555	PGC 64652	306.30000	5.26306	354
886	A 1237-09	MCG -1-32- 35	PGC 42437	190.06667	-9.29917	180
886	A 1113+29A	MCG 5-27- 35	PGC 34376	169.04667	29.39028	75
886	NGC 2623	UGC 4509	PGC 24288	129.60083	25.75028	284
886	NGC 7594	MCG 2-59- 22	PGC 70992	349.54750	10.24611	88
886	A 1353+18	UGC 8839	PGC 49497	208.85333	17.79500	484
886	NGC 1670	MCG 0-13- 16	PGC 16107	72.42750	-2.76083	353
886	NGC 3654	UGC 6407	PGC 35025	171.04917	69.41250	176
886	MCG 0-36- 18	MCG 0-36- 18	PGC 50229	211.29667	-3.37000	387
886	UGC 7678	UGC 7678	PGC 41522	188.00250	39.83222	219
886	UGC 8872	UGC 8872	PGC 49635	209.32792	15.45806	410'''
C=os.environ['TMPDIR']+'/spike_886/'; os.makedirs(C,exist_ok=True)
def get(u,serie=False):
    f=C+hashlib.md5(u.encode()).hexdigest()
    if not os.path.exists(f):
        for k in range(40 if serie else 8):
            if serie: time.sleep(60 if k else 10)
            r=subprocess.run(['curl','-sS','--fail','--max-time','45',u],capture_output=True)
            # NED contesta 200 con un VOTable de error cuando está saturado: no es «sin medida»
            if r.returncode==0 and b'name="Error"' not in r.stdout: break
            print('  reintento',u[-40:],r.stderr[-60:] or r.stdout[-200:-60],file=sys.stderr,flush=True)
            if not serie: time.sleep(4)
        else: raise RuntimeError(u+' '+r.stderr.decode())
        open(f,'wb').write(r.stdout)
    return open(f,'rb').read()
def viz(q):
    for h in ('vizier.china-vo.org','vizier.idia.ac.za','vizier.cfa.harvard.edu')*2:
        f=C+'v'+hashlib.md5(q.encode()).hexdigest()
        if os.path.exists(f): return open(f,'rb').read().decode()
        r=subprocess.run(['curl','-sS','--fail','--max-time','30','https://'+h+'/viz-bin/asu-tsv?'+q],capture_output=True).stdout
        if b'\n#Table\t' in r and b'STDB_ERR' not in r:
            open(f,'wb').write(r); return r.decode()
    raise RuntimeError('VizieR: '+q)
def ned_pos(n):
    d=json.loads(get('https://ned.ipac.caltech.edu/srs/ObjectLookup?json='+urllib.parse.quote(json.dumps({"name":{"v":n}})),True))
    p=d.get('Preferred') or {}
    return p.get('Name'),(p.get('Position') or {}).get('RA'),(p.get('Position') or {}).get('Dec')
def cod(ref):
    if '2MASX' in ref: return '2MASS'
    if 'SDSS' in ref: return 'SDSS'
    if 'UGC' in ref: return 'UGC'
    if 'ESO' in ref: return 'ESO'
    if ref=='2003AJ....125..525J': return '2003AJ...'    # atlas grande de 2MASS, como en angulos_ned_418.tsv
    return ref
def tablas(b):
    r=ET.fromstring(b); ns=r.tag.split('}')[0]+'}' if '}' in r.tag else ''
    for t in r.iter(ns+'TABLE'):
        yield [f.get('name') or f.get('ID') for f in t.findall(ns+'FIELD')],[[(d.text or '').strip() for d in tr.findall(ns+'TD')] for tr in t.iter(ns+'TR')]
def ned_diam(n):
    b=get('https://ned.ipac.caltech.edu/cgi-bin/nph-datasearch?'+urllib.parse.urlencode({'search_type':'Diameters','of':'xml_main','objname':n}),True)
    out=[]; fuera=[]
    T=[t for t in tablas(b) if 'NED Position Angle' in t[0]]
    if not T: raise RuntimeError('NED contesta sin la columna del ángulo: '+n)
    for c,filas in T:
        i={k:c.index(k) for k in ('Refcode','NED Frequency','NED Axis Ratio','NED Position Angle','Frequency targeted')}
        for f in filas:
            pa,q,fr=f[i['NED Position Angle']],f[i['NED Axis Ratio']],f[i['NED Frequency']]
            ref=f[i['Refcode']]
            if not pa: continue
            # optico e infrarrojo: 3e11 a 3e15 Hz; fuera la copia del RC3
            if 'RC3' in ref or not fr or not 3e11<float(fr)<3e15: fuera.append((ref,f[i['Frequency targeted']],pa,q)); continue
            out.append((cod(ref),float(pa)%180,q,ref))
    return out,fuera
def siena(ra,dec,pgc):
    b=viz('-source=J/ApJS/269/3&-c=%.6f%s&-c.rs=15&-out.all'%(ra,urllib.parse.quote('%+.6f'%dec)))
    L=[l for l in b.split('\n') if l and not l.startswith('#')]
    if len(L)<4: return []
    c=[x.strip() for x in L[0].split('\t')]
    ip,iq=c.index('PA'),c.index('b/a'); lp,lq,sm=c.index('PA-LEDA'),c.index('b/a-LEDA'),c.index('SMA-Moment')
    out=[]
    for l in L[3:]:
        f=l.split('\t')
        if f[c.index('PGC')].strip()!=pgc: continue    # a 12,9″ de A 0255+05 está el otro núcleo de NGC 1128
        if not f[ip].strip(): continue
        copia=not f[sm].strip() or float(f[sm])<=0 or (float(f[ip])==float(f[lp] or -1) and float(f[iq])==float(f[lq] or -1))
        # la copia va sin b/a: así el arnés no la cuenta como medida
        out.append(('Siena',float(f[ip]),*(('','copia de HyperLEDA') if copia else (f[iq].strip(),'2023ApJS..269....3M')),float(f[0])))
    return sorted(out,key=lambda x:x[-1])[:1]
def imagen(ra,dec,lado):
    return im.angulo(*im.lee_fits(get(im.URL.format(ra,dec,lado/3600,im.N,im.N))))
def sep(a,b,c,d): return 3600*math.hypot((a-c)*math.cos(math.radians(b)),b-d)

# En NED, PGC 70992 es una entrada de notas sin medidas; la galaxia es esta, a 1,2″ de la posición del catálogo
EN_NED={'PGC 70992':'MCG +02-59-022'}
def una(l):
    g,n,a,obj,ra,dec,lado=l
    obj=EN_NED.get(obj,obj)
    pref,nra,ndec=ned_pos(obj)
    if nra is None: raise RuntimeError('NED no resuelve '+obj)
    filas,fuera=ned_diam(obj)
    return l,pref,sep(float(ra),float(dec),nra,ndec),(nra,ndec),filas,fuera
def identidad():
    for l in LISTA.split('\n'):
        g,n,a,obj,ra,dec,lado=l.split('\t')
        for x in dict.fromkeys((obj,EN_NED.get(obj,obj),n,a)):
            m=re.match(r'MCG +([+-]?\d+)- *(\d+)- *(\d+)$',x)
            pref,nra,ndec=ned_pos('MCG %+03d-%02d-%03d'%tuple(map(int,m.groups())) if m else x)
            print(n,'|',x,'->',pref,'' if nra is None else '%.1f″'%sep(float(ra),float(dec),nra,ndec),flush=True)
def main(sal,*nombres):
    L=[l.split('\t') for l in LISTA.split('\n')]
    L=[l for l in L if not nombres or l[1] in nombres or l[2] in nombres]
    N=[una(l) for l in L]
    with ThreadPoolExecutor(4) as ex:
        S=list(ex.map(lambda r: siena(*r[3],r[0][3].split()[1]),N))
        I=list(ex.map(lambda r: imagen(*r[3],float(r[0][6])),N))
    with open(sal,'w') as f:
        for r,s,i in zip(N,S,I):
            g,n,a=r[0][:3]
            print('#',n or a,'| NED:',r[1],'| a %.1f"'%r[2],'| fuera:',r[5],'' if i else '| la imagen no da ángulo')
            for x in r[4]: f.write('\t'.join([g,n,a,x[0],'%.1f'%x[1],x[2],x[3]])+'\n')
            for x in s: f.write('\t'.join([g,n,a,x[0],'%.1f'%x[1],x[2],x[3]])+'\n')
            if i: f.write('\t'.join([g,n,a,'imagen',str(i[0]),str(i[1]),'toca el borde' if i[3] else ''])+'\n')
if __name__=='__main__': identidad() if sys.argv[1:]==['--identidad'] else main(*sys.argv[1:])
