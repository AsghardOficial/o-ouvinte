"""Mesa de mixagem: junta musica e efeitos, poe cada cenario na sua sala, abaixa a musica nos golpes e nas falas e fecha o volume.
   python mixar.py pasta roteiro.json saida.wav [atos a refazer...]"""
import sys, json, time, os, subprocess
from multiprocessing import Pool
from partitura import *
from sons import FXB

G = {'perc': .34, 'grave': .80, 'cordas': .66, 'metais': .62, 'coro': .74, 'solo': 1.45, 'dedos': 1.55, 'sinos': .95, 'ar': .95, 'golpe': 1.0, 'corte': 1.25, 'passo': 1.5, 'poder': .85, 'sinofx': .85, 'amb': .62}
#            sala do cenario: (duracao, atraso, escuro, quanto)    molho por pista (orquestra, cenario)
SALA = {'prologo': (3.4, .03, .5, 1.1), 'primeiro': (2.6, .025, .5, .8), 'bambuzal': (1.5, .012, .75, .8), 'papel': (.55, .004, .3, .7), 'torre': (4.6, .035, .15, 1.15), 'tempestade': (2.4, .04, .7, .8), 'mare': (5.5, .05, .9, 1.2), 'final': (3.6, .04, .5, 1.1), 'epilogo': (3.0, .03, .4, 1.)}
MOLHO = {'perc': (.16, .05), 'grave': (.0, .0), 'cordas': (.34, .06), 'metais': (.36, .06), 'coro': (.50, .10), 'solo': (.42, .22), 'dedos': (.24, .24), 'sinos': (.30, .20), 'ar': (.25, .1), 'golpe': (.0, .20), 'corte': (.0, .22), 'passo': (.0, .26), 'poder': (.0, .30), 'sinofx': (.10, .32), 'amb': (.0, .05)}
MUDO = [(300.09, 309.38, 700, 2600), (373.72, 384.10, 1100, 5200), (443.88, 445.03, 380, 700)]       # tudo abafado: (inicio, fim, corte nos efeitos, corte na musica)

FORTE = {round(t) for t in (136.49, 164.44, 246.64, 258.65, 307.64, 320.6, 350.3, 360.83, 447.52, 564.61)}      # falas no meio do barulho: a musica abre mais espaco

def rampa(n, a0, L, base, sobe=.35, desce=.12):      # automacao: volta a base fora das janelas
    y = np.full(n, float(base)); t = np.arange(n) / SR + a0
    for a, b, v in L: w = np.clip((t - a) / desce, 0, 1) * np.clip((b + sobe - t) / sobe, 0, 1); y = y + (v - y) * w
    return y
