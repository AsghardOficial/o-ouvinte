# carro.py — o carro velho do quintal: seda de duas portas dos anos 70 (marca inventada), com interior completo.
# Eixos do carro: +z = frente, +y = cima, +x = lado esquerdo (motorista). Medidas em metros. Rodas no chao em y = 0.
# Grupos moveis: portaE, portaD (dobradica na frente), tampaLuvas, volante, vidroE (some quando quebra), rodas.
import os
from malha import *
PARTES = []; PIVO = {}; DENTRO = False # (DENTRO: pecas da cabine, que o jogo esconde quando o carro esta longe)
ANG = dict(cromo=62, borracha=62, plastico=50, vinilPreto=62)
def add(grupo, mat, peca, ang=None, par=False): PARTES.append(dict(g=grupo, m=mat, V=np.asarray(peca[0], float), F=np.asarray(peca[1], int), ang=ang or ANG.get(mat, 38), par=par, d=DENTRO))
def par(grupo, mat, peca, ang=None): add(grupo, mat, peca, ang, True) # igual dos dois lados (o outro lado e espelhado na hora de montar)

ZF, ZR, RA, YE = 1.36, -1.22, 0.352, 0.305      # eixos, raio da caixa de roda, altura do eixo
PF, PT = 0.895, -0.320                          # porta: frente e tras
def W(z):
    z = np.asarray(z, float); w = 0.815 - 0.042 * np.clip((z - .85) / 1.15, 0, 1) ** 2 - 0.040 * np.clip((-z - .85) / 1.2, 0, 1) ** 2
    return w - 0.034 * np.clip((z - 1.86) / .125, 0, 1) ** 2 - 0.028 * np.clip((-z - 1.93) / .115, 0, 1) ** 2
def yV(z): return 0.757 - 0.006 * np.asarray(z, float)
def yT(z):
    z = np.asarray(z, float); capo = 0.955 - 0.098 * np.clip((z - .90) / 1.08, 0, 1) ** 1.7; cint = 0.955 + 0.012 * np.clip((.90 - z) / 2.32, 0, 1); mala = 0.967 - 0.014 * np.clip((-1.42 - z) / .62, 0, 1) ** 1.5
    return np.where(z > .90, capo, np.where(z > -1.42, cint, mala))
def Gx(z, y): return 0.737 - 0.36 * (np.asarray(y, float) - .955) - 0.05 * (np.asarray(y, float) - .955) ** 2 - 0.012 * ((np.asarray(z, float) + .2) / .9) ** 2
def pchip(x, y, q): # cubica que nao passa do ponto (Fritsch-Carlson), so com numpy
    x, y, q = np.asarray(x, float), np.asarray(y, float), np.asarray(q, float); h = np.diff(x); d = np.diff(y) / h; n = len(x); m = np.zeros(n)
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0: w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0], m[-1] = d[0], d[-1]; i = np.clip(np.searchsorted(x, q, 'right') - 1, 0, n - 2); t = (q - x[i]) / h[i]
    return (1 + 2 * t) * (1 - t) ** 2 * y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1]
def secao(z, xfim, nb=9, nc=7, nt=7, y0=0.235, arco=None):
    """lateral do carro em z: do fundo (ou da caixa de roda) ate dobrar por cima. devolve (nb+nc+nt, 3)"""
    w = float(W(z)); yt = float(yT(z)); yv = min(float(yV(z)), yt - .09); lo = y0
    ys = np.array([.18, .235, .305, .42, .56, yv - .012, yv]); xs = np.array([-.085, -.060, -.030, -.007, 0, -.002, -.0045]); yb = np.linspace(lo, yv, nb); xb = w + pchip(ys, xs, yb)
    if arco: # beirada da caixa de roda: um labio para fora
        d = np.hypot(z - arco, yb - YE) - RA; xb = xb + 0.011 * np.exp(-(d / .020) ** 2)
    u = np.linspace(0, 1, nc); yc = np.linspace(yv + .0045, yt - .030, nc); xc = w + pchip([0, .5, 1], [-.0125, -.0235, -.040], u)
    # dobra de cima (arco) e segue ate xfim
    a = np.linspace(0, pi / 2, nt - 1)[1:]; r1, r2 = .046, .030; xa = w - .040 - r1 * (1 - np.cos(a)); ya = yt - .030 + r2 * np.sin(a); X = np.concatenate([xb, xc, xa, [xfim, ]]); Y = np.concatenate([yb, yc, ya, [yt + .002]])
    if len(X) < nb + nc + nt: X = np.insert(X, -1, (X[-2] + X[-1]) / 2); Y = np.insert(Y, -1, yt + .001)
    return np.stack([X, Y, np.full(len(X), z)], 1)
