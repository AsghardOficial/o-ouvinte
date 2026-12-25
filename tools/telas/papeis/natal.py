# natal.py — a foto do Natal de 1986 (roda dentro do Blender; depois revela.py envelhece a foto)
# MH_DADOS=<pasta data do MakeHuman> SAIDA=<pasta> blender -b -P tools/telas/papeis/natal.py -- saida=natal larg=1200 am=48
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pecas.py'), encoding='utf-8').read(), 'pecas', 'exec'))
# ---------- a sala ----------
par = N(mat('parede')); mp, _, _ = caixa_tex(par, 'papel_bege', .62, .35, (.55, .9), (1.0, .93, .80), 1.0); mp.inputs['Location'].default_value = (0, 0, .442)
lam = N(mat('lambri')); caixa_tex(lam, 'nogueira', 1.9, .5, (.25, .55), (.95, .85, .75), 1.0, rot=(0, math.pi / 2, 0)); lam.p(Coat_Weight=.25, Coat_Roughness=.22)
chao = N(mat('chao')); caixa_tex(chao, 'taco', .6, .4, (.2, .55), (.9, .8, .7), .9)
caixa('pf', -4, 4, 0, .1, 0, 2.9, par.m, 0); caixa('ch', -4, 4, -6, .1, -.1, 0, chao.m, 0)
P['XD'] = 4
s2 = open(RAIZ + '/tools/telas/porta/cena.py', encoding='utf-8').read(); i0 = s2.index('def lambri('); s2 = s2[i0:s2.index('lambri(XE,X0-.115)')]; G = dict(globals()); G['XD'] = 4; exec(s2, G); G['lambri'](-4, 4)
# cortina pesada a direita
cor = N(mat('cort')); caixa_tex(cor, 'veludo', 1.4, .6, (.85, 1), (.50, .13, .10), .8); cor.p(Sheen_Weight=.3)
def cortina(x0, x1, y, z0, z1):
    n = 240; vs = []; fs = []
    for i in range(n + 1):
        u = i / n; x = x0 + (x1 - x0) * u; d = .045 * math.sin(u * 46) + .02 * math.sin(u * 17 + 1)
        for k in range(12): f = k / 11; vs.append((x + .01 * math.sin(f * 5 + u * 9), y + d * (.55 + .45 * f), z1 + (z0 - z1) * f))
    for i in range(n):
        for k in range(11): q = i * 12 + k; fs.append((q, q + 1, q + 13, q + 12))
    me = D.meshes.new('co'); me.from_pydata(vs, [], fs); me.update(); return obj('co', me, cor.m)
cortina(1.16, 2.3, -.12, .02, 2.55); lat = N(mat('varao')).p(Metallic=1., Base_Color=(.35, .24, .12), Roughness=.35); caixa('var', .98, 2.4, -.15, -.12, 2.54, 2.57, lat.m, .012)
# quadro pequeno na parede
def moldura(cx, cz, w, h, arq):
    i = N(mat('q' + arq)); t = i.n('ShaderNodeTexImage'); t.image = img(arq); i.l(t.outputs['Color'], i.b.inputs['Base Color']); i.p(Roughness=.5); a = varre('q', [(0, 0), (0, -.018), (.006, -.027), (.016, -.030), (.026, -.024), (.034, -.012), (.034, -.004)], w + .06, h + .06, .004, .004, -h / 2 - .03, lam.m); f = plano('f', -w / 2, w / 2, -h / 2, h / 2, -.006, i.m)
    for q in (a, f): q.location = (cx, -.004, cz)
