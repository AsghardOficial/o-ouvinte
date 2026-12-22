# pecas_a.py — relogio de pendulo, quadros, cabideiro com casaco e chapeu, planta seca
from base import *
import folha as FL

# ---------- madeiras comuns ----------
def almofada(w, h, z=0, x=0, y=0, ch=.024, alt=.008, dentro=.012, veio=None, arco=0): # painel almofadado (filete em volta e o campo levantado), virado para +z
    veio = (1 if h >= w else 0) if veio is None else veio
    fil = moldura([(.004, 0), (.004, .004), (.0015, .0075), (-.003, .0085), (-.0065, .0065), (-.008, .002), (-dentro, .001)], w, h)
    a, b = w - 2 * dentro, h - 2 * dentro; cam = moldura([(0, .001), (-ch * .25, .0022), (-ch, alt * .86), (-ch - .0015, alt)], a, b); c, d = a - 2 * ch - .003, b - 2 * ch - .003; nx, ny = max(1, round(c / .2)), max(1, round(d / .2))
    G = np.array([[[-c / 2 + c * i / nx, -d / 2 + d * j / ny, alt] for j in range(ny + 1)] for i in range(nx + 1)]); mei = grade(G, np.arange(nx + 1), np.arange(ny + 1)); q = [mv(p[:2], (x, y, z)) for p in (fil, cam, mei)]; return junta(*[(V, F, uvcaixa(V, F, veio)) for V, F in q])
def coluna(r, h, n=12, sul=.13, seg=1): # coluna com caneluras
    a = np.linspace(0, 2 * pi, n * 4, endpoint=False); k = r * (1 - sul * np.clip(np.cos(a * n), 0, 1)); S = np.stack([np.cos(a) * k, np.sin(a) * k], 1); return varrer(np.stack([np.zeros(seg + 1), np.linspace(0, h, seg + 1), np.zeros(seg + 1)], 1), S, (0, 0, 1))
def girapar(p, n, R0=0.): return junta(*[mv(p, R=ry(R0 + 2 * pi * k / n)) for k in range(n)])

