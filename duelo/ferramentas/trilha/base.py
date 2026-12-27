"""Blocos de som da trilha: osciladores, filtros, corda pinçada, sinos por modos, sala (reverberação) e pistas estéreo.
Tudo é calculado do zero em numpy/numba; nenhuma gravação é usada."""
import numpy as np, numba as nb
from scipy import signal

SR = 44100
def N(d): return max(1, int(round(d * SR)))
def midi(m): return 440.0 * 2 ** ((np.asarray(m, float) - 69) / 12)
def db(x): return 10 ** (x / 20)
def tempo(d): return np.arange(N(d)) / SR

@nb.njit(cache=True, fastmath=True)
def _saw(f, fase):
    n = len(f); o = np.empty(n); p = fase % 1.0
    for i in range(n):
        dt = f[i] / SR; p += dt
        if p >= 1.: p -= 1.
        v = 2. * p - 1.
        if p < dt: t = p / dt; v -= t + t - t * t - 1.
        elif p > 1. - dt: t = (p - 1.) / dt; v -= t * t + t + t + 1.
        o[i] = v
    return o

@nb.njit(cache=True, fastmath=True)
def _svf(x, fc, q, modo):
    n = len(x); o = np.empty(n); s1 = 0.; s2 = 0.; k = 1. / q
    for i in range(n):
        g = np.tan(np.pi * min(max(fc[i], 12.), SR * .45) / SR); a1 = 1. / (1. + g * (g + k)); a2 = g * a1; a3 = g * a2
        v3 = x[i] - s2; v1 = a1 * s1 + a2 * v3; v2 = s2 + a2 * s1 + a3 * v3; s1 = 2. * v1 - s1; s2 = 2. * v2 - s2
        o[i] = v2 if modo == 0 else (v1 * k if modo == 1 else x[i] - k * v1 - v2)
    return o

def _arr(v, n): return np.full(n, float(v)) if np.isscalar(v) else np.asarray(v, float)
def saw(f, n=None, fase=0.): n = n or len(f); return _saw(_arr(f, n), float(fase))
def passa(x, fc, q=.707, modo='baixo'): return _svf(np.asarray(x, float), _arr(fc, len(x)), float(q), {'baixo': 0, 'banda': 1, 'alto': 2}[modo])
def seno(f, n=None, fase=0.): n = n or len(f); return np.sin(2 * np.pi * (np.cumsum(_arr(f, n)) / SR + fase))
def ruido(n, r): return r.standard_normal(n)
def rosa(n, r):       # ruido rosa (graves mais cheios)
    X = np.fft.rfft(r.standard_normal(n)); f = np.arange(len(X)); f[0] = 1; y = np.fft.irfft(X / np.sqrt(f), n); return y / (np.std(y) + 1e-9)

def env(n, *pts, curva=1.0):      # pontos (tempo em s, valor); curva > 1 cai mais depressa
    t = np.array([p[0] for p in pts]) * SR; v = np.array([p[1] for p in pts], float); y = np.interp(np.arange(n), t, v); return y if curva == 1 else np.sign(y) * np.abs(y) ** curva
def expo(n, tau, ataque=.002):
    t = np.arange(n) / SR; a = N(ataque); y = np.exp(-t / tau); y[:a] *= np.linspace(0, 1, a, endpoint=False) if a > 1 else 1; return y
def fecha(x, d=.01):   # tira o estalo do fim
    m = min(len(x), N(d)); x = x.copy(); x[-m:] *= np.linspace(1, 0, m); return x

@nb.njit(cache=True, fastmath=True)
def _modos(f, a, d, fase, n):
    o = np.zeros(n)
    for k in range(len(f)):
        if f[k] >= SR * .47 or a[k] == 0.: continue
        w = 2 * np.pi * f[k] / SR; r = np.exp(-1. / (d[k] * SR)); c = 2 * r * np.cos(w); r2 = r * r
        y1 = a[k] * np.sin(fase[k] - w) / r; y2 = a[k] * np.sin(fase[k] - 2 * w) / r2; m = min(n, int(d[k] * SR * 9))
        for i in range(m): y = c * y1 - r2 * y2; o[i] += y; y2 = y1; y1 = y
    return o
def modos(f, a, d, dur, r=None):   # soma de senos que morrem: sinos, madeiras, peles
    f = np.asarray(f, float); fa = np.zeros(len(f)) if r is None else r.uniform(0, 6.28, len(f)); return _modos(f, np.asarray(a, float) * np.ones(len(f)), np.asarray(d, float) * np.ones(len(f)), fa, N(dur))

@nb.njit(cache=True, fastmath=True)
def _ks(exc, f, perda, brilho, n):
    M = 1
    while M < SR / 18.: M *= 2
    b = np.zeros(M); o = np.empty(n); lp = 0.; ne = len(exc); at = brilho / (1. - brilho)
    for i in range(n):
        d = SR / f[i] - at; j = int(d); u = d - j; p = i - j + M * 4
        x0 = b[(p + 1) % M]; x1 = b[p % M]; x2 = b[(p - 1) % M]; x3 = b[(p - 2) % M]
        x = x1 + .5 * u * (x2 - x0 + u * (2. * x0 - 5. * x1 + 4. * x2 - x3 + u * (3. * (x1 - x2) + x3 - x0)))
        lp = (1. - brilho) * x + brilho * lp; y = lp * perda + (exc[i] if i < ne else 0.); b[i % M] = y; o[i] = y
    return o
