#!/usr/bin/env python3
"""Sons da Parte 2 (A Torre de Kestrel Ridge), todos por sintese: floresta de dia e de noite, motor de
caminhonete, radio, toca-fitas, computador de 2009, TV de tubo, celular, portas, passos na madeira e no
cascalho, gerador, e o tema do menu.

Saida: assets/p2/som/<nome>.mp3 e assets/p2/som/sons.json (pontos de loop).
Usa as ferramentas de sintese de tools/gerar_sons.py.
Uso:  python3 tools/gerar_sons_p2.py [nomes...]
"""
import json
import os
import sys
from multiprocessing import Pool

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gerar_sons as gs  # noqa: E402
from gerar_sons import (n_, tempo, filtro, modos, env, curva, rosa, marrom, mix, colar, circular, panear, sat,  # noqa: E402
                        normal, rms_alvo, reverb, metal, rangido, fade, piano, cordas, midi, ressoa)

SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'p2', 'som')
SONS = {}
SR = gs.SR


def som(nome, cat='efeito', loop=False, kbps=80, estereo=False):
    def reg(f):
        SONS[nome] = dict(f=f, cat=cat, loop=loop, kbps=kbps, estereo=estereo)
        return f
    return reg


def ruido(n, r):
    return r.standard_normal(n)


def clique(r, f=2500, dur=0.03, q=6):
    n = n_(dur)
    x = np.zeros(n); x[0] = 1
    return modos(x, [(f, q, 1), (f * 1.9, q, 0.5)]) + filtro(r.standard_normal(n), 'highpass', 3000) * env(n, 0.0005, 0.004) * 0.4


def batida_madeira(r, f=95, dur=0.5, brilho=1.0):
    n = n_(dur)
    x = np.zeros(n); x[0] = 1
    y = modos(x, [(f, 5, 1.2), (f * 1.7, 6, 0.8), (f * 2.9, 7, 0.5 * brilho), (f * 4.6, 8, 0.3 * brilho)])
    y += filtro(r.standard_normal(n), 'lowpass', 400 + 800 * brilho) * env(n, 0.001, 0.03) * 0.6
    return y


def tom(f, dur, vol=1.0, forma='sen', ataque=0.005, queda=None):
    n = n_(dur); t = tempo(n)
    s = np.sin(2 * np.pi * f * t) if forma == 'sen' else np.sign(np.sin(2 * np.pi * f * t)) * 0.6
    e = np.minimum(1, t / ataque) * (np.exp(-t / queda) if queda else np.minimum(1, (dur - t) / 0.01))
    return s * e * vol


def seq(partes, total=None):
    """[(t0, sinal), ...] num buffer."""
    fim = max(t0 + p.shape[-1] / SR for t0, p in partes)
    n = n_(total or fim + 0.05)
    est = any(p.ndim == 2 for _, p in partes)
    buf = np.zeros((2, n) if est else n)
    for t0, p in partes:
        colar(buf, p, t0)
    return buf


