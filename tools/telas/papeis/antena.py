# antena.py — a foto de abril de 1987: o Artur no telhado com a antena e um rosto na janela redonda do sotao
# MH_DADOS=.. SAIDA=<pasta> ./gira.sh antena.py saida=antena larg=1200 am=64
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pecas.py'), encoding='utf-8').read(), 'pecas', 'exec'))
def tx(nome, arq, esc, cor, claro, rug=(.6, 1.), bump=.6, rot=(0, 0, 0)): m = N(mat(nome)); caixa_tex(m, arq, esc, bump, rug, cor, claro, rot=rot); return m
fac = tx('fachada', 'fachada', .3125, (1.30, 1.25, 1.14), 1.75); rem = tx('remate', 'fachada', .5, (1.35, 1.32, 1.24), 2.2, bump=.12); tel = N(mat('telha'))
def com_uv(m, arq, cor, claro, bump): # textura pela uv da peca (telhado)
    u = m.n('ShaderNodeTexCoord'); r = []
    for s, nc in (('_cor.jpg', 0), ('_nor.jpg', 1), ('_rug.jpg', 1)): t = m.n('ShaderNodeTexImage'); t.image = img(TX + arq + s, bool(nc)); m.l(u.outputs['UV'], t.inputs['Vector']); r.append(t)
    x = m.n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); x.inputs['Factor'].default_value = 1; m.l(r[0].outputs['Color'], x.inputs['A']); x.inputs['B'].default_value = (cor[0] * claro, cor[1] * claro, cor[2] * claro, 1); m.l(x.outputs['Result'], m.b.inputs['Base Color']); nm = m.n('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = bump; m.l(r[1].outputs['Color'], nm.inputs['Color']); m.l(nm.outputs['Normal'], m.b.inputs['Normal']); m.l(r[2].outputs['Color'], m.b.inputs['Roughness'])
com_uv(tel, 'telha', (.62, .66, .70), 1.0, .9)
def face(nome, pts, m, uvs):
    me = D.meshes.new(nome); me.from_pydata(pts, [], [tuple(range(len(pts)))]); u = me.uv_layers.new(name='u')
    for k in range(len(pts)): u.data[k].uv = uvs[k]
    me.update(); return obj(nome, me, m, False)
YE, K0, CD, E0 = 6.32, .66, 5.6, .60; ZR = YE + K0 * (CD + E0); tz = lambda y: YE + K0 * (y + E0) # parede da frente em y=0; o telhado sobe para +y
# parede e telhado grande
caixa('par', -9, 9, 0, .1, 0, YE + .25, fac.m, 0); L = math.hypot(CD + E0, ZR - YE)
face('agua', [(-9.5, -E0, YE), (9.5, -E0, YE), (9.5, CD, ZR), (-9.5, CD, ZR)], tel.m, [(0, 0), (19 / .92, 0), (19 / .92, L / .92), (0, L / .92)]); face('agua2', [(-9.5, CD, ZR), (9.5, CD, ZR), (9.5, 2 * CD, YE), (-9.5, 2 * CD, YE)], tel.m, [(0, 0), (20, 0), (20, 8), (0, 8)])
caixa('bei', -9.5, 9.5, -E0 - .03, -E0 + .02, YE - .20, YE + .015, rem.m, .008); caixa('forro', -9.5, 9.5, -E0, .02, YE - .19, YE - .15, rem.m, 0); caixa('calha', -9.5, 9.5, -E0 - .13, -E0 - .03, YE - .10, YE - .01, rem.m, .03); caixa('cume', -9.5, 9.5, CD - .12, CD + .12, ZR - .04, ZR + .05, tel.m, .03)
# frontao com a janela redonda
HX = float(A.get('hx', -1.35)); YP = YE + 3.35; S0 = .96; ZF = -.62; dx = (YP - YE) / S0; RJ, YJ = .46, YE + 1.42; FY = -.10
bm = bmesh.new(); n = 48; borda = [(-dx + .12, YE - .3), (dx - .12, YE - .3), (0, YP - .10)]; me = D.meshes.new('tri')
cv = D.curves.new('fro', 'CURVE'); cv.dimensions = '2D'; cv.fill_mode = 'BOTH'; cv.extrude = .02
for pts in (borda, [(RJ * math.cos(2 * math.pi * k / n), YJ + RJ * math.sin(2 * math.pi * k / n)) for k in range(n)]):
    sp = cv.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = True
    for p, q in zip(sp.points, pts): p.co = (q[0], q[1], 0, 1)
cv.materials.append(fac.m); o = D.objects.new('fro', cv); sc.collection.objects.link(o); o.location = (HX, FY, 0); o.rotation_euler = (math.radians(90), 0, 0); yb = lambda z: (z - YE) / K0 - E0
for l in (-1, 1): # duas aguas do frontao, entrando no telhado grande
    a, b, c = (HX + l * dx, ZF, YE - .04), (HX, ZF, YP), (HX, yb(YP), YP); d = (HX + l * dx, yb(YE), YE - .04); p = [a, b, c, d] if l < 0 else [b, a, d, c]; w = math.hypot(dx, YP - YE); u = {a: (0, 0), b: (0, w / .92), c: ((c[1] - ZF) / .92, w / .92), d: ((d[1] - ZF) / .92, 0)}; face('fa', p, tel.m, [u[q] for q in p])
    ang = math.atan2(YP - YE, dx) * (1 if l < 0 else -1); comp = w + .12
    for y0, y1, h, z in ((ZF - .05, ZF, .22, -.13), (ZF - .09, ZF + .02, .055, .015), (FY - .05, FY - .015, .12, -.30)):
        q = caixa('tab', -comp / 2, comp / 2, y0, y1, -h / 2, h / 2, rem.m, .006); q.rotation_euler = (0, -ang, 0); q.location = (HX + l * dx / 2, 0, (YP + YE) / 2 + z)
    q = caixa('forf', -comp / 2, comp / 2, ZF, FY, -.012, .012, rem.m, 0); q.rotation_euler = (0, -ang, 0); q.location = (HX + l * dx / 2, 0, (YP + YE) / 2 - .06)
yt = YP - .95; lt = (YP - yt) / S0; caixa('trav', HX - lt + .06, HX + lt - .06, ZF - .03, ZF + .02, yt - .05, yt + .05, rem.m, .006); caixa('pend', HX - .05, HX + .05, ZF - .035, ZF + .025, yt - .06, YP - .02, rem.m, .006)
for x in (-.58, -.30, .30, .58): caixa('raio', HX + x - .025, HX + x + .025, ZF - .02, ZF + .015, yt, YP - abs(x) * S0 - .06, rem.m, .004)
q = torno('lanca', [(0.001, 0), (.075, 0), (.075, .12), (.04, .18), (.085, .29), (.04, .40), (.045, .46), (.001, 1.0)], rem.m, 24); q.rotation_euler = (math.radians(90), 0, 0); q.location = (HX, ZF - .02, YP - .02)
# janela redonda
def aro(r, g, y): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=g, major_segments=64, minor_segments=12, location=(HX, y, YJ), rotation=(math.radians(90), 0, 0)); C.object.data.materials.append(rem.m); [setattr(f, 'use_smooth', True) for f in C.object.data.polygons]
aro(RJ + .05, .062, FY - .03); aro(RJ * .42, .014, FY + .005)
for k in range(8): a = k * math.pi / 4 + math.pi / 8; r0, r1 = RJ * .42, RJ; q = caixa('cz', -(r1 - r0) / 2, (r1 - r0) / 2, FY - .012, FY + .014, -.013, .013, rem.m, .002); q.rotation_euler = (0, -a, 0); q.location = (HX + math.cos(a) * (r0 + r1) / 2, 0, YJ + math.sin(a) * (r0 + r1) / 2)
caixa('peit', HX - RJ - .26, HX + RJ + .26, FY - .14, FY, YJ - RJ - .20, YJ - RJ - .13, rem.m, .01)
vid = N(mat('vidro')); tr = vid.n('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (.80, .84, .84, 1); gl = vid.n('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .05; mxs = vid.n('ShaderNodeMixShader'); mxs.inputs[0].default_value = .10; vid.l(tr.outputs[0], mxs.inputs[1]); vid.l(gl.outputs[0], mxs.inputs[2]); vid.l(mxs.outputs[0], vid.o.inputs['Surface']); bpy.ops.mesh.primitive_circle_add(vertices=48, radius=RJ, fill_type='NGON', location=(HX, FY + .02, YJ), rotation=(math.radians(90), 0, 0)); C.object.data.materials.append(vid.m)
esc = N(mat('escuro')).p(Base_Color=(.010, .009, .008), Roughness=1.)
for q in ((HX - 1, HX + 1, 1.0, 1.05, YJ - .9, YJ + .9), (HX - 1.05, HX - 1, FY + .06, 1.05, YJ - .9, YJ + .9), (HX + 1, HX + 1.05, FY + .06, 1.05, YJ - .9, YJ + .9), (HX - 1, HX + 1, FY + .06, 1.05, YJ - .95, YJ - .9), (HX - 1, HX + 1, FY + .06, 1.05, YJ + .9, YJ + .95)): caixa('dentro', *q, esc.m, 0)
# ele: so a cabeca palida perto do vidro
pal = N(mat('palido')).p(Base_Color=(.62, .58, .52), Roughness=.6, Subsurface_Weight=.1); d = np.load(RAIZ + '/tools/telas/porta/monstro.npz'); V = d['V']; V = V - np.array([V[:, 0].mean(), 0, V[:, 2].mean()]); me = D.meshes.new('ele'); me.from_pydata([(v[0], -v[2], v[1]) for v in V], [], [tuple(int(i) for i in f) for f in d['F']]); ele = obj('ele', me, pal.m); topo = 2.50 # alto da cabeca (as garras passam disso)
es = float(A.get('ees', 1.12)); ele.scale = (es,) * 3; ele.rotation_euler = (0, math.radians(float(A.get('einc', 0))), math.radians(float(A.get('egir', 0)))); ele.location = (HX + float(A.get('ex', .02)), FY + float(A.get('ey', .44)), YJ + float(A.get('ez', .26)) - topo * es)
poe('fraca', 'AREA', (HX - .3, FY + .24, YJ - .72), (HX, FY + .4, YJ + .1), (1, .93, .80), float(A.get('fraca', 5)), size=.2)
# janelas do segundo andar, com cortina e venezianas verdes
vz = N(mat('venez')).p(Base_Color=(.035, .085, .055), Roughness=.6); cort = N(mat('cortina')).p(Base_Color=(.62, .58, .48), Roughness=.9)
for x in (-6.1, -3.7, -1.35, 1.0, 3.4, 5.8):
    z0, z1 = 3.75, 5.45; caixa('jv', x - .46, x + .46, -.01, .02, z0, z1, esc.m, 0)
    for q in ((x - .55, x - .45, z0 - .08, z1 + .12), (x + .45, x + .55, z0 - .08, z1 + .12), (x - .60, x + .60, z1, z1 + .14), (x - .62, x + .62, z0 - .12, z0 - .03), (x - .46, x + .46, (z0 + z1) / 2 - .025, (z0 + z1) / 2 + .025), (x - .012, x + .012, z0, z1)): caixa('cx', q[0], q[1], -.07, .02, q[2], q[3], rem.m, .006)
    for l in (-1, 1): caixa('ct', x + l * .30 - .15, x + l * .30 + .15, -.02, -.012, z0, z1, cort.m, 0); a = x + l * .82; caixa('vn', a - .25, a + .25, -.05, -.01, z0 - .06, z1 + .08, vz.m, .006); [caixa('rp', a - .20, a + .20, -.065, -.045, z0 + .02 + k * .085, z0 + .075 + k * .085, vz.m, .004) for k in range(19)]
# chamine
tij = tx('tijolo', 'tijolo', .6, (1, .95, .9), 1.1); caixa('cham', -5.5, -4.7, CD - .5, CD + .3, ZR - 1.2, ZR + 1.15, tij.m, .01); caixa('cham2', -5.58, -4.62, CD - .58, CD + .38, ZR + 1.05, ZR + 1.22, tij.m, .01)
# a antena
alu = N(mat('aluminio')).p(Metallic=1., Base_Color=(.62, .62, .62), Roughness=.35); pr = N(mat('preto')).p(Base_Color=(.02, .02, .02), Roughness=.6); AX, AY = float(A.get('ax', 2.15)), CD - .35; AZ = tz(AY)
def tubo(a, b, r, m): a, b = Vector(a), Vector(b); bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=r, depth=(b - a).length, location=(a + b) / 2, rotation=(b - a).to_track_quat('Z', 'Y').to_euler()); C.object.data.materials.append(m.m); return C.object
H = 3.35; tubo((AX, AY, AZ - .1), (AX, AY, AZ + H), .024, alu); g = math.radians(float(A.get('agir', 24))); u = Vector((math.cos(g), math.sin(g), 0)); v = Vector((-math.sin(g), math.cos(g), 0)); topoA = Vector((AX, AY, AZ + H - .12)); B = 2.7; tubo(topoA - u * B / 2, topoA + u * B / 2, .017, alu); caixa('br', -.05, .05, -.05, .05, -.05, .05, pr.m, .01).location = topoA
for k, (p, c) in enumerate(((-1.30, 1.12), (-.80, 1.04), (-.18, .98), (.42, .94), (.98, .90), (1.32, .86))): c0 = topoA + u * p; w = (v * .30 + Vector((0, 0, 1))).normalized(); tubo(c0 - w * c / 2, c0 + w * c / 2, .0075, alu); q = caixa('is', -.022, .022, -.022, .022, -.022, .022, pr.m, .004); q.location = c0
for a in (30, 150, 270): p = Vector((AX + 1.7 * math.cos(math.radians(a)), AY + 1.3 * math.sin(math.radians(a)), 0)); p.z = tz(min(p.y, 2 * CD - p.y)); tubo((AX, AY, AZ + 2.25), p, .0035, alu)
pts = [Vector((AX + .028, AY - .02, AZ + H - .2)), Vector((AX + .05, AY - .03, AZ + 1.4)), Vector((AX + .03, AY - .03, AZ + .1)), Vector((AX + .35, AY - 1.6, tz(AY - 1.6) + .02)), Vector((AX + .5, -E0 + .05, YE + .03)), Vector((AX + .55, -.04, YE - .8)), Vector((AX + .5, -.04, 3))]
for p, q in zip(pts, pts[1:]): tubo(p, q, .006, pr)
# o Artur, orgulhoso, com a mao no mastro
P1 = dict(R['ART'], roupa='male_casualsuit01', extras=R['ART'].get('extras', []) + [('expression/units/caucasian/mouth-corner-puller', .8)], braco=12, cabeca=-8, olharY=0, levanta={'r': [('z', float(A.get('lz', -78)))]}, dobra={'r': [('z', float(A.get('dz', -18)))], 'l': [('x', -30), ('y', -60)]})
gx, gy = AX + float(A.get('px', .62)), CD - .30; n0 = set(D.objects); r = R['pessoa'](P1, gx, -gy, float(A.get('pv', -12))); dz = tz(gy) - .02
for o in set(D.objects) - n0: o.location.z += dz
print('mao', r['maoE'], r['maoD'], 'mastro', AX - gx)
# pinheiro do jardim entrando no quadro
RA = [ramo(i) for i in range(4)]; rnd = random.Random(3); PX, PY = float(A.get('pinx', 4.0)), -4.2
for k in range(150): f = k / 150; z = 1.5 + 8.6 * f; a = k * 2.399; e = (1 - f) ** .8 * 2.5 + .3; o = D.objects.new('r', RA[k % 4]); sc.collection.objects.link(o); o.location = (PX, PY, z); o.rotation_euler = (rnd.uniform(-.3, .3), math.radians(rnd.uniform(4, 20)) - .5 * f, a); s = e / .62 * rnd.uniform(.85, 1.1); o.scale = (s, s * .9, s)
tubo((PX, PY, 0), (PX, PY, 10), .10, gal)
# ceu de abril com nuvens
w = D.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; ln = nt.links.new; nn = nt.nodes.new; tc = nn('ShaderNodeTexCoord'); mp = nn('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 1.2, 3.4); no = nn('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.3; no.inputs['Detail'].default_value = 12; no.inputs['Roughness'].default_value = .58; cr = nn('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .46; cr.color_ramp.elements[1].position = .70; ln(tc.outputs['Generated'], mp.inputs['Vector']); ln(mp.outputs['Vector'], no.inputs['Vector']); ln(no.outputs['Fac'], cr.inputs['Fac']); s = nn('ShaderNodeSeparateXYZ'); ln(tc.outputs['Generated'], s.inputs['Vector']); g = nn('ShaderNodeValToRGB'); g.color_ramp.elements[0].color = (.62, .74, .84, 1); g.color_ramp.elements[1].color = (.17, .36, .66, 1); g.color_ramp.elements[1].position = .75; ln(s.outputs['Z'], g.inputs['Fac']); mx = nn('ShaderNodeMix'); mx.data_type = 'RGBA'; ln(cr.outputs['Color'], mx.inputs['Factor']); ln(g.outputs['Color'], mx.inputs['A']); mx.inputs['B'].default_value = (.95, .94, .92, 1); ln(mx.outputs['Result'], bg.inputs['Color']); bg.inputs['Strength'].default_value = float(A.get('ceu', .85))
poe('sol', 'SUN', (-6, -9, 9), (0, 0, 0), (1, .90, .74), float(A.get('sol', 3.6)), angle=.01)
bpy.ops.mesh.primitive_plane_add(size=80, location=(0, -20, 0)); C.object.data.materials.append(N(mat('grama')).p(Base_Color=(.05, .09, .03), Roughness=1.).m)
camera((float(A.get('cx', .2)), -13.5, 1.65), (float(A.get('mx', 1.15)), 1.5, float(A.get('mz', 9.35))), float(A.get('lente', 74)), 1.6, -.2)