# ---------- o pinheiro ----------
RA = [ramo(i) for i in range(5)]; TX0, TY0 = -.98, -.62; ALT = 1.92; pontas = []
for k in range(58): # andares de galhos em espiral
    f = k / 57; z = .30 + (ALT - .36) * f; comp = (1 - f) ** .82 * .86 + .10
    for j in range(max(3, int(9 * (1 - f) + 3))):
        a = k * 2.399 + j * 2 * math.pi / max(3, int(9 * (1 - f) + 3)) + rnd.uniform(-.2, .2); e = comp * rnd.uniform(.80, 1.08) / .62; o = D.objects.new('r', RA[rnd.randrange(5)]); sc.collection.objects.link(o); inc = math.radians(rnd.uniform(-4, 16) + 26 * f); o.location = (TX0, TY0, z); o.rotation_euler = (rnd.uniform(-.3, .3), -inc, a); o.scale = (e, e * .92, e)
        if rnd.random() < .75: L = comp * rnd.uniform(.62, .99); pontas.append((TX0 + math.cos(a) * L * math.cos(inc), TY0 + math.sin(a) * L * math.cos(inc), z + L * math.sin(inc) - .05 * L, a, f))
caixa('tronco', TX0 - .03, TX0 + .03, TY0 - .03, TY0 + .03, 0, ALT, gal.m, 0)
bolas = [N(mat('b%d' % i)).p(Metallic=.75, Base_Color=c, Roughness=.16) for i, c in enumerate([(.55, .02, .02), (.62, .40, .10), (.05, .10, .38), (.60, .60, .62), (.04, .28, .08)])]
def esfera(p, r, m, seg=24): bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=p); o = C.object; o.data.materials.append(m); [setattr(f, 'use_smooth', True) for f in o.data.polygons]; return o
rnd.shuffle(pontas); cam_l = [p for p in pontas if p[1] < TY0 + .15]
for i, (x, y, z, a, f) in enumerate(cam_l[:46]): r = rnd.uniform(.022, .034) * (1 - .3 * f); esfera((x, y, z - r - .012), r, bolas[i % 5].m); caixa('g', x - .004, x + .004, y - .004, y + .004, z - .016, z - .006, lat.m, 0)
for i, (x, y, z, a, f) in enumerate(cam_l[46:128]): # luzinhas coloridas acesas
    c = [(1, .22, .08), (1, .72, .18), (.15, .45, 1), (.25, 1, .28), (1, .25, .55)][i % 5]; m = mat('l%d' % (i % 5)) if i < 5 else D.materials['l%d' % (i % 5)]
    if i < 5: q = N(m); q.p(Base_Color=c, Emission_Color=c, Emission_Strength=float(A.get('luzinha', 14)), Roughness=.3)
    esfera((x * .98 + TX0 * .02, y * .98 + TY0 * .02, z + .006), .0085, m, 12)
# festao prateado em volta
fes = N(mat('festao')).p(Metallic=.9, Base_Color=(.75, .62, .30), Roughness=.25); vs = []; fs = []
for k in range(5200):
    f = k / 5200; z = .52 + (ALT - .75) * f; ff = (z - .30) / (ALT - .36); comp = ((1 - ff) ** .82 * .86 + .10) * .90; a = f * 2 * math.pi * 6.4 - 1.2; q = np.array([TX0 + math.cos(a) * comp, TY0 + math.sin(a) * comp, z + .05 * comp - .055 * abs(math.sin(a * 2.5))]); u = np.array([rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1)]); u /= np.linalg.norm(u); l = np.cross(u, [.3, .5, .8]); l /= np.linalg.norm(l); b0 = len(vs); vs += [tuple(q - l * .0012), tuple(q + l * .0012), tuple(q + u * .020)]; fs.append((b0, b0 + 1, b0 + 2))