def mistura(a):
    k, T0, dur = a; pasta = sys.argv[1]; t0 = time.time(); R = json.load(open(sys.argv[2])); a0 = T0 - 3.; X = {b: np.load(f'{pasta}/{"fx" if b in FXB else "mus"}_{k}_{b}.npy').astype(np.float32) * G[b] for b in G}; n = max(x.shape[1] for x in X.values()); X = {b: np.pad(x, ((0, 0), (0, n - x.shape[1]))) for b, x in X.items()}
    ir1 = sala(2.7, .022, .55, 11); ir2 = sala(*SALA[k][:3], s=len(k) + 3, largura=1.2); q = SALA[k][3]
    X['perc'] = np.tanh(X['perc'] / 1.1) * 1.1; X['golpe'] = np.tanh(X['golpe'] / 1.6) * 1.6
    for b in ('cordas', 'coro', 'metais', 'solo', 'dedos', 'sinos', 'sinofx'): X[b] = np.stack([filtro(c, 'high', {'cordas': 42, 'metais': 48, 'coro': 80, 'solo': 200, 'dedos': 55}.get(b, 38)) for c in X[b]]).astype(np.float32)
    for b in ('corte', 'passo', 'ar'): X[b] = np.stack([filtro(c, 'high', 70) for c in X[b]]).astype(np.float32)
    X['perc'] = np.stack([pico(pico(filtro(c, 'high', 30), 330, -2.5, .9), 3400, 3., .8) for c in X['perc']]).astype(np.float32); X['metais'] = np.stack([pico(c, 260, -2., 1.) for c in X['metais']]).astype(np.float32); X['cordas'] = np.stack([pico(pico(c, 230, -2.5, .9), 5200, 2.5, .8) for c in X['cordas']]).astype(np.float32)
    m = X['grave'].mean(0); X['grave'] = np.stack([m, m])
    # a musica abre espaco para golpes e falas
    e = segue(np.abs(X['golpe']).max(0) + .5 * np.abs(X['sinofx']).max(0), .004, .16); duck = 1 / (1 + 1.15 * np.clip(e - .10, 0, 1.)); fala = [(x['T'] - .25, x['T'] + x['d'] - .1, .42 if round(x['T']) in FORTE else .76) for x in R['textos'] if x['tipo'] == 'fala' and x['ato'] == k]; duck = duck * rampa(n, a0, fala, 1., .6, .4)
    mu = {b: X[b] * duck.astype(np.float32) if b != 'solo' else X[b] for b in BUS}; fx = {b: X[b] for b in FXB}; fx['amb'] = X['amb'] * rampa(n, a0, [(a_, b_, min(.85, v_ + .1)) for a_, b_, v_ in fala], 1., .6, .4).astype(np.float32)
    S1 = sum(X_ * MOLHO[b][0] for b, X_ in {**mu, **fx}.items() if MOLHO[b][0]); S2m = sum(X_ * MOLHO[b][1] * q for b, X_ in mu.items() if MOLHO[b][1]); S2f = sum(X_ * MOLHO[b][1] * q for b, X_ in fx.items())
    for S in (S1, S2m, S2f): S[:] = np.stack([filtro(c, 'high', 130) for c in S])
    M = sum(mu.values()) + molhar(S1, ir1) + molhar(S2m, ir2); F = sum(fx.values()) + molhar(S2f, ir2)
    F = F * rampa(n, a0, [(a_, b_, .72) for a_, b_, v_ in fala if v_ < .5], 1., .5, .3).astype(np.float32)
    J = [(a_, b_, f1, f2) for a_, b_, f1, f2 in MUDO if T0 - 1 < a_ < T0 + dur]
    if J: cf = np.exp(rampa(n, a0, [(a_, b_, np.log(f1)) for a_, b_, f1, _ in J], np.log(19000), .09, .10)); cm = np.exp(rampa(n, a0, [(a_, b_, np.log(f2)) for a_, b_, _, f2 in J], np.log(19000), .09, .12)); F = np.stack([passa(c, cf, .7) for c in F]); M = np.stack([passa(c, cm, .7) for c in M])
    np.save(f'{pasta}/mix_{k}_M.npy', M.astype(np.float32)); np.save(f'{pasta}/mix_{k}_F.npy', F.astype(np.float32)); r = lambda x: round(20 * np.log10(float(np.sqrt((x ** 2).mean())) + 1e-9), 1); return k, round(time.time() - t0, 1), 'musica', r(M), 'efeitos', r(F), {b: r(x) for b, x in {**mu, **fx}.items()}

@nb.njit(cache=True, fastmath=True)
def _comp(p, lim, raz, at, so, joelho):      # compressor de volume medio (em dB)
    n = len(p); g = np.empty(n, np.float32); e = 0.; r = 0.
    for i in range(n):
        e += (p[i] - e) * .0006; d = 10 * np.log10(e + 1e-12) - lim; x = 0. if d < -joelho else (d + joelho) ** 2 / (4 * joelho) if d < joelho else d; a = x * (1 - 1 / raz); r += (a - r) * (at if a > r else so); g[i] = 10 ** (-r / 20)
    return g
