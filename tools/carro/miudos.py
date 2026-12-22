# miudos.py — o radio do painel (frente que sai, placa, bateria) e a tralha do porta-luvas. Executado pelo carro.py depois do interior.
# Quadradinhos com desenho (rotulos) usam uma folha de 1024 x 1024 pintada no jogo: reg = (x0, y0, x1, y1) em pixels, y para baixo.
DENTRO = True
REG = dict(placa=(0, 0, 400, 130), emblema=(400, 0, 560, 64), letreiro=(560, 0, 1000, 64), manual=(0, 140, 300, 560), mapa=(310, 140, 560, 560), fita1=(570, 140, 830, 305), fita2=(570, 310, 830, 475), foto=(840, 140, 1020, 270), fosforo=(840, 280, 1000, 400), batV=(0, 570, 360, 690), batN=(370, 570, 730, 690), pcb=(0, 700, 400, 820), carta=(740, 570, 1020, 770), dial=(410, 700, 730, 780))
def rot(g, mat, reg, c, U, V, w, h, n=1): # quadrado w x h centrado em c, com o eixo U para a direita de quem le e V para cima
    U, V = norm(V3(*U)), norm(V3(*V)); c = V3(*c); P = np.array([[c + U * (i / n - .5) * w + V * (j / n - .5) * h for i in range(n + 1)] for j in range(n + 1)]); add(g, mat, grade(P)); PARTES[-1]['uv'] = (c, U / w, V / h, REG[reg])
# espaco da frente do radio: X = direita de quem dirige, Y = cima, Z = para fora do painel
RC = V3(*fas(-.010, vy(.744))); RR = np.stack([V3(-1, 0, 0), uF, nF], 1); PIVO['radioFrente'] = list(RC); rl = lambda x, y, z: RC + RR @ V3(x, y, z)
F = lambda m, p, t=(0, 0, 0), R=None, ang=None: add('radioFrente', m, move(move(p, t, R), RC, RR), ang)
F('plastico', painel(np.stack([[[x, y, .0050] for x in np.linspace(-.0955, .0955, 9)] for y in np.linspace(-.0285, .0285, 5)]), .012, .003, 2, vira=False)); F('chassi', grade(np.stack([[[x, y, -.006] for x in (-.092, .092)] for y in (-.026, .026)]), vira=True))
F('cromo', varrer(np.array([[p[0], p[1], .0058] for p in reamostra(ret(.186, .052, .004, 4), 44, True)]), ret(.0030, .0024, .0008, 1), (0, 0, 1), True))
F('cromo', varrer(np.array([[p[0], p[1] + .0085, .0056] for p in reamostra(ret(.110, .026, .003, 4), 36, True)]), ret(.0032, .0040, .001, 1), (0, 0, 1), True)); rot('radioFrente', 'dial', 'dial', rl(0, .0085, .0058), RR[:, 0], RR[:, 1], .106, .0225)
PIVO['agulha'] = list(rl(0, .0085, .0066)); add('agulha', 'agulha', move(move(caixa(.0011, .0200, .0008, .0002, 1), (0, 0, 0)), PIVO['agulha'], RR))
for i in range(5): F('cromo' if i else 'cromo', caixa(.0185, .0088, .010, .0016, 2), (-.042 + i * .021, -.0155, .0075)); F('preto', caixa(.0125, .0012, .0006, .0002, 1), (-.042 + i * .021, -.0155, .0127))
for s, g in ((-1, 'botaoVol'), (1, 'botaoSin')):
    F('cromo', torno([(.0195, 0), (.0195, .0016), (.0170, .0030), (.0160, .0022)], 32, 'z'), (s * .0745, .0040, .0050)); PIVO[g] = list(rl(s * .0745, .0040, .0050)); k = torno([(.0148, .001), (.0148, .0040), (.0128, .0055), (.0122, .0170), (.0112, .0188), (.0090, .0193), (0, .0193)], 30, 'z'); add(g, 'plastico', move(k, PIVO[g], RR))
    for a in np.linspace(0, 2 * pi, 20, endpoint=False): add(g, 'plastico', move(move(caixa(.0011, .0011, .0105, .0003, 1), (cos(a) * .0124, sin(a) * .0124, .0112), rz(a)), PIVO[g], RR))
    add(g, 'cromo', move(move(torno([(.0092, 0), (.0088, .0006), (0, .0008)], 24, 'z'), (0, 0, .0192)), PIVO[g], RR)); add(g, 'preto', move(move(caixa(.0014, .0070, .0006, .0002, 1), (0, .0050, .0201)), PIVO[g], RR))
