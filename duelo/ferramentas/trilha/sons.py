"""Efeitos sonoros do filme (os nomes sao os do roteiro) e o ambiente de cada cenario. Tudo sintetizado."""
import sys, json, time
from multiprocessing import Pool
from partitura import *
from partitura import _tt, _n1

def _r(*k): return sorte('fx', *k)
def _sopro(dur, f0, f1, f2, q, r, pico_=.45, forma=2.):      # vento curto: a faixa sobe e desce
    n = N(dur); u = np.arange(n) / n; f = np.interp(u, [0, pico_, 1], [np.log(f0), np.log(f1), np.log(f2)]); e = np.where(u < pico_, (u / pico_) ** forma, ((1 - u) / (1 - pico_)) ** (forma * .8)); return passa(ruido(n, r), np.exp(f), q, 'banda') * e
def _graos(dur, k, r, f=(1500, 7000), d=(.002, .012), dens=1.):    # estalinhos espalhados (folhas, pedrinhas, gotas secas)
    n = N(dur); o = np.zeros(n)
    for _ in range(k):
        i = int(n * r.uniform() ** dens * .92); m = N(r.uniform(*d) * 5); m = min(m, n - i); fq = np.exp(r.uniform(np.log(f[0]), np.log(f[1]))); t = np.arange(m) / SR; o[i:i + m] += r.uniform(.2, 1) * np.sin(2 * np.pi * fq * t + r.uniform(0, 6)) * np.exp(-t / r.uniform(*d)) + .4 * r.uniform(.2, 1) * r.standard_normal(m) * np.exp(-t / d[0])
    return o
def _bolhas(dur, k, r, f=(350, 2600), dens=1.4):     # gotas que sobem de tom
    n = N(dur); o = np.zeros(n)
    for _ in range(k):
        i = int(n * r.uniform() ** dens * .9); d = r.uniform(.008, .05); m = min(N(d * 5), n - i); t = np.arange(m) / SR; f0 = np.exp(r.uniform(np.log(f[0]), np.log(f[1]))); o[i:i + m] += r.uniform(.15, 1) * (600 / f0) ** .3 * np.sin(2 * np.pi * f0 * t * (1 + 6 * t * r.uniform(.3, 1.6))) * np.exp(-t / d) * np.minimum(1, t / .0015)
    return o
def _soco(f0, f1, tau, r, dur=.7, estalo=1.): n = N(dur); t = _tt(n); x = seno(f1 + (f0 - f1) * np.exp(-t / (tau * .28))) * np.exp(-t / tau); return x + estalo * (.8 * passa(ruido(n, r), 1500, .7, 'banda') * np.exp(-t / .012) + .45 * passa(ruido(n, r), 420, .8, 'banda') * np.exp(-t / .045) + .3 * passa(ruido(n, r), 4500, .7, 'alto') * np.exp(-t / .004))
def _soma(*L): n = max(x.shape[-1] for x in L); o = np.zeros(n); [o.__setitem__(slice(0, x.shape[-1]), o[:x.shape[-1]] + x) for x in L]; return o
def _em(x, t): return np.concatenate([np.zeros(N(t)), x])
def _sat(x, k=1.5): x = _n1(x); return np.tanh(k * x) / np.tanh(k)
def _clang(f, r, dur=1.2, brilho=1.): h = np.array([1, 1.483, 2.012, 2.741, 3.36, 4.18, 5.43, 6.9, 8.6]); return modos(f * h * (1 + r.uniform(-.012, .012, 9)), np.array([.8, .7, 1, .75, .6, .5, .4, .3, .2]) * brilho ** np.arange(9), dur * np.array([.34, .28, .3, .2, .16, .12, .09, .06, .04]), dur, r)

