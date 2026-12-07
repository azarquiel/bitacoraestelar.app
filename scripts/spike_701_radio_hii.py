#!/usr/bin/env python3
"""Brillo visual de una región HII a partir de su continuo de radio (ADR 0047, #701). Sin red.

Cadena (fuentes en simulador_ocular/docs/notas/brillo-visual-hii-sin-magnitud.md):
  S_ν, θ (Paladini+2003)  →  T_b de una gaussiana (Ω = 1,133 θ²)  →  τ_ν  →  EM
  (Mezger & Henderson 1967)  →  I(Hα) = EM / (2,75 T₄^0,9) R (Haffner+2003)  →  Hβ
  (Hα/Hβ = 2,86, caso B)  →  [O III] 5007 = 2,85 Hβ, 4959 = 5007/2,98  →  extinción
  de Cardelli+1989 (R_V 3,1)  →  μ «V escotópica»: la μ_V de un continuo plano en f_λ
  con la misma luminancia escotópica (CIE 1951 V′), y μ_g AB (g como caja
  4050–5500 Å).

Imprime, para NGC 1491 (lo ya visto en la nota) y los casos malos del ADR 0047:
  · μ_e del perfil de radio (Sérsic n = 0,5, r_e = θ/2) con A_V 3,6/3,9/4,2;
  · μ_g AB mediana dentro de r ≤ 30″ (la que compara V1 con PS1);
  · el diámetro visible a 270× con el umbral de Crumey 2014 (Ec. 56) para las
    filas de los ADR 0045, 0046 y la de radio (V2).

Uso:  python3 scripts/spike_701_radio_hii.py
"""
import math

# CIE 1951 V′(λ) escotópica, cada 10 nm (CIE 15:2004)
VS = {380: 0.000589, 390: 0.002209, 400: 0.00929, 410: 0.03484, 420: 0.0966, 430: 0.1998, 440: 0.3281,
      450: 0.455, 460: 0.567, 470: 0.676, 480: 0.793, 490: 0.904, 500: 0.982, 510: 0.997, 520: 0.935,
      530: 0.811, 540: 0.650, 550: 0.481, 560: 0.3288, 570: 0.2076, 580: 0.1212, 590: 0.0655,
      600: 0.03315, 610: 0.01593, 620: 0.00737, 630: 0.003335, 640: 0.001497, 650: 0.000677,
      660: 0.0003129, 670: 0.0001480, 680: 0.0000715}
C_ANG = 2.998e18          # Å/s
F0V = 3.63e-9             # f_λ de V = 0, erg s⁻¹ cm⁻² Å⁻¹ (Bessell+1998)
ARCS2 = 4.2545e10         # ″² por estereorradián
G_LO, G_HI = 4050.0, 5500.0
A_CARDELLI = {4861: 1.164, 4959: 1.145, 5007: 1.135, 6563: 0.818}   # A_λ / A_V, R_V = 3,1


def interp(t, l):
    ks = sorted(t)
    if l <= ks[0] or l >= ks[-1]:
        return 0.0
    for a, b in zip(ks, ks[1:]):
        if a <= l <= b:
            return t[a] + (t[b] - t[a]) * (l - a) / (b - a)
    return 0.0


W_VS = sum((VS[a] + VS[b]) / 2 * (b - a) for a, b in zip(sorted(VS), sorted(VS)[1:])) * 10   # Å


def em_gauss(s_jy, theta_arcmin, nu_ghz, te):
    """EM de pico (pc cm⁻⁶) de una fuente gaussiana de flujo s_jy y FWHM theta_arcmin."""
    om = 1.133 * (theta_arcmin * math.pi / 180 / 60) ** 2
    lam = 2.998e10 / (nu_ghz * 1e9)
    tb = s_jy * 1e-23 / om * lam ** 2 / (2 * 1.381e-16)
    return (tb / te) / (3.28e-7 * (te / 1e4) ** -1.35 * nu_ghz ** -2.1)