def corda(f, dur, r, t60=2.5, brilho=.25, pega=.13, duro=.8, curva=None):   # corda pincada (Karplus-Strong)
    n = N(dur); ff = _arr(f, n) if curva is None else f * 2 ** (np.interp(np.arange(n) / SR, [c[0] for c in curva], [c[1] for c in curva]) / 12); per = int(SR / float(np.mean(ff[:64]))); e = r.standard_normal(per * 2); e = passa(e, 1200 + 11000 * duro) ; e *= np.hanning(len(e) * 2)[len(e):] ; k = max(1, int(per * pega)); e2 = e.copy(); e2[k:] -= e[:-k] * .92
    perda = 10 ** (-3. / (float(np.mean(ff)) * t60)); return _ks(e2 * .5, ff, perda, brilho, n)

def filtro(x, tipo, f, ordem=2): return signal.sosfilt(signal.butter(ordem, np.asarray(f) / (SR / 2), tipo, output='sos'), x)
def pico(x, f, g, q=1.):          # equalizador de pico
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); b = [1 + al * A, -2 * np.cos(w), 1 - al * A]; a = [1 + al / A, -2 * np.cos(w), 1 - al / A]; return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], x)

def estereo(x, pan=0., larg=0., r=None):    # pan -1..1; larg: atraso curtinho entre os lados
    x = np.asarray(x)
    if x.ndim == 2: return x * np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * 1.414
    g = (pan + 1) * np.pi / 4; L, R = x * np.cos(g), x * np.sin(g)
    if larg: k = max(1, N(larg)); R = np.concatenate([np.zeros(k), R[:-k]]) if len(R) > k else R
    return np.stack([L, R])

def sala(t60, pre=.02, escuro=.5, s=1, cedo=8, largura=1.):   # resposta de uma sala: reflexoes + cauda por faixas
    r = np.random.default_rng(s); n = N(t60 * 1.25 + pre); t = np.arange(n) / SR; o = np.zeros((2, n)); fx = [(40, 250, 1.05), (250, 1000, 1.), (1000, 3200, .82 - .25 * escuro), (3200, 7500, .55 - .3 * escuro), (7500, 15000, .32 - .2 * escuro)]
    for c in range(2):
        for a, b, k in fx: x = filtro(r.standard_normal(n), 'band', [a, b], 2); o[c] += x / np.std(x) * np.sqrt(b - a) * np.exp(-6.91 * t / (t60 * k)) * (.8 if b < 300 else 1. if b < 3300 else .8 - .35 * escuro)
        o[c] *= 1 - np.exp(-t / .018)
    m = o.mean(0); o = m + (o - m) * largura; p = N(pre); y = np.zeros((2, n + p)); y[:, p:] = o
    for _ in range(cedo): i = N(r.uniform(.006, .075)) + p // 3; y[r.integers(2), i] += r.choice([-1, 1]) * r.uniform(4, 10) * 70 * np.exp(-i / SR * 18)
    H = np.abs(np.fft.rfft(y, axis=1)) ** 2; f = np.fft.rfftfreq(y.shape[1], 1 / SR); return y / np.sqrt(H[:, (f > 250) & (f < 4000)].mean())
def molhar(x, ir): return np.stack([signal.oaconvolve(x[c], ir[c])[:x.shape[1]] for c in range(2)])

class Pista:            # pista estereo comprida onde os sons sao somados no lugar certo
    def __init__(s, dur): s.x = np.zeros((2, N(dur) + SR), np.float32); s.n = s.x.shape[1]
    def poe(s, t, som, g=1., pan=0., larg=0.):
        som = np.asarray(som); y = estereo(som, pan, larg) if som.ndim == 1 else (estereo(som, pan) if pan else som); i = int(round(t * SR)); a = max(0, -i); b = min(y.shape[1], s.n - i)
        if b > a: s.x[:, i + a:i + b] += (y[:, a:b] * g).astype(np.float32)
        return s

@nb.njit(cache=True, fastmath=True)
def _segue(x, at, so):         # seguidor de volume
    o = np.empty(len(x), np.float32); e = 0.
    for i in range(len(x)): v = abs(x[i]); k = at if v > e else so; e += (v - e) * k; o[i] = e
    return o
def segue(x, at=.005, so=.2): return _segue(np.asarray(x, np.float32), 1 - np.exp(-1 / (at * SR)), 1 - np.exp(-1 / (so * SR)))

@nb.njit(cache=True, fastmath=True)
def _limite(L, R, teto, adi, so):
    n = len(L); g = 1.; pk = np.empty(n)
    for i in range(n): pk[i] = max(abs(L[i]), abs(R[i]))
    # minimo do ganho dentro da janela que vem pela frente (fila monotonica)
    alvo = np.empty(n); fila = np.empty(n, np.int64); a = 0; b = 0
    for i in range(n - 1, -1, -1):
        while b > a and pk[fila[b - 1]] <= pk[i]: b -= 1
        fila[b] = i; b += 1
        while fila[a] > i + adi: a += 1
        m = pk[fila[a]]; alvo[i] = teto / m if m > teto else 1.
    ka = 1. - np.exp(-3.5 / adi); o = np.empty((2, n), np.float32)
    for i in range(n):
        t = alvo[i]; g += (t - g) * (ka if t < g else so); o[0, i] = L[i] * g; o[1, i] = R[i] * g
    return o
def limitar(x, teto=.89, adianta=.006, solta=.12): return np.clip(_limite(x[0].astype(np.float64), x[1].astype(np.float64), teto, N(adianta), 1 - np.exp(-1 / (solta * SR))), -.985 * teto / .89, .985 * teto / .89)
