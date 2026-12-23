#!/usr/bin/env python3
"""Sons novos do Ouvinte (a criatura): garganta que estala, fungadas no seu rosto, unhas na madeira, murro na porta do armario,
tapas de quem corre de quatro, ossos, gotas, a queda do teto, os berros da cacada, a respiracao de perto, a presenca (a casa
fica muda), o susto de perceber que ele estava ali, o folego do personagem e as lampadas falhando. Tudo sintetizado aqui.

Saida: assets/som/<nome>.mp3 e as entradas em assets/manifesto.json (com "fora": 1 = nao vai embutido no index.html:
quando o jogo abre sem a pasta assets, ele usa os sons antigos no lugar).
Uso:  python3 tools/gerar_sons_monstro.py [nomes...]
"""
import json
import os
import sys
from multiprocessing import Pool

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gerar_sons as g
from gerar_sons import (SR, acaso, bolha, boom, circular, colar, curva, eco_laco, env, espectral, fade, filtro, formantes, glote, graos, marrom, metal,
                        mix, modos, n_, normal, passo, rangido, reverb, rms_alvo, rosa, sat, signal, tempo, trajeto, vogal_traj)

NOVOS = {}
MAN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'manifesto.json')
PI2 = 2 * np.pi


def som(nome, cat='monstro', loop=False, kbps=96, estereo=False):
    def reg(f):
        NOVOS[nome] = g.SONS[nome] = dict(f=f, cat=cat, loop=loop, kbps=kbps, estereo=estereo)
        return f
    return reg


def janela(n, a, b):
    """sobe em a s, desce em b s"""
    t = tempo(n); d = n / SR
    return np.clip(t / max(a, 1e-4), 0, 1) * np.clip((d - t) / max(b, 1e-4), 0, 1)


# ------------------------------------------------------------------ a GARGANTA: cada pulso e um estalo; devagar sao cliques, depressa vira um coaxo
def garganta(r, dur, taxas, vog=(('o', 0), ('a', .5), ('o', 1)), esc=.84, ar=.22, vol=None):
    n = n_(dur); taxa = trajeto(n, taxas) * np.exp(curva(n, r, 7, False) * .16); fase = np.cumsum(taxa / SR); ks = np.nonzero(np.diff(np.floor(fase)) > 0)[0]; x = np.zeros(n); so = np.zeros(n)
    for i in ks:
        for d, a in ((0, r.uniform(.55, 1)), (r.uniform(.004, .009), r.uniform(.0, .55))):  # a prega abre e bate: dois estalinhos colados
            j = i + n_(d); m = min(n - j, n_(.016))
            if m < 40: continue
            tk = tempo(m); x[j:j + m] += a * (np.sin(PI2 * r.uniform(520, 900) * tk) * np.exp(-tk / .0016) + .6 * r.standard_normal(m) * np.exp(-tk / .0011))
        m = min(n - i, n_(.055)); so[i:i + m] += np.exp(-tempo(m) / .018) * r.uniform(.5, 1)
    F = vogal_traj(n, [(p, v) for v, p in vog]); y = formantes(x, F, esc, larg=(42, 60, 90, 130), ganhos=(1, .95, .6, .4)); y /= np.abs(y).max() + 1e-9
    peito = filtro(x, 'lowpass', 240); peito /= np.abs(peito).max() + 1e-9
    bafo = formantes(r.standard_normal(n), F, esc); bafo /= np.abs(bafo).max() + 1e-9; y = y + .55 * peito + ar * bafo * (.25 + np.clip(so, 0, 1.6))
    e = janela(n, .03, min(.5, dur * .3)) if vol is None else trajeto(n, vol)
    return y * e


@som('garganta1')
def s_g1(r): return normal(reverb(garganta(r, 1.9, [(0, 7), (.35, 13), (.75, 27), (1, 34)]), .7, .16, r))


@som('garganta2')
def s_g2(r): return normal(reverb(garganta(r, 2.6, [(0, 34), (.4, 22), (.8, 9), (1, 5)], (('a', 0), ('o', .6), ('u', 1))), .7, .16, r))