def lineas(em, t4, r5007, a_v):
    """Brillo de cada línea, erg s⁻¹ cm⁻² ″⁻², ya extinguido."""
    # Rayleigh = fotones; 2,86 es cociente de ENERGÍA ⇒ en fotones Hα/Hβ = 2,86·6563/4861
    i_hb = em / (2.75 * t4 ** 0.9) / (2.86 * 6563 / 4861)      # Rayleigh
    hb = i_hb * 1e6 / (4 * math.pi) * (6.626e-27 * 2.998e10 / 4.861e-5) / ARCS2
    lin = {4861: hb, 5007: hb * r5007, 4959: hb * r5007 / 2.98, 6563: hb * 2.86}
    return {l: f * 10 ** (-0.4 * A_CARDELLI[l] * a_v) for l, f in lin.items()}


def mags(lin):
    """(μ V escotópica, μ_g AB) de un conjunto de líneas."""
    escot = sum(f * interp(VS, l / 10) for l, f in lin.items()) / W_VS
    fnu = sum(f * (1.0 if G_LO <= l <= G_HI else 0.0) * l for l, f in lin.items()) / (C_ANG * math.log(G_HI / G_LO))
    return -2.5 * math.log10(escot / F0V), -2.5 * math.log10(fnu) - 48.60


def b_sersic(n):
    return 2 * n - 1 / 3 + 0.009876 / n


def mu_r(mu_e, r_e, n, r):
    return mu_e + 2.5 * b_sersic(n) / math.log(10) * ((r / r_e) ** (1 / n) - 1)


# ── umbral de Crumey 2014, Ec. 56, en el ocular (como scripts/harness_crumey.js) ──
K1, K2, B_NULO = 7.633e-3, -7.174e-3, 1e-5


def lum(mu):
    return 10 ** (-0.4 * (mu - 12.58))


def mu_limite(diam_mm, aumentos, sqm, t, f, pupila=7.0):
    d = diam_mm / aumentos
    k = t * (min(d, pupila) / pupila) ** 2
    b = max(k * lum(sqm), B_NULO)
    return -2.5 * math.log10(f * (K1 * b ** 0.75 + K2 * b)) + 12.58 + 2.5 * math.log10(k)


def diametro_visible(mu_e, r_e, n, mu_lim):
    """2·r (′) donde el perfil cruza el umbral; 0 si ni el centro llega."""
    if mu_r(mu_e, r_e, n, 0) >= mu_lim:
        return 0.0
    lo, hi = 0.0, 50 * r_e
    for _ in range(80):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if mu_r(mu_e, r_e, n, m) < mu_lim else (lo, m)
    return 2 * lo / 60


# ── NGC 1491 = S206 (Paladini+2003: 17,3 Jy a 2,7 GHz, θ 4,1′) ──
S206_S, S206_THETA, NU = 17.3, 4.1, 2.7
TE, R5007 = 8000.0, 2.85            # fijos para todas las filas (ADR 0047)
RE_RADIO = S206_THETA * 60 / 2      # Sérsic n = 0,5: r_e = HWHM
MU_E_N05 = 2.5 * b_sersic(0.5) / math.log(10)   # μ_e − μ_0 en n = 0,5


def fila_radio(s, theta, a_v, te=TE):
    mu0_v, mu0_g = mags(lineas(em_gauss(s, theta, NU, te), te / 1e4, R5007, a_v))
    re = theta * 60 / 2
    # mediana del área r ≤ 30″ ≈ μ en r = 30/√2
    g30 = mu0_g + (mu_r(0, re, 0.5, 30 / math.sqrt(2)) - mu_r(0, re, 0.5, 0))
    return mu0_v + MU_E_N05, g30