@guarda
def fx(nome, tom=1., v=0):          # devolve o som mono, pico 1
    r = _r(nome, v); k = tom * (1 + r.uniform(-.03, .03))
    if nome == 'gota': x = _soma(modos([1], [0], [.1], 1.), *[_em(a * np.sin(2 * np.pi * (f * _tt(N(.16)) * (1 + 4.2 * _tt(N(.16))))) * np.exp(-_tt(N(.16)) / d) * np.minimum(1, _tt(N(.16)) / .001), t) for t, f, a, d in [(0, 760 * k, 1, .03), (.085, 1180 * k, .5, .018), (.17, 940 * k, .22, .02)]])
    elif nome == 'corda': return koto(TOM - 12, .7, dobra=1.)
    elif nome == 'olhos': n = N(1.6); t = _tt(n); x = sum(a * seno(np.full(n, f * k)) * (1 + .3 * np.sin(2 * np.pi * b * t)) for f, a, b in [(1174.7, .5, 5), (1760, .4, 7), (2637, .3, 9), (293.7, .6, 3)]) * np.minimum(1, t / .16) * np.exp(-np.maximum(0, t - .16) / .4) + .5 * _pad0(_sopro(.5, 800, 5200, 7000, 1.4, r, .8), n)
    elif nome == 'passo_agua': d = r.uniform(.16, .24); n = N(.34); t = _tt(n); x = passa(ruido(n, r), 900 * k * (1 + 1.4 * np.exp(-t / .03)), .8, 'banda') * np.minimum(1, t / .004) * np.exp(-t / .045) * .8 + _bolhas(.34, 9, r, (500 * k, 2600 * k)) * .7 + .35 * seno(130 * k * (1 + .5 * np.exp(-t / .01))) * np.exp(-t / .03)
    elif nome == 'passo': n = N(.22); t = _tt(n); x = seno(105 * k * (1 + .6 * np.exp(-t / .012))) * np.exp(-t / .035) + .4 * passa(ruido(n, r), 1700, .7, 'banda') * np.exp(-t / .02)
    elif nome == 'passo_folha': n = N(.32); t = _tt(n); x = _graos(.32, 34, r, (1800, 8500), (.0015, .006), 1.5) * .6 + .5 * passa(ruido(n, r), 3800, .6, 'banda') * np.exp(-t / .05) * np.minimum(1, t / .01) + .5 * seno(92 * k * (1 + .5 * np.exp(-t / .012))) * np.exp(-t / .04)
    elif nome == 'passo_papel': n = N(.2); t = _tt(n); x = passa(ruido(n, r), 2300 * k, 1.1, 'banda') * np.exp(-t / .016) + .6 * seno(190 * k * (1 + .3 * np.exp(-t / .01))) * np.exp(-t / .028) + _graos(.2, 7, r, (2500, 7000), (.001, .003)) * .3
    elif nome in ('passo_madeira', 'casco'): q = 1.5 if nome == 'casco' else 1.; n = N(.36); t = _tt(n); x = modos(np.array([172, 398, 655, 1120, 1870]) * k * q, [1, .8, .5, .3, .2], [.07, .05, .035, .02, .012], .36, r) + .35 * passa(ruido(n, r), 2600, .8, 'banda') * np.exp(-t / .008)
    elif nome == 'asas': x = _soma(*[_em(_sopro(.22, 130, 520 * k, 160, .9, r, .4) * a, t) for t, a in [(0, 1), (.17, .75), (.36, .5)]]) + .0
    elif nome == 'saca': n = N(1.5); t = _tt(n); s_ = passa(ruido(n, r), 2300 + 4200 * np.clip(t / .32, 0, 1), 5., 'banda') * np.where(t < .32, t / .32, np.exp(-(t - .32) / .03)); x = s_ * 2.2 + _pad0(_em(_clang(2350 * k, r, 1.18, .85) * .45, .31), n)
    elif nome == 'vento': x = _sopro(r.uniform(.26, .36), 260 * k, 1150 * k, 320 * k, 1.1, r, .5)
    elif nome == 'vento_forte': d = r.uniform(.42, .56); x = _sopro(d, 150 * k, 900 * k, 190 * k, .9, r, .52) + .4 * _sopro(d, 900 * k, 3600 * k, 1000 * k, 1.1, r, .5)
    elif nome == 'coracao': n = N(.5); t = _tt(n); b = lambda f, d: seno(f * (1 + .5 * np.exp(-t / .02))) * np.exp(-t / d) * np.minimum(1, t / .006); x = b(54, .075); y = b(62, .055) * .7; j = N(.17); x[j:] += y[:n - j]; x = x + .12 * passa(rosa(n, r), 180, .7) * np.exp(-t / .1)
    elif nome == 'corte': d = r.uniform(.17, .23); x = _sopro(d, 1100 * k, 5200 * k, 2100 * k, 1.5, r, .38, 2.4) + .45 * _sopro(d, 300 * k, 1300 * k, 420 * k, 1.2, r, .42)
    elif nome == 'talho': x = _soma(fx('corte', tom, v) * .6, _em(_soco(170 * k, 62, .10, r, .5, 1.), .055), _em(_bolhas(.4, 12, r, (300, 1500)) * .5, .06))
    elif nome == 'metal': b = r.choice([560, 660, 740, 880]) * k; n = N(1.1); t = _tt(n); x = _clang(b, r, 1.1, .97) + .9 * passa(ruido(n, r), 3800, .7, 'banda') * np.exp(-t / .006) + .5 * seno(180 * (1 + .6 * np.exp(-t / .01))) * np.exp(-t / .03)
    elif nome == 'bloqueio': n = N(.9); t = _tt(n); x = _clang(310 * k, r, .9, .8) * np.exp(-t / .25) + _soco(150 * k, 70, .09, r, .9, .9)
    elif nome == 'soco': x = _soco(165 * k, 58 * k, .10, r, .5, 1.)
    elif nome == 'soco_forte': x = _soma(_soco(150 * k, 40, .20, r, 1.1, 1.15), .28 * _clang(392 * k, r, 1.1, .75), _em(_graos(.7, 26, r, (700, 4200), (.002, .01), 1.6) * .22, .05))
    elif nome == 'borrao': n = N(.62); x = _sopro(.62, 260, 4600, 420, 1.3, r, .72, 2.6) + .5 * passa(ruido(n, r), 120 + 900 * (np.arange(n) / n) ** 3, 1., 'banda') * (np.arange(n) / n) ** 2; x[N(.45):] *= np.exp(-np.arange(n - N(.45)) / SR / .03); y = _em(seno(220 * np.exp(-_tt(N(.18)) / .06) + 60) * np.exp(-_tt(N(.18)) / .05), .44); x = _soma(x, y * .7)
    elif nome in ('pisao', 'pouso_forte'): g = 1.25 if nome == 'pisao' else 1.; x = _soma(_soco(118 * k, 34, .30 * g, r, 1.8, 1.), _em(_graos(1.3, 70, r, (350, 3200), (.003, .018), 1.8) * .30, .03), .5 * passa(rosa(N(1.6), r), 240, .7) * np.exp(-_tt(N(1.6)) / .3))
    elif nome == 'agua': n = N(.9); t = _tt(n); x = passa(ruido(n, r), 700 * k + 1800 * np.exp(-t / .08), .6, 'banda') * np.minimum(1, t / .012) * np.exp(-t / .16) + _bolhas(.9, 30, r, (380, 2600), 1.5) * .55
    elif nome == 'agua_forte': n = N(2.4); t = _tt(n); x = passa(ruido(n, r), 420 * k + 2600 * np.exp(-t / .22), .5, 'banda') * np.minimum(1, t / .02) * np.exp(-t / .5) * 1.1 + _soco(100, 38, .24, r, 2.4, .4) * .9 + _pad0(_em(_bolhas(2., 90, r, (320, 2400), 1.) * .5, .25), n) + .3 * filtro(ruido(n, r), 'high', 3000) * np.exp(-t / .35) * np.minimum(1, t / .05)
    elif nome == 'salto': x = _soma(_sopro(.3, 170 * k, 760 * k, 420 * k, 1., r, .35), _soco(120 * k, 70, .05, r, .2, .5) * .4)
    elif nome == 'tinta': n = N(.7); t = _tt(n); x = passa(ruido(n, r), 260 + 1500 * np.exp(-t / .05), 3., 'banda') * np.exp(-t / .09) + _bolhas(.7, 26, r, (220, 1300), 1.7) * .8 + .5 * _soco(140, 55, .08, r, .7, .3)
    elif nome == 'madeira': n = N(.7); t = _tt(n); x = modos(np.array([128, 286, 471, 812, 1330, 2100]) * k, [1, .9, .7, .5, .35, .2], [.12, .09, .06, .04, .025, .015], .7, r) + .6 * passa(ruido(n, r), 1800, .8, 'banda') * np.exp(-t / .01)
    elif nome == 'galho': n = N(.6); t = _tt(n); x = modos(np.array([318, 742, 1230, 2050]) * k, [1, .7, .5, .3], [.06, .045, .03, .02], .6, r) + _graos(.6, 18, r, (900, 5200), (.001, .006), 2.) * .5
    elif nome == 'quebra': x = _soma(fx('madeira', tom * .8, v), _graos(.9, 60, r, (500, 5200), (.0015, .012), 1.9) * .8, _soco(110, 46, .12, r, .5, .7) * .6)
    elif nome == 'carga': n = N(3.); t = _tt(n); u = t / 3.; f = 73.4 * 2 ** (u * 1.0); x = sum(a * saw(f * h * (1 + .003 * np.sin(2 * np.pi * (4 + h) * t)), fase=r.uniform()) for h, a in [(1, 1), (1.5, .5), (2, .6), (3, .35)]); x = passa(x, 160 + 3200 * u ** 2, 1.6) * u ** 1.6 * (.75 + .25 * np.sin(2 * np.pi * (5 * t + 5 * t * u))); x[-N(.03):] *= np.linspace(1, 0, N(.03))
    elif nome == 'grave': n = N(3.); t = _tt(n); x = seno(42 + 10 * np.sin(2 * np.pi * .3 * t)) * np.sin(np.pi * t / 3.) ** 1.5 + .3 * passa(rosa(n, r), 110, .8) * np.sin(np.pi * t / 3.)
    elif nome == 'eco': n = N(2.8); t = _tt(n); b = seno(np.full(n, 1174.7 * k)) * np.exp(-t / .16) * np.minimum(1, t / .003) + .4 * seno(np.full(n, 587.3 * k)) * np.exp(-t / .3); x = b.copy(); [x.__iadd__(np.concatenate([np.zeros(N(.34 * i)), b[:n - N(.34 * i)]]) * .5 ** i) for i in range(1, 6)]
    elif nome == 'bambu_cai': x = _soma(*[_em(modos(np.array([210, 505, 880, 1490]) * r.uniform(.7, 1.5), [1, .8, .5, .3], [.09, .06, .04, .02], .5, r) * r.uniform(.3, 1), r.uniform(0, 2.3) ** 1.05) for _ in range(34)], .9 * _pad0(_sopro(2.6, 900, 3600, 1200, .6, r, .5, 1.2), N(3.)), _em(_soco(90, 34, .4, r, 1.4, .6), 1.1))
    elif nome == 'pincel': n = N(.85); u = np.arange(n) / n; x = passa(ruido(n, r), (900 + 1500 * np.sin(np.pi * u)) * k, .9, 'banda') * np.sin(np.pi * u) ** .8 * (.7 + .3 * np.interp(u, np.linspace(0, 1, 24), r.uniform(0, 1, 24))) + .3 * _bolhas(.85, 8, r, (300, 900))
    elif nome == 'papel': n = N(1.); u = np.arange(n) / n; x = passa(ruido(n, r), 2600, .6, 'banda') * np.sin(np.pi * u) * np.interp(u, np.linspace(0, 1, 40), r.uniform(.1, 1, 40)) + _graos(1., 60, r, (1800, 7500), (.001, .004)) * .5
    elif nome == 'cardume': x = _soma(*[_em(_sopro(r.uniform(.12, .3), 500, r.uniform(1500, 4200), 700, 2.2, r) * r.uniform(.3, 1), r.uniform(0, 1.)) for _ in range(30)])
    elif nome == 'tim': return bigorna(1., v, 98)
    elif nome == 'cor': n = N(2.2); t = _tt(n); x = sum(modos([float(midi(TOM + m)) * h for h in (1, 2.0, 3.01)], [1, .3, .1], [.7, .4, .2], 2.2, r) * np.minimum(1, np.maximum(0, t - d) / .02) for m, d in [(0, 0), (12, .06), (19, .12), (24, .18), (28 if v % 2 else 27, .24), (31, .3)]) + 1.6 * _pad0(_sopro(1.1, 600, 7000, 9000, 1., r, .7), n)
    elif nome == 'monstro':
        d = 2.4; n = N(d); t = _tt(n); u = t / d; f = (46 + 26 * np.sin(np.pi * np.clip(u * 1.25, 0, 1)) ** 1.4) * k * (1 + .03 * passa(ruido(n, r), 14., .7) * 20); g = saw(f) + .8 * saw(f * 1.507, fase=.3) + .6 * saw(f * .5, fase=.6) + .7 * ruido(n, r); am = .55 + .45 * np.abs(np.sin(np.pi * np.cumsum(23 + 14 * u) / SR)); a = np.interp(u, [0, .3, .6, 1], [380, 720, 560, 260]); b = np.interp(u, [0, .3, .6, 1], [900, 1500, 1150, 700]); y = passa(g, a * k, 3.2, 'banda') * 1.3 + passa(g, b * k, 4., 'banda') * .7 + passa(g, 190., .8) * .6 + .15 * passa(g, 2900., 2., 'banda'); x = np.tanh(1.6 * y * am * np.minimum(1, t / .07) * np.where(u < .6, 1, (np.maximum(0, 1 - u) / .4) ** 1.3))
    elif nome == 'silencio': n = N(1.3); u = np.arange(n) / n; x = passa(ruido(n, r), 6500 * (60 / 6500) ** u, 1.1, 'banda') * (1 - u) ** .6 * np.minimum(1, u / .02) + .9 * seno(260 * (24 / 260) ** u) * (1 - u) ** .7
    elif nome == 'rasgo': n = N(1.5); u = np.arange(n) / n; x = passa(ruido(n, r), 1200 + 4200 * u, .7, 'banda') * (.3 + .7 * (r.uniform(0, 1, n // 90 + 2).repeat(90)[:n] > .55)) * np.sin(np.pi * u ** .6) + _graos(1.5, 160, r, (1500, 9000), (.0008, .004)) * .6
    elif nome == 'explosao': n = N(3.8); t = _tt(n); x = _soco(140, 27, .55, r, 3.8, 1.2) * 1.2 + passa(rosa(n, r), 160 + 3600 * np.exp(-t / .16), .7) * np.exp(-t / .75) * .9 + passa(ruido(n, r), 1400, .6, 'banda') * np.exp(-t / .14) * .6 + _pad0(_em(_graos(3., 130, r, (240, 2800), (.003, .02), 1.3) * .24, .15), n)
    elif nome == 'abafa': n = N(1.6); t = _tt(n); x = passa(rosa(n, r), 60 + 2600 * np.exp(-t / .11), .9) * np.exp(-t / .4) + .9 * seno(38 + 90 * np.exp(-t / .1)) * np.exp(-t / .5)
    elif nome == 'giro': x = _soma(*[_em(_sopro(.24, 220 * k, 1250 * k, 300 * k, 1.1, r, .5) * a, .15 * i) for i, a in enumerate((.6, .85, 1.))])
    elif nome == 'trovao':
        n = N(6.); t = _tt(n); m = np.interp(t, np.linspace(0, 6, 46), r.uniform(.15, 1, 46)) * np.interp(t, [0, .25, 1.2, 6], [.2, 1, .75, 0]); x = passa(rosa(n, r), 85 + 340 * np.exp(-t / .7), .7) * m + .25 * passa(rosa(n, r), 900, .6) * np.interp(t, np.linspace(0, 6, 80), r.uniform(0, 1, 80) ** 3) * np.exp(-t / 1.1)
    elif nome == 'raio': n = N(1.2); t = _tt(n); z = r.uniform(0, 1, n // 60 + 2).repeat(60)[:n] ** 5; x = filtro(ruido(n, r), 'high', 1200) * (np.exp(-t / .03) + .7 * z * np.exp(-t / .28)) + _soco(210, 34, .3, r, 1.2, 1.4) * .9 + .3 * np.sign(seno(np.full(n, 118.))) * z * np.exp(-t / .2)
    elif nome == 'pano': n = N(.6); t = _tt(n); x = passa(ruido(n, r), 750, .7, 'banda') * (np.abs(np.sin(2 * np.pi * 9 * t)) ** 2) * np.exp(-t / .25)
    else: raise KeyError(nome)
    return fecha(_sat(x, 1.25), .02)
def _pad0(x, n): return np.pad(x[:n], (0, max(0, n - len(x))))
ESC = np.array([0, 3, 5, 7, 10])
def escala(tom, base): n = 12 * np.log2(max(.2, tom)); L = np.concatenate([ESC + 12 * o for o in range(-3, 4)]); return int(base + L[np.argmin(np.abs(L - n))])

# nome: (pista, volume)
V = {'gota': ('poder', .5), 'corda': ('poder', .4), 'olhos': ('poder', .34), 'passo_agua': ('passo', .20), 'passo': ('passo', .25), 'passo_folha': ('passo', .20), 'passo_papel': ('passo', .22), 'passo_madeira': ('passo', .24), 'casco': ('passo', .55), 'asas': ('corte', .5), 'saca': ('corte', .40), 'vento': ('corte', .30), 'vento_forte': ('corte', .42), 'coracao': ('golpe', .75), 'corte': ('corte', .40), 'talho': ('golpe', .62), 'metal': ('golpe', .40), 'bloqueio': ('golpe', .60), 'soco': ('golpe', .66), 'soco_forte': ('golpe', .92), 'borrao': ('corte', .5), 'pisao': ('golpe', 1.), 'pouso_forte': ('golpe', .85), 'agua': ('passo', .45), 'agua_forte': ('golpe', .75), 'salto': ('corte', .36), 'tinta': ('poder', .55), 'madeira': ('golpe', .5), 'galho': ('golpe', .42), 'quebra': ('golpe', .55), 'carga': ('poder', .50), 'grave': ('poder', .5), 'eco': ('poder', .42), 'bambu_cai': ('golpe', .75), 'pincel': ('poder', .50), 'papel': ('poder', .4), 'cardume': ('corte', .55), 'tim': ('sinofx', .34), 'cor': ('poder', .45), 'monstro': ('poder', .78), 'silencio': ('poder', .6), 'rasgo': ('golpe', .8), 'explosao': ('golpe', 1.1), 'abafa': ('golpe', .8), 'giro': ('corte', .42), 'trovao': ('amb', .85), 'raio': ('golpe', .95), 'pano': ('corte', .3)}
FXB = ['golpe', 'corte', 'passo', 'poder', 'sinofx', 'amb']
def lento_(x, k): return np.interp(np.arange(0, x.shape[-1] - 1, k), np.arange(x.shape[-1]), x) if x.ndim == 1 else np.stack([np.interp(np.arange(0, x.shape[-1] - 1, k), np.arange(x.shape[-1]), c) for c in x])

# ---------------------------------------------------------------- ambientes
def _lento(n, r, hz, lo=0., hi=1.): k = max(4, int(n / SR * hz) + 4); return lo + (hi - lo) * np.interp(np.arange(n) / SR * hz, np.arange(k), np.convolve(r.uniform(0, 1, k + 2), [.25, .5, .25], 'valid')[:k])
def _st(f): a, b = f(0), f(1); return np.stack([a, b])
def vento_amb(d, s, f=(180, 700), q=.8): n = N(d); return _st(lambda c: passa(rosa(n, _r('va', s, c)), _lento(n, _r('vb', s, c // 1), .35, f[0], f[1]), q, 'banda') * _lento(n, _r('vc', s, 0), .25, .25, 1.))
def grilos(d, s, dens=1.):
    n = N(d); r = _r('grilo', s); o = np.zeros((2, n + SR))
    for g in range(int(5 * dens)):
        f = r.uniform(3300, 5200); p = r.uniform(.9, 2.2); pan = r.uniform(-.9, .9); t = r.uniform(0, 1.5)
        while t < d - .5:
            for k in range(r.integers(3, 6)): m = N(.022); u = np.arange(m) / m; y = np.sin(2 * np.pi * f * np.arange(m) / SR) * np.sin(np.pi * u); i = N(t + k * .038); o[:, i:i + m] += estereo(y, pan) * r.uniform(.5, 1)
            t += p * r.uniform(.85, 1.4)
    return o[:, :n]
def marola(d, s): n = N(d); return _st(lambda c: passa(ruido(n, _r('mar', s, c)), 700., .5, 'banda') * _lento(n, _r('mb', s, c), .9, 0, 1.) ** 2 * .6 + .5 * _bolhas(d, int(d * 5), _r('mc', s, c), (300, 1300), 1.))
def chuva(d, s): n = N(d); return _st(lambda c: .7 * filtro(ruido(n, _r('ch', s, c)), 'band', [900, 7500], 1) * _lento(n, _r('cg', s, 0), .5, .55, 1.) + .5 * passa(rosa(n, _r('ci', s, c)), 420., .6)) 
def passaros(d, s, dens=1.):
    n = N(d); r = _r('pas', s); o = np.zeros((2, n + 2 * SR)); esp = [(3100, 1.25, .07, 3), (4300, .72, .05, 6), (2500, 1.6, .16, 2), (5200, 1.1, .035, 9), (3600, .85, .11, 4)]
    for _ in range(int(d * .9 * dens)):
        f, sw, dur, k = esp[r.integers(5)]; f *= r.uniform(.94, 1.06); t = r.uniform(0, d); pan = r.uniform(-.95, .95); v = r.uniform(.15, 1) ** 1.5
        for i in range(k): m = N(dur); u = np.arange(m) / m; fr = f * (1 + (sw - 1) * u + .05 * np.sin(2 * np.pi * 3 * u + i)); y = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * u) ** .7; j = N(t + i * dur * 1.35); o[:, j:j + m] += estereo(y, pan) * v
    return o[:, :n]
def bambus(d, s):
    n = N(d); r = _r('bam', s); o = vento_amb(d, s, (1500, 4200), .5) * .55; t = 1.5
    while t < d - 1: x = modos(np.array([260, 610, 1040]) * r.uniform(.7, 1.4), [1, .6, .3], [.12, .07, .04], .6, r); i = N(t); m = min(len(x), n - i); o[:, i:i + m] += estereo(x[:m], r.uniform(-.9, .9)) * r.uniform(.05, .22); t += r.uniform(.8, 3.2)
    return o
def _janela(x, a=1.2, b=1.2): n = x.shape[1]; e = np.minimum(1, np.minimum(np.arange(n) / (a * SR), (n - np.arange(n)) / (b * SR))); return x * np.clip(e, 0, 1)
def ambiente(P, k, T0, T1, a0):
    def poe(t0, t1, x, g, a=1.2, b=1.2): P['amb'].poe(t0 - a0, _janela(x, a, b), g)
    D = lambda a, b: b - a + .0
    if k == 'prologo': d = T1 + 1.; poe(0, d, vento_amb(d, 1), .10, 2.5); poe(0, d, marola(d, 1), .10, 2.5); poe(0, d, grilos(d, 1), .022, 3.)
    elif k == 'primeiro': d = T1 - T0 + 1.; poe(T0 - .5, 0, vento_amb(d, 2), .10); poe(T0 - .5, 0, marola(d, 2), .10); poe(T0 - .5, 0, grilos(d, 2, .6), .014)
    elif k == 'bambuzal': d = T1 - T0 + .4; poe(T0 - .3, 0, bambus(d, 3), .13, 1., .3); poe(T0 - .3, 0, grilos(d, 3, 1.4), .020, 1., .3); poe(162.5, 0, vento_amb(17., 31, (300, 1100)), .16)
    elif k == 'papel': d = T1 - T0; n = N(d); poe(T0, 0, _st(lambda c: _graos(d, int(d * 7), _r('pap', c), (2000, 8000), (.0008, .003))), .018, .6); poe(T0, 0, vento_amb(d, 4, (500, 1100)), .03, .6)
    elif k == 'torre': d = T1 - T0 + .6; poe(T0, 0, vento_amb(d, 5, (140, 520)), .13); poe(T0, 0, _st(lambda c: sum(.25 * seno(np.full(N(d), f * (1 + .0006 * c))) * _lento(N(d), _r('zum', f, c), .2) for f in (146.8, 220., 293.7))), .035, 3., 2.)
    elif k == 'tempestade': d = T1 - T0; poe(T0 - .3, 0, vento_amb(396.9 - T0 + .3, 6, (160, 900)), .26, .8, .05); poe(T0 - .3, 0, chuva(396.9 - T0 + .3, 6), .11, .8, .05); poe(403.6, 0, vento_amb(T1 - 403.6 - 1.5, 61, (160, 900)), .28, .1, .05); poe(403.6, 0, chuva(T1 - 403.6 - 1.5, 61), .13, .06, .05)
    elif k == 'mare': d = 459.6 - T0; poe(T0 + .4, 0, vento_amb(d, 7, (70, 240)), .20, 3., .1); poe(433., 0, marola(26.6, 7), .13, 1., .1); poe(471.9, 0, vento_amb(T1 - 471.9 + .5, 71, (120, 500)), .12)
    elif k == 'final': d = T1 - T0 + .8; poe(T0 - .4, 0, vento_amb(d, 8, (150, 480)), .07); poe(T0 - .4, 0, marola(d, 8), .08); poe(526., 0, passaros(T1 - 525.2, 8, .35), .010, 3.)
    elif k == 'epilogo': d = T1 - T0; poe(T0 - .4, 0, vento_amb(d, 9, (200, 620)), .06, .8, 5.); poe(T0 - .4, 0, marola(d, 9), .09, .8, 5.); poe(T0 - .4, 0, passaros(d, 9, 1.), .022, .8, 5.)

def faz(a):
    k, T0, dur = a; t0 = time.time(); R = json.load(open(sys.argv[2])); T1 = T0 + dur; a0 = T0 - 3.; P = {b: Pista(dur + 16) for b in FXB}; r = np.random.default_rng(len(k) * 7 + 1); rt = np.array(R['ritmo']); cont = {}
    for s in R['sons']:
        if s['ato'] != k or s['nome'] == 'nada': continue
        nome, T, vol, tom = s['nome'], s['T'], s.get('vol', 1.), s.get('tom', 1.); vel = float(np.interp(T, rt[:, 0], rt[:, 1])); cont[nome] = v = cont.get(nome, 0) + 1; i = s.get('i', 0); p = float(r.uniform(-.3, .3)); L = vel < .35; t = T - a0
        if nome == 'nota':
            n = s['n']
            if s.get('caixinha'): P['sinofx'].poe(t, caixinha(TOM + n, .8, 1.8, v % 3), .40 * vol, .25 if n > 6 else -.25)
            elif k == 'epilogo' and T > 545 and T < 550: P['sinofx'].poe(t, sino(TOM + 12 + n, 4., .6, 1.25, 0), .30 * vol, -.1); P['sinofx'].poe(t, bigorna(.6, 0, TOM + 12 + n), .14 * vol, -.1)
            elif k in ('prologo', 'epilogo'): P['sinofx'].poe(t, taca(TOM + n, 4., .6), .34 * vol, p); P['sinofx'].poe(t, sino(TOM + n, 3., .5, 1.25 if k == 'epilogo' else 1.2), .22 * vol, p)
            else: P['sinofx'].poe(t, sino(TOM + n, 3.6, .8, 1.25 if n in (16, 21) else 1.2, v % 2), .42 * vol, p)
        elif nome == 'sino': P['sinofx'].poe(t, sino(escala(tom, TOM), 2.2, .75, s=v % 3), .32 * vol, p)
        elif nome in ('sino_grande', 'dong'): g = 1.3 if nome == 'dong' else 1.; m = escala(tom, 38); P['sinofx'].poe(t, sino(m, 7., .9, 1.25 if k in ('final', 'epilogo') else 1.2, v % 2), .55 * vol * g); P['sinofx'].poe(t, sino(m + 12, 5., .8, s=1), .28 * vol * g, .2); P['golpe'].poe(t, fx('soco_forte', .8, v % 3), .5 * vol)
        elif nome == 'badalada': P['sinofx'].poe(t, sino(TOM - 12 + s['n'], 5., 1., s=1), .6 * vol); P['golpe'].poe(t, fx('soco_forte', .7, v % 4), .6 * vol)
        elif nome == 'carrilhao': [P['sinofx'].poe(t + r.uniform(0, 2.6) , sino(TOM + int(r.choice([0, 4, 7, 12, 16, 19, 24])), 4., .7, 1.25, 1), .16 * vol, r.uniform(-.9, .9)) for _ in range(26)]
        elif nome == 'trovao':
            x = _st(lambda c: fx('trovao', 1., v % 4 * 2 + c)); P['amb'].poe(t + (0 if s.get('perto') else .12), x, .85 * min(1.2, vol)); s.get('perto') and P['golpe'].poe(t, fx('raio', 1., v % 3), .42 * vol, r.uniform(-.7, .7))
        else:
            b, g = V[nome]; x = fx(nome, round(float(tom) * 8) / 8, v % 6 if nome in ('passo_agua', 'passo_folha', 'corte', 'metal', 'vento', 'vento_forte', 'soco', 'soco_forte') else v % 4)
            if nome == 'carga':
                prox = [q['T'] for q in R['sons'] if q['T'] > T + .3 and q['nome'] in ('sino_grande', 'explosao', 'rasgo', 'badalada', 'bambu_cai', 'soco_forte')]; d = min(3., max(.6, prox[0] - T)) if prox else 2.; x = lento_(x, 3. / d) if d > 1.5 else x[N(3. - d):] * np.minimum(1, np.arange(N(3.) - N(3. - d)) / N(.1))
            if L and b in ('golpe', 'corte') and nome not in ('coracao',): x = lento_(x, .62 if b == 'corte' else .74)
            P[b].poe(t, x, g * vol * (1 + .18 * min(2, i)) * r.uniform(.9, 1.05), p * (1.6 if b == 'corte' else 1), .0005)
    ambiente(P, k, T0, T1, a0)
    for n, q in P.items(): np.save(f'{sys.argv[1]}/fx_{k}_{n}.npy', q.x)
    return k, round(time.time() - t0, 1), {n: (round(float(np.abs(q.x).max()), 2), round(20 * np.log10(float(np.sqrt((q.x ** 2).mean())) + 1e-9), 1)) for n, q in P.items()}
if __name__ == '__main__':          # python sons.py pasta roteiro.json [atos...]
    R = json.load(open(sys.argv[2])); q = [(a['nome'], a['T0'], a['dur']) for a in R['atos'] if not sys.argv[3:] or a['nome'] in sys.argv[3:]]
    with Pool(4) as P:
        for r in P.imap_unordered(faz, q): print(*r, flush=True)
