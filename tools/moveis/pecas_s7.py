# pecas_s7.py — cartazes, quadros e placas do shopping. Origem = centro do cartaz, encostado na parede (z = 0), de frente para +z.
from pecas_s6 import *

def _cart(nome, reg, w, h, cor='#17181a', larg=.030, mat='papel3'): # cartaz em moldura de aluminio pintado
    m = Movel(nome, chao=-9, teto=None, alc=.12); m.add('verniz', moldura([(-.004, 0), (-.004, .016), (.006, .022), (larg - .006, .022), (larg, .014), (larg, 0)], w, h), cor=SUJ(cor, .3), ang=35); m.add(mat, n3(retg(w + .006, h + .006, 0, 0, .006), reg), atlas=True); return m
def cartModa0(): return _cart('cartModa0', 'moda0', .80, 1.20)
def cartModa1(): return _cart('cartModa1', 'moda1', .80, 1.20)
def cartTec(): return _cart('cartTec', 'tec', .80, 1.20)
def cartEsp0(): return _cart('cartEsp0', 'esporte0', .80, 1.20)
def cartEsp1(): return _cart('cartEsp1', 'esporte1', .80, 1.20)
def cartSapato(): return _cart('cartSapato', 'sapatoP', .86, .86, '#3a2414')
def cartLivro(): return _cart('cartLivro', 'livroP', .86, .86, '#2a1a10')
def cartPerf(): return _cart('cartPerf', 'perfP', .80, .80)
def cartDoce(): return _cart('cartDoce', 'doceP', .80, .80, '#4a1424')
def cartMenu(): # quadro-negro do cafe: moldura de madeira e a calha do giz
    m = _cart('cartMenu', 'menu', 1.90, .95, '#3a2212', .050, 'papel3'); m.add('madeira', cx(1.80, .020, .060, 0, -.500, .036, .004, corte=0), cor=MAD('#8a6440')); m.add('tinta', junta(*[mv(torno([(0, -.025), (.005, -.024), (.005, .024), (0, .025)], 6, 'x'), (x, -.484, .045), ry(a)) for x, a in ((-.5, .2), (-.42, -.5), (.31, .1))]), cor='#a8a49a'); return m
def cartMural(): return _cart('cartMural', 'mural', 2.60, 1.30, '#241438', .045)
def cartAvisos(): # mural de cortica com papeis levantados
    m = _cart('cartAvisos', 'avisos', .95, .95, '#5a3a1e', .045, 'papel3'); return m
def cartAluga(): # placa pendurada por correntinhas
    m = Movel('cartAluga', chao=-9, teto=None, alc=.12); m.add('verniz', cx(1.02, .77, .016, 0, 0, .008, .004), cor=SUJ('#a8a08c', .4)); m.add('papel3', n3(retg(1.00, .75, 0, 0, .0166), 'aluga'), atlas=True); m.add('fundido', junta(*[tubo([V3(s * .44, .37, .008), V3(s * .44, .95, .008)], .004, 4) for s in (-1, 1)]), cor='#4a4a4a'); return m
def cartPerigo(): m = Movel('cartPerigo', chao=-9, teto=None, alc=.1); m.add('verniz', cx(.30, .30, .006, 0, 0, .003, .001, corte=0), cor='#7a5c10'); m.add('papel3', n3(retg(.296, .296, 0, 0, .0064), 'perigo'), atlas=True); m.add('cromado', junta(*[mv(torno([(.008, 0), (.007, .003), (0, .004)], 8, 'z'), (x, y, .006)) for x in (-.135, .135) for y in (-.135, .135)])); return m
def cartDesap(): # folha de "desaparecidos" colada com fita, com as pontas soltas
    m = Movel('cartDesap', chao=-9, teto=None, alc=.08); w, h = .40, .60; f = lambda u, v: V3((u - .5) * w, (v - .5) * h, .004 + .030 * max(0, (.22 - v) / .22) ** 2 * (1 - .7 * u) + .012 * max(0, (v - .9) / .1) ** 2 * u + .003 * sin(7 * u + 5 * v)); m.add('papel3', n3(certo(superf(f, 9, 13)), 'desap'), atlas=True, ang=80)
    m.add('tinta', junta(*[mv(tab(.075, .030, .0008), (x, y, z), rz(a)) for x, y, a, z in ((-.18, .285, .6, .012), (.175, .29, -.7, .022), (.18, -.26, .8, .012))]), cor='#a09468'); return m
def placaCaixa(): # placa CAIXA pendurada do teto, dos dois lados
    m = Movel('placaCaixa', chao=-9, teto=None, alc=.12); m.add('verniz', cx(1.24, .34, .050, 0, 0, 0, .008), cor='#0c1a2c'); q = n3(retg(1.18, .28, 0, 0, .0256), 'caixa'); m.add('laca3', junta(q, mv(n3(retg(1.18, .28, 0, 0, .0256), 'caixa'), R=ry(pi))), atlas=True); m.add('fundido', junta(*[tubo([V3(s * .5, .17, 0), V3(s * .5, .95, 0)], .005, 5) for s in (-1, 1)]), cor='#3a3a3a'); return m
def discoPromo(): # adesivo redondo "50% OFF" para o vidro da vitrine
    m = Movel('discoPromo', chao=-9, teto=None, alc=.05); a = np.linspace(0, 2 * pi, 33)[:-1]; V = np.concatenate([[[0, 0, .004]], np.stack([.24 * np.cos(a), .24 * np.sin(a), 0 * a + .004], 1)]); F = np.array([[0, i + 1, (i + 1) % 32 + 1] for i in range(32)]); U = np.stack([.5 + V[:, 0] / .50, .5 + V[:, 1] / .50], 1)[F]; m.add('papel3', n3((V, F, U), 'promo'), atlas=True); return m

# ---------- revestimento das colunas do atrio (raio 0,36; um lance de 5 m): placas de pedra, aneis de metal, base e capitel ----------
def colunaP():
    m = Movel('colunaP', teto=None, alc=.5); n = 30
    pedra = lambda y0, y1: torno([(.392, y0), (.400, y0 + .006), (.400, y1 - .006), (.392, y1)], n)
    m.add('marmore', junta(*[pedra(a, b) for a, b in ((.30, 1.22), (1.228, 2.148), (2.156, 3.076), (3.084, 4.02))]), cor=lambda V: srgb('#8c8478') * (.86 + .25 * fbm(V, 1.6, 2., 3))[:, None] * (1 - .45 * degrau(.9, .30, V[:, 1]) * (.4 + fbm(V, 7., 5., 2)))[:, None], ang=60); m.add('fundido', torno([(.385, .28), (.385, 4.05)], n), cor='#1a1816', ang=80)
    m.add('marmore', torno([(.480, 0), (.480, .14), (.470, .155), (.440, .165), (.430, .24), (.415, .285), (.400, .300)], n), cor=lambda V: srgb('#3a3632') * (.8 + .4 * fbm(V, 6., 1., 3))[:, None], ang=40); m.add('fundido', junta(torno([(.390, .296), (.414, .302), (.414, .338), (.390, .344)], n), torno([(.390, 3.976), (.418, 3.985), (.418, 4.055), (.390, 4.064)], n)), cor='#6a5c40', ang=40)
    m.add('tinta', torno([(.400, 4.06), (.400, 4.20), (.425, 4.24), (.470, 4.30), (.520, 4.42), (.530, 4.44), (.530, 4.56)], n), cor=lambda V: srgb('#8a8478') * (.8 + .3 * fbm(V, 4., 1., 3))[:, None], ang=40); return m
