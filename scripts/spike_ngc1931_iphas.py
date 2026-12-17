#!/usr/bin/env python3
"""Corrida del prerregistro del ADR 0060 del simulador (#800), mitad Python.

Mide con la regla del ADR 0058 y sus tres enmiendas (`spike_ngc1931_forma.py`:
disco fijo de 3″ con las estrellas Gaia DR4 pineadas, σ = 2″, contorno
≥ 0,5·pico) los parches que monta `spike_ngc1931_iphas.js`, con fondo 0 (el
anclaje ya restó el cielo), y escribe
`simulador_ocular/docs/validacion/ngc1931_iphas_800.md`.

Uso:  uv run --no-project --with astropy --with numpy --with scipy \\
        python -I scripts/spike_ngc1931_iphas.py <montados.json>
"""
import base64
import json
import os
import sys

import numpy as np
from astropy.wcs import WCS

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import spike_ngc1931_forma as S  # noqa: E402

RAIZ = os.path.dirname(AQUI)
SALIDA = os.path.join(RAIZ, 'simulador_ocular', 'docs', 'validacion', 'ngc1931_iphas_800.md')
REF_AS = 22.0   # r_eq IPHAS, corrida 4 del 0058 (docs/validacion/ngc1931_forma_798.md)
TOL = 0.30
PRED_AS = 1.0   # predicción: textura a ±1″ del recorte en coma flotante


def main(ruta):
    J = json.load(open(ruta))
    n, esc, q = J['ancho'], J['escalaAs'], J['wcs']
    w = WCS(naxis=2)
    w.wcs.ctype = ['RA---TAN', 'DEC--TAN']
    w.wcs.crval = [q['ra0'], q['dec0']]
    w.wcs.crpix = [q['x0'] + 1, q['y0'] + 1]
    w.wcs.cdelt = [q['gx'], q['gy']]
    est = [tuple(map(float, l.split(','))) for l in
           open(os.path.join(RAIZ, J['gaia'])).read().strip().split('\n')[1:]]

    def limpia(k):
        img = np.frombuffer(base64.b64decode(J['datos'][k]), '<f4').reshape(n, n).astype(float)
        return S.quitar_estrellas(img, w, est, esc, 0.0)[0]

    def juicio(m):
        razon = m['r_eq_as'] / REF_AS
        return razon, abs(razon - 1) <= TOL and not m['borde'] and not m['huecos']

    def linea(m):
        razon, pasa = juicio(m)
        return 'r_eq = %.2f″ (razón %.3f), pico %.3g en (%d, %d), toca borde: %s, huecos: %s → %s' % (
            m['r_eq_as'], razon, m['pico'], m['px'], m['py'], 'sí' if m['borde'] else 'no',
            m['huecos'] or 'ninguno', 'PASA' if pasa else 'no pasa')

    il = limpia('textura')
    mt = S.medir(il, 0.0, w, esc)
    mf = S.medir(limpia('flotante'), 0.0, w, esc)
    mm = S.medir(limpia('marco'), 0.0, w, esc)
    pt = juicio(mt)[1]
    pred = abs(mt['r_eq_as'] - mf['r_eq_as']) <= PRED_AS
    mb = S.medir(S.reescalar(il, mt['px'], mt['py'], 0.6, 0.0), 0.0, w, esc)
    rb, ab = juicio(mb)

    L = ['# NGC 1931: forma del parche IPHAS en el runtime (#800)\n',
         'Generado por `scripts/spike_ngc1931_iphas.js` (montaje de producción) y '
         '`scripts/spike_ngc1931_iphas.py` (regla del ADR 0058 con sus enmiendas 1–3), '
         'según el prerregistro del ADR 0060 del simulador.\n',
         '## Datos\n',
         '- Textura publicada: `%s`, %d×%d px a %.4f″/px; fila %.2f′, mag_v %.1f.' % (
             J['textura'], n, J['alto'], esc, J['gal']['ladoArcmin'], J['gal']['magV']),
         '- Cielo y σ del sidecar (anillo 4–6′ del CCD): %.3f y %.4f; cielo del recorte %.3f.' % (
             J['cieloSidecar'], J['sigmaSidecar'], J['cieloRecorte']),
         '- Gaia DR4 pineada: `%s`, %d estrellas; disco fijo de 3″ (enmienda 1).' % (J['gaia'], J['estrellas']),
         '- Fondo de la medida 0: el anclaje ya restó el cielo. Referencia: r_eq %.1f″ (corrida 4 del 0058).\n' % REF_AS,
         '## Juicio\n',
         '- **Textura publicada:** ' + linea(mt) + '.',
         '- Predicción (±%.0f″ del recorte en coma flotante): flotante %s; diferencia %.2f″ → %s.' % (
             PRED_AS, linea(mf), mt['r_eq_as'] - mf['r_eq_as'], 'cumplida' if pred else 'FALLIDA'),
         '- Caso malo, reescalado 0,6×: razón %.3f, huecos %s → %s.' % (
             rb, mb['huecos'] or 'ninguno', 'ACEPTA (mal): la corrida no vale' if ab else 'rechaza'),
         '- Informativo, cielo del marco (sin vecino): %s; signo previsto «menor»: %s.' % (
             linea(mm), 'cumplido' if mm['r_eq_as'] < mt['r_eq_as'] else 'no cumplido'),
         '\n## Potencia: barrido de reescalado\n',
         '| k | r_eq (″) | razón | huecos | juicio | esperado |',
         '|---|---|---|---|---|---|']
    fallos = 0
    for k in np.round(np.arange(0.50, 1.501, 0.05), 2):
        m = S.medir(S.reescalar(il, mt['px'], mt['py'], k, 0.0), 0.0, w, esc)
        r, a = juicio(m)
        filo = abs(abs(k - 1) - TOL) <= 1e-9
        esp = 'sin juicio' if filo else ('acepta' if abs(k - 1) < TOL else 'rechaza')
        if not filo and a != (esp == 'acepta'):
            fallos += 1
        L.append('| %.2f | %.2f | %.3f | %s | %s | %s |' % (
            k, m['r_eq_as'], r, len(m['huecos']), 'acepta' if a else 'rechaza', esp))
    L.append('\nBarrido: %d desacuerdo(s) con lo esperado.' % fallos)
    vale = pt and not ab and fallos == 0
    L.append('\n## Resultado\n')
    L.append('**%s**' % ('PASA: NGC 1931 se publica con la textura IPHAS.' if vale else
                         'NO PASA: NGC 1931 sigue como en `main` y se reabre el #800.'))
    open(SALIDA, 'w').write('\n'.join(L) + '\n')
    print('\n'.join(L))
    return 0 if vale else 1


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.exit(main(sys.argv[1]))