def arcoZ(zc, n=15): t = np.linspace(0, pi, n); return zc + RA * np.cos(t)
def baixo(z, zc):
    d = abs(z - zc); s = .235 + .125 * float(suave((z - 1.48) / .40)) + .130 * float(suave((-1.34 - z) / .50)); return max(s, YE + sqrt(max(RA * RA - d * d, 0))) if d < RA else s

# ---------------------------------------------------------------- lataria
fz = np.concatenate([[1.984, 1.972, 1.955, 1.93, 1.90, 1.86, 1.80, 1.745], arcoZ(ZF, 17), [.985, .955, .925, PF + .008]])
f = np.stack([secao(z, .655, y0=baixo(z, ZF), arco=ZF) for z in fz]); par('corpo', 'pintura', painel(f, .022, lados='udlr', vira=False))
qz = np.concatenate([[PT - .008, -.36, -.45, -.56, -.68, -.78, -.84], arcoZ(ZR, 17), [-1.60, -1.67, -1.75, -1.83, -1.90, -1.95, -1.985, -2.01, -2.03, -2.044]])
def fimq(z): return lerp(float(W(z)) - .096, .618, float(suave((-1.36 - z) / .10)))
q = np.stack([secao(z, fimq(z), y0=baixo(z, ZR), arco=ZR) for z in qz]); par('corpo', 'pintura', painel(q, .022))
def chapaPorta():
    zs = np.array([PF, .87, .80, .70, .58, .45, .3, .15, 0, -.12, -.22, -.29, PT]); zs = zs + np.array([-.007] + [0] * 11 + [.007]); return np.stack([secao(z, float(W(z)) - .100, y0=.309) for z in zs])
porta = chapaPorta()
sol = np.stack([[[float(W(z)) + float(pchip([.18, .235, .305], [-.085, -.060, -.030], y)), y, z] for y in np.linspace(.235, .300, 4)] for z in np.linspace(PF + .02, PT - .02, 8)]); par('corpo', 'pintura', painel(sol, .03))
par('corpo', 'pintura', grade(np.stack([[[float(W(z)) - .034, .3045, z], [float(W(z)) - .05, .318, z], [.70, .320, z], [.655, .318, z], [.65, .275, z]] for z in np.linspace(PF + .05, PT - .05, 6)])))   # batente de baixo
# batentes da porta (coluna da dobradica e coluna do trinco)
for z0, s in ((PF + .016, 1), (PT - .016, -1)):
    ys = np.concatenate([[.235], np.linspace(.32, .94, 9)]); xo = np.array([secao(z0, .7)[:, 0][np.abs(secao(z0, .7)[:, 1] - y).argmin()] - .012 for y in ys])
    P = np.stack([np.stack([xo, ys, np.full(10, z0)], 1), np.stack([xo - .03, ys, np.full(10, z0 - s * .012)], 1), np.stack([xo - .115, ys, np.full(10, z0 - s * .012)], 1), np.stack([xo - .125, ys, np.full(10, z0 + s * .05)], 1)]); par('corpo', 'pintura', grade(P, vira=s > 0))