@som('garganta3')
def s_g3(r):
    x = np.zeros(n_(1.5))
    for t0, d, a in ((.02, .26, 1), (.42, .20, .8), (.80, .55, 1)): colar(x, garganta(r, d, [(0, 30), (1, 19)], esc=.9) * a, t0)
    return normal(reverb(x, .7, .16, r))


@som('garganta4')
def s_g4(r): return normal(reverb(garganta(r, 3.4, [(0, 11), (.2, 24), (.45, 30), (.7, 17), (1, 6)], (('u', 0), ('o', .3), ('a', .6), ('o', 1)), esc=.78), .8, .18, r))


# ------------------------------------------------------------------ CHEIRANDO o seu rosto: seco, colado no ouvido
def fungada(r, d, esc=.95):
    n = n_(d); t = tempo(n); e = np.clip(t / (d * .75), 0, 1) ** 1.3 * np.clip((d - t) / .025, 0, 1)
    nariz = formantes(r.standard_normal(n), [270, 1050, 2350, 3500], esc, larg=(70, 160, 260, 340)); nariz /= np.abs(nariz).max() + 1e-9; ch = filtro(r.standard_normal(n), 'bandpass', [2200, 8200]); ch /= np.abs(ch).max()
    tr = 1 + .35 * curva(n, r, 55, False); mu = graos(n, r, 90, [900, 3800], .004, e); mu /= np.abs(mu).max() + 1e-9
    return (nariz * .8 + ch * .42 * tr + mu * .30) * e


def bafo(r, d, esc=.86, treme=0):
    n = n_(d); t = tempo(n); e = np.clip(t / .10, 0, 1) * np.exp(-t / (d * .42)) * np.clip((d - t) / .15, 0, 1); F = vogal_traj(n, [(0, 'a'), (1, 'u')])
    x = formantes(r.standard_normal(n), F, esc); x /= np.abs(x).max(); sopro = filtro(r.standard_normal(n), 'lowpass', 210); sopro *= 1 + .7 * curva(n, r, 14, False); sopro /= np.abs(sopro).max()
    if treme: e = e * (1 + treme * np.sin(PI2 * 8.5 * t + curva(n, r, 3, False)))
    return (x * .75 + sopro * .55) * e


def cheirar(r, pads, exp):
    x = np.zeros(n_(pads[-1][0] + pads[-1][1] + (exp or 0) + .35))
    for t0, d in pads: colar(x, fungada(r, d, r.uniform(.9, 1.05)) * r.uniform(.75, 1), t0)
    if exp:
        t0 = pads[-1][0] + pads[-1][1] + .10; colar(x, bafo(r, exp) * .8, t0); colar(x, garganta(r, exp * .8, [(0, 24), (1, 9)], esc=.8) * .22, t0 + .1)
    return normal(reverb(x, .35, .08, r), .8)


@som('cheira1')
def s_c1(r): return cheirar(r, [(.02, .22), (.30, .17), (.52, .30)], 0)


@som('cheira2')
def s_c2(r): return cheirar(r, [(.02, .62)], 1.3)


@som('cheira3')
def s_c3(r): return cheirar(r, [(.02, .14), (.20, .12), (.36, .13), (.52, .45)], 1.0)