me = D.meshes.new('fe'); me.from_pydata(vs, [], fs); me.update(); obj('fe', me, fes.m, False)
# estrela
ouro = N(mat('estrela')).p(Metallic=.8, Base_Color=(.80, .52, .14), Roughness=.25, Emission_Color=(1, .75, .3), Emission_Strength=.5); vs = [(0, -.022, 0), (0, .022, 0)]
for i in range(10): r = .085 if i % 2 == 0 else .036; a = math.pi / 2 + i * math.pi / 5; vs.append((r * math.cos(a), 0, r * math.sin(a)))
fs = [(q, 2 + i, 2 + (i + 1) % 10) for q in (0, 1) for i in range(10)]; me = D.meshes.new('es'); me.from_pydata(vs, [], fs); me.update(); obj('es', me, ouro.m, False, (TX0, TY0, ALT + .06))
# ---------- presentes ----------
def papelp(nome, c1, c2, lis):
    m = N(mat(nome)); co = m.n('ShaderNodeTexCoord'); mp = m.n('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, .78); w = m.n('ShaderNodeTexWave'); w.inputs['Scale'].default_value = lis; w.inputs['Distortion'].default_value = 0; m.l(co.outputs['Object'], mp.inputs['Vector']); m.l(mp.outputs['Vector'], w.inputs['Vector']); cr = m.n('ShaderNodeValToRGB'); cr.color_ramp.interpolation = 'CONSTANT'; e = cr.color_ramp.elements; e[0].color = (*c1, 1); e[1].position = .62; e[1].color = (*c2, 1); m.l(w.outputs['Fac'], cr.inputs['Fac']); m.l(cr.outputs['Color'], m.b.inputs['Base Color']); m.p(Roughness=.28, Coat_Weight=.4); return m
PP = [papelp('p1', (.42, .015, .02), (.62, .50, .34), 9), papelp('p2', (.02, .12, .06), (.55, .06, .05), 12), papelp('p3', (.05, .09, .30), (.60, .60, .62), 14)]; fita = N(mat('fita')).p(Base_Color=(.62, .38, .08), Metallic=.35, Roughness=.28); fitv = N(mat('fitv')).p(Base_Color=(.50, .012, .02), Roughness=.25, Coat_Weight=.6)
def laco(G, w, d, h, m, esc=1):
    for a0 in (0, 1): caixa('ft', -w / 2 - .001, w / 2 + .001, -.011 * esc, .011 * esc, -.0008, h + .0015, m, 0).parent = G if a0 == 0 else G
    caixa('ft', -.011 * esc, .011 * esc, -d / 2 - .001, d / 2 + .001, -.0008, h + .0015, m, 0).parent = G
    for a in (20, 160, 95, 250, 320): # alcas do laco
        vs = []; fs = []; n = 18
        for i in range(n + 1): t = i / n * 2 * math.pi; x = .034 * esc * (1 - math.cos(t)) * .9; z = .020 * esc * math.sin(t) * (1 - .25 * math.cos(t)) + .012 * esc; vs += [(x, -.010 * esc, z), (x, .010 * esc, z)]
        for i in range(n): fs.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        me = D.meshes.new('la'); me.from_pydata(vs, [], fs); me.update(); o = obj('la', me, m); o.parent = G; o.location = (0, 0, h); o.rotation_euler = (0, 0, math.radians(a))
def presente(x, y, z, w, d, h, rz, m, f, esc=1): G = D.objects.new('pr', None); sc.collection.objects.link(G); G.location = (x, y, z); G.rotation_euler = (0, 0, math.radians(rz)); caixa('cx', -w / 2, w / 2, -d / 2, d / 2, 0, h, m.m, .002).parent = G; laco(G, w, d, h, f.m, esc); return G
presente(-1.25, -1.30, 0, .34, .26, .16, 12, PP[1], fita); presente(-.82, -1.34, 0, .24, .24, .22, -18, PP[0], fita); presente(-.55, -1.22, 0, .30, .20, .10, 30, PP[2], fitv)
# ---------- gente ----------
q = lambda p, **k: dict(p, **k); pessoa = R['pessoa']; ART, HEL, CLA = R['ART'], R['HEL'], R['CLA']; FW = .50
EU = 'expression/units/caucasian/'; riso = lambda k, a=0: [(EU + 'mouth-corner-puller', k), (EU + 'mouth-part-later', a), (EU + 'eye-left-slit', .10 * k), (EU + 'eye-right-slit', .10 * k), ('mouth/mouth-angles-up', .35 * k)]
TESTA = [('forehead/forehead-scale-vert-decr', 1.), ('forehead/forehead-trans-backward', .5)]
ART = q(ART, roupa='male_casualsuit02', lisa=(.20, .030, .026), extras=ART.get('extras', []) + riso(.55), braco=15, dobra={'r': [('x', -14)], 'l': [('x', -10)]}) # um braco ao lado, o outro atras da Helena
HEL = q(HEL, roupa='female_elegantsuit01', olho='brown', lisa=(.045, .085, .160), extras=riso(.90, .12) + TESTA, braco=9, dobra={'r': [('x', -68), ('y', 16)], 'l': [('x', -8)]})
CLA = q(CLA, lisa=(.62, .52, .36), extras=riso(.70, .08) + TESTA, braco=14, cabelo='long01', dobra={'l': [('x', -62), ('y', -30)], 'r': [('x', -62), ('y', 30)]}, levanta={'l': [('x', -10)], 'r': [('x', -10)]})
g1 = pessoa(q(ART, cabeca=-4, olharY=0), .02, FW + .02, 9); g2 = pessoa(q(HEL, cabeca=6, inclina=4, olharY=0), .50, FW + .10, -13); g3 = pessoa(q(CLA, cabeca=1, inclina=-3, olharY=0), .245, FW + .50, 0)
def veste(ini, m): # troca o pano liso por um com trama
    for o in D.objects:
        if o.name.startswith('roupa') and not o.get('ok'):
            o['ok'] = 1; o.data.materials.clear(); o.data.materials.append(m)
print('gente', {k: [round(float(x), 2) for x in np.atleast_1d(v)] for k, v in g3.items()})
rs = [o for o in D.objects if o.name.startswith('roupa')]; print([o.name for o in rs]); al = lambda o: float(np.array([(o.matrix_world @ v.co).z for v in o.data.vertices]).max())
for o, m in zip(rs, [trico('su1', (.19, .022, .022), (.62, .52, .36), .92, (.05, .045, .040)), trico('su2', (.035, .090, .060), (.55, .46, .30), 0, (0, 0, 0)), trico('su3', (.50, .055, .060), (.70, .62, .50), 0, (0, 0, 0))]): o.data.materials.clear(); o.data.materials.append(m)
# o presente que a Clara segura: a caixinha de musica
ma = (g3['maoE'] + g3['maoD']) / 2; px, py, pz = float(ma[0]), float(-ma[2]), float(ma[1]); larg = float(abs(g3['maoE'][0] - g3['maoD'][0])); print('maos', g3['maoE'], g3['maoD'], larg)
G0 = presente(px + float(A.get('gx', .0)), py - float(A.get('gy', .075)), pz - float(A.get('gz', .045)), float(A.get('gw', .150)), .115, .085, 6, PP[2], fitv, .8)
# ---------- luz: flash da maquina + abajur e luzinhas ----------
CAM = (-.02, -3.55, 1.34); ALVO = (-.13, 0, 1.17)
poe('flash', 'AREA', (CAM[0] + .10, CAM[1] + .02, CAM[2] + .13), (-.1, -.6, 1.1), (1, .97, .90), float(A.get('flash', 52)), size=.055)
poe('teto', 'AREA', (.2, -2.4, 2.75), (0, -.8, .9), (1, .70, .40), float(A.get('teto', 34)), size=1.1); poe('abajur', 'POINT', (2.05, -.75, 1.35), (0, 0, 1), (1, .58, .26), float(A.get('abajur', 26)), shadow_soft_size=.16)
w = D.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, .72, .45, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .035
camera(CAM, ALVO, 44, -1.1)