# capo, com dois vincos, e a chapa das palhetas
def capo(x, t): zb = .990 - .055 * (x / .65) ** 2; zf = 1.984 - .040 * (x / .65) ** 2; z = lerp(zb, zf, t); y = float(yT(z)) + .003 + .021 * (1 - (x / .65) ** 2) + .0065 * exp(-((abs(x) - .43) / .022) ** 2) - .050 * max(0, (t - .915) / .085) ** 2.2; return [x, y, z]
hx = np.array([-.648, -.62, -.57, -.50, -.455, -.43, -.405, -.36, -.25, -.12, 0, .12, .25, .36, .405, .43, .455, .50, .57, .62, .648]); ht = np.concatenate([np.linspace(0, .90, 11), [.93, .955, .98, 1]])
add('corpo', 'pintura', painel(np.stack([[capo(x, t) for x in hx] for t in ht]), .028))
cz = np.stack([[[x, float(yT(.95)) + .004 + .012 * (1 - (x / .7) ** 2) - .012 * (1 - k), lerp(.905, .985, k) - .055 * (x / .66) ** 2] for x in np.linspace(-.70, .70, 15)] for k in (0, .5, 1)]); add('corpo', 'plastico', painel(cz, .02))
for k in range(18): x = -.42 + k * .049; add('corpo', 'preto', move(caixa(.030, .004, .040, .0015, 1), (x, .9725 - .010 * (x / .66) ** 2, .947 - .055 * (x / .66) ** 2)))
# tampa do porta-malas e o pedaco entre ela e o vidro
def mala(x, t): zb = -1.470 + .03 * (x / .62) ** 2; zf = -2.040 + .028 * (x / .62) ** 2; z = lerp(zb, zf, t); return [x, float(yT(z)) + .003 + .018 * (1 - (x / .62) ** 2) - .034 * max(0, (t - .92) / .08) ** 2, z]
add('corpo', 'pintura', painel(np.stack([[mala(x, t) for x in np.linspace(-.611, .611, 15)] for t in np.concatenate([np.linspace(0, .9, 8), [.94, .97, 1]])]), .026, vira=True))
add('corpo', 'pintura', painel(np.stack([[[x, .971 + .016 * (1 - (x / .62) ** 2) + .004 * k, lerp(-1.463, -1.385, k) + .03 * (x / .62) ** 2 + .05 * k * (x / .62) ** 2] for x in np.linspace(-.640, .640, 13)] for k in (0, .5, 1)]), .02))
# frente: moldura da grade, fundo preto, saia; traseira
def zFr(x): return 1.962 - .045 * (x / .735) ** 2
fr = [cantos([V3(-.735, .615, 0), V3(.735, .615, 0), V3(.735, .812, 0), V3(-.735, .812, 0)], .035, 5, True)][0]; fr = reamostra(fr, 72, True); fr[:, 2] = zFr(fr[:, 0]); add('corpo', 'cromo', varrer(fr, ret(.018, .016, .005), (0, 0, 1), True))
add('corpo', 'preto', grade(np.stack([[[x, y, zFr(x) - .055] for x in np.linspace(-.74, .74, 13)] for y in (.60, .72, .83)])))
add('corpo', 'preto', grade(np.stack([[[x, y, zFr(x) - d] for x in np.linspace(-.74, .74, 13)] for y, d in ((.822, .004), (.822, .06))])))
add('corpo', 'preto', grade(np.stack([[[x, y, zFr(x) - d] for x in np.linspace(-.74, .74, 13)] for y, d in ((.606, .06), (.606, .004))])))
def larg(z, y): s = secao(z, .60); return float(np.interp(y, s[:16, 1], s[:16, 0])) # meia largura da lateral na altura y
add('corpo', 'pintura', grade(np.stack([[[u * (larg(1.955, lerp(.606, .350, k)) - .004), lerp(.606, .350, k), zFr(u * .74) - .004 - .050 * k ** 2.2] for u in np.linspace(-1, 1, 13)] for k in np.linspace(0, 1, 7)]), vira=True))
for i in range(5): y = .640 + i * .0365; c = np.array([[x, y, zFr(x) - .016] for x in np.linspace(-.445, .445, 13)]); add('corpo', 'cromo', varrer(c, ret(.020, .0065, .002, 1), (0, 1, 0)))
for x in np.linspace(-.40, .40, 9): add('corpo', 'plastico', move(caixa(.006, .19, .014, .001, 1), (x, .713, zFr(x) - .032)))
add('corpo', 'cromo', move(caixa(.105, .042, .012, .005, 2), (0, .713, zFr(0) - .002))); add('corpo', 'emblema', move(grade(np.array([[[-.048, -.017, 0], [.048, -.017, 0]], [[-.048, .017, 0], [.048, .017, 0]]]), vira=True), (0, .713, zFr(0) + .0045)))
TR = lambda x: -2.050 + .040 * (x / .76) ** 2
add('corpo', 'pintura', grade(np.stack([[[u * (larg(-2.015, min(y, .92)) - .004), y, TR(u * .745) + (.012 if y > .92 else 0) + .04 * max(0, (.50 - y) / .14) ** 2] for u in np.linspace(-1, 1, 13)] for y in (.360, .41, .47, .55, .65, .75, .85, .915, .936)])))
# farois redondos com aro, lanternas de tras em tres cores, piscas, placas
def disco(r, prof, n=26): return torno([(r * k, prof * (1 - k * k)) for k in (0, .3, .55, .75, .9, 1)][::-1], n, 'z')
for l in (1, -1):
    x = l * .580; z = zFr(x)
    add('corpo', 'cromo', move(torno([(.074, -.05), (.090, -.005), (.099, .004), (.099, .012), (.092, .018), (.085, .010), (.080, -.004)], 32, 'z'), (x, .712, z)))
    add('corpo', 'refletor', move(torno([(.004, -.050), (.040, -.044), (.066, -.022), (.083, .004)], 26, 'z'), (x, .712, z)), 60)
    add('corpo', 'farolE' if l > 0 else 'farolD', move(torno([(.083, .000), (.074, .010), (.055, .017), (.030, .021), (0, .0225)], 28, 'z'), (x, .712, z)), 60)
    add('corpo', 'bulbo', move(torno([(0, -.045), (.012, -.040), (.012, -.018), (0, -.010)], 10, 'z'), (x, .712, z)))
    xt = l * .545; b = lambda w, h, d: caixa(w, h, d, .006, 2)
    R = ry(-l * .045)
    add('corpo', 'cromo', move(varrer(cantos([V3(-.163, -.069, 0), V3(.163, -.069, 0), V3(.163, .069, 0), V3(-.163, .069, 0)], .014, 4, True), ret(.012, .012, .004), (0, 0, 1), True), (xt, .765, TR(xt) - .010), R))
    for dx, w, m in ((l * .105, .108, 'lampAmbar'), (-l * .010, .118, 'lampVerm'), (-l * .112, .082, 'lampRe')): add('corpo', m, move(b(w, .126, .026), (xt + dx, .765, TR(xt + dx) - .012), R))
    add('corpo', 'lampAmbar', move(caixa(.125, .036, .020, .006, 2), (l * .560, .4955, 2.128 - .0265)))