# ------------------------------------------------------------------ BERROS: a cacada e o grito na sua cara
def berro(r, pico, dur, vog, esc=.92, flut=24, rasgo=2.6, grave=1.0, puxa=.22):
    n = n_(dur); t = tempo(n); f0 = trajeto(n, [(0, pico * .42), (.05, pico * .85), (.16, pico), (.42, pico * .93), (.70, pico * .72), (.90, pico * .45), (1, pico * .28)]); f0 *= 1 + .05 * np.sin(PI2 * 6.3 * t) * np.clip(t / .4, 0, 1) + .025 * curva(n, r, 26, False)
    F = vogal_traj(n, [(p, v) for v, p in vog]); q = lambda k, j, asp, br, es: (lambda y: y / (np.abs(y).max() + 1e-9))(formantes(glote(f0 * k, r, j, asp, br), F, es))
    v = q(1, .04, .45, 1, esc) + .62 * q(1.414, .05, .35, 1, esc * 1.05) + .55 * q(2.04, .05, .2, 1, esc * 1.12) + .75 * grave * q(.5, .06, .85, .6, esc * .84)  # o tritono e o que doi no ouvido
    fl = np.clip((t - dur * .22) / (dur * .25), 0, 1); v *= 1 - fl * .62 * (.5 + .5 * np.sign(np.sin(np.cumsum(PI2 * flut * (1 + .22 * curva(n, r, 5, False)) / SR)))) * (.7 + .3 * r.random())  # a garganta batendo no meio do berro
    gf = trajeto(n, [(0, 1500), (.2, 2700), (.55, 2300), (1, 1200)]) * (1 + .07 * curva(n, r, 34, False)); guin = np.sin(np.cumsum(PI2 * gf / SR)) * (1 + .8 * curva(n, r, 160, False)) * .10
    ar = formantes(r.standard_normal(n), F, esc); ar = ar / np.abs(ar).max() * .42 + filtro(r.standard_normal(n), 'bandpass', [2600, 8000]) * .055
    e = np.clip(t / .05, 0, 1) * np.clip((dur - t) / (dur * .42), 0, 1) ** .8; x = sat((v * .62 + ar + guin) * e * 1.3, rasgo)
    out = np.zeros(n_(puxa + dur + 1.1))
    if puxa: colar(out, engasgo(r, puxa + .03) * .45, 0)
    colar(out, x, puxa); colar(out, filtro(signal.resample(x, int(n / .55))[:n], 'lowpass', 900) * .55 * grave, puxa)
    colar(out, garganta(r, 1.2, [(0, 29), (.5, 18), (1, 7)], esc=.84) * .40, puxa + dur * .80); return filtro(out, 'highpass', 45)


def engasgo(r, d, sobe=2.2):
    """puxa o ar com a garganta fechada, logo antes de atacar"""
    n = n_(d); t = tempo(n); e = (t / d) ** 1.6 * np.clip((d - t) / .03, 0, 1); F = vogal_traj(n, [(0, 'u'), (1, 'a')]); x = formantes(r.standard_normal(n), F, 1.0); x /= np.abs(x).max() + 1e-9
    v = formantes(glote(trajeto(n, [(0, 150), (1, 150 * sobe)]), r, .10, .8, .8), F, 1.0); v /= np.abs(v).max() + 1e-9
    return (x * .8 + v * .42 + filtro(r.standard_normal(n), 'bandpass', [2500, 7000]) * .06) * e


@som('berro1')
def s_b1(r): return normal(reverb(berro(r, 520, 2.3, (('e', 0), ('a', .25), ('a', .6), ('o', 1))), 1.9, .28, r))


@som('berro2')
def s_b2(r): return normal(reverb(berro(r, 690, 1.9, (('i', 0), ('e', .18), ('a', .55), ('u', 1)), esc=1.0, flut=31), 1.9, .28, r))


@som('berro3')
def s_b3(r): return normal(reverb(berro(r, 390, 2.8, (('o', 0), ('a', .3), ('e', .6), ('o', 1)), esc=.82, flut=17, grave=1.25), 2.1, .30, r))


@som('berro4')
def s_b4(r):
    a = berro(r, 600, 1.1, (('a', 0), ('e', .5), ('a', 1)), flut=27); b = berro(r, 760, 1.7, (('e', 0), ('a', .4), ('o', 1)), flut=34, puxa=.16); x = np.zeros(max(len(a), n_(1.05) + len(b))); colar(x, a * .8, 0); colar(x, b, 1.05)  # dois berros emendados, com o ar puxado no meio
    return normal(reverb(x, 1.9, .28, r))


@som('gritocara1')
def s_gc1(r): return normal(sat(reverb(berro(r, 880, .78, (('a', 0), ('e', .4), ('a', 1)), esc=1.05, flut=36, rasgo=3.6, puxa=0)[:n_(1.25)], .8, .14, r) * 1.2, 1.7), .95)


@som('gritocara2')
def s_gc2(r): return normal(sat(reverb(berro(r, 1040, .70, (('e', 0), ('i', .3), ('a', 1)), esc=1.1, flut=42, rasgo=3.6, puxa=0)[:n_(1.15)], .8, .14, r) * 1.2, 1.7), .95)


