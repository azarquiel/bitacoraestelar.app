"""Regla de forma de NGC 1931: ¿PS1 g o IPHAS Hα? (ADR 0058 del simulador, #798).

Aplica, sin tocar nada, el prerregistro de
simulador_ocular/docs/adr/0058-ngc-1931-abre-sin-medir-como-nebulosa-aproximada.md:
primero los casos malos y la potencia sobre IPHAS, y solo si la regla los
rechaza, la medida de PS1.

Datos (no van al repo):
  node scripts/spike_ngc1931_forma_bajar.js DIR/ps1_g.json
  curl -o DIR/r598669-1.fits.fz http://www.igapsimages.org/data/images/r598/r598669-1.fits.fz
  DIR/gaia.csv: ra,dec,phot_g_mean_mag de gaia.dr3lite (TAP de GAVO), cono 3,1′
    alrededor de (82,85563, 34,24656), sin corte en G.
Uso: python scripts/spike_ngc1931_forma.py DIR [--corrida1]  (necesita numpy, scipy, astropy)
  --corrida1 repite la corrida 1 (máscara ps1RadioMascaraAs(G), solo filas con G).
  --corrida2 repite la corrida 2 (disco de 3″, hueco solo si está encerrado).
  --corrida3 repite la corrida 3 (hueco por envolvente, sin condición de profundidad).
"""
import base64
import csv
import json
import math
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage
from scipy.spatial import Delaunay

RA, DEC = 82.85563, 34.24656
SEEING, MAG_REF, MASC_MAX = 1.1, 22.0, 60.0   # PS1.seeingAs, mascaraMagRef, mascaraMaxAs
SIGMA_AS = 2.0
R_PICO_ARCMIN = 1.5
UMBRAL = 0.5
AREA_HUECO = 16
TOL = 0.30
R_FIJO_AS = 3.0   # enmienda 1 del ADR 0058; con --corrida1, ps1RadioMascaraAs(G)
CORRIDA1 = '--corrida1' in sys.argv
CORRIDA2 = CORRIDA1 or '--corrida2' in sys.argv   # hueco solo encerrado (antes de la enmienda 2)
CORRIDA3 = CORRIDA2 or '--corrida3' in sys.argv   # hueco sin condición de profundidad (antes de la enmienda 3)
HONDO = 0.5  # enmienda 3: mínimo del hueco ≤ HONDO × umbral


def radio_mascara_as(g):  # ps1RadioMascaraAs
    r = SEEING * 10 ** (0.4 * (MAG_REF - g) / 3)
    return max(SEEING, min(MASC_MAX, r))


def cargar(d):
    p = json.load(open(d + '/ps1_g.json'))
    img = np.frombuffer(base64.b64decode(p['datos']), dtype='<f4').reshape(p['alto'], p['ancho']).astype(float)
    w = p['wcs']
    wcs = WCS(naxis=2)
    wcs.wcs.ctype = ['RA---TAN', 'DEC--TAN']
    wcs.wcs.crval = [w['ra0'], w['dec0']]
    wcs.wcs.crpix = [w['x0'] + 1, w['y0'] + 1]
    wcs.wcs.cdelt = [w['gx'], w['gy']]
    hd = fits.open(d + '/r598669-1.fits.fz')
    h = next(x for x in hd if x.data is not None)
    iph = h.data.astype(float)
    wi = WCS(h.header)
    estrellas = []
    for f in csv.DictReader(open(d + '/gaia.csv')):
        g = float(f['phot_g_mean_mag']) if f['phot_g_mean_mag'] else None
        if g is not None or not CORRIDA1:
            estrellas.append((float(f['ra']), float(f['dec']), g))
    return p, img, wcs, iph, wi, estrellas


def fondo_iphas(iph, wi):
    yy, xx = np.mgrid[0:iph.shape[0], 0:iph.shape[1]]
    c = wi.wcs_world2pix([[RA, DEC]], 0)[0]
    esc = abs(wi.proj_plane_pixel_scales()[0].to_value('arcsec'))
    r = np.hypot(xx - c[0], yy - c[1]) * esc / 60
    sel = (r >= 4) & (r <= 6) & np.isfinite(iph)
    cobertura = sel.sum() * (esc / 60) ** 2 / (math.pi * (36 - 16))
    return float(np.median(iph[sel])), cobertura