# por dentro do radio: placa com componentes, bobinas, compartimento da bateria (a esquerda de quem ve)
D = lambda m, p, t=(0, 0, 0), R=None, ang=None: add('corpo', m, move(move(p, t, R), RC, RR), ang)
D('chassi', caixa(.186, .056, .004, .001, 1), (0, 0, -.070)); rot('corpo', 'rotulos', 'pcb', rl(.034, .000, -.0672), RR[:, 0], RR[:, 1], .112, .048)
for x, y, r, h, m in ((.000, .012, .0060, .018, 'capAzul'), (.018, .014, .0045, .014, 'capPreto'), (.034, .011, .0070, .020, 'capAzul'), (.052, -.013, .0050, .016, 'capPreto'), (.070, .014, .0040, .012, 'capAzul'), (.006, -.014, .0045, .013, 'capPreto')): D(m, torno([(r, 0), (r, h * .94), (r * .85, h), (0, h)], 16, 'z'), (x, y, -.066)); D('cromo', torno([(r * .8, 0), (0, .0003)], 12, 'z'), (x, y, -.066 + h))
for x, y in ((.052, .010), (.076, -.012), (.024, -.012)): D('cromo', caixa(.0110, .0110, .0140, .0010, 1), (x, y, -.059)); D('bobina', torno([(.0032, 0), (.0032, .0012), (0, .0012)], 10, 'z'), (x, y, -.052))
for x, y in ((.012, .000), (.040, -.004), (.064, .002), (.084, .010), (.044, .018), (.030, .000)): D('resistor', move(torno([(.0018, -.0042), (.0022, -.0030), (.0018, -.0015), (.0018, .0015), (.0022, .0030), (.0018, .0042)], 10, 'x'), (0, 0, 0)), (x, y, -.0640)); D('cromo', tubo([[x - .0075, y, -.0665], [x - .0070, y, -.0640], [x + .0070, y, -.0640], [x + .0075, y, -.0665]], .0004, 5))
for x in (.082, .020): D('preto', torno([(.0034, 0), (.0034, .006), (.0030, .0066), (0, .0066)], 12, 'z'), (x, -.004, -.066))
D('chassi', caixa(.060, .0020, .034, .0006, 1), (-.055, -.0165, -.046)); D('chassi', caixa(.060, .0300, .0016, .0005, 1), (-.055, -.0010, -.0640)); D('cromo', caixa(.0016, .022, .026, .0004, 1), (-.0245, -.0040, -.047)); D('cromo', tubo(catmull([[-.0245, .006, -.036], [-.027, .009, -.034], [-.032, .0105, -.040]], 4), .0011, 6))
FIO = lambda cor, P: D(cor, tubo(catmull(P, 6), .0011, 6))
FIO('fioVerm', [[.006, .004, -.064], [-.004, .018, -.050], [-.012, .016, -.034], [-.020, .010, -.030]]); FIO('fioAmar', [[.060, -.020, -.064], [.050, -.022, -.044], [.030, -.021, -.040], [.012, -.018, -.062]]); FIO('fioVerm', [[.088, .000, -.064], [.092, .008, -.046], [.086, .018, -.040], [.074, .021, -.062]])
# conector da bateria (fica pendurado nos fios quando a bateria sai)
PIVO['conector'] = list(rl(-.0215, -.0030, -.0475)); add('conector', 'preto', move(move(caixa(.0050, .0240, .0150, .0012, 2), (0, 0, 0)), PIVO['conector'], RR))
for s, r in ((1, .0032), (-1, .0040)): add('conector', 'cromo', move(move(torno([(r, 0), (r, .0024), (r * .7, .0030), (0, .0020)], 14, 'x'), (-.0025, s * .0063, 0), None, (-1, 1, 1)), PIVO['conector'], RR))
# bateria de 9 volts: ao longo de X, com os dois bornes na ponta +X. a velha esta no radio; a nova, no porta-luvas
def bateria(g, c, R, reg, velha):
    PIVO[g] = list(c); A = lambda m, p, t=(0, 0, 0): add(g, m, move(move(p, t), c, R)); A('batV' if velha else 'batN', caixa(.0455, .0262, .0172, .0022, 3)); A('cromo', caixa(.0008, .0250, .0160, .0003, 1), (.0230, 0, 0)); A('cromo', caixa(.0008, .0250, .0160, .0003, 1), (-.0230, 0, 0))
    for s in (1, -1): A('cromo', torno([(.0030 if s > 0 else .0042, 0), (.0030 if s > 0 else .0042, .0026), (.0022 if s > 0 else .0034, .0032), (0, .0026)], 14, 'x'), (.0234, s * .0063, 0))
    for zz in (1, -1): rot(g, 'rotulos', reg, V3(*c) + R @ V3(0, 0, zz * .00875), R @ V3(zz, 0, 0), R @ V3(0, 1, 0), .0425, .0232)
    if velha: # acido vazado: crosta branca e esverdeada nos bornes
        for x, y, z, r in ((.0225, .0070, .0030, .0052), (.0230, -.0050, -.0020, .0060), (.0215, .0000, .0060, .0042), (.0180, .0115, .0045, .0038)): A('zinabre', almofada(r * 1.3, r * 1.6, r * 1.3, 2.0, 12, 8), (x, y, z))
