"""Instrumentos da trilha, todos sintetizados: tambores, sinos, cordas, metais, coro, flauta, dedilhados, berimbau, caixinha de musica.
Cada funcao devolve um som mono (n,) ou estereo (2,n) com pico perto de 1. A nota 62 (re) e a tonica do filme."""
import zlib, functools
from base import *

def sorte(*k): return np.random.default_rng(zlib.crc32(repr(k).encode()))
def _norm(x, p=1.): m = np.max(np.abs(x)); return x * (p / m) if m > 0 else x
def _t(n): return np.arange(n) / SR
guarda = functools.lru_cache(maxsize=6000)

# ---------------------------------------------------------------- tambores
@guarda
def tambor(f0=70., dur=1.8, tau=.42, queda=.35, tq=.035, estalo=.5, pele=.6, sat=1.4, vel=1., s=0):
    r = sorte('tambor', f0, s); n = N(dur); t = _t(n); f = f0 * (1 + queda * vel * np.exp(-t / tq)) * (1 + r.uniform(-.008, .008)); x = seno(f) * np.exp(-t / tau)
    for h, a, d in [(1.593, .42, .55), (2.136, .26, .4), (2.296, .2, .34), (2.653, .15, .3), (2.917, .12, .25), (3.5, .09, .2), (4.15, .06, .16)]:
        x += a * pele * (.4 + .6 * vel) * seno(f * h * (1 + r.uniform(-.01, .01)), fase=r.uniform()) * np.exp(-t / (tau * d))
    x += estalo * vel * passa(ruido(n, r) * np.exp(-t / .0035), 800 + 4200 * vel, .8) * 1.2 + .5 * pele * passa(ruido(n, r), min(f0 * 6, 1500), .9, 'banda') * np.exp(-t / .03)
    return fecha(_norm(np.tanh(x * sat * (.5 + .5 * vel)) / np.tanh(sat)), .05)
def grande(vel=1., s=0): return tambor(47., 2.6, .75, .55, .045, .55, .7, 1.8, vel, s)      # o maior de todos
def taiko(vel=1., s=0): return tambor(78., 1.7, .42, .38, .035, .7, .8, 1.6, vel, s)
def medio(vel=1., s=0): return tambor(132., 1.1, .26, .30, .025, .8, .9, 1.4, vel, s)
def agudo(vel=1., s=0): return tambor(196., .8, .17, .28, .02, .9, .9, 1.4, vel, s)
@guarda
def shime(vel=1., s=0):       # tamborzinho bem esticado
    r = sorte('shime', s); n = N(.34); t = _t(n); f = 392 * (1 + .12 * np.exp(-t / .008)); x = seno(f) * np.exp(-t / .045) + .6 * seno(f * 1.62) * np.exp(-t / .03) + .4 * seno(f * 2.41) * np.exp(-t / .02)
    x += .9 * passa(ruido(n, r), 2600, .7, 'banda') * np.exp(-t / .02) + .5 * vel * passa(ruido(n, r), 6000, .7, 'alto') * np.exp(-t / .006); return fecha(_norm(np.tanh(1.5 * x)))
@guarda
def aro(vel=1., s=0):         # baqueta na madeira do tambor
    r = sorte('aro', s); n = N(.22); t = _t(n); k = 1 + r.uniform(-.02, .02); x = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / d) for f, a, d in [(820, 1, .02), (1710, .8, .014), (2870, .5, .01), (4400, .35, .006)]) + .5 * passa(ruido(n, r), 5000, .7, 'alto') * np.exp(-t / .003); return fecha(_norm(x))
@guarda
def esteira(vel=1., s=0):     # caixa militar com esteira
    r = sorte('esteira', s); n = N(.42); t = _t(n); f = 176 * (1 + .25 * np.exp(-t / .012)); x = seno(f) * np.exp(-t / .07) + .6 * seno(f * 1.59) * np.exp(-t / .05) + 1.1 * passa(ruido(n, r), 1900, .6, 'alto') * (np.exp(-t / .018) + .45 * vel * np.exp(-t / .1)); return fecha(_norm(np.tanh(1.3 * x)))
