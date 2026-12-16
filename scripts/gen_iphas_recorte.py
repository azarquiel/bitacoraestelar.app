#!/usr/bin/env python3
"""Recorte IPHAS Hα de NGC 1931 para su textura (ADR 0059 del simulador, #800).

Solo descomprime (RICE, con astropy: el decodificador a mano del #788 falló en
2 de 4 ficheros), reproyecta y mide el cielo. El PNG, el sidecar y el
manifiesto los escribe `gen_dso_texturas.js --iphas`, con las leyes de
siempre (ADR 0008).

IPHAS solo sirve por http sin TLS: el fichero se comprueba contra SHA256 antes
de leerlo y, si no coincide, se aborta.

Rejilla: TAN centrada en la fila del catálogo, LADO′ en N px (los de
ps1LadoArcmin y ps1SalidaParche para la fila; gen_dso_texturas.js comprueba la
escala). Cielo y σ: mediana y 1,4826·MAD del anillo 4–6′ en el CCD (#788, 0058).

Uso:  uv run --no-project --with astropy --with numpy --with scipy \\
        python -I scripts/gen_iphas_recorte.py <fits.fz> <salida.json> [LADO N]
"""
import base64
import hashlib
import json
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

# shortcut: un solo objeto y un solo CCD fijados a mano; si IPHAS sirve a otro, sacarlos a argumentos. (#805)
URL = 'http://www.igapsimages.org/data/images/r598/r598669-1.fits.fz'
SHA256 = 'd17545bfc9e8b5032175d044cc9a4579b60090530b0200f5488fa968b781cf5c'
NOMBRE, RA, DEC = 'NGC1931', 82.85563, 34.24656
LADO, N = 4.320000000000001, 519


def main(fz, salida, lado=LADO, n=N):
    h = hashlib.sha256(open(fz, 'rb').read()).hexdigest()
    if h != SHA256:
        sys.exit('SHA-256 de %s no es el fijado (%s): no se usa. Bájalo de %s' % (fz, h, URL))
    hdu = next(x for x in fits.open(fz) if x.data is not None)
    iph = hdu.data.astype(float)
    wi = WCS(hdu.header)
    esc = lado * 60 / n
    c0 = (n - 1) / 2
    w = WCS(naxis=2)
    w.wcs.ctype = ['RA---TAN', 'DEC--TAN']
    w.wcs.crval = [RA, DEC]
    w.wcs.crpix = [c0 + 1, c0 + 1]
    w.wcs.cdelt = [-esc / 3600, esc / 3600]
    yy, xx = np.mgrid[0:n, 0:n]
    pix = wi.wcs_world2pix(w.wcs_pix2world(np.column_stack([xx.ravel(), yy.ravel()]), 0), 0)
    img = ndimage.map_coordinates(iph, [pix[:, 1], pix[:, 0]], order=1, cval=np.nan).reshape(n, n)

    Y, X = np.mgrid[0:iph.shape[0], 0:iph.shape[1]]
    c = wi.wcs_world2pix([[RA, DEC]], 0)[0]
    ei = abs(wi.proj_plane_pixel_scales()[0].to_value('arcsec'))
    r = np.hypot(X - c[0], Y - c[1]) * ei / 60
    an = iph[(r >= 4) & (r <= 6) & np.isfinite(iph)]
    cielo = float(np.median(an))
    sigma = float(1.4826 * np.median(np.abs(an - cielo)))
    fnan = float(np.isnan(img).mean())
    json.dump({'nombre': NOMBRE, 'ra': RA, 'dec': DEC, 'ladoArcmin': lado,
               'ancho': n, 'alto': n, 'escalaAs': esc,
               # Mismo formato que la WCS de parseFITS (lo que lleva el sidecar).
               'wcs': {'ra0': RA, 'dec0': DEC, 'x0': c0, 'y0': c0, 'gx': -esc / 3600, 'gy': esc / 3600},
               'cielo': cielo, 'sigma': sigma, 'pxAnillo': int(an.size), 'fracNaN': fnan,
               'fuente': {'sondeo': 'IPHAS/IGAPS', 'banda': 'Hα', 'ccd': 'r598669-1',
                          'url': URL, 'sha256': SHA256},
               'datos': base64.b64encode(img.astype('<f4').tobytes()).decode()}, open(salida, 'w'))
    print('%s: %d px, %.4f″/px, cielo %.3f σ %.4f (%d px del anillo), NaN %.1f %%'
          % (NOMBRE, n, esc, cielo, sigma, an.size, 100 * fnan))


if __name__ == '__main__':
    a = sys.argv[1:]
    if len(a) not in (2, 4):
        sys.exit(__doc__)
    main(a[0], a[1], *( [float(a[2]), int(a[3])] if len(a) == 4 else []))
