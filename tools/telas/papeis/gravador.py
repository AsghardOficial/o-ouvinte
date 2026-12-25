# gravador.py — o gravador de fita de 1987 visto de cima (camera reta: o jogo escreve a etiqueta e gira os carreteis por cima)
# MH_DADOS=.. SAIDA=<pasta> ./gira.sh gravador.py saida=gravador larg=1300 am=110      etiq=0 solta=1 : fita sem etiqueta e tecla solta (viram remendos)      parte=carretel : so o carretel, sem fundo
import os; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pecas.py'), encoding='utf-8').read(), 'pecas', 'exec'))
# medidas em milimetros / 100 (1 unidade = 10 cm); a camera olha de cima (-z); x para a direita, y para cima na imagem
U = .01; W, H = 1.98, 1.26; PARTE = A.get('parte', 'tudo')
def ret(w, h, r, k=10):
    p = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(k + 1): a = math.radians(a0 + 90 * i / k); p.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return p
def chapa(nome, w, h, r, z0, z1, m, cx=0, cy=0, bv=.004, furos=(), seg=4):
    cv = D.curves.new(nome, 'CURVE'); cv.dimensions = '2D'; cv.fill_mode = 'BOTH'; cv.extrude = (z1 - z0) / 2 - bv; cv.bevel_depth = bv; cv.bevel_resolution = seg; cv.offset = -bv
    for pts in [ret(w, h, r)] + list(furos):
        s = cv.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    cv.materials.append(m.m if hasattr(m, 'm') else m); o = D.objects.new(nome, cv); sc.collection.objects.link(o); o.location = (cx, cy, (z0 + z1) / 2); return o