def relogio():
    m = Movel('relogio', alc=.35); W = 'madeira'
    # pe, rodape e a caixa de baixo com uma almofada
    for s in (-1, 1): m.add(W, mv(extruda([(-.055, 0), (.055, 0), (.055, .06), (-.055, .06), (-.055, .045), (-.028, .040), (-.018, .022), (-.030, .008)], .03, .003), (s * .19, 0, .15), R=np.diag([s * 1., 1, s * 1.]) if s < 0 else None)); m.add(W, cx(.03, .06, .28, s * .23, .03, 0))
    m.add(W, cx(.02, .06, .28, 0, .03, -.02)); m.add(W, cornija([(.030, .055), (.030, .082), (.024, .090), (.014, .094), (.010, .102), (.0, .108)], .46, .32)); m.add(W, cx(.52, .03, .345, 0, .070, 0, .004))
    m.add(W, cx(.46, .40, .32, 0, .30, 0, .004, veio=1)); m.add(W, almofada(.34, .28, .160, 0, .30, .030, .010, veio=1)); m.add(W, cornija([(.0, .485), (.010, .490), (.012, .500), (.006, .510), (-.008, .522), (-.030, .535), (-.052, .556), (-.062, .586), (-.063, .600)], .46, .32)); m.add(W, cx(.44, .02, .31, 0, .50, 0))
    # corpo do meio: laterais, fundo e a porta de vidro com arco
    m.add(W, cx(.022, .78, .235, -.150, .97, -.010, .003, veio=1)); m.add(W, cx(.022, .78, .235, .150, .97, -.010, .003, veio=1)); m.add(W, cx(.31, .78, .016, 0, .97, -.120, .002, veio=1)); m.add(W, cx(.31, .02, .23, 0, .592, -.010)); m.add(W, cx(.31, .02, .23, 0, 1.348, -.010))
    w, h, r = .080, .245, .080; arco = [(cos(a) * r, h + sin(a) * r * .75) for a in np.linspace(0, pi, 15)]; jan = [(-w, -h), (w, -h), *arco]; por = [(-.124, -.365), (.124, -.365), (.124, .365), (-.124, .365)]
    m.add(W, mv(extruda(por, .020, .003, [jan[::-1]]), (0, .97, .112))); f = np.array([*jan, jan[0]]); m.add('latao', mv(tubo(np.concatenate([np.array(jan) * [.985, .992], np.zeros((len(jan), 1))], 1), .0032, 6, True), (0, .97, .1215)))
    m.add('vidro', mv(extruda(jan, .001), (0, .97, .110)))
    for s in (-1, 1): # colunas dos cantos, com base e capitel de latao
        m.add(W, mv(coluna(.0155, .68, 8), (s * .148, .63, .108))); m.add('latao', mv(torno([(.019, 0), (.021, .004), (.021, .012), (.017, .016), (.0165, .024), (.0185, .028), (.0160, .034)], 14), (s * .148, .600, .108))); m.add('latao', mv(torno([(.0160, 0), (.0185, .006), (.0165, .010), (.0170, .018), (.0215, .024), (.0215, .034)], 14), (s * .148, 1.308, .108)))
    m.add('latao', cx(.011, .030, .004, .102, .96, .124, .003, 1, corte=0)); m.add('escuro', cx(.0025, .008, .001, .102, .958, .1262, .0004, 1, corte=0))
    # pesos e correntes la dentro
    for x, y in ((-.045, 1.04), (.045, .90)): m.add('latao', mv(torno([(0, -.085), (.020, -.085), (.0225, -.082), (.0225, .078), (.020, .083), (.006, .088), (.004, .100), (0, .102)], 16), (x, y, -.055))); m.add('latao', tubo([(x, y + .10, -.055), (x, 1.34, -.055)], .0016, 5, tampas=False))
    # capela: transicao, laterais, porta quadrada com arco, colunas soltas, cornija
    m.add(W, cornija([(-.063, 1.342), (-.062, 1.354), (-.054, 1.376), (-.034, 1.392), (-.010, 1.402), (.004, 1.410), (.010, 1.418), (.010, 1.430), (.0, 1.436)], .46, .32)); m.add(W, cx(.465, .02, .325, 0, 1.426, 0))
    for s in (-1, 1): m.add(W, cx(.020, .46, .27, s * .205, 1.655, -.018, .003, veio=1))
    m.add(W, cx(.42, .46, .014, 0, 1.655, -.150, .002, veio=1)); R0 = .128; cy = 1.580; arc2 = [(cos(a) * R0, .160 + sin(a) * R0 * .92) for a in np.linspace(0, pi, 19)]; jan2 = [(-.146, -.140), (.146, -.140), (.146, .150), (R0 + .004, .154), *arc2, (-R0 - .004, .154), (-.146, .150)]; por2 = [(-.196, -.150), (.196, -.150), (.196, .285), (-.196, .285)]
    m.add(W, mv(extruda(por2, .018, .003, [jan2[::-1]]), (0, cy, .118))); m.add('vidro', mv(extruda(jan2, .001), (0, cy, .114))); mos = mv(extruda([(x * 1.04, y * 1.03) for x, y in jan2], .002), (0, cy, .080)); m.add('atlas', noAtlas(frente(mos, -.152, cy - .145, .152, cy + .285), FL.REG['mostrador']), atlas=True, ang=20)
    for s in (-1, 1): m.add(W, mv(torno([(.017, 0), (.019, .006), (.019, .016), (.0135, .022), (.0125, .032), (.0150, .090), (.0155, .150), (.0125, .375), (.0120, .390), (.0150, .396), (.0150, .404), (.0125, .410), (.0190, .422), (.0190, .434)], 16), (s * .208, 1.436, .138))); m.add('latao', mv(torno([(.0165, 0), (.0172, .003), (.0165, .006)], 14), (s * .208, 1.826, .138)))
    m.add(W, cx(.46, .085, .30, 0, 1.910, -.010, .003)); m.add(W, cornija([(.004, 1.870), (.012, 1.876), (.012, 1.886), (.004, 1.892), (.004, 1.905), (.010, 1.912), (.024, 1.920), (.036, 1.934), (.040, 1.946), (.050, 1.950), (.050, 1.964), (.0, 1.968)], .46, .32)); m.add(W, cx(.55, .012, .365, 0, 1.964, 0, .002))
    # frontao de pescoco de cisne, com rosetas e pinaculos
    t = np.linspace(0, 1, 26); cima = np.stack([-.262 + .222 * t, 1.970 + .018 + .120 * suave(t ** 1.1) + .012 * np.sin(t * pi * 2)], 1); baixo = np.stack([-.262 + .206 * t, 1.970 + .100 * suave(np.clip((t - .10) / .9, 0, 1) ** 1.15) - .004 * 0], 1); cisne = np.concatenate([baixo, cima[::-1]]); alto = 2.092
    for s in (-1, 1):
        q = mv(extruda([tuple(x) for x in cisne], .022, .003), (0, 0, .150)); L = np.concatenate([cima, np.zeros((len(cima), 1))], 1) + [0, .003, .154]; f2 = varrer(L, ret(.030, .012, .004, 2), (0, 1, 0)); ros = mv(torno([(.030, 0), (.030, .006), (.024, .010), (.020, .008), (.013, .012), (.006, .016), (0, .017)], 18, 'z'), (-.046, alto + .006, .158)); fe = mv(torno([(0, -.022), (.030, -.022), (.030, 0)], 18, 'z'), (-.046, alto + .006, .158))
        for z in (q, f2, ros, fe): m.add(W, z if s < 0 else esp(z))
    pin = torno([(.016, 0), (.016, .012), (.008, .018), (.007, .024), (.017, .034), (.023, .050), (.021, .066), (.012, .078), (.006, .084), (.0075, .090), (.004, .104), (0, .118)], 16)
    m.add(W, cx(.050, .060, .050, 0, 1.998, .140)); m.add('latao', mv(pin, (0, 2.028, .140), s=1.15)); [m.add('latao', mv(pin, (s * .236, 1.968, .130), s=.82)) for s in (-1, 1)]
    # partes que se mexem: pendulo e ponteiros
    m.pontos['pendulo'] = (0, 1.31, -.020); m.add('latao', tubo([(0, 1.31, -.020), (0, .80, -.020)], .0034, 6), g='pendulo'); m.add('latao', mv(torno([(0, -.011), (.030, -.010), (.058, -.0045), (.064, 0), (.058, .0045), (.046, .0075), (.042, .0068), (.030, .0098), (.012, .0118), (0, .012)], 30, 'z'), (0, .770, -.020)), g='pendulo'); m.add('latao', cx(.012, .014, .008, 0, .698, -.020, .002, corte=0), g='pendulo')
    zc = .0855; m.pontos['hora'] = m.pontos['minuto'] = (0, cy, zc)
    def pont(L, w): # ponteiro vazado de ferro
        pts = [(-.0022, -.014), (.0022, -.014), (.0022, L * .42), (w, L * .52), (w * 1.05, L * .60), (.0024, L * .72), (.0014, L * .86), (0, L), (-.0014, L * .86), (-.0024, L * .72), (-w * 1.05, L * .60), (-w, L * .52), (-.0022, L * .42)]; fu = [(0, L * .47), (w * .58, L * .545), (w * .6, L * .59), (0, L * .67), (-w * .6, L * .59), (-w * .58, L * .545)]; return extruda(pts, .0012, 0, [fu[::-1]])
    m.add('escuro', mv(pont(.078, .0085), (0, cy, zc)), g='hora'); m.add('escuro', mv(pont(.112, .0060), (0, cy, zc + .0018)), g='minuto'); m.add('latao', mv(torno([(0, -.001), (.0050, -.001), (.0045, .002), (0, .003)], 12, 'z'), (0, cy, zc + .0025)), g='minuto')
    return m