for z, s, y in ((2.131, 1, .497), (-2.066, -1, .765)): add('corpo', 'placa', move(grade(np.array([[[-.2 * s, -.065, 0], [.2 * s, -.065, 0]], [[-.2 * s, .065, 0], [.2 * s, .065, 0]]]) , vira=True), (0, y, z)))
# para-choques: lamina cromada que da a volta, com friso de borracha e garras
def parach(zp, zl, s):
    c = cantos([V3(.836, .5, zl), V3(.836, .5, zp - s * .02), V3(.70, .5, zp), V3(-.70, .5, zp), V3(-.836, .5, zp - s * .02), V3(-.836, .5, zl)], [0, .10, .16, .16, .10, 0], 7); c = reamostra(c, 44)
    c[:, 2] -= s * .030 * (np.clip(np.abs(c[:, 0]) / .8, 0, 1)) ** 2 * (np.abs(c[:, 2] - zp) < .06); S = np.array([[-.052, -.028], [-.030, .000], [-.018, .014], [.018, .014], [.030, .000], [.052, -.028], [.046, -.033], [0, -.004], [-.046, -.033]])
    T = norm(np.gradient(c, axis=0)); out = np.cross(T, V3(0, 1, 0)) * -s * (1 if s > 0 else 1); out = out * np.sign((out * (c - V3(0, .5, 0))).sum(1))[:, None]; vira = s < 0
    p = varrer(c if s > 0 else c[::-1], S if s > 0 else S, out if s > 0 else out[::-1]); add('corpo', 'cromo', p, 50); add('corpo', 'borracha', varrer((c + out * .0155) if s > 0 else (c + out * .0155)[::-1], ret(.026, .010, .003, 1), out if s > 0 else out[::-1]))
    for x in (-.30, .30): add('corpo', 'cromo', move(almofada(.052, .140, .060, 3.2, 14, 9), (x, .497, zp + s * .004)))
    for x in (-.45, .45): add('corpo', 'chassi', move(caixa(.05, .05, .16, .004, 1), (x, .497, zp - s * .10)))