def reproyectar(iph, wi, wcs, forma):
    yy, xx = np.mgrid[0:forma[0], 0:forma[1]]
    mundo = wcs.wcs_pix2world(np.column_stack([xx.ravel(), yy.ravel()]), 0)
    pix = wi.wcs_world2pix(mundo, 0)
    out = ndimage.map_coordinates(iph, [pix[:, 1], pix[:, 0]], order=1, cval=np.nan)
    return out.reshape(forma)


def quitar_estrellas(img, wcs, estrellas, esc, fondo):
    """Disco de ps1RadioMascaraAs(G), relleno plano con la mediana del anillo
    r–2r sin los píxeles de otros discos (paso 2 del prerregistro)."""
    yy, xx = np.mgrid[0:img.shape[0], 0:img.shape[1]]
    pos = wcs.wcs_world2pix([[e[0], e[1]] for e in estrellas], 0)
    radios = [(radio_mascara_as(e[2]) if CORRIDA1 else R_FIJO_AS) / esc for e in estrellas]
    tapado = np.zeros(img.shape, bool)
    discos = []
    for (x, y), r in zip(pos, radios):
        if x < -r or y < -r or x > img.shape[1] + r or y > img.shape[0] + r:
            continue
        d2 = (xx - x) ** 2 + (yy - y) ** 2
        disco = d2 <= max(1, r) ** 2
        tapado |= disco
        discos.append((disco, d2, max(1, r)))
    out = img.copy()
    sin_anillo = 0
    # Corrida 1: solo r–2r, y sin anillo el disco se queda como está.
    # Enmienda 1: r–2r, r–4r, r–8r y, si nada, el fondo del paso 1.
    for disco, d2, r in discos:
        for k in ((2,) if CORRIDA1 else (2, 4, 8)):
            an = (d2 > r * r) & (d2 <= (k * r) ** 2) & ~tapado & np.isfinite(img)
            if an.any():
                out[disco] = np.median(img[an])
                break
        else:
            sin_anillo += 1
            if not CORRIDA1:
                out[disco] = fondo
    return out, len(discos), sin_anillo


def suavizar(img, sig):
    ok = np.isfinite(img)
    num = ndimage.gaussian_filter(np.where(ok, img, 0.0), sig, mode='nearest')
    den = ndimage.gaussian_filter(ok.astype(float), sig, mode='nearest')
    return num / np.where(den > 0, den, np.nan)


def medir(limpia, fondo, wcs, esc):
    s = suavizar(limpia, SIGMA_AS / esc) - fondo
    c = wcs.wcs_world2pix([[RA, DEC]], 0)[0]
    yy, xx = np.mgrid[0:s.shape[0], 0:s.shape[1]]
    zona = np.hypot(xx - c[0], yy - c[1]) * esc / 60 <= R_PICO_ARCMIN
    sz = np.where(zona & np.isfinite(s), s, -np.inf)
    py, px = np.unravel_index(np.argmax(sz), s.shape)
    pico = s[py, px]
    sobre = np.nan_to_num(s, nan=-np.inf) >= UMBRAL * pico
    lab, _ = ndimage.label(sobre, structure=np.ones((3, 3)))
    comp = lab == lab[py, px]
    lleno = ndimage.binary_fill_holes(comp)
    r_eq_px = math.sqrt(lleno.sum() / math.pi)
    borde = comp[0].any() or comp[-1].any() or comp[:, 0].any() or comp[:, -1].any()
    if CORRIDA2:
        candidato = lleno & ~comp
    else:  # enmienda 2: por debajo del umbral dentro de la envolvente convexa
        ys, xs = np.nonzero(comp)
        tri = Delaunay(np.column_stack([xs, ys]).astype(float))
        caja = np.zeros(comp.shape, bool)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        by, bx = np.mgrid[y0:y1, x0:x1]
        dentro = tri.find_simplex(np.column_stack([bx.ravel(), by.ravel()]).astype(float), tol=1e-9) >= 0
        caja[y0:y1, x0:x1] = dentro.reshape(by.shape)
        candidato = caja & ~sobre   # intersección primero (lectura fijada en la enmienda 2)
    hl, n = ndimage.label(candidato)  # vecindad 4 por defecto
    d = np.hypot(xx - px, yy - py)
    huecos = []
    for k in range(1, n + 1):
        m = hl == k
        v = s[m][np.isfinite(s[m])]
        hondo = CORRIDA3 or v.size == 0 or v.min() <= HONDO * UMBRAL * pico
        if m.sum() >= AREA_HUECO and (d[m] < r_eq_px).any() and hondo:
            huecos.append(int(m.sum()))
    return {'r_eq_as': r_eq_px * esc, 'pico': float(pico), 'px': int(px), 'py': int(py),
            'borde': bool(borde), 'huecos': huecos}