@guarda
def bigorna(vel=1., s=0, m=86):   # barra de metal
    r = sorte('bigorna', s, m); f = float(midi(m)); h = np.array([1, 2.756, 5.404, 8.933, 1.52, 3.71]); return fecha(_norm(modos(f * h * (1 + r.uniform(-.004, .004, 6)), [1, .8, .5, .3, .35, .3], [.5, .32, .16, .08, .4, .2], 1.6, r) + .3 * np.pad(passa(ruido(N(.02), r), 5000, .7, 'alto') * np.linspace(1, 0, N(.02)), (0, N(1.6) - N(.02)))))
@guarda
def chocalho(vel=1., s=0):    # caxixi
    r = sorte('chocalho', s); n = N(.13); t = _t(n); return fecha(_norm(filtro(ruido(n, r), 'band', [3800, 11500], 2) * np.minimum(1, t / .018) * np.exp(-np.maximum(0, t - .018) / .022)))
@guarda
def prato(dur=3.2, s=0, claro=1.):
    r = sorte('prato', s, dur); n = N(dur); t = _t(n); o = []
    for c in range(2):
        f = np.exp(r.uniform(np.log(330), np.log(11500), 110)); a = (f / 2500) ** -.2 * r.uniform(.3, 1, 110); d = dur * .42 * (f / 1000) ** -.5; x = modos(f, a, d, dur, r) * .06
        x += claro * (filtro(ruido(n, r), 'high', 5200) * np.exp(-t / (dur * .13)) * .9 + filtro(ruido(n, r), 'high', 2500) * np.exp(-t / (dur * .05)) * .8); o.append(fecha(x * np.minimum(1, t / .002), .2))
    return _norm(np.stack(o))
@guarda
def prato_volta(dur=2., s=0): x = prato(max(2.5, dur * 1.5), s)[:, :N(dur)][:, ::-1]; e = np.linspace(0, 1, x.shape[1]) ** 1.6; return _norm(x * e)      # prato ao contrario

# ---------------------------------------------------------------- sinos
SINO = np.array([(.5, .55, 1.7), (1, .8, 1.), (1.2, .55, .78), (1.5, .24, .6), (2, .95, .52), (2.51, .2, .36), (2.66, .3, .33), (3.01, .36, .28), (4.1, .26, .2), (5.43, .17, .14), (6.79, .11, .1), (8.21, .08, .08)])
@guarda
def sino(m, dur=3., vel=.8, terca=1.2, s=0, larg=.0007):    # sino de igreja: cada parcial e um par que bate
    r = sorte('sino', m, s); f = float(midi(m)); h = SINO[:, 0].copy(); h[2] = terca; b = (.25 + .75 * vel) ** (np.maximum(0, h - 1.5) * .55); o = []
    for c in range(2):
        dt = r.uniform(.4, 1.3, len(h)) * larg; F = np.concatenate([f * h * (1 + dt), f * h * (1 - dt)]); A = np.concatenate([SINO[:, 1] * b, SINO[:, 1] * b * r.uniform(.4, .9, len(h))]) / 2; D = np.tile(SINO[:, 2], 2) * dur * .42 * (220 / f) ** .12
        x = modos(F, A, D, dur, r); k = N(.03); x[:k] += .16 * vel * passa(ruido(k, r), 4200, .8, 'banda') * np.exp(-_t(k) / .006); o.append(fecha(x, .25))
    return _norm(np.stack(o))
@guarda
def taca(m, dur=5., vel=.6, s=0):     # tigela de meditacao
    r = sorte('taca', m, s); f = float(midi(m)); h = np.array([1, 2.71, 5.15, 8.43]); o = [fecha(modos(np.concatenate([f * h * 1.0009, f * h * .9991]), np.tile([1, .42 * vel, .16 * vel, .05 * vel], 2), np.tile([.42, .24, .12, .06], 2) * dur, dur, r) * np.minimum(1, _t(N(dur)) / .006), .4) for _ in range(2)]; return _norm(np.stack(o))