parach(2.105, 1.735, 1); parach(-2.150, -1.62, -1)
# frisos: na cintura e na lateral
fc = np.array([[float(W(z)) - .0415, float(yT(z)) - .0285, z] for z in np.linspace(.88, -1.40, 26)])
lat = lambda z0, z1, n: np.array([[float(W(z)) + .0015, .600, z] for z in np.linspace(z0, z1, n)])
for a, b, g in ((.984, PF + .006, 'corpo'), (PF - .006, PT + .006, 'porta'), (PT - .006, -.855, 'corpo'), (-1.586, -1.985, 'corpo')):
    p = varrer(lat(a, b, max(3, int(abs(a - b) * 12))), ret(.022, .009, .003, 1), (1, 0, 0))
    if g == 'corpo': par('corpo', 'cromo', p)
    else: add('portaE', 'cromo', p)

# ---------------------------------------------------------------- estufa: teto, colunas, vidros
def yR(z): return 1.432 - .055 * ((np.asarray(z, float) + .22) / .60) ** 2
def vPara(x, t): zb, zt = .925 - .100 * (x / .685) ** 2, .355 - .060 * (x / .56) ** 2; w = 1.0; s = t + .035 * sin(pi * t); return [x, lerp(.966, float(yR(.355)) - .006 - .020 * (x / .56) ** 2, t), lerp(zb, zt, t) + .016 * sin(pi * t)]
def lPara(t): return lerp(.682, .552, t)
def vTras(x, t): zb, zt = -1.425 + .095 * (x / .655) ** 2, -.875 + .050 * (x / .545) ** 2; return [x, lerp(.986, float(yR(-.875)) - .006 - .022 * (x / .545) ** 2, t), lerp(zb, zt, t) - .014 * sin(pi * t)]
def lTras(t): return lerp(.652, .540, t)
def vidroG(fn, l, nx, nt, vira): return grade(np.stack([[fn(u * l(t), t) for u in np.linspace(-1, 1, nx)] for t in np.linspace(0, 1, nt)]), vira=vira)
def contorno(fn, l, n=20): return np.array([fn(u * l(0), 0) for u in np.linspace(-1, 1, n)] + [fn(l(t), t) for t in np.linspace(0, 1, 14)[1:-1]] + [fn(u * l(1), 1) for u in np.linspace(1, -1, n)] + [fn(-l(t), t) for t in np.linspace(1, 0, 14)[1:-1]])
add('corpo', 'vidro', vidroG(vPara, lPara, 17, 9, True), 80); add('corpo', 'vidro', vidroG(vTras, lTras, 15, 8, False), 80)
for fn, l, s in ((vPara, lPara, 1), (vTras, lTras, -1)):
    c = contorno(fn, l); n = norm(np.array([0, .62, .78 * s])); c = np.roll(c, 0, 0); add('corpo', 'borracha', varrer(c if s > 0 else c[::-1], ret(.026, .014, .005, 2), n, True)); add('corpo', 'cromo', varrer((c if s > 0 else c[::-1]) + n * .008, ret(.006, .006, .002, 1), n, True))
# teto
def teto(x, t): z = lerp(-.862 + .05 * (x / .56) ** 2, .345 - .060 * (x / .56) ** 2, t); e = max(0, (abs(x) - .50) / .085); return [x, float(yR(z)) - .024 * (x / .585) ** 2 - .030 * e ** 2, z]
tx = np.array([-.585, -.572, -.555, -.53, -.50, -.40, -.27, -.13, 0, .13, .27, .40, .50, .53, .555, .572, .585]); add('corpo', 'pintura', painel(np.stack([[teto(x, t) for x in tx] for t in np.linspace(0, 1, 13)]), .012, lados='ud'))
# contorno da janela da porta e da janela de tras (vista de lado, z e y)
JP = cantos([V3(.862, .957, 0), V3(.338, 1.338, 0), V3(-.284, 1.352, 0), V3(-.300, .957, 0)], [0, .05, .035, 0], 6); JT = cantos([V3(-.372, .966, 0), V3(-.366, 1.349, 0), V3(-.790, 1.338, 0), V3(-.975, .966, 0)], [.02, .03, .05, .03], 5, True)
naG = lambda p, d=0: np.stack([Gx(p[:, 0], p[:, 1]) + d, p[:, 1], p[:, 0]], 1)
nG = norm(V3(1, .38, 0))
def entre(A, B, ta, tb, n=7): # superficie macia entre duas curvas, saindo na direcao ta e chegando na direcao tb
    s = np.linspace(0, 1, n)[:, None, None]; d = np.linalg.norm(B - A, axis=1)[:, None]; Ta, Tb = ta * d * 1.1, tb * d * 1.1; return (2 * s ** 3 - 3 * s ** 2 + 1) * A + (s ** 3 - 2 * s ** 2 + s) * Ta + (-2 * s ** 3 + 3 * s ** 2) * B + (s ** 3 - s ** 2) * Tb
