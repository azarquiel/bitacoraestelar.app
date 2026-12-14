"""Diagnósticos de las corridas del spike de forma de NGC 1931 (ADR 0058, #798).

Fuente de las cifras de las secciones «Diagnóstico» de
simulador_ocular/docs/validacion/ngc1931_forma_798.md. Datos: los de
spike_ngc1931_forma.py en .tmp/datos798. Uso:
  .tmp/venv/bin/python -I scripts/spike_ngc1931_forma_diag.py
"""
import sys, os, csv
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spike_ngc1931_forma as S, numpy as np
from scipy import ndimage

p, ps1, wcs, iph, wi, est = S.cargar('.tmp/datos798')
esc = p['escalaAs']
conG = [e for e in est if e[2] is not None]  # corrida 1: máscara solo con G

def corrida1():
    """Corrida 1: estrellas junto al pico IPHAS, núcleo tapado, registro."""
    pos = wcs.wcs_world2pix([[e[0],e[1]] for e in conG],0)
    d=[(np.hypot(x-155,y-283)*esc, e[2], S.radio_mascara_as(e[2])) for (x,y),e in zip(pos,conG)]
    d.sort(); print(d[:4])
    c=wcs.wcs_world2pix([[S.RA,S.DEC]],0)[0]; print('centro',c, 'dist pico',np.hypot(155-c[0],283-c[1])*esc)
    c=wcs.wcs_world2pix([[S.RA,S.DEC]],0)[0]
    yy,xx=np.mgrid[0:519,0:519]; r=np.hypot(xx-c[0],yy-c[1])*esc
    pos=wcs.wcs_world2pix([[e[0],e[1]] for e in conG],0)
    tap=np.zeros((519,519),bool); anchos=[]
    for (x,y),e in zip(pos,conG):
        rr=S.radio_mascara_as(e[2]); tap|=np.hypot(xx-x,yy-y)*esc<=max(rr,esc)
        if rr>10 and np.hypot(x-c[0],y-c[1])*esc<90: anchos.append((round(np.hypot(x-c[0],y-c[1])*esc,1),e[2],round(rr,1)))
    print('tapado <43":',tap[r<43].mean().round(3),' <1.5\':',tap[r<90].mean().round(3)); print('discos >10" a <1.5\':',sorted(anchos))
    for f in csv.DictReader(open('.tmp/datos798/gaia.csv')):
        if not f['phot_g_mean_mag']:
            x,y=wcs.wcs_world2pix([[float(f['ra']),float(f['dec'])]],0)[0]; print('sin G en',x.round(1),y.round(1))
    ir=S.reproyectar(iph,wi,wcs,(519,519)); print('NaN ir dentro 1.5\':',np.isnan(ir[r<90]).mean().round(3))
    # registro: 10 más brillantes dentro del parche
    br=sorted([(e[2],x,y) for (x,y),e in zip(pos,conG) if 10<x<509 and 10<y<509 and np.isfinite(ir[int(y),int(x)])])[:10]
    for g,x,y in br:
        sub=ir[int(y)-6:int(y)+7,int(x)-6:int(x)+7]
        if np.isnan(sub).any(): continue
        j=np.unravel_index(np.argmax(sub),sub.shape); print('G%.1f off_px dx=%d dy=%d'%(g,j[1]-6+int(x)-x,j[0]-6+int(y)-y))

def corrida2():
    """Corrida 2: el hueco de 4,5–6″ abre muesca; centro del hueco frente al umbral."""
    fi,_=S.fondo_iphas(iph,wi); ir=S.reproyectar(iph,wi,wcs,ps1.shape)
    il,_,_=S.quitar_estrellas(ir,wcs,est,esc,fi); ref=S.medir(il,fi,wcs,esc)
    for rh in (4.5,5.0,6.0):
        img=S.disco_a_fondo(il,ref['px'],ref['py'],rh/esc,fi); m=S.medir(img,fi,wcs,esc)
        s=S.suavizar(img,S.SIGMA_AS/esc)-fi
        yy,xx=np.mgrid[0:519,0:519]; d=np.hypot(xx-ref['px'],yy-ref['py'])
        print(rh,'pico nuevo',m['px'],m['py'],'a %.1f″ del viejo'%(np.hypot(m['px']-ref['px'],m['py']-ref['py'])*esc),
              'pico %.0f vs %.0f'%(m['pico'],ref['pico']),'r_eq %.1f'%m['r_eq_as'],
              'centro hueco/umbral %.2f'%(s[ref['py'],ref['px']]/(0.5*m['pico'])))

def corrida4():
    """Corrida 4: estrellas junto a los picos PS1 e IPHAS."""
    ra,dec,g=[np.array(x,float) for x in zip(*[(e[0],e[1],e[2] if e[2] is not None else 99) for e in est])]
    x,y=wcs.wcs_world2pix(np.column_stack([ra,dec]),0).T
    for nom,(px,py) in {'PS1':(222,262),'IPHAS':(167,270)}.items():
        d=np.hypot(x-px,y-py)*esc; i=np.argsort(d)[:3]
        print(nom,[('%.1f″'%d[j],'G=%.1f'%g[j]) for j in i], 'sep picos %.1f″'%(np.hypot(222-167,262-270)*esc))

for f in (corrida1, corrida2, corrida4):
    print('==', f.__name__); f()