@guarda
def gongo(m=33, dur=7., vel=1., s=0):  # gongo grande: abre devagar e enche de agudos
    r = sorte('gongo', m, s); n = N(dur); t = _t(n); f = float(midi(m)); o = []
    for c in range(2):
        k = 70; h = np.concatenate([[1, 1.0035, 1.51, 2.02, 2.49, 2.98], np.exp(r.uniform(np.log(2.3), np.log(34), k - 6))]); a = np.concatenate([[1, .9, .6, .55, .4, .35], .5 * r.uniform(.2, 1, k - 6) * (h[6:] / 3) ** -.55]); d = dur * .36 * h ** -.42
        g = modos(f * h[:6], a[:6], d[:6], dur, r); al = modos(f * h[6:], a[6:], d[6:], dur, r) * (1 - np.exp(-t / .12)) * vel; o.append(fecha(g + .55 * al, .4))
    return _norm(np.stack(o))
@guarda
def caixinha(m, vel=.8, dur=1.6, s=0):  # lingueta da caixa de musica
    r = sorte('caixinha', m, s); f = float(midi(m)); x = modos([f, f * 1.001, f * 6.27, f * 17.5, f * 2.01], [1, .5, .28 * vel, .1 * vel, .12], [.42 * (440 / f) ** .4, .5 * (440 / f) ** .4, .07, .02, .2], dur, r); k = N(.004); x[:k] += .2 * r.standard_normal(k) * np.linspace(1, 0, k); return fecha(_norm(x), .1)

# ---------------------------------------------------------------- cordas, metais, coro
def _vozes(f, n, k, cents, r, vib=(5.4, 9.), espera=.22, treme=0.):
    t = _t(n); o = []
    for i in range(k):
        v = vib[1] * np.sin(2 * np.pi * (vib[0] * r.uniform(.92, 1.08) * t + r.uniform())) * np.clip((t - espera) / .4, 0, 1); d = r.normal(0, cents); j = np.interp(t, np.linspace(0, n / SR, max(2, int(n / SR * 9))), r.normal(0, 2.2, max(2, int(n / SR * 9))))
        o.append(saw(f * 2 ** ((v + d + j) / 1200), fase=r.uniform()))
    return o
def _corpo(x):
    for f, g, q in [(290, 3, 1.4), (480, 2.5, 1.6), (1150, 2, 1.2), (2700, 2.5, 1.1)]: x = pico(x, f, g, q)
    return x
@guarda
def corda_curta(m, vel=.8, dur=.17, s=0):    # naipe em spiccato
    r = sorte('curta', m, s, round(dur, 3)); f = float(midi(m)); n = N(dur + .28); t = _t(n); V = _vozes(f, n, 5, 6.5, r, vib=(5, 0)); e = np.minimum(1, t / .009) * np.where(t < dur, 1 - .35 * t / dur, .65 * np.exp(-(t - dur) / .055)); fc = (700 + 5200 * vel ** 1.5) * (.35 + .65 * np.exp(-t / .09)) + f; o = []
    for c in range(2): x = sum(V[i] * (1 if i % 2 == c else .55) for i in range(5)); x = passa(x, fc, .8) + .5 * vel * passa(ruido(n, r), 3200, .8, 'banda') * np.exp(-t / .016); o.append(fecha(filtro(_corpo(x * e), 'high', max(35, f * .7)), .04))
    return _norm(np.stack(o))
@guarda
def corda_longa(m, dur, vel=.5, ataque=.5, solta=.8, s=0, cheia=0., treme=0):  # naipe em arco longo; cheia = crescendo; treme = tremolo
    r = sorte('longa', m, s, round(dur, 2)); f = float(midi(m)); n = N(dur + solta); t = _t(n); V = _vozes(f, n, 7, 6., r, vib=(5.3, 10.)); e = np.minimum(1, t / ataque) ** 1.3 * np.where(t < dur, 1, np.exp(-(t - dur) / (solta * .35))); d = vel * (1 + cheia * (np.clip(t / dur, 0, 1) ** 1.6 - .4))
    if treme: e = e * (.55 + .45 * np.abs(np.interp(t * treme * 2 * r.uniform(.97, 1.03), np.arange(int(n / SR * treme * 2) + 3), np.tile([0, 1], int(n / SR * treme) + 3)[:int(n / SR * treme * 2) + 3])))
    fc = 420 + f * 1.1 + 4600 * np.clip(d, 0, 1.4) ** 1.7; o = []
    for c in range(2): x = sum(V[i] * (1 if i % 2 == c else .45) for i in range(7)) / 5; x = passa(passa(x, fc, .75), fc * 1.6, .6); o.append(fecha(filtro(_corpo(x * e * np.clip(d, .05, 2)), 'high', max(30, f * .7)), .05))
    y = np.stack(o); return y / (np.percentile(np.abs(y), 99.5) + 1e-9) * .8