@som('aspira1')
def s_a1(r): return normal(reverb(engasgo(r, .60), .5, .12, r), .8)


@som('aspira2')
def s_a2(r): return normal(reverb(np.concatenate([engasgo(r, .22, 1.5) * .6, np.zeros(n_(.05)), engasgo(r, .55, 2.8)]), .5, .12, r), .8)


# ------------------------------------------------------------------ UNHAS, MURRO, TAPAS, OSSOS
PORTA = [(210, 5, .9), (430, 8, 1), (880, 10, .8), (1450, 12, .55), (2600, 13, .32), (4300, 13, .15)]


def unha(r, dur, v0, v1):
    n = n_(dur); taxa = trajeto(n, [(0, v0), (1, v1)]) * np.exp(curva(n, r, 9, False) * .42); fase = np.cumsum(taxa / SR); imp = np.zeros(n); k = np.nonzero(np.diff(np.floor(fase)) > 0)[0]; imp[k] = r.uniform(.4, 1, len(k)); pr = janela(n, .12, .10) * (.55 + .45 * np.abs(curva(n, r, 4, False)))
    x = modos(imp * pr, [(f * r.uniform(.96, 1.04), q, a) for f, q, a in PORTA]); x /= np.abs(x).max() + 1e-9; ras = filtro(r.standard_normal(n), 'bandpass', [1700, 6800]) * (.4 + .6 * np.abs(curva(n, r, 60, False))); ras /= np.abs(ras).max()
    return x * .8 + ras * pr * .38


def tique(r, a=1.0):
    n = n_(.09); imp = np.zeros(n); imp[0] = 1; tk = tempo(n); return a * (modos(imp, PORTA) * 6 + filtro(r.standard_normal(n), 'bandpass', [2200, 7000]) * np.exp(-tk / .0016) * .8)


@som('unhas1')
def s_u1(r):
    x = np.zeros(n_(2.3))
    for k in range(4): colar(x, unha(r, 1.75 + r.uniform(-.1, .1), r.uniform(95, 130), r.uniform(38, 55)) * r.uniform(.6, 1), .02 + k * r.uniform(.02, .06))
    return normal(reverb(filtro(x, 'highpass', 120), .5, .14, r))


@som('unhas2')
def s_u2(r):
    x = np.zeros(n_(2.0))
    for v in range(2):  # tamborila: mindinho ate o indicador, duas vezes
        for k in range(4): colar(x, tique(r, r.uniform(.6, 1)), .04 + v * .52 + k * (.058 + .012 * r.random()))
    for k in range(3): colar(x, unha(r, .75, 70, 40) * .55, 1.08 + k * .03)
    return normal(reverb(filtro(x, 'highpass', 120), .5, .14, r))


@som('unhas3')
def s_u3(r):
    x = np.zeros(n_(3.2)); colar(x, unha(r, 2.9, 26, 17) * 1.0, .03); colar(x, unha(r, 2.6, 31, 20) * .6, .18)  # uma unha so, bem devagar: tec, tec, tec
    return normal(reverb(filtro(x, 'highpass', 120), .5, .14, r))


def murro(r, f=1.0):
    n = n_(1.5); t = tempo(n); imp = np.zeros(n); imp[0] = 1
    for d, a in ((.045, .42), (.085, .22), (.15, .26), (.23, .13), (.33, .08)): imp[n_(d * r.uniform(.9, 1.1))] += a  # a porta batendo no batente
    x = modos(imp, [(58 * f, 3, 1.7), (96 * f, 4, 1.3), (165 * f, 5, 1), (290 * f, 6, .7), (470 * f, 8, .5), (860 * f, 9, .3), (1500 * f, 10, .15)]); x /= np.abs(x).max()
    x += filtro(r.standard_normal(n), 'lowpass', 230) * np.exp(-t / .08) * 2.4 + filtro(r.standard_normal(n), 'bandpass', [900, 5200]) * np.exp(-t / .010) * .9
    for k in range(9): i = n_(r.uniform(.05, .55)); m = n_(.05); x[i:i + m] += metal(r.uniform(1900, 3600), .05, r, decai=.012)[:m] * r.uniform(.02, .10)  # dobradicas
    x += graos(n, r, 60, [700, 3500], .004, np.exp(-t / .25)) * .25; return normal(sat(reverb(x, .55, .20, r), 1.8), .95)