# ================================================================ ambiente (loops)
def passaro(r, f0, dur, sobe=True):
    n = n_(dur); t = tempo(n)
    f = f0 * (1 + (0.35 if sobe else -0.3) * t / dur + 0.06 * np.sin(2 * np.pi * r.uniform(25, 45) * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 2


@som('floresta_dia', cat='ambiente', loop=True, kbps=96, estereo=True)
def s_floresta_dia(r):
    N = n_(24)
    vento = filtro(rosa(N, r, 2), 'bandpass', [180, 2600]) * (0.5 + 0.5 * np.abs(curva(N, r, 0.15)))[None] * 0.05
    folhas = filtro(gs.espectral(N, r, lambda f: (f > 2000) * (f < 9000) * 1.0, 2), 'highpass', 2500) * (0.3 + 0.7 * np.clip(curva(N, r, 0.3), 0, None))[None] * 0.012
    buf = vento + folhas
    t = 0.6
    while t < 23:
        # canto: duas a cinco notas
        f0, p = r.uniform(2400, 4200), r.uniform(-0.9, 0.9)
        frase = np.concatenate([np.concatenate([passaro(r, f0 * r.uniform(0.9, 1.15), r.uniform(0.05, 0.14), r.random() < 0.5), np.zeros(n_(r.uniform(0.03, 0.09)))]) for _ in range(r.integers(2, 6))])
        frase = reverb(filtro(frase, 'highpass', 1500), 1.2, 0.35, r) * r.uniform(0.04, 0.12)
        colar(buf, panear(frase, p), t)
        t += r.uniform(1.4, 4.2)
    for k in range(2):  # pica-pau longe
        t0 = r.uniform(2, 20)
        bat = seq([(i * 0.055, batida_madeira(r, 900, 0.05, 0.4)) for i in range(r.integers(8, 14))])
        colar(buf, panear(reverb(bat, 1.5, 0.5, r) * 0.05, r.uniform(-0.8, 0.8)), t0)
    return circular(buf, N)


@som('floresta_noite', cat='ambiente', loop=True, kbps=96, estereo=True)
def s_floresta_noite(r):
    N = n_(24)
    t = tempo(N)
    vento = filtro(rosa(N, r, 2), 'bandpass', [120, 1400]) * (0.4 + 0.6 * np.abs(curva(N, r, 0.12)))[None] * 0.045
    buf = vento.copy()
    for k in range(6):  # grilos: pulsos rapidos em grupos
        f = r.uniform(3900, 5200); taxa = r.uniform(14, 22); grupo = r.uniform(0.6, 1.4)
        am = (np.sin(2 * np.pi * taxa * t) > 0.2) * (np.sin(2 * np.pi * t / grupo + r.uniform(0, 6)) > -0.2)
        am = filtro(am.astype(float), 'lowpass', 120)
        g = np.sin(2 * np.pi * f * t) * am * r.uniform(0.006, 0.014) * (0.6 + 0.4 * np.abs(curva(N, r, 0.1)))
        buf += panear(g, r.uniform(-1, 1))
    for t0 in (5.0, 16.5):  # coruja ao longe
        hu = np.concatenate([tom(370, 0.28, 1, ataque=0.06, queda=0.3), np.zeros(n_(0.22)), tom(330, 0.5, 0.9, ataque=0.08, queda=0.45)])
        colar(buf, panear(reverb(filtro(hu, 'lowpass', 900), 2.2, 0.6, r) * 0.05, r.uniform(-0.7, 0.7)), t0)
    return circular(buf, N)


@som('geladeira_zumbido', cat='ambiente', loop=True)
def s_geladeira(r):
    N = n_(6); t = tempo(N)
    x = sum(np.sin(2 * np.pi * 60 * k * t) / k ** 1.3 for k in range(1, 8)) * (1 + 0.05 * curva(N, r, 1))
    x += filtro(rosa(N, r), 'bandpass', [200, 1200]) * 0.15
    return rms_alvo(x, -24)


@som('pc_zumbido', cat='ambiente', loop=True)
def s_pc(r):
    N = n_(6); t = tempo(N)
    x = filtro(rosa(N, r), 'bandpass', [150, 3000]) * 0.6 + np.sin(2 * np.pi * 118 * t) * 0.15 + np.sin(2 * np.pi * 236 * t) * 0.05
    for t0 in r.uniform(0, 5.8, 9):  # disco rigido
        colar(x, clique(r, 1800, 0.02, 4) * 0.25, t0)
    return rms_alvo(x, -26)


@som('radio_chiado', cat='ambiente', loop=True)
def s_radio_chiado(r):
    N = n_(4)
    x = filtro(gs.espectral(N, r, lambda f: 1.0), 'bandpass', [350, 3200]) * (0.7 + 0.3 * np.abs(curva(N, r, 4)))
    for t0 in r.uniform(0, 3.9, 14):
        colar(x, r.standard_normal(n_(0.006)) * r.uniform(1, 3), t0)
    return rms_alvo(np.tanh(x * 1.5), -20)


@som('fita_chiado', cat='ambiente', loop=True)
def s_fita_chiado(r):
    N = n_(4); t = tempo(N)
    x = filtro(gs.espectral(N, r, lambda f: 1.0), 'highpass', 2500) * 0.5 + np.sin(2 * np.pi * 50 * t) * 0.08 + filtro(rosa(N, r), 'lowpass', 300) * 0.2
    return rms_alvo(x, -30)


@som('motor', cat='ambiente', loop=True, kbps=96)
def s_motor(r):
    N = n_(3); t = tempo(N)
    f = 41.0  # marcha lenta de um V8 velho
    pulsos = np.zeros(N)
    fase = np.cumsum(np.full(N, f) * (1 + 0.03 * curva(N, r, 2))) / SR
    k = np.nonzero(np.diff(np.floor(fase)) > 0)[0]
    pulsos[k] = r.uniform(0.7, 1.0, len(k))
    x = modos(pulsos, [(f * 2, 3, 1), (f * 3, 4, 0.7), (180, 3, 0.6), (420, 5, 0.3), (900, 6, 0.12)])
    x += filtro(marrom(N, r), 'lowpass', 200) * 0.4
    x = sat(x / (np.abs(x).max() + 1e-9), 1.6)
    return rms_alvo(filtro(x, 'lowpass', 2200), -18)


@som('vento_torre', cat='ambiente')
def s_vento_torre(r):
    n = n_(7); t = tempo(n)
    x = filtro(rosa(n, r), 'bandpass', [300, 2500]) * (0.4 + 0.6 * np.abs(curva(n, r, 0.4, False)))
    assobio = sum(ressoa(r.standard_normal(n), f, 60, 1) for f in (720, 1080)) * 0.4 * np.clip(curva(n, r, 0.3, False), 0, None)
    return normal((x + assobio) * np.sin(np.pi * t / 7) ** 0.5, 0.6)


# ================================================================ musica do menu
@som('tema_p2', cat='musica', loop=True, kbps=112, estereo=True)
def s_tema(r):
    bat = 60 / 54  # lento
    N = n_(bat * 32)
    buf = np.zeros((2, N))
    acordes = [['D3', 'A3', 'F4'], ['Bb2', 'F3', 'D4'], ['F3', 'C4', 'A4'], ['C3', 'G3', 'E4'], ['D3', 'A3', 'F4'], ['G2', 'D3', 'Bb3'], ['A2', 'E3', 'C#4'], ['D3', 'A3', 'D4']]
    for i, ac in enumerate(acordes):
        colar(buf, cordas([midi(m) for m in ac], bat * 3.6, 0.25, r, ataque=1.6, solta=2.2, brilho=1600, abertura=0.7) * 0.05, i * bat * 4)
    mel = [('A4', 0, 2), ('F4', 2, 1), ('E4', 3, 1), ('D4', 4, 3), ('F4', 8, 1), ('A4', 9, 1), ('C5', 10, 2), ('A4', 12, 3),
           ('G4', 16, 2), ('F4', 18, 1), ('E4', 19, 1), ('D4', 20, 2), ('Bb3', 22, 2), ('C#4', 24, 3), ('E4', 27, 1), ('D4', 28, 4)]
    for nota, b0, d in mel:
        p = piano(midi(nota), d * bat, 0.32 + r.uniform(-0.04, 0.04))
        colar(buf, panear(p, 0.15) * 0.22, b0 * bat + r.uniform(0, 0.02))
    for i in range(8):  # baixo
        p = piano(midi(['D2', 'Bb1', 'F2', 'C2', 'D2', 'G1', 'A1', 'D2'][i]), bat * 3, 0.3)
        colar(buf, panear(p, -0.2) * 0.18, i * bat * 4)
    buf = reverb(buf, 3.2, 0.45, r)
    return rms_alvo(circular(buf, N), -21)


# ================================================================ passos
def passo_base(r, f, ruido_bp, brilho, dur=0.35, graos=0):
    n = n_(dur); t = tempo(n)
    x = np.zeros(n)
    for d, a in ((0.0, 1.0), (r.uniform(0.04, 0.08), r.uniform(0.3, 0.55))):
        imp = np.zeros(n); imp[n_(d)] = a
        x += modos(imp, [(f, 4, 1), (f * 2.3, 6, 0.5 * brilho)])
        x += filtro(r.standard_normal(n), 'bandpass', ruido_bp) * env(n, 0.001, 0.025) * np.roll(np.ones(n), n_(d)) * a * 0.5
    for _ in range(graos):
        colar(x, r.standard_normal(n_(0.004)) * r.uniform(0.05, 0.25), r.uniform(0.0, dur * 0.6))
    return x


@som('passo_madeira')
def s_passo_madeira(r):
    x = passo_base(r, 85, [300, 2500], 1.0)
    x = mix(x, rangido(0.3, 40, 70, [(480, 14, 1), (1100, 16, 0.5)], r) * 0.08)
    return normal(reverb(x, 0.6, 0.25, r))


@som('passo_cascalho')
def s_passo_cascalho(r):
    x = passo_base(r, 70, [800, 6000], 0.5, 0.4, graos=60)
    return normal(filtro(x, 'highpass', 120))


@som('passo_terra')
def s_passo_terra(r):
    x = passo_base(r, 60, [200, 1800], 0.3, 0.35, graos=12)
    x += filtro(r.standard_normal(n_(0.35)), 'bandpass', [1500, 7000]) * env(n_(0.35), 0.01, 0.1) * 0.15  # folhas
    return normal(filtro(x, 'lowpass', 5000))


@som('passos_escada')
def s_passos_escada(r):
    partes = [(max(0, i * 0.42 + r.uniform(-0.03, 0.03)), passo_base(r, 95 + i * 3, [300, 3000], 1.2) * (1 - i * 0.09)) for i in range(8)]
    return normal(reverb(seq(partes), 1.0, 0.3, r))


# ================================================================ casa
@som('porta_abre')
def s_porta_abre(r):
    trinco = clique(r, 2200, 0.05, 8) * 0.6
    ran = rangido(0.8, 120, 260, [(700, 20, 1), (1500, 25, 0.5), (2600, 25, 0.25)], r, irreg=0.3, ruido=0.05) * 0.35
    return normal(reverb(seq([(0, trinco), (0.08, ran)]), 0.9, 0.25, r))


@som('porta_fecha')
def s_porta_fecha(r):
    pan = batida_madeira(r, 80, 0.6, 0.8)
    trinco = clique(r, 2600, 0.05, 8) * 0.5
    return normal(reverb(seq([(0, pan), (0.02, trinco)]), 0.9, 0.25, r))


@som('maçaneta')
def s_macaneta(r):
    partes = [(i * 0.09, clique(r, r.uniform(1800, 2600), 0.05, 5) * r.uniform(0.4, 1)) for i in range(6)]
    return normal(reverb(seq(partes), 0.6, 0.2, r))


@som('armario_abre')
def s_armario_abre(r):
    return normal(reverb(seq([(0, clique(r, 1600, 0.04, 6) * 0.5), (0.05, rangido(0.4, 90, 160, [(900, 15, 1), (1900, 18, 0.4)], r) * 0.3)]), 0.6, 0.2, r))


@som('armario_fecha')
def s_armario_fecha(r):
    return normal(reverb(batida_madeira(r, 150, 0.35, 1.2) + np.pad(clique(r, 2000, 0.03) * 0.3, (0, n_(0.35) - n_(0.03))), 0.6, 0.2, r))


@som('geladeira_abre')
def s_geladeira_abre(r):
    n = n_(0.5)
    vac = filtro(r.standard_normal(n), 'bandpass', [300, 2000]) * env(n, 0.002, 0.06) * 0.6
    return normal(reverb(vac + np.pad(batida_madeira(r, 200, 0.2, 0.5), (0, n - n_(0.2))) * 0.3, 0.5, 0.15, r))


@som('geladeira_fecha')
def s_geladeira_fecha(r):
    return normal(reverb(batida_madeira(r, 110, 0.4, 0.4) + np.pad(clique(r, 900, 0.05, 3) * 0.3, (0, n_(0.4) - n_(0.05))), 0.6, 0.2, r))


@som('interruptor')
def s_interruptor(r):
    return normal(clique(r, 3200, 0.04, 9) + np.pad(clique(r, 1400, 0.02, 4) * 0.4, (0, n_(0.04) - n_(0.02))), 0.7)


@som('cortina')
def s_cortina(r):
    n = n_(1.1); t = tempo(n)
    pano = filtro(r.standard_normal(n), 'bandpass', [600, 5000]) * np.sin(np.pi * t / 1.1) * 0.3
    aneis = seq([(r.uniform(0, 0.9), metal(r.uniform(2800, 3600), 0.12, r, decai=0.05) * 0.2) for _ in range(9)], 1.1)
    return normal(reverb(pano + aneis, 0.5, 0.15, r), 0.6)


@som('torneira')
def s_torneira(r):
    n = n_(2.6); t = tempo(n)
    agua = filtro(r.standard_normal(n), 'bandpass', [500, 6000]) * (0.6 + 0.4 * np.abs(curva(n, r, 8, False)))
    gotas = seq([(r.uniform(0, 2.4), tom(r.uniform(700, 1600), 0.05, 0.3, queda=0.02)) for _ in range(30)], 2.6)
    e = np.minimum(1, t / 0.15) * np.minimum(1, (2.6 - t) / 0.3)
    return normal(reverb((agua * 0.4 + gotas) * e, 0.5, 0.2, r), 0.6)


@som('descarga')
def s_descarga(r):
    n = n_(3.4); t = tempo(n)
    alav = clique(r, 900, 0.06, 4) * 0.6
    agua = filtro(r.standard_normal(n), 'bandpass', [150, 3500]) * np.exp(-((t - 1.0) / 0.9) ** 2) * 0.6
    gorg = filtro(r.standard_normal(n), 'lowpass', 400) * np.clip(np.sin(2 * np.pi * 5 * t), 0, None) * np.exp(-((t - 2.0) / 0.6) ** 2) * 0.5
    return normal(reverb(seq([(0, alav)], 3.4) + agua + gorg, 0.6, 0.25, r), 0.7)


@som('cafeteira')
def s_cafeteira(r):
    n = n_(4.5); t = tempo(n)
    ferve = filtro(r.standard_normal(n), 'bandpass', [200, 1500]) * 0.15
    bolhas = seq([(r.uniform(0.3, 4.3), tom(r.uniform(250, 700), 0.06, r.uniform(0.2, 0.5), queda=0.03)) for _ in range(60)], 4.5)
    e = np.minimum(1, t / 0.6) * np.minimum(1, (4.5 - t) / 0.5)
    return normal(reverb((ferve + bolhas * 0.5) * e, 0.5, 0.15, r), 0.6)


@som('relogio')
def s_relogio(r):
    return normal(reverb(seq([(i, clique(r, 2900 if i % 2 else 2600, 0.03, 10) * 0.5) for i in range(6)], 6.1), 0.5, 0.2, r), 0.5)


@som('despertador')
def s_despertador(r):
    return normal(seq([(i * 0.5 + k * 0.12, tom(2600, 0.08, 0.5, forma='q')) for i in range(6) for k in range(3)]), 0.5)


@som('tabua')
def s_tabua(r):
    return normal(reverb(rangido(0.7, 45, 80, gs.TABUA, r), 0.8, 0.25, r))


@som('batida')
def s_batida(r):
    # uma pancada seca e pesada, por baixo do piso
    return normal(reverb(filtro(batida_madeira(r, 70, 0.8, 0.6), 'lowpass', 900), 1.2, 0.3, r))


@som('galho')
def s_galho(r):
    n = n_(0.5)
    x = seq([(r.uniform(0, 0.08), clique(r, r.uniform(1200, 2400), 0.06, 3) * r.uniform(0.4, 1)) for _ in range(5)], 0.5)
    return normal(reverb(x + filtro(r.standard_normal(n), 'bandpass', [1000, 5000]) * env(n, 0.002, 0.05) * 0.3, 1.6, 0.45, r), 0.7)


@som('pegar')
def s_pegar(r):
    n = n_(0.35); t = tempo(n)
    return normal(filtro(r.standard_normal(n), 'bandpass', [800, 5000]) * np.sin(np.pi * t / 0.35) ** 2 * 0.3 + np.pad(clique(r, 1500, 0.03, 3) * 0.2, (0, n - n_(0.03))), 0.5)


@som('binoculo')
def s_binoculo(r):
    return normal(seq([(0, clique(r, 1900, 0.03, 4) * 0.4), (0.12, clique(r, 2300, 0.03, 4) * 0.3)]), 0.5)


@som('lanterna_clique')
def s_lanterna(r):
    return normal(clique(r, 3400, 0.04, 7) + np.pad(metal(4200, 0.03, r, decai=0.01) * 0.2, (0, n_(0.04) - n_(0.03))), 0.6)


@som('caixa_metal')
def s_caixa_metal(r):
    return normal(reverb(mix(metal(310, 0.6, r, decai=0.25) * 0.5, metal(870, 0.4, r, decai=0.1) * 0.3, batida_madeira(r, 120, 0.3) * 0.6), 0.8, 0.25, r))


@som('parafuso')
def s_parafuso(r):
    partes = [(i * 0.55, rangido(0.4, 30, 50, [(2400, 18, 1), (3600, 20, 0.4)], r) * 0.25) for i in range(4)]
    partes.append((2.3, metal(520, 0.6, r, decai=0.3) * 0.4))
    return normal(reverb(seq(partes), 0.8, 0.25, r))


@som('correio')
def s_correio(r):
    ran = rangido(0.6, 80, 140, [(1300, 18, 1), (2500, 20, 0.4)], r) * 0.3
    return normal(reverb(seq([(0, ran), (0.62, metal(420, 0.5, r, decai=0.2) * 0.5)]), 1.0, 0.3, r))


# ================================================================ eletricos
@som('tv_liga')
def s_tv_liga(r):
    n = n_(1.2); t = tempo(n)
    tum = filtro(r.standard_normal(n), 'lowpass', 180) * env(n, 0.002, 0.12) * 0.7
    zun = np.sin(2 * np.pi * 15734 * t) * 0.02 * np.minimum(1, t / 0.4) + np.sin(2 * np.pi * 60 * t) * env(n, 0.01, 0.25) * 0.3
    return normal(tum + zun + np.pad(clique(r, 1100, 0.05, 3) * 0.6, (0, n - n_(0.05))), 0.7)


@som('tv_desliga')
def s_tv_desliga(r):
    n = n_(0.8)
    estalo = np.pad(clique(r, 900, 0.06, 2), (0, n - n_(0.06))) * 0.6
    chiado = filtro(r.standard_normal(n), 'bandpass', [200, 2400]) * env(n, 0.001, 0.07) * 0.4
    return normal(estalo + chiado, 0.7)


@som('queda_energia')
def s_queda(r):
    n = n_(2.2); t = tempo(n)
    estalo = filtro(r.standard_normal(n), 'highpass', 800) * env(n, 0.0005, 0.02) * 1.0
    zumbido = sum(np.sin(2 * np.pi * 60 * k * t * (1 - 0.35 * t / 2.2)) / k for k in (1, 2, 3)) * np.exp(-t / 0.6) * 0.4
    return normal(reverb(estalo + zumbido, 1.2, 0.3, r))


@som('gerador_liga')
def s_gerador(r):
    puxa = rangido(0.5, 60, 20, [(300, 4, 1), (700, 6, 0.4)], r, ruido=0.7) * 0.4
    m = s_motor(r)
    m = np.tile(m, 2)[:n_(4.5)] * np.minimum(1, tempo(n_(4.5)) / 1.2)
    return normal(seq([(0, puxa), (0.6, puxa * 0.8), (1.3, m * 0.8)]))


@som('pc_liga')
def s_pc_liga(r):
    n = n_(2.5); t = tempo(n)
    vent = filtro(rosa(n, r), 'bandpass', [150, 3000]) * np.minimum(1, t / 1.5) * 0.3
    bip = np.pad(tom(1000, 0.12, 0.4, forma='q'), (n_(1.4), 0))
    return normal(np.pad(clique(r, 1000, 0.05, 3), (0, n - n_(0.05))) * 0.7 + vent + np.pad(bip, (0, max(0, n - len(bip))))[:n], 0.7)


@som('pc_clique')
def s_pc_clique(r):
    return normal(clique(r, 2400, 0.03, 6), 0.4)


@som('tecla')
def s_tecla(r):
    return normal(clique(r, 1800, 0.035, 4) + np.pad(clique(r, 900, 0.02, 2) * 0.5, (0, n_(0.035) - n_(0.02))), 0.35)


@som('pc_entrar')
def s_pc_entrar(r):
    p = [(0.0, piano(midi('E5'), 0.5, 0.35)), (0.16, piano(midi('B5'), 0.9, 0.3)), (0.32, piano(midi('E6'), 1.2, 0.25))]
    return normal(reverb(seq(p), 1.4, 0.3, r), 0.5)


@som('pc_email')
def s_pc_email(r):
    return normal(reverb(seq([(0, piano(midi('G5'), 0.4, 0.3)), (0.13, piano(midi('C6'), 0.7, 0.3))]), 1.0, 0.25, r), 0.5)


@som('pc_erro')
def s_pc_erro(r):
    return normal(reverb(seq([(0, piano(midi('A3'), 0.6, 0.5) + piano(midi('C4'), 0.6, 0.4))]), 0.8, 0.2, r), 0.6)


# ================================================================ radio, fita, celular
@som('radio_bip')
def s_radio_bip(r):
    return normal(seq([(0, tom(1250, 0.09, 0.5)), (0.11, tom(1650, 0.12, 0.5))]), 0.45)


@som('radio_estalo')
def s_radio_estalo(r):
    n = n_(0.35)
    x = filtro(r.standard_normal(n), 'bandpass', [400, 4000]) * env(n, 0.001, 0.12)
    return normal(np.tanh(x * 3), 0.6)


@som('radio_ptt')
def s_radio_ptt(r):
    n = n_(0.3)
    return normal(np.pad(clique(r, 1500, 0.03, 5), (0, n - n_(0.03))) + filtro(r.standard_normal(n), 'bandpass', [500, 3000]) * env(n, 0.01, 0.08) * 0.4, 0.5)


@som('radio_knob')
def s_radio_knob(r):
    return normal(seq([(i * 0.07, clique(r, 2100, 0.025, 6) * 0.5) for i in range(5)]), 0.5)


@som('fita_play')
def s_fita_play(r):
    mec = clique(r, 700, 0.08, 2) * 0.8 + np.pad(clique(r, 2400, 0.03, 5) * 0.4, (0, n_(0.08) - n_(0.03)))
    n = n_(0.6)
    motor = filtro(r.standard_normal(n), 'bandpass', [150, 900]) * np.minimum(1, tempo(n) / 0.3) * 0.12
    return normal(seq([(0, mec), (0.05, motor)]), 0.7)


@som('fita_stop')
def s_fita_stop(r):
    return normal(clique(r, 650, 0.1, 2) + np.pad(clique(r, 2000, 0.03, 4) * 0.5, (0, n_(0.1) - n_(0.03))), 0.7)


@som('celular_toque', loop=True)
def s_toque(r):
    # toque polifonico de 2009 (melodia simples, original)
    notas = ['E6', 'C6', 'G5', 'C6', 'E6', 'G6', 'E6', 'C6']
    p = [(i * 0.16, tom(gs.hz(midi(m)), 0.14, 0.5, forma='q') + tom(gs.hz(midi(m)) * 2, 0.14, 0.15)) for i, m in enumerate(notas)]
    return normal(seq(p, 2.0), 0.4)


@som('celular_vibra')
def s_vibra(r):
    n = n_(1.4); t = tempo(n)
    zz = (np.sin(2 * np.pi * 160 * t) + 0.4 * np.sign(np.sin(2 * np.pi * 160 * t))) * ((t % 0.7) < 0.45)
    madeira = filtro(r.standard_normal(n), 'bandpass', [150, 900]) * ((t % 0.7) < 0.45) * 0.3
    return normal(filtro(zz * 0.4 + madeira, 'lowpass', 1500), 0.5)


@som('celular_cai')
def s_cai(r):
    return normal(seq([(i * 0.3, tom(480, 0.2, 0.5, forma='q')) for i in range(3)]), 0.4)


@som('sms')
def s_sms(r):
    return normal(seq([(0, tom(1320, 0.09, 0.5, forma='q')), (0.14, tom(1760, 0.12, 0.5, forma='q'))]), 0.4)


# ================================================================ carros
@som('motor_desliga')
def s_motor_desliga(r):
    m = np.tile(s_motor(r), 2)[:n_(1.8)]
    t = tempo(len(m))
    return normal(m * np.exp(-t / 0.35) + np.pad(clique(r, 600, 0.08, 2) * 0.3, (0, len(m) - n_(0.08))))


@som('motor_longe')
def s_motor_longe(r):
    m = np.tile(s_motor(r), 4)[:n_(9)]
    t = tempo(len(m))
    m = filtro(m, 'lowpass', 700) * np.minimum(1, t / 7) ** 1.5
    return normal(reverb(m, 2.5, 0.5, r), 0.6)


@som('freio')
def s_freio(r):
    n = n_(1.2); t = tempo(n)
    chiado = sum(ressoa(r.standard_normal(n), f, 40, 1) for f in (2100, 3150)) * np.exp(-t / 0.4) * 0.4
    cascalho = filtro(r.standard_normal(n), 'bandpass', [600, 5000]) * np.exp(-t / 0.5) * 0.4
    return normal(reverb(chiado + cascalho, 1.2, 0.3, r), 0.6)


@som('carro_porta')
def s_carro_porta(r):
    pan = metal(180, 0.5, r, decai=0.12) * 0.5 + filtro(r.standard_normal(n_(0.5)), 'lowpass', 500) * env(n_(0.5), 0.001, 0.05)
    return normal(reverb(seq([(0, clique(r, 1600, 0.04, 4) * 0.4), (0.05, pan)]), 0.9, 0.25, r))


# ================================================================ susto
@som('susto')
def s_susto(r):
    n = n_(3.0); t = tempo(n)
    cord = cordas([midi('C4'), midi('C#4'), midi('G4')], 0.2, 0.9, r, ataque=0.01, solta=2.6, brilho=4000)
    boom = gs.boom(0.9, r) if hasattr(gs, 'boom') else filtro(r.standard_normal(n), 'lowpass', 80) * np.exp(-t / 0.8)
    return rms_alvo(mix(cord * 0.4, boom * 0.6), -14)


def gravar(nome):
    gs.SONS = SONS
    gs.SAIDA = SAIDA
    return gs.gravar(nome)


def main():
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or list(SONS)
    for n in nomes:
        if n not in SONS:
            raise SystemExit(f'som desconhecido: {n}')
    caminho = os.path.join(SAIDA, 'sons.json')
    todos = json.load(open(caminho)) if os.path.exists(caminho) else {}
    nomes.sort(key=lambda n: SONS[n]['cat'] != 'musica')
    with Pool(int(os.environ.get('PROCS', 2))) as pool:
        for nome, info in pool.imap_unordered(gravar, nomes):
            todos[nome] = info
    todos = {k: todos[k] for k in sorted(todos) if k in SONS}
    with open(caminho, 'w') as f:
        json.dump(todos, f, indent=1, ensure_ascii=False)
    tot = sum(os.path.getsize(os.path.join(SAIDA, k + '.mp3')) for k in todos)
    print(f'{len(todos)} sons, {tot / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