@guarda
def metal(m, dur=.6, vel=.9, s=0, incha=0.):   # trompas e trombones; incha > 0 = nota que cresce
    r = sorte('metal', m, s, round(dur, 2)); f = float(midi(m)); n = N(dur + .5); t = _t(n); g = 2 ** (-.45 * np.exp(-t / .03) / 12); V = [saw(f * g * 2 ** ((r.normal(0, 4) + 3 * np.sin(2 * np.pi * (4.8 * t + r.uniform())) * np.clip((t - .35) / .4, 0, 1)) / 1200), fase=r.uniform()) for _ in range(5)]
    e = np.minimum(1, t / .035) * (np.where(t < dur, .78 + .22 * np.exp(-t / .12), .78 * np.exp(-(t - dur) / .09)) if not incha else np.where(t < dur, (1 - incha) + incha * (t / dur) ** 2, np.exp(-(t - dur) / .07))); fc = f * 1.2 + (300 + 5200 * vel ** 2) * e ** 2 * (.55 + .45 * np.exp(-t / .22)); o = []
    for c in range(2): x = sum(V[i] * (1 if i % 2 == c else .6) for i in range(5)) / 3; x = passa(passa(x, fc, 1.), fc * 1.4, .6); x = pico(pico(np.tanh(1.7 * vel * x * e), 520, 3.5, 1.2), 1300, 3, 1.3); o.append(fecha(filtro(x, 'high', max(30, f * .6)), .05))
    return _norm(np.stack(o))
@guarda
def bafo(m=26, dur=3.5, vel=1., s=0):       # metal gigante, grave e rasgado, para as viradas
    r = sorte('bafo', m, s); n = N(dur + .6); t = _t(n); f = float(midi(m)); g = 2 ** (-.5 * np.exp(-t / .06) / 12); o = []
    for c in range(2):
        x = sum(a * saw(f * h * g * 2 ** (r.normal(0, 9) / 1200), fase=r.uniform()) for h, a in [(1, 1), (1, 1), (2, .8), (2, .7), (3, .45), (4, .35), (.5, .5)]); e = np.minimum(1, t / .03) * np.exp(-t / (dur * .5)) * np.where(t < dur, 1, np.exp(-(t - dur) / .15)); fc = 120 + 3600 * vel * np.exp(-t / (dur * .22)) * np.minimum(1, t / .05); x = passa(x * .5, fc, 1.1); o.append(fecha(np.tanh(2.4 * pico(x, 420, 5, 1.) * e), .1))
    return _norm(np.stack(o))
VOGAL = {'a': [(660, 1, 7), (1080, .55, 9), (2650, .28, 14), (3100, .2, 16)], 'o': [(420, 1, 7), (800, .42, 9), (2600, .12, 14), (3000, .1, 16)], 'u': [(340, 1, 6), (640, .22, 9), (2500, .05, 14), (3100, .04, 16)]}
@guarda
def coro(m, dur, vel=.6, vogal='o', ataque=.6, solta=1.2, s=0, cheia=0.):
    r = sorte('coro', m, s, round(dur, 2)); f = float(midi(m)); n = N(dur + solta); t = _t(n); e = np.minimum(1, t / ataque) ** 1.2 * np.where(t < dur, 1, np.exp(-(t - dur) / (solta * .33))) * (1 + cheia * (np.clip(t / dur, 0, 1) ** 1.6 - .5)); V = _vozes(f, n, 6, 11., r, vib=(5.2, 24.), espera=.3); o = []
    for c in range(2):
        x = sum(V[i] * (1 if i % 2 == c else .4) for i in range(6)) / 5 + .10 * ruido(n, r); x = filtro(x, 'low', 5200, 1); y = sum(a * passa(x, F * (1 + r.uniform(-.02, .02)), q, 'banda') for F, a, q in VOGAL[vogal]) + .12 * passa(x, 700, .7); o.append(fecha(filtro(y * e, 'high', max(60, f * .72)), .05))
    y = np.stack(o); return y / (np.percentile(np.abs(y), 99.5) + 1e-9) * .8 * vel ** .5