bateria('batVelha', rl(-.0500, -.0030, -.0475), RR, 'batV', True)
# ---------------------------------------------------------------- tralha do porta-luvas (x de -0.605 a -0.205; piso inclinado para o fundo)
a, b, y0, y1 = FURO['luvas']; zP = lambda y: .640 + .032 * vy(y); piso = lambda z: y0 - .030 * (z - zP(y0)) / .215 + .0015
def deitado(giro, x, z, h, inc=0): # objeto deitado no piso: X ao longo da largura girado, Y = altura
    R = ry(giro) @ rx(inc) ; return V3(x, piso(z) + h, z), rx(atan2(.030, .215)) @ R
def solto(g, w, d, h, giro, x, z, alt, mat, reg=None, r=.0015, inc=0): # caixinha w x d x h com desenho em cima
    c, R = deitado(giro, x, z, alt + h / 2, inc); PIVO[g] = list(c); add(g, mat, move(caixa(w, h, d, r, 1), c, R))
    if reg: rot(g, 'rotulos', reg, c + R @ V3(0, h / 2 + .0004, 0), R @ V3(-1, 0, 0), R @ V3(0, 0, 1), w - .002, d - .002)
    return c, R
solto('manual', .150, .198, .0080, .10, -.480, .760, .000, 'papel', 'manual'); solto('mapa', .112, .188, .0110, -.22, -.330, .765, .000, 'papel', 'mapa')
c, R = solto('foto', .090, .064, .0008, .45, -.375, .715, .0125, 'papel', 'foto'); solto('carta', .120, .086, .0012, -.30, -.505, .720, .0090, 'papel', 'carta')
for k, (g, gi, x, z, al, reg) in enumerate((('fita1', .55, -.545, .735, .0110, 'fita1'), ('fita2', -.20, -.520, .800, .0100, 'fita2'))):
    c, R = solto(g, .1005, .0640, .0110, gi, x, z, al, 'fitaK7', reg, .0012); 
    for s in (-1, 1): add(g, 'preto', move(move(torno([(.0052, 0), (.0052, .0004), (0, .0004)], 14), (s * .0212, .0062, .004)), c, R))
c, R = solto('fosforo', .050, .035, .0130, .80, -.262, .706, .0115, 'papel', 'fosforo', .0010)
c, R = deitado(1.25, -.420, .800, .0190); PIVO['chaveFenda'] = list(c); add('chaveFenda', 'caboVerm', move(torno([(.0070, 0), (.0105, .004), (.0112, .020), (.0095, .045), (.0112, .060), (.0088, .072), (.0060, .076)], 14, 'x'), c, R)); add('chaveFenda', 'cromo', move(tubo([[0, 0, 0], [-.095, 0, 0]], .0030, 10), c, R)); add('chaveFenda', 'cromo', move(caixa(.012, .0010, .0072, .0003, 1), c + R @ V3(-.100, 0, 0), R))
np.random.seed(7)
def amassado(g, w, d, x, z, alt, giro): # papel amassado (recibos)
    n = 9; U, Z = np.meshgrid(np.linspace(-.5, .5, n), np.linspace(-.5, .5, n), indexing='ij'); H = np.random.rand(n, n) * .016 * (1 - np.maximum(abs(U), abs(Z)) * .7); c, R = deitado(giro, x, z, alt); PIVO[g] = list(c); p = grade(np.stack([U * w + H * .5, H, Z * d - H * .4], -1), vira=True); add(g, 'papel', move(p, c, R), 24); add(g, 'papel', move((p[0], p[1][:, ::-1]), c, R), 24)
amassado('recibo1', .085, .110, -.300, .800, .016, .3); amassado('recibo2', .070, .095, -.450, .830, .012, 1.1); amassado('recibo3', .060, .080, -.565, .825, .004, -.4)
c, R = deitado(.35, -.405, .838, .0088 + .002, 0); bateria('batNova', c, R @ rx(-pi / 2), 'batN', False)
for i, (x, z, r) in enumerate(((-.240, .760, .0105), (-.262, .782, .0095), (-.236, .735, .0120))): c, R = deitado(0, x, z, .0006); add('corpo', 'moeda', move(torno([(r, -.0007), (r, .0007), (r * .9, .0010), (0, .0008)], 18), c, R))