som('murro1')(lambda r: murro(r)); som('murro2')(lambda r: murro(r, .86))


def tapa(r):
    n = n_(.42); t = tempo(n); x = passo(r)[:n] * .55; esc = r.uniform(.9, 1.15)
    x = x + filtro(r.standard_normal(n), 'bandpass', [420 * esc, 3000 * esc]) * np.exp(-t / .007) * .85 + np.sin(PI2 * np.cumsum(118 * esc * (1 + .9 * np.exp(-t / .010))) / SR) * np.exp(-t / .045) * .8
    for k in range(4): colar(x, tique(r, r.uniform(.12, .34)), .010 + k * r.uniform(.006, .015))
    return normal(reverb(fade(x, .0004, .05), .45, .12, r))


for _i in range(4): som(f'tapa{_i + 1}')(tapa)


def junta(r, qts, passo_t):
    x = np.zeros(n_(.25 + qts * passo_t[1] + .25)); t0 = .01
    for _ in range(qts):
        k = n_(.06); tk = tempo(k); f = r.uniform(380, 900); imp = np.zeros(k); imp[0] = 1
        cr = modos(imp, [(f, 5, 1), (f * 2.3, 7, .8), (f * 4.1, 8, .5)]); cr /= np.abs(cr).max(); cr = cr * .9 + filtro(r.standard_normal(k), 'bandpass', [1300, 6200]) * np.exp(-tk / .0024) * .7 + np.sin(PI2 * 170 * tk) * np.exp(-tk / .007) * .5
        colar(x, cr * r.uniform(.55, 1), t0)
        for _k in range(r.integers(2, 7)): colar(x, filtro(r.standard_normal(60), 'highpass', 1500) * np.hanning(60) * r.uniform(.04, .22), t0 + r.uniform(.004, .05))
        t0 += r.uniform(*passo_t)
    return normal(reverb(filtro(x, 'highpass', 100), .45, .12, r))


for _i, (_q, _p) in enumerate(((1, (.05, .06)), (3, (.03, .08)), (5, (.03, .11)), (8, (.025, .09)))): som(f'junta{_i + 1}')(lambda r, q=_q, p=_p: junta(r, q, p))


# ------------------------------------------------------------------ GOTA do teto e a QUEDA
def gota(r):
    x = np.zeros(n_(.35)); k = n_(.02); colar(x, filtro(r.standard_normal(k), 'bandpass', [900, 5000]) * np.exp(-tempo(k) / .003) * .5, .005); colar(x, bolha(r.uniform(620, 980), .10, r, 5) * .9, .012); colar(x, bolha(r.uniform(1500, 2400), .05, r) * .3, r.uniform(.03, .07)); return normal(reverb(x, 1.3, .34, r), .7)


for _i in range(3): som(f'gota{_i + 1}')(gota)


@som('cai1')
def s_cai(r):
    x = np.zeros(n_(2.2)); colar(x, boom(1.0, r, 50, 1.1) * 1.0, 0); colar(x, passo(r, pesado=True) * .9, .0); colar(x, passo(r, pesado=True, rangir=True) * .7, .055)
    for k in range(4): colar(x, tapa(r) * r.uniform(.25, .5), .01 + k * r.uniform(.015, .04))
    colar(x, junta(r, 6, (.03, .09)) * .45, .10); m = n_(1.6); colar(x, graos(m, r, 45, [500, 4200], .005, np.exp(-tempo(m) / .45)) * .35, .12)
    return normal(sat(reverb(x, 1.1, .26, r), 1.5), .95)