# ---------- quadros: moldura dourada entalhada, madeira com filete dourado e oval ----------
def concha(R0, alt, n=22, m=6): # ornamento em leque dos cantos
    def f(u, v): t = u * 2 * pi; r = R0 * v * (.80 + .20 * abs(cos(t * 3.5))); return [r * cos(t), r * sin(t), alt * (1 - v ** 2.2) * (.70 + .30 * abs(cos(t * 3.5))) + .001]
    return superf(f, n * 2 + 1, m, vira_=False)
def quadroA(): # entalhada
    m = Movel('quadroA', solo=False, parede=0., alc=.10); w, h = .46, .60; per = [(-.004, .010), (-.001, .0145), (.004, .0155), (.008, .012), (.013, .0105), (.019, .015), (.026, .024), (.034, .029), (.042, .027), (.049, .018), (.053, .009), (.053, .001)]
    def talha(q):
        V = q[0].copy(); ax = np.abs(V[:, 0]) - w / 2; ay = np.abs(V[:, 1]) - h / 2; fora = np.maximum(ax, ay); s = np.where(ax > ay, V[:, 1], V[:, 0]); mei = np.where(ax > ay, h / 2, w / 2); jan = np.clip(1 - ((fora - .032) / .017) ** 2, 0, 1); bor = np.clip(1 - np.maximum(np.abs(s) - mei + .012, 0) / .03, 0, 1)
        V[:, 2] += .0062 * (np.abs(np.sin(pi * (s + .35 * (fora - .032)) / .040)) ** .8 - .45) * jan * bor; con = np.clip(1 - ((fora - .003) / .005) ** 2, 0, 1); V[:, 2] += .0022 * np.abs(np.sin(pi * s / .0200)) * con; return (V,) + tuple(q[1:])
    q = moldura(per, w, h, 1); ps = []
    for hh, ww in ((0, 0),): pass
    # lados com pontos no passo do entalhe
    ps = []; c = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; dg = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; per = np.array(per)
    for k in range(4):
        a, b, da, db = np.array(c[k]), np.array(c[(k + 1) % 4]), np.array(dg[k]), np.array(dg[(k + 1) % 4]); L = np.linalg.norm(b - a); n = int(round(L / .0133)); t = np.linspace(0, 1, n + 1); G = np.zeros((n + 1, len(per), 3)); pa = a[None] + per[:, :1] * da; pb = b[None] + per[:, :1] * db; G[..., :2] = pa[None] * (1 - t[:, None, None]) + pb[None] * t[:, None, None]; G[..., 2] = per[None, :, 1]; g = certo(grade(G, t * L, comp(per))); ps.append(talha(g))
    m.add('dourado', junta(*ps), ang=55)
    for sx in (-1, 1):
        for sy in (-1, 1): m.add('dourado', mv(concha(.040, .015), (sx * (w / 2 + .030), sy * (h / 2 + .030), .021)), ang=60); m.add('dourado', mv(concha(.024, .010, 14, 4), (sx * (w / 2 - .035), sy * (h / 2 + .034), .024)), ang=60); m.add('dourado', mv(concha(.024, .010, 14, 4), (sx * (w / 2 + .034), sy * (h / 2 - .035), .024)), ang=60)
    m.add('dourado', mv(concha(.046, .017), (0, h / 2 + .034, .022)), ang=60); m.add('dourado', mv(concha(.034, .013), (0, -h / 2 - .032, .022)), ang=60); return m