mv = lambda pts, dx, dy: [(x + dx, y + dy) for x, y in pts]
circ = lambda r, dx=0, dy=0, n=28: [(dx + r * math.cos(2 * math.pi * i / n), dy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
def plastico(nome, cor, rug=.42, grao=.0012, esc=520, desgaste=0.):
    m = N(mat(nome)).p(Base_Color=cor, Roughness=rug, Specular_IOR_Level=.45); no = m.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = esc; no.inputs['Detail'].default_value = 3; co = m.n('ShaderNodeTexCoord'); m.l(co.outputs['Object'], no.inputs['Vector']); bp = m.n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .5; bp.inputs['Distance'].default_value = grao; m.l(no.outputs['Fac'], bp.inputs['Height']); m.l(bp.outputs['Normal'], m.b.inputs['Normal'])
    n2 = m.n('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5; n2.inputs['Detail'].default_value = 9; m.l(co.outputs['Object'], n2.inputs['Vector']); mr = m.n('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .35; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = rug - .07; mr.inputs['To Max'].default_value = rug + .16; m.l(n2.outputs['Fac'], mr.inputs['Value']); m.l(mr.outputs['Result'], m.b.inputs['Roughness']) # marca de dedo e uso
    return m
if PARTE != 'carretel':
    corpo = plastico('corpo', (.026, .026, .028), .46); tampa = plastico('tampa', (.042, .041, .042), .34, .0006); preto = plastico('preto', (.008, .008, .009), .30, .0004); osso = N(mat('osso')).p(Base_Color=(.62, .57, .47), Roughness=.5); verm = N(mat('vermelho')).p(Base_Color=(.42, .012, .016), Roughness=.35)
    ac = N(mat('aco')).p(Metallic=1., Base_Color=(.47, .465, .455), Roughness=.32); co = ac.n('ShaderNodeTexCoord'); mp = ac.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.2, 220, 220); no = ac.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3; no.inputs['Detail'].default_value = 6; ac.l(co.outputs['Object'], mp.inputs['Vector']); ac.l(mp.outputs['Vector'], no.inputs['Vector']); mr = ac.n('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .22; mr.inputs['To Max'].default_value = .52; ac.l(no.outputs['Fac'], mr.inputs['Value']); ac.l(mr.outputs['Result'], ac.b.inputs['Roughness']); bp = ac.n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .002; ac.l(no.outputs['Fac'], bp.inputs['Height']); ac.l(bp.outputs['Normal'], ac.b.inputs['Normal']) # aco escovado
    CX, CY = .325, .115; KW, KH = 1.02, .655 # onde a fita fica
    furo = mv(ret(KW + .05, KH + .05, .045), CX, CY)
    chapa('base', W, H, .10, -.36, -.02, corpo, bv=.03, furos=[furo]); chapa('fundo', KW + .2, KH + .2, .03, -.36, -.17, preto, CX, CY)
    chapa('placa', W - .10, H - .10, .065, -.025, .004, ac, bv=.004, furos=[furo, mv(ret(1.10, .235, .02), CX, -.435), mv(ret(.46, .70, .03), -.635, .115), mv(ret(.27, .175, .012), -.715, -.435)])
    chapa('aro', KW + .115, KH + .115, .07, -.02, .030, tampa, CX, CY, bv=.010, furos=[ret(KW + .035, KH + .035, .042)])
    # alto-falante: grade de furos
    FX, FW, FH = -.635, .46, .70; furos = []; esp = .0235
    for i in range(int(FW / esp)):
        for j in range(int(FH / esp / .866)):
            x = -FW / 2 + .012 + i * esp + (esp / 2 if j % 2 else 0); y = -FH / 2 + .014 + j * esp * .866
            if abs(x) < FW / 2 - .012 and abs(y) < FH / 2 - .012: furos.append(circ(.0082, x, y, 10))
    chapa('grade', FW + .05, FH + .05, .035, .002, .018, tampa, FX, .115, bv=.003, furos=furos, seg=2); chapa('cone', FW, FH, .03, -.05, -.030, preto, FX, .115)
    # teclas de piano
    TX0, TW, TY = CX - 1.09 / 2, 1.09 / 6, -.435
    chapa('vao', 1.10, .235, .02, -.12, -.06, preto, CX, TY)
    def sinal(x, y, z, pts, m): me = D.meshes.new('s'); me.from_pydata([(x + a, y + b, z) for a, b in pts], [], [tuple(range(len(pts)))]); me.update(); obj('s', me, m.m, False)
    tri = lambda e, dx=0, s=1: [(dx - .5 * e * s, -.6 * e), (dx + .5 * e * s, 0), (dx - .5 * e * s, .6 * e)]
    for i in range(6):
        x = TX0 + TW * (i + .5); ap = i == 1 and A.get('solta', '0') != '1'; z = .055 - (.045 if ap else 0); o = chapa('tecla', TW - .012, .205, .014, -.10, z, tampa if i else preto, x, TY, bv=.010); q = chapa('rebaixo', TW - .05, .035, .010, z - .001, z + .0045, preto, x, TY - .062, bv=.002); Z = z + .0016; e = .036; y = TY + .025
        if i == 0: sinal(x, y, Z, circ(.024), verm)
        elif i == 1: sinal(x, y, Z, tri(e * 1.15), osso)
        elif i == 2: [sinal(x, y, Z, tri(e, d, -1), osso) for d in (-.019, .017)]
        elif i == 3: [sinal(x, y, Z, tri(e, d), osso) for d in (-.017, .019)]
        elif i == 4: sinal(x, y, Z, [(-.02, -.02), (.02, -.02), (.02, .02), (-.02, .02)], osso)
        else: [sinal(x, y, Z, [(d - .006, -.021), (d + .006, -.021), (d + .006, .021), (d - .006, .021)], osso) for d in (-.012, .012)]
    # mostrador de nivel, volume, microfone e luz vermelha, embaixo do alto-falante
    VX, VY = -.715, -.435; chapa('vu', .30, .205, .02, -.01, .016, preto, VX, VY, bv=.004, furos=[ret(.262, .167, .012)]); pv = N(mat('vuf')).p(Base_Color=(.60, .53, .38), Roughness=.6, Emission_Color=(1, .72, .36), Emission_Strength=.10); chapa('vuf', .28, .19, .01, -.03, -.012, pv, VX, VY, bv=.001)
    for k in range(11): a = math.radians(132 - k * 8.4); r0, r1 = .150, .165 if k % 2 else .172; c, s = math.cos(a), math.sin(a); t = .0016; sinal(VX, VY - .112, -.0105, [(c * r0 - s * t, s * r0 + c * t), (c * r0 + s * t, s * r0 - c * t), (c * r1 + s * t, s * r1 - c * t), (c * r1 - s * t, s * r1 + c * t)], verm if k > 7 else preto)
    arc = lambda a0, a1, r, t: [(math.cos(math.radians(a)) * (r + t), math.sin(math.radians(a)) * (r + t)) for a in np.linspace(a0, a1, 14)] + [(math.cos(math.radians(a)) * (r - t), math.sin(math.radians(a)) * (r - t)) for a in np.linspace(a1, a0, 14)]
    sinal(VX, VY - .112, -.0106, arc(132, 73, .147, .0014), preto); sinal(VX, VY - .112, -.0106, arc(71, 48, .147, .0030), verm)
    for x, r in ((-.43, .056),): # botao do volume
        q = torno('bot', [(.001, 0), (r + .012, 0), (r + .012, .012), (r, .016), (r * .97, .060), (r * .90, .070), (.001, .070)], tampa.m, 96, 40, .0016, (.015, .062)); q.rotation_euler = (math.radians(90), 0, 0); q.location = (x, VY, .003); q.rotation_euler = (math.radians(90), 0, 0)
        sinal(x, VY, .0745, [(-.0025, .012), (.0025, .012), (.0025, .042), (-.0025, .042)], osso)
    for x, y in ((-W / 2 + .085, H / 2 - .085), (W / 2 - .085, H / 2 - .085), (-W / 2 + .085, -H / 2 + .085), (W / 2 - .085, -H / 2 + .085)): # parafusos
        chapa('pf', .038, .038, .0189, .003, .010, ac, x, y, bv=.002); q = chapa('fe', .028, .0045, .001, .0085, .0106, preto, x, y, bv=.0002); q.rotation_euler = (0, 0, x * 3 + y * 5)
    led = N(mat('led')).p(Base_Color=(.10, .004, .006), Roughness=.2, Coat_Weight=1.); bpy.ops.mesh.primitive_uv_sphere_add(radius=.013, location=(-.43, -.535, .004)); C.object.data.materials.append(led.m); [setattr(f, 'use_smooth', True) for f in C.object.data.polygons]
    # a fita: casca escura, etiqueta de papel, janela e os vaos dos carreteis
    cas = plastico('casca', (.020, .019, .020), .30, .0005); DX, HY = .2125, .035; vao = 44; jan = ret(.70, .20, .10)
    chapa('k7', KW, KH, .022, -.135, -.045, cas, CX, CY, bv=.006, furos=[mv(circ(.053, -DX, HY, 40), 0, 0), circ(.053, DX, HY, 40), ret(.23, .11, .012, 4) and mv(ret(.20, .105, .012), 0, HY)])
    eti = N(mat('etiqueta')).p(Base_Color=(.83, .80, .71), Roughness=.85); no = eti.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 9; no.inputs['Detail'].default_value = 9; cr = eti.n('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.66, .60, .47, 1); cr.color_ramp.elements[0].position = .28; cr.color_ramp.elements[1].color = (.84, .80, .70, 1); cr.color_ramp.elements[1].position = .60; eti.l(no.outputs['Fac'], cr.inputs['Fac']); eti.l(cr.outputs['Color'], eti.b.inputs['Base Color'])
    if A.get('etiq', '1') == '1': chapa('eti', .93, .47, .022, -.046, -.0435, eti, CX, CY + .062, bv=.0006, furos=[mv(ret(.62, .185, .0924), 0, HY - .062)]); [sinal(CX, CY + .062, -.0433, [(-.44, y - .0009), (.44, y - .0009), (.44, y + .0009), (-.44, y + .0009)], N(mat('lin')).p(Base_Color=(.35, .38, .45), Roughness=.9)) for y in (.118, .182)]
    chapa('jan', .60, .165, .0824, -.047, -.0445, cas, CX, CY + HY, bv=.0008, furos=[circ(.053, -DX, 0, 40), circ(.053, DX, 0, 40), ret(.20, .105, .012)])
    pac = N(mat('fitamag')).p(Base_Color=(.030, .013, .007), Roughness=.22, Specular_IOR_Level=.7); [chapa('rolo', 2 * r, 2 * r, r - .0001, -.115, -.085, pac, CX + x, CY + HY, bv=.001) for x, r in ((-DX, .185), (DX, .115))]; chapa('esc', .60, .25, .02, -.14, -.12, preto, CX, CY + HY)
    vj = N(mat('vj')); tr = vj.n('ShaderNodeBsdfTransparent'); tr.inputs['Color'].default_value = (.66, .64, .60, 1); gl = vj.n('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .06; ms = vj.n('ShaderNodeMixShader'); ms.inputs[0].default_value = .05; vj.l(tr.outputs[0], ms.inputs[1]); vj.l(gl.outputs[0], ms.inputs[2]); vj.l(ms.outputs[0], vj.o.inputs['Surface']); chapa('vj', .215, .12, .012, -.052, -.050, vj, CX, CY + HY, bv=.0005)
    # parte de baixo da casca (trapezio) e parafusos da fita
    tz_ = [(-.36, -KH / 2 + .008), (.36, -KH / 2 + .008), (.325, -KH / 2 + .118), (-.325, -KH / 2 + .118)]; cv = D.curves.new('tz', 'CURVE'); cv.dimensions = '2D'; cv.fill_mode = 'BOTH'; cv.extrude = .006; cv.bevel_depth = .004; sp = cv.splines.new('POLY'); sp.points.add(3); sp.use_cyclic_u = True
    for p, q in zip(sp.points, tz_): p.co = (*q, 0, 1)
    cv.materials.append(cas.m); o = D.objects.new('tz', cv); sc.collection.objects.link(o); o.location = (CX, CY, -.040)
    for x, y, r in ((-.21, -KH / 2 + .058, .022), (.21, -KH / 2 + .058, .022), (-.075, -KH / 2 + .05, .013), (.075, -KH / 2 + .05, .013)): chapa('fu', 2 * r, 2 * r, r - .0001, -.034, -.0295, preto, CX + x, CY + y, bv=.0005)
    for x, y in ((-.475, .29), (.475, .29), (-.475, -.29), (.475, -.29)): chapa('p7', .024, .024, .0119, -.047, -.0435, ac, CX + x, CY + y, bv=.001)
else:
    br = N(mat('branco')).p(Base_Color=(.70, .67, .60), Roughness=.42, Subsurface_Weight=.05); m = br.m # carretel com seis dentes
    anel = circ(.050, n=72); den = []
    for k in range(6):
        a = k * math.pi / 3; c0 = [circ(.0335, n=72)[i] for i in range(k * 12 + 2, k * 12 + 11)]
        den += [(math.cos(a - .10) * .0335, math.sin(a - .10) * .0335), (math.cos(a - .13) * .022, math.sin(a - .13) * .022), (math.cos(a + .13) * .022, math.sin(a + .13) * .022), (math.cos(a + .10) * .0335, math.sin(a + .10) * .0335)] + c0
    cv = D.curves.new('car', 'CURVE'); cv.dimensions = '2D'; cv.fill_mode = 'BOTH'; cv.extrude = .008; cv.bevel_depth = .003; cv.bevel_resolution = 3; cv.offset = -.003
    for pts in (anel, den):
        s = cv.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, pts): p.co = (q[0], q[1], 0, 1)
    cv.materials.append(m); o = D.objects.new('car', cv); sc.collection.objects.link(o)
# luz: abajur quente em cima a esquerda, reflexo comprido da janela
lz = float(A.get('luz', 1)); poe('abajur', 'AREA', (-1.7, 1.5, 2.3), (.05, 0, 0), (1, .86, .68), 58 * lz, size=.55); poe('janela', 'AREA', (1.5, 2.2, 2.6), (.3, 0, 0), (.70, .82, 1), 20 * lz, shape='RECTANGLE', size=.25, size_y=2.0); poe('cheia', 'AREA', (0, -2.4, 2.2), (0, 0, 0), (1, .92, .84), 9 * lz, size=1.8)
w = D.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.9, .85, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .10
if PARTE != 'carretel': # sombra no fundo transparente
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, -.36)); C.object.is_shadow_catcher = True
sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
cam = D.cameras.new('c'); co = D.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; q = .11 if PARTE == 'carretel' else 2.2; cam.ortho_scale = q; co.location = (0, 0, 4); prop = 1 if PARTE == 'carretel' else 1.44 / 2.2; cam.shift_y = 0
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(A.get('am', 40)); cy.use_denoising = False; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.max_bounces = 5; cy.sample_clamp_indirect = 3; cy.transparent_max_bounces = 8
rx = int(A.get('larg', 640)); sc.render.resolution_x = rx; sc.render.resolution_y = round(rx * prop); sc.render.resolution_percentage = 100; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(A.get('nuc', 4)); sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'; sc.view_settings.exposure = float(A.get('exp', .3)); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = SA + A.get('saida', 'gravador') + '.png'
bpy.ops.render.render(write_still=True); print('PRONTO')