# ------------------------------------------------------------------ RESPIRACAO de perto (laco), PRESENCA (laco) e o susto de PERCEBER
@som('respira2', loop=True)
def s_resp(r):
    N = n_(7.4); buf = np.zeros(N + n_(2.5)); n = n_(2.3); t = tempo(n); e = np.sin(np.pi * np.clip(t / 2.3, 0, 1)) ** 1.2 * np.clip((2.3 - t) / .12, 0, 1); F = vogal_traj(n, [(0, 'u'), (.6, 'o'), (1, 'a')])
    x = formantes(r.standard_normal(n), F, .80); x /= np.abs(x).max(); f = glote(np.full(n, 27.) * (1 + .15 * curva(n, r, 3, False)), r, .10, .7, .8); f = np.clip(np.abs(f) * 3, 0, 1.6); x = x * (.45 + .7 * f); x += filtro(r.standard_normal(n), 'bandpass', [1900, 6000]) * .06 * (.4 + f); colar(buf, x * e, .10)
    colar(buf, bafo(r, 3.3, .78) * .9, 2.85); colar(buf, garganta(r, 3.3, [(0, 33), (.4, 23), (.8, 12), (1, 7)], (('a', 0), ('o', .5), ('u', 1)), esc=.76) * .60, 2.90)
    for _ in range(26): colar(buf, bolha(r.uniform(260, 760), r.uniform(.03, .08), r, 6) * r.uniform(.03, .13), r.choice([r.uniform(.5, 2.2), r.uniform(3.0, 5.6)]))  # saliva
    return rms_alvo(filtro(circular(reverb(buf, .6, .14, r), N), 'highpass', 48), -20)


@som('presenca', cat='clima', loop=True, estereo=True)
def s_pres(r):
    N = n_(12); t = tempo(N); per = lambda f: round(f * N / SR) * SR / N; y = []
    for c in range(2):
        a = sum(np.sin(PI2 * per(f) * t + r.uniform(0, 6)) * v for f, v in ((31, .8), (33.4, .7), (47, .45), (62.3, .35))); res = .55 + .45 * np.sin(PI2 * per(.17) * t + c)
        hum = sum(np.sin(PI2 * per(f) * t + .8 * np.sin(PI2 * per(.25) * t + c + f) + r.uniform(0, 6)) * v for f, v in ((116.5, .22), (123.5, .20), (174.6, .10), (185, .09), (246.9, .04)))  # um coro parado, desafinado: o que se ouve no celular
        ru = espectral(N, r, lambda f: np.exp(-((f - 240) / 130) ** 2)) * .10 * (.6 + .4 * curva(N, r, .4)); fi = sum(np.sin(PI2 * per(f) * t) * v for f, v in ((5200, .010), (5214, .010), (7900, .006)))
        y.append(a * res * .5 + hum * (1.3 - .5 * res) + ru + fi)
    return rms_alvo(np.array(y), -21)


def perceber(r, tipo):
    n = n_(2.4); t = tempo(n); T0 = .62; x = np.zeros((2, n)); ini = n_(T0); m = n - ini; tk = tempo(m)
    for f in ((233, 247, 349, 370, 523) if tipo == 0 else (207, 220, 311, 466, 494, 698)):  # um cluster que incha de tras para a frente e para de repente
        v = r.uniform(.6, 1); fz = np.cumsum(PI2 * f * (1 + .004 * np.sin(PI2 * 5.7 * t + r.uniform(0, 6)) + .0025 * curva(n, r, 9, False)) / SR); s = sum(np.sin(fz * k) / k for k in range(1, 9)); e = np.where(t < T0, (t / T0) ** 2.6, np.exp(-(t - T0) / .055)); p = r.uniform(.2, .8); x[0] += s * e * v * p; x[1] += s * e * v * (1 - p)
    x /= np.abs(x).max(); b = boom(1.0, r, 41, m / SR)[:m]; x[:, ini:ini + len(b)] += b * .85; cor = sum(np.sin(PI2 * f * tk + r.uniform(0, 6)) * v for f, v in ((61.7, .5), (92.5, .35), (130.8, .2), (138.6, .2))) * np.exp(-tk / .7) * np.clip(tk / .02, 0, 1); x[:, ini:] += cor * .5
    return normal(reverb(x, 2.2, .30, r), .85)


som('perceber1', cat='efeito', estereo=True)(lambda r: perceber(r, 0)); som('perceber2', cat='efeito', estereo=True)(lambda r: perceber(r, 1))