def quadroB(): # madeira escura com filete dourado
    m = Movel('quadroB', solo=False, parede=0., alc=.10); w, h = .46, .60; m.add('dourado', moldura([(-.006, .0085), (-.003, .0120), (.002, .0120), (.004, .0090)], w, h, 4)); m.add('madeira', moldura([(.004, .0080), (.010, .0130), (.018, .0150), (.028, .0225), (.036, .0265), (.043, .0255), (.047, .0205), (.048, .0140), (.048, .001)], w, h, 4)); return m
def quadroC(): # preta lisa com friso, de fotografia
    m = Movel('quadroC', solo=False, parede=0., alc=.10); w, h = .46, .60; m.add('dourado', moldura([(-.005, .0080), (.0, .0105), (.004, .0095)], w, h, 4)); m.add('preto', moldura([(.004, .0090), (.006, .0170), (.012, .0200), (.030, .0200), (.036, .0170), (.038, .0110), (.038, .001)], w, h, 4)); return m

# ---------- planta seca em vaso de barro ----------
def vaso(m, s=1.):
    m.add('barro', torno([(0, .0), (.120, .0), (.132, .004), (.150, .10), (.172, .22), (.190, .325), (.194, .330), (.206, .330), (.212, .336), (.214, .390), (.209, .397), (.198, .397), (.192, .390), (.186, .350)], 34), ang=30)
    m.add('barro', torno([(.150, .001), (.196, .001), (.212, .030), (.216, .034), (.210, .036), (.196, .010), (.150, .008)], 30), ang=30)
    def terra(u, v): r = .189 * u; a = v * 2 * pi; return [r * cos(a), .352 + .012 * float(ruido([[r * cos(a) * 9, 1, r * sin(a) * 9]])[0]) + .010 * (1 - u), -r * sin(a)]
    m.add('tinta', superf(terra, 6, 23), cor='#2a1d14')
def lamina(C, w, ref, dob=.25, n=3): # folha: tira ao longo da curva C, larga no meio, dobrada na nervura
    C = np.asarray(C, float); k = len(C); T = norm(np.gradient(C, axis=0)); S = norm(np.cross(T, np.broadcast_to(np.asarray(ref, float), C.shape))); N = np.cross(S, T); t = np.linspace(0, 1, k); L = w * (np.sin(pi * np.clip(t * .92 + .06, 0, 1)) ** .75) * (1 - .25 * t); x = np.linspace(-1, 1, n)
    G = C[:, None] + S[:, None] * (x[None, :, None] * L[:, None, None]) + N[:, None] * (np.abs(x)[None, :, None] * L[:, None, None] * dob); return grade(G, comp(C), x * w)
def tons(a, b, esc=14): # cor de folha seca que varia
    A, B = srgb(a), srgb(b)
    def f(V): k = np.clip(.5 + .9 * ruido(V, esc), 0, 1)[:, None]; return A * (1 - k) + B * k
    return f