# coluna A: da borda do para-brisa ate a moldura da porta
t = np.linspace(0, 1, 12); A = np.array([vPara(lPara(k) + .010, k) for k in t]) + V3(0, .004, .004); zl = np.interp(np.linspace(0, 1, 12), [0, 1], [.882, .362]); yl = np.interp(np.linspace(0, 1, 12), [0, 1], [.958, 1.348]); B = np.stack([Gx(zl, yl) + .006, yl, zl], 1); B[-1] += V3(-.004, .010, -.01)
par('corpo', 'pintura', painel(entre(A, B, norm(V3(.9, .12, -.10)), norm(V3(.35, -.05, -.93))), .012, lados='ud'))
# trilho do teto (em cima das janelas) com a calha
zt = np.linspace(.352, -.860, 22); T1 = np.array([teto(.585, (z + .812) / 1.097) for z in zt]); T1[:, 2] = zt; T1[:, 1] = yR(zt) - .054; yb = np.interp(zt, [-.86, -.80, -.29, .33, .352], [1.334, 1.350, 1.366, 1.352, 1.345]); T2 = np.stack([Gx(zt, yb) + .006, yb, zt], 1)
par('corpo', 'pintura', grade(np.stack([T1, lerp(T1, T2, .5) + V3(.006, .002, 0), T2]))); par('corpo', 'cromo', varrer(T1 + V3(.006, -.004, 0), ret(.012, .010, .003, 1), (1, 0, 0)))
# coluna C larga: da janela de tras ate o vidro traseiro
k = np.linspace(0, 1, 12); C1 = np.stack([np.interp(k, [0, 1], [.965, 1.340]), np.interp(k, [0, 1], [-.990, -.802])], 1); C1 = np.stack([Gx(C1[:, 1], C1[:, 0]) + .006, C1[:, 0], C1[:, 1]], 1); C2 = np.array([vTras(lTras(u) + .010, u) for u in k]) + V3(0, .004, -.004); C1[0, 1] -= .012; C1[-1] += V3(-.004, .012, 0)
par('corpo', 'pintura', painel(entre(C1, C2, norm(V3(.0, -.02, -1)), norm(V3(-.93, .10, -.18)), 9), .012, lados='ud'))
# coluna B e quina de cima dela
bz = np.array([-.308, -.318, -.352, -.364]); par('corpo', 'pintura', painel(np.stack([[[float(Gx(z, y)) + (.004 if 0 < i < 3 else 0), y, z] for y in np.linspace(.955, 1.362, 8)] for i, z in enumerate(bz)]), .03, lados='ud', vira=False))
# janela de tras (fixa)
jt = reamostra(JT, 48, True); c = naG(jt); par('corpo', 'borracha', varrer(c, ret(.022, .016, .005, 2), nG, True)); par('corpo', 'cromo', varrer(c + nG * .008, ret(.006, .005, .0015, 1), nG, True))
def vidroJ(pts, d=0): # malha do vidro lateral por faixas
    y0, y1 = pts[:, 1].min(), pts[:, 1].max(); L = []
    for y in np.linspace(y0 + .001, y1 - .001, 9):
        s = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            if (a[1] - y) * (b[1] - y) < 0: s.append(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
        L.append([[float(Gx(z, y)) + d, y, z] for z in np.linspace(min(s), max(s), 9)])
    return grade(np.array(L))
par('corpo', 'vidro', vidroJ(jt), 80)

# ---------------------------------------------------------------- portas
PIVO['portaE'] = [.770, 0, PF - .004]; PIVO['portaD'] = [-.770, 0, PF - .004]
def portaTudo(l):
    global DENTRO
    g = 'portaE' if l > 0 else 'portaD'; e = (lambda p: p) if l > 0 else espelha; a = lambda m, p, ang=None: add(g, m, e(p), ang)
    a('pintura', painel(porta, .075, vira=False))
    # quadro da janela, borrachas, quebra-vento
    jp = reamostra(JP, 46); c = naG(jp); a('pintura', varrer(c, ret(.024, .030, .006, 2), nG)); a('borracha', varrer(c + nG * -.012, ret(.034, .008, .003, 1), nG))
    dv = np.array([[z, y, 0] for z, y in ((.500, .955), (.500, 1.08), (.500, 1.222))]); a('cromo', varrer(naG(dv), ret(.013, .020, .004, 2), nG))
    vv = np.array([[.852, .958, 0], [.512, 1.206, 0], [.512, .958, 0]]); n = 8; P = np.array([[lerp(lerp(vv[2], vv[0], i / n), lerp(vv[2], vv[1], i / n), j / n) for j in range(n + 1)] for i in range(n + 1)]); a('vidro', grade(np.stack([Gx(P[..., 0], P[..., 1]), P[..., 1], P[..., 0]], -1), vira=True), 80)
    cj = np.array([[z, .957, 0] for z in np.linspace(.862, -.30, 16)]); a('borracha', varrer(naG(cj, .004), ret(.016, .012, .004, 1), nG))
    cc = np.array([[float(W(z)) - .0405, float(yT(z)) - .0275, z] for z in np.linspace(PF - .008, PT + .008, 16)]); a('cromo', varrer(cc, ret(.014, .008, .0025, 1), norm(V3(1, .4, 0))))
    # vidro que desce (o do motorista e o que quebra)
    jv = np.array([[.494, .950, 0], [.494, 1.227, 0], [.338, 1.337, 0], [-.283, 1.350, 0], [-.298, .950, 0]]); a2 = vidroJ(cantos(jv, [0, .01, .04, .03, 0], 5, True)); add('vidroE' if l > 0 else 'portaD', 'vidro', e(a2), 80)
    DENTRO = True # forro de dentro: chapa, napa com costuras, apoio de braco, manivela, macaneta, porta-mapas, pino da trava
    zs = np.linspace(PF - .012, PT + .012, 15); ys = np.array([.318, .33, .37, .45, .52, .60, .70, .80, .88, .925, .945, .953]); xi = lambda y, z: float(W(z)) - .100 - .006 * sin((y - .318) / .62 * pi) - (.010 if .53 < y < .86 else 0) * float(suave(min(abs(y - .53), abs(y - .86)) / .02)) + .012 * float(suave((y - .925) / .03))
    a('vinil', grade(np.stack([[[xi(y, z), y, z] for y in ys] for z in zs]), vira=False)); a('vinil', grade(np.stack([[[lerp(xi(.953, z), float(W(z)) - .098, u), .953 + .003 * sin(pi * u), z] for u in (0, .5, 1)] for z in zs]), vira=False))
    for y, zz in ((.525, 1), (.865, 1)): a('cromo', varrer(np.array([[xi(y, z) - .002, y, z] for z in np.linspace(PF - .03, PT + .03, 12)]), ret(.007, .005, .0015, 1), (-1, 0, 0)))
    ab = np.array([[xi(.69, z) - .030 * sin(pi * min(1, max(0, u))) ** .35, .690 + .010 * sin(pi * u), z] for u, z in zip(np.linspace(0, 1, 14), np.linspace(.40, -.02, 14))]); a('vinilPreto', varrer(ab, ret(.040, .048, .016, 4), (-1, 0, 0), esc=np.array([.35, .7, .9] + [1] * 8 + [.9, .7, .35])))
    a('plastico', move(torno([(.030, 0), (.030, .006), (.026, .009), (0, .009)], 20, 'x'), (xi(.62, .47) - .009, .62, .47), None, (1, 1, 1))); mv = np.array([[-.012, 0, 0], [-.022, .010, -.010], [-.026, .050, -.045], [-.030, .062, -.058]]) + V3(xi(.62, .47), .62, .47); a('cromo', varrer(reamostra(catmull(mv, 5), 12), ret(.014, .007, .003, 2), (-1, 0, 0))); a('plastico', move(tubo([[0, 0, 0], [-.030, 0, 0]], [.010, .0085], 10), mv[-1]))
    a('cromo', move(caixa(.008, .034, .105, .004, 2), (xi(.80, .30) - .004, .800, .30))); a('plastico', move(caixa(.006, .022, .080, .003, 2), (xi(.80, .30) - .0082, .800, .30))); mn = np.array([[-.010, .800, .335], [-.022, .800, .325], [-.028, .800, .290], [-.026, .800, .262]]) + V3(xi(.8, .3), 0, 0); a('cromo', varrer(reamostra(catmull(mn, 4), 10), ret(.016, .006, .0025, 2), (-1, 0, 0)))
    bo = np.array([[xi(.42, z) - .022 - .010 * sin(pi * u), 0, z] for u, z in zip(np.linspace(0, 1, 10), np.linspace(.72, .18, 10))]); a('vinilPreto', painel(np.stack([[[p[0], y + .012 * sin(pi * i / 9), p[2]] for i, p in enumerate(bo)] for y in (.345, .40, .455)]), .024, vira=False))
    a('autofalante', move(torno([(.062, 0), (.062, .004), (.055, .007), (0, .009)], 26, 'x'), (xi(.44, .02) - .0095, .44, .02)))
    DENTRO = False # por fora: macaneta cromada com botao, fechadura, espelho do lado do motorista
    zx = -.215; X = float(W(zx)) + .001; mz = np.array([[X - .006, .802, zx + .070], [X + .018, .803, zx + .062], [X + .027, .8035, zx + .030], [X + .027, .8035, zx - .030], [X + .018, .803, zx - .056], [X - .006, .802, zx - .064]]) - V3(.020, 0, 0); a('cromo', varrer(reamostra(catmull(mz, 5), 22), ret(.021, .009, .004, 2), (1, .1, 0)))
    a('cromo', move(caixa(.006, .038, .034, .003, 2), (X - .0215, .802, zx + .074))); a('cromo', move(caixa(.006, .034, .030, .003, 2), (X - .0215, .802, zx - .066))); a('cromo', move(tubo([[-.004, 0, 0], [.010, 0, 0]], .0085, 14), (X - .0205, .802, zx - .067))); a('cromo', move(torno([(.0115, -.006), (.0115, .002), (.0095, .004), (0, .004)], 18, 'x'), (X - .004, .748, zx - .040), None, (-1, 1, 1)))
    a('preto', move(caixa(.002, .0085, .0022, .0004, 1), (X + .0004, .748, zx - .040)))
    if l > 0:
        a = lambda m, p, ang=None: add('retrovisor', m, p, ang); PIVO['retrovisor'] = PIVO['portaE']; a('cromo', tubo(np.array([[.755, .952, .700], [.780, .972, .700], [.815, .990, .704]]), [.010, .008, .008], 10)); a('cromo', move(almofada(.122, .082, .044, 3.0, 22, 12), (.862, 1.012, .712), ry(.12))); a('espelho', move(grade(np.array([[[-.052, -.032, 0], [.052, -.032, 0]], [[-.052, .032, 0], [.052, .032, 0]]]), vira=False), (.862 - .003, 1.012, .712 - .0225), ry(.12)))
portaTudo(1) # (a do carona e a mesma, espelhada, sem o retrovisor)
PIVO['pinoE'] = [float(Gx(-.235, .957)) - .030, .953, -.235]; add('pinoE', 'cromo', move(torno([(.0028, -.02), (.0028, .018), (.0058, .021), (.0066, .030), (.0052, .040), (0, .042)], 12), PIVO['pinoE'])); add('corpo', 'cromo', move(torno([(.0028, -.02), (.0028, .018), (.0058, .021), (.0066, .030), (.0052, .040), (0, .042)], 12), (-PIVO['pinoE'][0], .953, -.235)))

for _n in ('interior.py', 'miudos.py'): exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), _n), encoding='utf-8').read())