def juzga(m, ref):
    razon = m['r_eq_as'] / ref['r_eq_as']
    return razon, (abs(razon - 1) <= TOL and not m['huecos'])


def reescalar(img, px, py, k, fondo):
    yy, xx = np.mgrid[0:img.shape[0], 0:img.shape[1]].astype(float)
    return ndimage.map_coordinates(img, [py + (yy - py) / k, px + (xx - px) / k], order=1, cval=fondo)


def disco_a_fondo(img, px, py, r_px, fondo):
    yy, xx = np.mgrid[0:img.shape[0], 0:img.shape[1]]
    out = img.copy()
    out[np.hypot(xx - px, yy - py) <= r_px] = fondo
    return out


def main(d):
    p, ps1, wcs, iph, wi, estrellas = cargar(d)
    esc = p['escalaAs']
    L = []
    L.append('# NGC 1931: regla de forma PS1 frente a IPHAS (#798)\n')
    L.append('Generado por `scripts/spike_ngc1931_forma.py` con la regla del ADR 0058 del simulador (%s).\n' % (
        'corrida 1, máscara ps1RadioMascaraAs(G)' if CORRIDA1 else
        'enmienda 1, disco fijo de 3″' if CORRIDA2 else
        'enmiendas 1 y 2, disco de 3″ y hueco por envolvente convexa' if CORRIDA3 else
        'enmiendas 1–3, disco de 3″, hueco por envolvente convexa y hondo (≤ 0,5 × umbral)'))
    L.append('## Datos\n')
    L.append('- PS1 g: %d×%d px a %.4f″/px, lado %.2f′, celdas %d/%d.' % (
        p['ancho'], p['alto'], esc, p['ladoArcmin'], p['celdasCosidas'], p['celdasPedidas']))
    L.append('- Gaia DR3 (gaia.dr3lite, GAVO), cono 3,1′: %d estrellas con G.' % len(estrellas))
    fi, cob = fondo_iphas(iph, wi)
    L.append('- IPHAS r598669-1: fondo (mediana anillo 4–6′) = %.2f; cobertura del anillo %.0f %%.' % (fi, cob * 100))
    if cob < 0.25:
        L.append('\n**Referencia degenerada (anillo < 25 %): la regla no se juzga.**')
        return L
    ir = reproyectar(iph, wi, wcs, ps1.shape)
    L.append('- IPHAS reproyectado: %d píxeles NaN de %d.' % (np.isnan(ir).sum(), ir.size))
    il, nd, sa = quitar_estrellas(ir, wcs, estrellas, esc, fi)
    L.append('- Estrellas tapadas en la rejilla: %d (sin anillo útil: %d).' % (nd, sa))
    ref = medir(il, fi, wcs, esc)
    L.append('\n## Referencia IPHAS\n')
    L.append('- r_eq = %.1f″, pico %.1f cuentas en (%d, %d), toca borde: %s, huecos: %s.' % (
        ref['r_eq_as'], ref['pico'], ref['px'], ref['py'], ref['borde'], ref['huecos']))
    pos = wcs.wcs_world2pix([[e[0], e[1]] for e in estrellas], 0)
    dmin = min(math.hypot(x - ref['px'], y - ref['py']) * esc
               for (x, y), e in zip(pos, estrellas) if e[2] is not None and e[2] < 14)
    L.append('- Distancia del pico a la estrella de G < 14 más cercana: %.1f″%s.' % (
        dmin, ' (dato, no criterio)' if CORRIDA1 else ' (degenerada si < 6″)'))
    if ref['r_eq_as'] < 2.2 or ref['borde'] or (not CORRIDA1 and dmin < 6) or (not CORRIDA2 and ref['huecos']):
        L.append('\n**Referencia degenerada: la regla no se juzga.**')
        return L
    px, py = ref['px'], ref['py']
    L.append('\n## Casos malos (antes de mirar PS1)\n')
    ma = medir(disco_a_fondo(il, px, py, 6 / esc, fi), fi, wcs, esc)
    ra_, aa = juzga(ma, ref)
    L.append('- (a) disco de 6″ al fondo en el pico: razón %.3f, huecos %s → %s.' % (
        ra_, ma['huecos'], 'ACEPTA (mal)' if aa else 'rechaza'))
    mb = medir(reescalar(il, px, py, 0.6, fi), fi, wcs, esc)
    rb, ab = juzga(mb, ref)
    L.append('- (b) reescalado 0,6×: razón %.3f, huecos %s → %s.' % (
        rb, mb['huecos'], 'ACEPTA (mal)' if ab else 'rechaza'))
    L.append('\n## Potencia\n')
    L.append('| escala | razón | acepta | esperado |')
    L.append('|---|---|---|---|')
    fallos = 0
    for k in np.round(np.arange(0.50, 1.501, 0.05), 2):
        m = medir(reescalar(il, px, py, k, fi), fi, wcs, esc)
        r, a = juzga(m, ref)
        esp = abs(k - 1) <= TOL + 1e-9
        borde = abs(abs(k - 1) - TOL) <= 0.05 + 1e-9   # un paso de tolerancia
        if a != esp and not borde:
            fallos += 1
        L.append('| %.2f | %.3f | %s | %s |' % (k, r, 'sí' if a else 'no', 'sí' if esp else 'no'))
    L.append('\nDesacuerdos fuera del paso de tolerancia: %d.' % fallos)
    L.append('\n| radio hueco (″) | huecos (px) | ve hueco |')
    L.append('|---|---|---|')
    minimo = None
    vistos = []
    for rh in np.arange(1.0, 8.01, 0.5):
        m = medir(disco_a_fondo(il, px, py, rh / esc, fi), fi, wcs, esc)
        ve = bool(m['huecos'])
        vistos.append((rh, ve))
        if ve and minimo is None:
            minimo = rh
        L.append('| %.1f | %s | %s |' % (rh, m['huecos'], 'sí' if ve else 'no'))
    L.append('\nRadio mínimo de hueco que la regla ve: %s.' % (('%.1f″' % minimo) if minimo else 'ninguno'))
    if not CORRIDA2:  # enmienda 2: visto en todo el tramo [mínimo, 8″] y mínimo ≤ 6″
        ciegos = [float(rh) for rh, ve in vistos if minimo and rh >= minimo and not ve]
        if minimo is None or minimo > 6 or ciegos:
            fallos += 1
            L.append('Barrido de hueco en rojo: mínimo %s, radios sin ver por encima: %s.' % (minimo, ciegos))
    if aa or ab or fallos:
        L.append('\n**La regla no pasa sus controles: no se aplica a PS1.**')
        return L
    L.append('\n## PS1\n')
    pl, nd2, sa2 = quitar_estrellas(ps1, wcs, estrellas, esc, p['cielo'])
    L.append('- NaN en el parche: %d; estrellas tapadas %d (sin anillo útil: %d); fondo del marco (ps1Cielo) %.3f.' % (
        np.isnan(ps1).sum(), nd2, sa2, p['cielo']))
    m = medir(pl, p['cielo'], wcs, esc)
    r, a = juzga(m, ref)
    L.append('- r_eq = %.1f″, pico %.3f en (%d, %d), toca borde: %s, huecos: %s.' % (
        m['r_eq_as'], m['pico'], m['px'], m['py'], m['borde'], m['huecos']))
    L.append('- Razón r_eq(PS1)/r_eq(IPHAS) = %.3f (signo predicho < 1: %s).' % (r, 'sí' if r < 1 else 'no'))
    L.append('\n## Veredicto\n')
    L.append('**%s**' % ('Se acepta PS1.' if a else 'Sale IPHAS: no hay camino de entrega, decide el dueño.'))
    return L


if __name__ == '__main__':
    print('\n'.join(main([a for a in sys.argv[1:] if not a.startswith('--')][0])))