# ---------------------------------------------------------------- flauta (frase inteira de uma vez, com ligaduras)
def flauta(frase, s=0, sopro=1., vib=1.):      # frase = [(inicio, duracao, nota, forca)]
    r = sorte('flauta', len(frase), s); fim = max(a + d for a, d, _, _ in frase) + .5; n = N(fim); t = _t(n); P = np.zeros(n); A = np.zeros(n); C = np.zeros(n); ult = None
    for a, d, m, v in frase:
        i, j = N(a) if a > 0 else 0, min(n, N(a + d + .28)); k = j - i; u = np.arange(k) / SR; liga = ult is not None and a - ult[0] < .06; ini = (ult[1] - m) if liga else -r.uniform(.7, 1.4); p = m + ini * np.exp(-u / (.028 if liga else .045)); w = np.clip((u - .28) / .5, 0, 1) * vib; p += .16 * w * np.sin(2 * np.pi * (4.7 + .5 * u / max(d, .5)) * u); e = v * (np.minimum(1, (u + (.05 if liga else 0)) / .07) ** .8) * (1 + .16 * w * np.sin(2 * np.pi * (4.7 + .5 * u / max(d, .5)) * u - 1.)) * np.where(u < d, .82 + .18 * np.sin(np.pi * np.clip(u / d, 0, 1)), np.exp(-(u - d) / .07)); P[i:] = np.where(np.arange(n - i) < k, np.pad(p, (0, n - i - k)), p[-1]); A[i:j] = np.maximum(A[i:j] * np.exp(-u / .03), e)
        if not liga: q = min(k, N(.09)); C[i:i + q] += v * np.exp(-np.arange(q) / SR / .022)
        ult = (a + d, m)
    P[P == 0] = frase[0][2]; f = midi(P) * (1 + .0012 * passa(ruido(n, r), 9., .7) * 14); ph = 2 * np.pi * np.cumsum(f) / SR; ru = ruido(n, r); x = A * (np.sin(ph) + (.10 + .30 * A) * np.sin(2 * ph + .4) + .16 * A ** 2 * np.sin(3 * ph + 1.) + .05 * A ** 2 * np.sin(4 * ph))
    x += sopro * (.55 * A * passa(ru, f * 1.0, 7., 'banda') + .22 * A * passa(ru, f * 2.02, 6., 'banda') + .07 * (A + .5 * C) * passa(ru, 5200., .6, 'banda') + .8 * C * passa(ru, np.minimum(f * 1.5, 3000), 1.4, 'banda')); return fecha(filtro(x, 'high', 260) / 1.5, .1)

# ---------------------------------------------------------------- dedilhados
def _madeira(x, F): 
    for f, g, q in F: x = pico(x, f, g, q)
    return x
@guarda
def koto(m, vel=.8, dur=2.4, s=0, dobra=0.):       # corda longa e clara; dobra = semitons de puxada depois do toque
    r = sorte('koto', m, s); f = float(midi(m)); x = corda(f, dur, r, t60=1.2 + 2.2 * (220 / f) ** .5, brilho=.16 + .22 * (1 - vel), pega=.11, duro=.25 + .65 * vel, curva=[(0, .25 * vel), (.05, 0), (.16, 0), (.30, dobra), (.55, dobra), (.8, dobra * .1), (9, 0)] if dobra else [(0, .18 * vel), (.06, 0), (9, 0)]); k = N(.012); x[:k] += .12 * vel * passa(ruido(k, r), 2400, 1., 'banda'); return fecha(_norm(_madeira(x, [(230, 3, 1.5), (640, 2.5, 1.4), (1900, 3, 1.)])), .1)