def plantaA(): # palmeirinha seca: hastes que sobem, dobram e caem em volta do vaso
    m = Movel('plantaA', alc=.35); vaso(m); r = R; n = 10
    for i in range(n):
        a = i * 2.399 + r.random() * .4; q = i / n; al = .20 + .11 * r.random() + .11 * (1 - q); h = .72 - .34 * q + .12 * r.random(); cai = 1.75 + .55 * q; d = V3(cos(a), 0, sin(a)); t = np.linspace(0, 1, 10)
        C = V3(cos(a) * .035, .345, sin(a) * .035) + np.outer(al * t ** 1.55, d) + np.outer(h * (2.3 * t - cai * t * t), V3(0, 1, 0)); m.add('folha', tubo(C, np.linspace(.0055, .0014, 10), 5, tampas=False), cor='#6b5030'); Cf = reamostra(C, 16); T = norm(np.gradient(Cf, axis=0))
        for k in range(5, 16):
            for s in (-1, 1):
                if r.random() < .14: continue
                lado = norm(np.cross(T[k], V3(0, 1, 0)) + 1e-6) * s; l = (.150 - .008 * abs(k - 9)) * (.8 + .4 * r.random()); u = np.linspace(0, 1, 5); c = Cf[k] + np.outer(u * l * .42, lado) + np.outer(u * l * .30, T[k]) - np.outer(u ** 1.6 * l * (.62 + .4 * r.random()), V3(0, 1, 0)); m.add('folha', lamina(c, .0078, norm(np.cross(T[k], lado)) + .001, .35), cor=tons('#8a6a36', '#4e3a1c'))
    for i in range(7): a, q = r.random() * 6.28, .24 + .14 * r.random(); u = np.linspace(-.5, .5, 5); d = V3(cos(a * 3), 0, sin(a * 3)); c = V3(cos(a) * q, .006, sin(a) * q) + np.outer(u * .14, d) + np.outer(.012 * (4 * u * u), V3(0, 1, 0)); m.add('folha', lamina(c, .009, (0, 1, 0), .3), cor=tons('#8a6a36', '#4e3a1c'))
    return m
def plantaB(): # arbusto seco: galhos tortos e folhas enroladas
    m = Movel('plantaB', alc=.35); vaso(m); r = R; pontas = []
    def galho(p, d, L, e, niv):
        n = 6; pts = [p]; q = p.copy(); v = d / np.linalg.norm(d)
        for i in range(n): v = v + (r.random(3) - .5) * .42 + V3(0, .05, 0); v /= np.linalg.norm(v); q = q + v * L / n; pts.append(q.copy())
        m.add('folha', tubo(catmull(pts, 2), np.linspace(e, e * .5, 2 * n + 1), 6 if niv == 0 else 4, tampas=False), cor='#4a3826')
        if niv < 2:
            for k in range(2 + (niv == 0) * 2): i = r.integers(2, n + 1); w = v + (r.random(3) - .5) * 2.0; w[1] = abs(w[1]) * .8 + .15; galho(pts[i], w, L * (.55 + .2 * r.random()), e * .55, niv + 1)
        for i in range(2, n + 1): pontas.append((pts[i], v.copy(), niv))
    galho(V3(0, .34, 0), V3(.04, 1, .02), .46, .012, 0); galho(V3(.03, .34, .02), V3(-.35, 1, .2), .36, .009, 0)
    for p, v, niv in pontas:
        if niv == 0 or r.random() < .42: continue
        a = r.random() * 6.28; d = norm(V3(cos(a), -.5 - r.random(), sin(a))); l = .055 + .045 * r.random(); u = np.linspace(0, 1, 5); lado = norm(np.cross(d, V3(.3, .1, .9))); c = p + np.outer(u * l, d) + np.outer(np.sin(u * 2.6) * l * .28, lado); m.add('folha', lamina(c, .017, lado, .9 + r.random() * .5), cor=tons('#9a7038', '#54361c'))
    for i in range(10): a, q = r.random() * 6.28, .10 + .34 * r.random(); y = .366 if q < .18 else .006; d = V3(cos(a * 5), 0, sin(a * 5)); u = np.linspace(-.5, .5, 5); c = V3(cos(a) * q, y, sin(a) * q) + np.outer(u * .075, d) + np.outer(.016 * (4 * u * u), V3(0, 1, 0)); m.add('folha', lamina(c, .016, (0, 1, 0), .6), cor=tons('#9a7038', '#54361c'))
    return m