# ------------------------------------------------------------------ o FOLEGO de quem joga, o CORACAO e as LAMPADAS
def folego(r, puxa, solta, treme):
    x = np.zeros(n_(puxa + solta + .25)); n = n_(puxa); t = tempo(n); e = np.sin(np.pi * np.clip(t / puxa, 0, 1)) ** .8; F = vogal_traj(n, [(0, 'y'), (1, 'e')]); a = formantes(r.standard_normal(n), F, 1.08); a /= np.abs(a).max(); a += filtro(r.standard_normal(n), 'bandpass', [2500, 8000]) * .05
    colar(x, a * e * (1 + treme * .5 * np.sin(PI2 * 9 * t)) * .8, .02); colar(x, bafo(r, solta, 1.12, treme) * .7, puxa + .06); return normal(filtro(reverb(x, .25, .05, r), 'highpass', 140), .7)


som('folego1', cat='voz_jogador')(lambda r: folego(r, .34, .55, .30)); som('folego2', cat='voz_jogador')(lambda r: folego(r, .28, .48, .40)); som('folego3', cat='voz_jogador')(lambda r: folego(r, .42, .62, .35)); som('alivio1', cat='voz_jogador')(lambda r: folego(r, .55, 1.7, .55)); som('alivio2', cat='voz_jogador')(lambda r: folego(r, .70, 2.0, .45))


@som('coracao', cat='efeito')
def s_cor(r):
    n = n_(.62); x = np.zeros(n)
    for t0, f, a, q in ((.0, 54, 1.0, .060), (.205, 66, .62, .045)):
        m = n - n_(t0) - 1; tk = tempo(m); s = np.sin(PI2 * np.cumsum(f * (1 + 1.1 * np.exp(-tk / .014))) / SR) * np.exp(-tk / q) + .55 * np.sin(PI2 * np.cumsum(f * 2.6 * (1 + .5 * np.exp(-tk / .01))) / SR) * np.exp(-tk / (q * .55)) + filtro(r.standard_normal(m), 'bandpass', [120, 420]) * np.exp(-tk / .018) * .5; colar(x, s * a, t0)
    return normal(sat(fade(x, .002, .06), 1.8), .9)


def falha(r, zum):
    n = n_(.18 + zum); t = tempo(n); x = np.zeros(n)
    for _ in range(r.integers(2, 5)): colar(x, metal(r.uniform(2600, 5200), .05, r, decai=.006) * r.uniform(.3, .8) + filtro(r.standard_normal(n_(.05)), 'highpass', 2500) * np.exp(-tempo(n_(.05)) / .0015) * .6, r.uniform(0, .10 + zum * .7))
    z = np.sign(np.sin(PI2 * 120 * t)) * .10 + np.sin(PI2 * 240 * t) * .12 + np.sin(PI2 * 3960 * t) * .025; x += z * (curva(n, r, 22, False) > -.2) * janela(n, .004, .05); return normal(reverb(x, .4, .10, r), .7)


for _i, _z in enumerate((.10, .22, .34)): som(f'luzfalha{_i + 1}', cat='efeito')(lambda r, z=_z: falha(r, z))


def main():
    nomes = sys.argv[1:] or list(NOVOS); os.makedirs(g.SAIDA, exist_ok=True); man = json.load(open(MAN))
    with Pool(int(os.environ.get('PROCS', 3))) as p: feitos = p.map(g.gravar, nomes, chunksize=1)
    for nome, info in feitos: arq = nome + '.mp3'; man['sons'][nome] = {'arquivo': arq, 'bytes': os.path.getsize(os.path.join(g.SAIDA, arq)), **info, 'fora': 1}
    man['sons'] = {k: man['sons'][k] for k in sorted(man['sons'])}
    with open(MAN, 'w', encoding='utf-8') as f: json.dump(man, f, ensure_ascii=False, indent=1)
    print(len(feitos), 'sons,', round(sum(os.path.getsize(os.path.join(g.SAIDA, n + '.mp3')) for n in NOVOS if os.path.exists(os.path.join(g.SAIDA, n + '.mp3'))) / 1e3), 'KB')


if __name__ == '__main__': main()