@guarda
def ripa(m, vel=.9, dur=1.1, s=0, dobra=0.):       # corda curta com palheta batendo na pele (ataque de Breu)
    r = sorte('ripa', m, s); f = float(midi(m)); x = corda(f, dur, r, t60=.75, brilho=.22, pega=.06, duro=.95, curva=[(0, dobra + .3), (.09, 0), (9, 0)]); n = len(x); t = _t(n); x = x / np.max(np.abs(x)) + vel * (.55 * passa(ruido(n, r), 900, 1.2, 'banda') * np.exp(-t / .012) + .3 * np.sin(2 * np.pi * 210 * t) * np.exp(-t / .03)); return fecha(_norm(np.tanh(1.4 * _madeira(x, [(420, 4, 1.4), (1100, 4, 1.3), (2900, 4, 1.2)]))), .05)
@guarda
def berimbau(m, vel=.8, aberto=1., dur=1.1, s=0, chia=0.):  # arame + cabaca (aberto 0..1); chia = pedra encostada
    r = sorte('berimbau', m, s); f = float(midi(m)); x = corda(f, dur, r, t60=.16 if chia else 1.3, brilho=.10, pega=.28, duro=1.); n = len(x); t = _t(n); x += .3 * vel * passa(ruido(n, r), 3300, 1.5, 'banda') * np.exp(-t / (.03 if chia else .008)); w = (320 + 900 * aberto) * (1 + .25 * np.exp(-t / .1)); y = passa(x, w, 2.2, 'banda') * 1.3 + .45 * x + .5 * aberto * passa(x, f * 1.02, 2.5, 'banda'); return fecha(_norm(y), .05)

# ---------------------------------------------------------------- graves e efeitos de musica
@guarda
def baixo(m, dur, vel=.8, s=0): f = float(midi(m)); n = N(dur + .12); t = _t(n); r = sorte('baixo', m); x = .8 * seno(np.full(n, f)) + passa(saw(np.full(n, f), fase=r.uniform()) + .8 * saw(np.full(n, f * 1.004), fase=r.uniform()), f * 1.5 + 900 * vel ** 2 * (.3 + .7 * np.exp(-t / .12)), 1.1) * .6; e = np.minimum(1, t / .006) * np.where(t < dur, .75 + .25 * np.exp(-t / .1), .75 * np.exp(-(t - dur) / .03)); return fecha(_norm(np.tanh(1.5 * x * e)))
@guarda
def tombo(dur=2.6, f0=74., f1=29., vel=1., s=0): r = sorte('tombo', s, f0); n = N(dur); t = _t(n); f = f1 + (f0 - f1) * np.exp(-t / (dur * .09)); x = seno(f) * np.exp(-t / (dur * .34)) + .35 * passa(rosa(n, r), 150, .7) * np.exp(-t / (dur * .22)) + .5 * passa(ruido(n, r), 900, .7) * np.exp(-t / .03); return fecha(_norm(np.tanh(1.9 * x)), .2)
def sobe(dur=3., s=0, ate=74, forca=1.):     # subida antes da virada
    r = sorte('sobe', s, dur); n = N(dur); t = _t(n); u = t / dur; e = u ** 2.2; o = []
    for c in range(2): x = passa(ruido(n, r), 260 * (7600 / 260) ** (u ** 1.3), 1.6, 'banda') * 1.1 + .28 * passa(sum(saw(midi(ate - 24 + 24 * u ** 1.5 + k) * 2 ** (r.normal(0, 8) / 1200), fase=r.uniform()) for k in (0, 7, 12)), 500 + 5000 * u ** 2, .9); o.append(x * e * (1 - .45 * (np.sin(2 * np.pi * (3 * t + 7 * t * u)) > 0) * u))
    x = _norm(np.stack(o)); x[:, -N(.012):] *= np.linspace(1, 0, N(.012)); return x * forca
def volta(som, dur): x = som[:, :N(dur)][:, ::-1].copy(); return x * np.linspace(0, 1, x.shape[1]) ** 1.2