# o desenho do volume da musica ao longo da historia (segundo, dB)
ARCO = [(0, -7), (22, -6.5), (26, -6), (46, -6), (54, -5), (55.7, -2.5), (57.7, -1), (86, -1), (88, -5), (92, -4.5), (100, -3.5), (102.9, -1.5), (121, -1), (124.4, .5), (131.3, -1.5), (131.6, -7), (138.5, -5.5), (138.9, -1.5), (146, -4), (157, -3.5), (158.2, -.5), (161.4, -1.5), (164.4, -3), (171, -2), (177, -4), (180.4, -1.5), (190.4, -.5), (199, -2), (204, -.5), (204.2, -5), (210.8, -4), (219, -4), (220, -2), (224.4, -5), (232.4, .5), (242, 0), (246, -3), (250, .5), (256.7, 0), (259, -4), (261.8, 1), (264, -3), (273.4, -1.5), (276, -4), (283.8, -2), (300, 0), (301, -4), (309.8, -2), (316, -.5), (320, -4), (326.4, -2.5), (328.3, .5), (337.4, 1.5), (341.5, -1.5), (345.8, 0), (361, -.5), (373.7, -3.5), (381.8, -1), (384.1, .5), (396.8, -1), (398, -4), (405.8, 0), (414, 2), (419.5, 0), (421.4, -4), (433, -3), (434.6, 1), (443.8, 0), (457.4, .5), (459.6, -4), (466, -4), (471.8, 1), (481.7, 2), (486, -2), (489.3, -8), (503, -6), (512.4, -4), (515.7, 0), (525.4, .5), (531, -4), (535, -6.5), (556, -6), (566, -3), (573.7, -1.5), (579, -4.5), (582, -6.5), (600, -8)]
MUS, EFX = .60, .95
def mestre(R):
    n = N(600.); X = np.zeros((2, n + N(20)), np.float32); t = np.arange(X.shape[1]) / SR; arco = (10 ** (np.interp(t, *zip(*ARCO)) / 20) * MUS).astype(np.float32); efx = (10 ** (np.interp(t, *zip(*ARCO)) * .45 / 20) * EFX).astype(np.float32)
    for a in R['atos']:
        i = N(a['T0']) - N(3.)
        for q in 'MF': x = np.load(f'{sys.argv[1]}/mix_{a["nome"]}_{q}.npy'); j = max(0, -i); m = min(x.shape[1] - j, X.shape[1] - max(0, i)); z = slice(max(0, i), max(0, i) + m); X[:, z] += x[:, j:j + m] * (arco if q == 'M' else efx)[z]
    X = X[:, :n]; X = np.stack([pico(pico(filtro(c, 'high', 26), 62, EQ[0], .7), 290, EQ[1], .7) for c in X]); X = np.stack([pico(pico(c, 3000, EQ[2], .6), 9500, EQ[3], .6) for c in X]).astype(np.float32); X *= VOL
    g = _comp((X ** 2).mean(0).astype(np.float64), -13., 1.7, 1 - np.exp(-1 / (.03 * SR)), 1 - np.exp(-1 / (.35 * SR)), 5.); X = X * g; f = np.ones(n); m = N(3.6); f[-m:] = np.linspace(1, 0, m) ** 1.3; f[:N(.05)] = np.linspace(0, 1, N(.05)); return limitar(X * f, .84, .005, .14)
EQ = (-1., -1.2, 1.5, 2.); VOL = 1.
if __name__ == '__main__':
    import soundfile as sf
    R = json.load(open(sys.argv[2])); t = time.time()
    so = sys.argv[4:]           # nomes dos atos a refazer; '--so-mestre' = nenhum
    if '--so-mestre' not in so:
        with Pool(3) as P:
            for r in P.imap_unordered(mistura, sorted([(a['nome'], a['T0'], a['dur']) for a in R['atos'] if not so or a['nome'] in so], key=lambda a: -a[2])): print(*r, flush=True)
    Y = mestre(R); sf.write(sys.argv[3], Y.T, SR, 'PCM_16'); print('mestre', Y.shape, 'pico', round(float(np.abs(Y).max()), 3), round(time.time() - t, 1), 's')