def main():
    print("NGC 1491 por radio (T_e %.0f K, [O III]/Hβ %.2f):" % (TE, R5007))
    for a_v in (3.6, 3.9, 4.2):
        mu_e, g30 = fila_radio(S206_S, S206_THETA, a_v)
        print("  A_V %.1f  μ_e(n=0,5, r_e %.0f″) %.2f   μ_g AB mediana r ≤ 30″ %.2f" % (a_v, RE_RADIO, mu_e, g30))
    for te in (7000.0, 9500.0):
        mu_e, _ = fila_radio(S206_S, S206_THETA, 3.9, te)
        print("  sensibilidad T_e %.0f K (A_V 3,9): μ_e %.2f" % (te, mu_e))
    print("Casos malos:")
    mu_e, g30 = fila_radio(S206_S, S206_THETA, 0.0)
    print("  A_V = 0            μ_e %.2f   μ_g(r ≤ 30″) %.2f" % (mu_e, g30))
    mu_e, g30 = fila_radio(S206_S, S206_THETA, 3.9 - 1.0)
    print("  A_V 1 mag de menos μ_e %.2f   μ_g(r ≤ 30″) %.2f" % (mu_e, g30))

    lims = [mu_limite(457.2, 270, 21.2, t, f) for t in (0.8, 0.9) for f in (1.0, 2.0)]
    lo, hi = min(lims), max(lims)
    print("Umbral de Crumey a 270×, 457 mm, SQM 21,2 (t 0,8–0,9, F 1–2): μ_lim %.2f–%.2f" % (lo, hi))
    mu_rad, _ = fila_radio(S206_S, S206_THETA, 3.9)
    filas = (("ADR 0045: n 1, r_e 66″, μ_e 20,00", 20.0, 66.14, 1.0),
             ("ADR 0046: n 1, r_e 66″, μ_e 22,75", 22.75, 66.14, 1.0),
             ("radio:    n 0,5, r_e %.0f″, μ_e %.2f" % (RE_RADIO, mu_rad), mu_rad, RE_RADIO, 0.5))
    for txt, mu_e, re, n in filas:
        a, b = diametro_visible(mu_e, re, n, lo), diametro_visible(mu_e, re, n, hi)
        print("  %-36s centro %.2f  diámetro visible %.1f–%.1f′" % (txt, mu_r(mu_e, re, n, 0), a, b))
    # μ_g(r ≤ 30″) de las filas viejas, V → g con el color de líneas (g − V_escot = +0,65)
    for txt, mu_e, re, n in filas[:2]:
        print("  %-36s μ_g(r ≤ 30″) %.2f" % (txt, mu_r(mu_e, re, n, 30 / math.sqrt(2)) + 0.65))
    # ── fila final de NGC 1491 (ADR 0047, decisión del dueño) ──
    # BD+50 886, O4V((fc)): B 12,27, V 11,22, J−K 0,44 (SIMBAD, en la nota);
    # (B−V)₀ −0,30, (J−K)₀ −0,21 (Martins & Plez 2006).
    av_bv = 3.1 * ((12.27 - 11.22) - (-0.30))
    av_jk = (0.44 - (-0.21)) / 0.170
    av = (av_bv + av_jk) / 2
    mu_fin, _ = fila_radio(S206_S, S206_THETA, av)
    print("NGC 1491 final: A_V (B−V) %.2f, (J−K) %.2f, media %.2f → μ_e %.2f, n 0,5, r_e %.1f″"
          % (av_bv, av_jk, av, mu_fin, RE_RADIO))
    a, b = diametro_visible(mu_fin, RE_RADIO, 0.5, lo), diametro_visible(mu_fin, RE_RADIO, 0.5, hi)
    print("  diámetro visible a 270×: %.1f–%.1f′" % (a, b))
    # r_e de las HII sin radio: la misma fracción del semieje de catálogo que NGC 1491
    semieje_1491 = 66.14 / 0.30
    print("  r_e / semieje de catálogo en NGC 1491: %.3f" % (RE_RADIO / semieje_1491))
    # color de un espectro de líneas
    v, g = mags(lineas(1e5, 0.8, R5007, 3.9))
    print("g − V_escot de un espectro de líneas: %+.2f" % (g - v))


if __name__ == '__main__':
    main()
