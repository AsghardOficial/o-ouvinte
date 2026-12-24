# pecas da interface (o radio dos Moura): teclas de baquelite, vidro vermelho aceso, molduras de latao, mostrador, chaves, botoes...
# uso: RADIO=<pasta com as fontes e o dial.png> blender -b -t 3 -P tools/telas/kit/kit.py -- saida=<pasta/> pecas=tecla,forte esc=3 am=90
# 1 pixel da tela = 1 mm; camera reta de frente (x = direita, z = cima, -y = para quem olha)
import os, sys, math
AQUI = os.path.dirname(os.path.abspath(__file__)) + '/'
exec(open(AQUI + '../radio/cena.py').read().split('# ---------------------------------------------------------------- radio (frente')[0])
S = OP.get('saida', './'); ESC = float(OP.get('esc', 3)); MM = .001
from mathutils import Vector
# ------------------------------------------------------------ materiais do kit
def ruido_cor(n, a, b, esc, p0, p1, det=9, saida='Base Color'):
    no = n.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = esc; no.inputs['Detail'].default_value = det; co = n.n('ShaderNodeTexCoord'); n.l(co.outputs['Object'], no.inputs['Vector']); cr = n.n('ShaderNodeValToRGB'); e = cr.color_ramp.elements; e[0].position = p0; e[1].position = p1; e[0].color = (*a, 1); e[1].color = (*b, 1); n.l(no.outputs['Fac'], cr.inputs['Fac'])
    if saida: n.l(cr.outputs['Color'], n.b.inputs[saida])
    return no, cr
def rug_ruido(n, lo, hi, esc, p0=.35, p1=.65):
    no = n.n('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = esc; no.inputs['Detail'].default_value = 8; co = n.n('ShaderNodeTexCoord'); n.l(co.outputs['Object'], no.inputs['Vector']); mr = n.n('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = p0; mr.inputs['From Max'].default_value = p1; mr.inputs['To Min'].default_value = lo; mr.inputs['To Max'].default_value = hi; n.l(no.outputs['Fac'], mr.inputs['Value']); n.l(mr.outputs['Result'], n.b.inputs['Roughness'])
def suja(n, cor, dist=.004, forca=.85):
    """sujeira escura nos cantos (oclusao)"""
    ao = n.n('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = dist; mr = n.n('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .25; mr.inputs['From Max'].default_value = .85; mr.inputs['To Min'].default_value = forca; mr.inputs['To Max'].default_value = 0; n.l(ao.outputs['AO'], mr.inputs['Value'])
    mx = n.n('ShaderNodeMix', data_type='RGBA'); at = n.b.inputs['Base Color']; ant = at.links[0].from_socket if at.links else None
    if ant: n.l(ant, mx.inputs[6])
    else: mx.inputs[6].default_value = at.default_value
    mx.inputs[7].default_value = (*cor, 1); n.l(mr.outputs['Result'], mx.inputs[0]); n.l(mx.outputs[2], at)
bk = N(mat('baq_kit')).p(Coat_Weight=.8, Coat_Roughness=.16); ruido_cor(bk, (.0105, .0080, .0072), (.0165, .0118, .0095), 9, .30, .75, 4); rug_ruido(bk, .24, .34, 40)
lk = N(mat('latao_kit')).p(Metallic=1.0); ruido_cor(lk, (.60, .40, .17), (.80, .575, .285), 240, .35, .62, 6); rug_ruido(lk, .17, .31, 150); suja(lk, (.055, .030, .012))
ferro = N(mat('ferro')).p(Metallic=.7, Base_Color=(.018, .019, .022)); rug_ruido(ferro, .34, .6, 60)
ouro = N(mat('ouro_kit')).p(Metallic=1.0); ruido_cor(ouro, (.78, .50, .16), (.90, .62, .24), 90, .30, .70, 4); rug_ruido(ouro, .33, .38, 60); suja(ouro, (.16, .075, .016), .003, .9)
fundo_m = N(mat('fundo_e')).p(Base_Color=(.004, .0035, .0032), Roughness=.75)
osso = N(mat('osso')).p(Base_Color=(.66, .52, .33), Roughness=.30, Subsurface_Weight=.25, Coat_Weight=.35, Coat_Roughness=.18); osso.b.inputs['Subsurface Radius'].default_value = (.004, .002, .001)
def emissor(nome, cor, f): m = mat(nome); n = N(m); e = n.n('ShaderNodeEmission'); e.inputs['Color'].default_value = (*cor, 1); e.inputs['Strength'].default_value = f; n.l(e.outputs['Emission'], n.o.inputs['Surface']); return m
def vidro_aceso(nome, cor0, cor1, f, cx=.5, cz=.35, esc_x=1.0, esc_z=1.0, gomos=0):
    """vidro colorido com lampada atras: mais claro no meio de baixo; gomos = frisos em pe"""
    m = mat(nome); n = N(m); u = n.n('ShaderNodeTexCoord'); mp = n.n('ShaderNodeMapping'); mp.inputs['Location'].default_value = (-cx * esc_x, -cz * esc_z, 0); mp.inputs['Scale'].default_value = (esc_x, esc_z, 1); g = n.n('ShaderNodeTexGradient', gradient_type='SPHERICAL'); n.l(u.outputs['UV'], mp.inputs['Vector']); n.l(mp.outputs['Vector'], g.inputs['Vector']); r = n.n('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*cor0, 1); r.color_ramp.elements[1].color = (*cor1, 1); r.color_ramp.interpolation = 'EASE'; n.l(g.outputs['Fac'], r.inputs['Fac']); n.l(r.outputs['Color'], n.b.inputs['Emission Color']); n.p(Emission_Strength=f, Base_Color=tuple(c * .25 for c in cor1), Roughness=.09, Coat_Weight=1.0, Coat_Roughness=.03); return n
# ------------------------------------------------------------ luz (cartoes de reflexo) e camera
def luz_kit():
    k = float(OP.get('luz', 1))
    def area(nome, loc, alvo, tam, cor, w, tam2=None, dif=True):
        l = D.lights.new(nome, 'AREA'); l.energy = w * k; l.color = cor; l.size = tam
        if tam2: l.shape = 'RECTANGLE'; l.size_y = tam2
        o = D.objects.new(nome, l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_diffuse = dif; return o
    area('cima', (-.25, -.62, .80), (0, 0, 0), .9, (1.0, .88, .72), 5.5, .20)             # faixa de luz quente em cima
    area('esq', (-.95, -.60, .12), (0, 0, 0), .16, (.55, .72, 1.0), 7, .9)              # recorte frio a esquerda
    area('frente', (.10, -1.60, .55), (0, 0, 0), 1.1, (1.0, .82, .60), 9, .30)          # cartao da frente
    area('baixo', (.15, -.60, -.70), (0, 0, 0), .8, (1.0, .55, .24), 2.4, .10)          # luz do mostrador, por baixo
    if PASSA.pop('quente', 0): area('dir', (1.1, -.75, .25), (0, 0, 0), .35, (1.0, .70, .38), 9, 1.0); area('alto', (.1, -.9, 1.3), (0, 0, 0), 1.4, (1.0, .86, .66), 10, .5)
    w = D.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.03, .034, .045, 1); b.inputs[1].default_value = .35
def camera(w, h, cx=0, cz=0):
    cam = D.cameras.new('c'); co = D.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = max(w, h) * MM; co.location = (cx * MM, -3, cz * MM); co.rotation_euler = (math.radians(90), 0, 0); sc.render.resolution_x = round(w * ESC); sc.render.resolution_y = round(h * ESC)
def rr(nome, perfil, w, h, r, m, fecha=False, cx=0, cz=0):
    """retangulo de cantos redondos em volta de (cx, cz); perfil = [(para dentro, y)] em mm"""
    o = varre(nome, [(d * MM, y * MM) for d, y in perfil], w * MM, h * MM, r * MM, r * MM, 0, m, fecha); o.location = (cx * MM, 0, (cz - h / 2) * MM); return o
def chapa(nome, w, h, r, y, m, cx=0, cz=0):
    o = plano(nome, -w / 2 * MM, w / 2 * MM, 0, h * MM, y * MM, m, (r * MM, r * MM)); o.location = (cx * MM, 0, (cz - h / 2) * MM); return o
def curva(a, b, n, f): return [(a[0] + (b[0] - a[0]) * i / n, f(i / n) * (b[1] - a[1]) + a[1]) for i in range(n + 1)]
def gira(nome, perf, m, cx=0, cz=0, furo=False, **k):
    o = torno(nome, [(r * MM, y * MM) for r, y in perf], m, k.pop('n', 128), **k); o.location = (cx * MM, 0, cz * MM)
    if furo: # anel: sem a tampa do meio
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context='FACES_ONLY'); bm.to_mesh(o.data); bm.free()
    return o
def arredonda(r, prof, n=9): return [(r * (1 - math.sin(math.pi / 2 * i / n)), -prof + 0 + (1 - math.cos(math.pi / 2 * i / n)) * 0 + (prof * (1 - math.sin(math.pi / 2 * i / n)))) for i in range(n + 1)]
PECAS = {}; PASSA = {}
def peca(w, h):
    def d(f): PECAS[f.__name__] = (f, w, h); return f
    return d
# ------------------------------------------------------------ as pecas
def borda(r=3.2, y=-6, n=7):  # quina arredondada: comeca na lateral (d=0, fundo) e chega na face (d=r, y)
    return [(0, 6), (0, y + r)] + [(r * (1 - math.cos(math.pi / 2 * i / n)), y + r * (1 - math.sin(math.pi / 2 * i / n))) for i in range(1, n + 1)]
def almofada(nome, w, h, r, y, s, m, cx=0, cz=0, quina=3.0, pr=None):
    """tampa estufada (como tecla de radio): quina redonda e meio um pouco mais alto"""
    n = 16; H = min(w, h) / 2; p = borda(quina, y) + [(quina + (H - quina - .3) * i / n, y) for i in range(1, n + 1)]; o = rr(nome, p, w, h, max(r, quina + .2), m, True, cx, cz); k = len(contorno(1, 1, .1, .1, 0)); me = o.data
    for i, v in enumerate(me.vertices): # curva em pe (como um cilindro bem aberto) e as pontas caindo de leve
        if v.co.y > (y + quina + .5) * MM: continue
        z = abs(v.co.z / MM - H) / H if w >= h else abs(v.co.z / MM - h / 2) / (h / 2); x = max(0, (abs(v.co.x / MM) - (w / 2 - H * 1.1)) / (H * 1.1)); v.co.y += s * (z * z + .8 * x * x * x) * MM
    return o
def pintado(nome, arq, f): # pintura atras do vidro: luz propria + brilho do vidro na frente
    m = mat(nome); n = N(m); i = n.n('ShaderNodeTexImage'); i.image = img(S + arq); i.extension = 'EXTEND'; n.l(i.outputs['Color'], n.b.inputs['Emission Color']); n.p(Emission_Strength=f, Base_Color=(.004, .003, .003), Roughness=.12, Coat_Weight=1.0, Coat_Roughness=.03); return m
def uv_frente(o, w, h, cx=0, cz=0):
    me = o.data; uv = me.uv_layers.new(name='u') if not me.uv_layers else me.uv_layers[0]
    for l in me.loops: v = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x / (w * MM) + .5, v.z / (h * MM))
    return o
def tecla_(apertada=False, ligada=False):
    w, h, r = 200, 64, 10; y = -3.0 if apertada else -8.5
    rr('vao', [(0, .5), (1.0, .4), (1.4, 3), (2, 6)], w, h, r, fundo_m.m, True)
    rr('fio', [(.8, 1.6), (.8, -.7), (1.1, -1.2), (1.9, -1.4), (2.6, -1.2), (2.9, -.7), (2.9, 2)], w, h, r, lk.m)
    almofada('corpo', w - 7.6, h - 7.6, r - 3.4, y, 2.1, bk.m)
@peca(212, 76)
def tecla(): tecla_()
@peca(212, 76)
def tecla2(): tecla_(True)
@peca(212, 76)
def acesa(): # tecla ligada: vidro ambar com a lampada acesa atras
    w, h, r = 200, 64, 10; rr('vao', [(0, .5), (1.0, .4), (1.4, 3), (2, 6)], w, h, r, fundo_m.m, True); rr('fio', [(.8, 1.6), (.8, -.7), (1.1, -1.2), (1.9, -1.4), (2.6, -1.2), (2.9, -.7), (2.9, 2)], w, h, r, lk.m)
    uv_frente(almofada('corpo', w - 7.6, h - 7.6, r - 3.4, -4.5, 2.1, pintado('ambar', 'ambar.png', .92)), w - 7.6, h - 7.6)
def forte_(arq, f, ap=False):
    w, h, r = 380, 84, 13; y = -2.6 if ap else -5.4
    rr('aro', [(0, 6), (0, -4.4), (.35, -5.8), (1.3, -6.9), (2.5, -7.2), (3.6, -6.7), (4.4, -5.4), (4.9, -3.6), (5.4, -3.3), (6.0, -3.5), (6.5, -2.8), (6.7, 0), (6.7, 4)], w, h, r, lk.m)
    uv_frente(almofada('vidro', 366, 70, r - 6, y, 1.6, pintado('rubi_' + arq, arq, f), quina=2.2), 366, 70)
@peca(392, 96)
def forte(): forte_('rubi.png', .62)
@peca(392, 96)
def forte2(): forte_('rubi2.png', .9, True)
@peca(312, 312)
def painel(): # moldura 9 partes: cordao de latao, faixa de laca e filete de ouro com degrau nos cantos
    w = h = 300; r = 15
    rr('cordao', [(0, 4), (0, -2.6), (.3, -3.8), (1.0, -4.8), (1.9, -5.1), (2.8, -4.8), (3.5, -3.8), (3.8, -2.6), (3.8, 2)], w, h, r, lk.m)
    rr('faixa', [(3.6, 1), (3.6, -.8), (4.6, -1.6), (13, -1.6), (17.2, -1.6), (17.8, -1.2), (18, .6)], w, h, r, bk.m)
    def filete3(d, q, l, y): # fita fina em relevo, com degrau quadrado nos cantos
        a = w / 2 - d; p = [(-a + q, a), (a - q, a), (a - q, a - q), (a, a - q), (a, -a + q), (a - q, -a + q), (a - q, -a), (-a + q, -a), (-a + q, -a + q), (-a, -a + q), (-a, a - q), (-a + q, a - q)]
        for i in range(len(p)):
            (x0, z0), (x1, z1) = p[i], p[(i + 1) % len(p)]; caixa('fl', (min(x0, x1) - l / 2) * MM, (max(x0, x1) + l / 2) * MM, y * MM, .002, (min(z0, z1) - l / 2) * MM, (max(z0, z1) + l / 2) * MM, lk.m, .00025, 2)
    filete3(11, 9, 1.15, -2.3)
    for sx in (-1, 1):
        for sz in (-1, 1): # conchinha no canto (raios como ondas de som)
            for k, R0 in enumerate((4.2, 7.0)):
                vs = []; a0 = math.atan2(-sz, -sx)
                pts = [(sx * (w / 2 - 11 - 9) + R0 * math.cos(a0 + math.radians(t)), sz * (h / 2 - 11 - 9) + R0 * math.sin(a0 + math.radians(t))) for t in range(-45, 46, 5)]
                for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
                    c = D.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .00042; c.bevel_resolution = 2; sp = c.splines.new('POLY'); sp.points.add(1); sp.points[0].co = (x0 * MM, -.0019, z0 * MM, 1); sp.points[1].co = (x1 * MM, -.0019, z1 * MM, 1); o = D.objects.new('c', c); sc.collection.objects.link(o); c.materials.append(lk.m)
@peca(946, 108)
def mostrador():
    w, h, r = 936, 98, 12
    rr('aro', [(0, 6), (0, -4.6), (.4, -6.2), (1.5, -7.4), (2.9, -7.7), (4.2, -7.0), (5.0, -5.4), (5.4, -3.4), (6.0, -3.0), (6.6, -3.2), (7.2, -2.4), (7.4, 0), (7.4, 4)], w, h, r, lk.m)
    uv_frente(almofada('vidro', 922, 84, 5.5, -2.0, .9, pintado('mostr', 'mostr.png', 1.0), quina=1.4), 922, 84)
def vidro_escuro(alfa=.66, cor=(.006, .006, .008)):
    m = mat('ve'); n = N(m); t = n.n('ShaderNodeBsdfTransparent'); mx = n.n('ShaderNodeMixShader'); mx.inputs[0].default_value = alfa; n.p(Base_Color=cor, Roughness=.35, Coat_Weight=1.0, Coat_Roughness=.05); n.l(t.outputs['BSDF'], mx.inputs[1]); n.l(n.b.outputs['BSDF'], mx.inputs[2]); n.l(mx.outputs['Shader'], n.o.inputs['Surface']); return m
def cupula(R, y, s, n=20): return [(R * math.cos(math.pi / 2 * i / n * .9999), y - s * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)]
def aro_redondo(R, m, e=3.0): gira('aro', [(R - e - .6, 2), (R - e - .6, -1.5), (R - e, -3.0), (R - e * .72, -4.2), (R - e * .4, -4.5), (R - e * .12, -3.8), (R, -2.4), (R, 2)], m, furo=True)
@peca(88, 88)
def disco(): aro_redondo(40, lk.m, 3.0); gira('vidro', cupula(36.6, 1.5, 5.5), vidro_escuro())
@peca(88, 88)
def disco2(): # apertado / ligado: aceso por tras
    aro_redondo(40, lk.m, 3.0); m = mat('ambar'); n = N(m); ob = n.n('ShaderNodeTexCoord'); ln = n.n('ShaderNodeVectorMath', operation='LENGTH'); mp = n.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1000 / 36, 0, 1000 / 36); n.l(ob.outputs['Object'], mp.inputs['Vector']); n.l(mp.outputs['Vector'], ln.inputs[0]); r = n.n('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.80, .40, .10, 1); r.color_ramp.elements[1].color = (.10, .030, .006, 1); r.color_ramp.elements[1].position = .98; n.l(ln.outputs['Value'], r.inputs['Fac']); n.l(r.outputs['Color'], n.b.inputs['Emission Color']); n.p(Emission_Strength=.62, Base_Color=(.05, .02, .01), Roughness=.2, Coat_Weight=1.0, Coat_Roughness=.05); gira('vidro', cupula(36.6, 1.5, 4.0), m)
def chave_(on):
    w, h, r = 66, 36, 17.9
    rr('aro', [(0, 3), (0, -1.6), (.4, -2.7), (1.3, -3.4), (2.2, -3.2), (2.9, -2.2), (3.1, -1), (3.1, 6)], w, h, r, lk.m)
    if on: m = vidro_aceso('amb', (.30, .10, .015), (1.0, .52, .13), .55, .22, .5, .7, .9).m; uv_frente(rr('fundo', [(3.0, 3.2), (3.2, 3.0)], w, h, r, m, True), w, h)
    else: rr('fundo', [(3.0, 3.2), (3.2, 3.0)], w, h, r, fundo_m.m, True)
    x = 15 if on else -15; bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.0126, location=(x * MM, -.004, 0)); q = C.object; q.data.materials.append(lk.m)
    for p in q.data.polygons: p.use_smooth = True
@peca(74, 44)
def chave0(): chave_(False)
@peca(74, 44)
def chave1(): chave_(True)
@peca(112, 112)
def olho(): # aro do olho magico (o verde e desenhado pela pagina)
    gira('aro', [(52, 6), (52, -3.4), (51.3, -5.2), (49.6, -6.6), (47.4, -6.8), (45.4, -5.6), (44.4, -3.6), (43.9, -2.6), (43.1, -2.9), (42.2, -2.6), (41.6, -1.4), (41.4, 4)], lk.m, furo=True); gira('fundo', [(41.6, 2), (.01, 2)], fundo_m.m)
@peca(132, 132)
def quadro(): # moldura de retrato (madeira escura com fio de ouro)
    w = h = 126; r = 2.5; m2 = N(mat('mold3')); caixa_tex(m2, 'nogueira', 7, .3, (.14, .4), (.62, .36, .22), .42); m2.p(Coat_Weight=.5, Coat_Roughness=.12)
    rr('madeira', [(0, 6), (0, -1), (.6, -2.8), (2.4, -4.4), (4.6, -4.8), (6.6, -3.8), (7.8, -2.2), (9.0, -2.0), (9.0, 2)], w, h, r, m2.m); rr('ouro', [(8.6, 1), (8.6, -2.6), (9.2, -3.2), (10.0, -3.0), (10.8, -1.6), (11, 2)], w, h, r, lk.m)
@peca(44, 60)
def fader(): rr('b', borda(3, -7) + [(5, -7.2), (8, -7.3)], 38, 54, 6, osso.m, True); [caixa('l', -.0188, .0188, -.0078 + (.0004 if abs(z) > 1 else 0), 0, (z * 7 - .7) * MM, (z * 7 + .7) * MM, (lk if z == 0 else fundo_m).m, .0002, 2) for z in (-2, -1, 0, 1, 2)]
@peca(76, 76)
def botao():
    k = gira('serra', [(33, 0), (34, -4), (33.6, -8), (31, -10), (30.4, -24), (29.6, -26), (27.8, -27.2), (23.6, -27.4), (22.6, -26.4), (.01, -26.2)], bk.m, n=240, ribs=60, rp=.00055, faixa=(-.0245, -.0099)); gira('tampa', [(22.2, -26.2), (22.2, -28), (21.4, -28.6), (19.4, -28.7), (18.6, -27.9), (.01, -27.5)], lk.m); caixa('ponto', -.0008, .0008, -.0285, -.026, .0235, .0288, osso.m, .0003)
def lamp_(cor, f): aro_redondo(9.4, lk.m, 2.0); m = mat('j'); n = N(m).p(Emission_Strength=f, Base_Color=tuple(c * .12 for c in cor), Roughness=.08, Coat_Weight=1.0, Coat_Roughness=.02); n.b.inputs['Emission Color'].default_value = (*cor, 1); gira('joia', cupula(7.4, 1, 4.4), m, n=64)
for nn, c, f in [('lamp0', (.25, .16, .08), .03), ('lampA', (1.0, .48, .10), 1.1), ('lampV', (1.0, .06, .03), 1.1), ('lampG', (.14, 1.0, .40), .9)]: PECAS[nn] = ((lambda c=c, f=f: lamp_(c, f)), 24, 24)
@peca(640, 132)
def letreiro(): # O OUV | NTE em letra talhada; o I e o ponteiro vermelho (desenhado pela pagina)
    ll = N(mat('latao_let')).p(Metallic=1.0); ruido_cor(ll, (.58, .385, .17), (.90, .67, .35), 90, .32, .60, 8); rug_ruido(ll, .19, .36, 120); a = np.load(S + 'letreiro_alt.npy'); H, W = a.shape
    xs = (np.arange(W) + .5) / W * 640 - 320; zs = 66 - (np.arange(H) + .5) / H * 132; X, Z = np.meshgrid(xs, zs); V = np.stack([X, -a, Z], -1).reshape(-1, 3) * MM; m = a > 0; q = m[:-1, :-1] | m[1:, :-1] | m[:-1, 1:] | m[1:, 1:]; i, j = np.where(q); F0 = np.stack([i * W + j, (i + 1) * W + j, (i + 1) * W + j + 1, i * W + j + 1], 1)
    us, inv = np.unique(F0, return_inverse=True); me = D.meshes.new('l'); me.from_pydata(V[us].tolist(), [], inv.reshape(-1, 4).tolist()); me.update(); o = obj('letras', me, ll.m); PASSA['quente'] = 1
@peca(332, 46)
def regua(): # mostrador fino (controles de deslizar)
    w, h, r = 326, 40, 9
    rr('aro', [(0, 5), (0, -2.8), (.3, -4.0), (1.1, -4.9), (2.1, -5.0), (3.0, -4.3), (3.6, -3.0), (4.0, -2.0), (4.4, -1.9), (5.0, -1.2), (5.2, 3)], w, h, r, lk.m)
    uv_frente(almofada('vidro', 316, 30, 4.5, -1.2, .6, pintado('regua', 'regua.png', 1.0), quina=1.0), 316, 30)
@peca(332, 46)
def regua0(): # apagada (sem valor / desligada)
    w, h, r = 326, 40, 9
    rr('aro', [(0, 5), (0, -2.8), (.3, -4.0), (1.1, -4.9), (2.1, -5.0), (3.0, -4.3), (3.6, -3.0), (4.0, -2.0), (4.4, -1.9), (5.0, -1.2), (5.2, 3)], w, h, r, lk.m); almofada('vidro', 316, 30, 4.5, -1.2, .6, bk.m, quina=1.0)
@peca(212, 60)
def campo(): # campo de escrever: rebaixo escuro com fio de latao
    w, h, r = 204, 52, 9; rr('fio', [(0, 3), (0, -1.0), (.4, -1.8), (1.2, -2.2), (2.0, -1.8), (2.5, -.8), (2.9, 1.5), (3.2, 4)], w, h, r, lk.m); m = N(mat('fundo_c')).p(Base_Color=(.010, .009, .009), Roughness=.5).m; rr('fundo', [(3.0, 3.6), (4, 3.8), (10, 4)], w, h, r, m, True)
@peca(150, 54)
def placa(): # plaquinha de latao escovado, gravada
    w, h, r = 142, 46, 5; n = N(mat('lat_esc')).p(Metallic=1.0); no, cr = ruido_cor(n, (.47, .315, .135), (.60, .42, .195), 1, .30, .70, 6); mp = n.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (26, 1, 900); co = n.n('ShaderNodeTexCoord'); n.l(co.outputs['Object'], mp.inputs['Vector']); n.l(mp.outputs['Vector'], no.inputs['Vector']); rug_ruido(n, .40, .44, 60); suja(n, (.05, .028, .012), .003, .8); rr('chapa', borda(1.6, -2.2) + [(4, -2.2), (8, -2.2)], w, h, r, n.m, True); rr('sulco', [(3.2, -2.35), (3.6, -2.05), (4.0, -2.35)], w, h, r, fundo_m.m)
    for sx in (-1, 1): gira('paraf', [(2.6, -2.2), (2.6, -2.9), (2.0, -3.5), (.01, -3.7)], lk.m, cx=sx * (w / 2 - 9), n=48); q = caixa('fenda', -.0022, .0022, -.0039, -.0030, -.0003, .0003, fundo_m.m, 0); q.location.x = sx * (w / 2 - 9) * MM; q.rotation_euler = (0, math.radians(28 * sx), 0)
@peca(76, 76)
def moeda(): # moeda de ouro com a orelha gravada
    gira('m', [(35, 2), (35, -2.6), (34.5, -3.9), (33.4, -4.7), (31.6, -4.9), (30.3, -4.4), (29.5, -3.2), (28.8, -2.5), (20, -2.75), (10, -2.95), (.01, -3.0)], ouro.m)
    for i in range(48): # cordao de bolinhas na borda
        a = 2 * math.pi * i / 48; bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.95 * MM, location=(27.2 * MM * math.cos(a), -2.5 * MM, 27.2 * MM * math.sin(a))); o = bpy.context.object; o.data.materials.append(ouro.m); bpy.ops.object.shade_smooth()
    for pts, q in (([(-9, -3), (-10.6, 5), (-6.5, 14), (2.4, 17), (10, 13), (12.6, 5), (10.4, -1.8), (5.4, -6.2), (3.6, -11), (.4, -16), (-5, -16.2), (-8, -12)], 2.3), ([(-4.4, 3.6), (-3, 9), (1.8, 10.8), (6.2, 8), (6.4, 3), (3, 0), (-.8, -2.6)], 1.8)):
        c = D.curves.new('o', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = q * MM; c.bevel_resolution = 6; c.use_fill_caps = True; sp = c.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
        for b, (x, z) in zip(sp.bezier_points, pts): b.co = (x * MM, -.0031, z * MM); b.handle_left_type = b.handle_right_type = 'AUTO'
        o = D.objects.new('o', c); sc.collection.objects.link(o); c.materials.append(ouro.m)
@peca(132, 132)
def sirene(): # botao grande de vidro vermelho (apertar na hora certa)
    aro_redondo(62, lk.m, 4.6); gira('vala', [(57.2, 0), (56.6, -1.0), (54.2, -1.0), (53.6, 0)], fundo_m.m, furo=True); gira('aro2', [(54.6, 2), (54.6, -3.2), (53.8, -4.8), (52.2, -5.4), (50.8, -4.6), (50.2, -2.6), (50.2, 2)], lk.m, furo=True)
    m = mat('sir'); n = N(m); ob = n.n('ShaderNodeTexCoord'); ln = n.n('ShaderNodeVectorMath', operation='LENGTH'); mp = n.n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1000 / 50, 0, 1000 / 50); n.l(ob.outputs['Object'], mp.inputs['Vector']); n.l(mp.outputs['Vector'], ln.inputs[0]); r = n.n('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = (.86, .060, .022, 1); e[1].color = (.13, .004, .002, 1); e[1].position = .97; q = e.new(.45); q.color = (.62, .026, .010, 1); n.l(ln.outputs['Value'], r.inputs['Fac']); n.l(r.outputs['Color'], n.b.inputs['Emission Color']); n.p(Emission_Strength=.60, Base_Color=(.06, .004, .002), Roughness=.16, Coat_Weight=1.0, Coat_Roughness=.04); gira('vidro', cupula(50.4, .6, 9.5), m)
@peca(262, 482)
def fone(): # celular de 2009 (Temporada 3): plastico preto brilhante, aro de aco escovado, teclas embaixo. A tela e da pagina
    pl = N(mat('plast')).p(Base_Color=(.0065, .007, .0085), Roughness=.17, Coat_Weight=1.0, Coat_Roughness=.05); aco = N(mat('aco')).p(Metallic=1.0); ruido_cor(aco, (.30, .315, .34), (.47, .49, .52), 300, .35, .65, 6); rug_ruido(aco, .24, .36, 200); suja(aco, (.02, .02, .022), .003, .8); tc = N(mat('tcl')).p(Base_Color=(.018, .019, .022), Roughness=.34, Coat_Weight=.5, Coat_Roughness=.2)
    w, h, r = 250, 470, 34
    rr('aro', [(0, 8), (0, -1), (.5, -3.4), (1.8, -5.0), (3.6, -5.6), (5.2, -5.2), (6.0, -4.2), (6.4, -3)], w, h, r, aco.m); rr('frente', [(6.2, 0), (6.2, -4.0), (6.9, -5.2), (8.6, -5.9), (12, -6.2), (24, -6.3)], w, h, r, pl.m, True)
    rr('vidro', [(0, -6.0), (.3, -6.9), (1.0, -7.1), (3, -7.15)], 228, 356, 6, N(mat('vd')).p(Base_Color=(.002, .002, .0026), Roughness=.06, Coat_Weight=1.0, Coat_Roughness=.02).m, True, 0, 7)
    rr('boca', [(0, -6.2), (.4, -7.0), (1.6, -7.2), (2.4, -6.4), (2.6, -5.2)], 66, 11, 5.4, aco.m, False, 0, 210)
    for i in range(25): caixa('gr', (-28.6 + i * 2.38 - .5) * MM, (-28.6 + i * 2.38 + .5) * MM, -.0066, -.005, .2068, .2132, tc.m, .0001, 2)
    gira('cam', [(3.4, -6.2), (3.4, -6.9), (2.8, -7.2), (2.2, -6.9), (.01, -6.7)], N(mat('lente')).p(Base_Color=(.004, .006, .012), Roughness=.05, Coat_Weight=1.0).m, cx=54, cz=210, n=48)
    for sx in (-1, 1): # teclas de escolha (em cima) e de atender / desligar (embaixo)
        rr('t1', borda(1.8, -7.6) + [(4, -7.9), (8, -8.0)], 70, 22, 8, tc.m, True, sx * 71, -188.5); caixa('risco', (sx * 71 - 9) * MM, (sx * 71 + 9) * MM, -.0083, -.0076, -.1893, -.1877, aco.m, .0002, 2)
        rr('t2', borda(1.8, -7.6) + [(4, -7.9), (8, -8.0)], 70, 22, 8, tc.m, True, sx * 71, -213.5); g = emissor('gl' + str(sx), (.10, .80, .26) if sx < 0 else (.95, .07, .04), .9)
        c = D.curves.new('f', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1.25 * MM; c.bevel_resolution = 4; c.use_fill_caps = True; sp = c.splines.new('BEZIER'); P = [(-7, -1.8), (-3.4, 1.7), (3.4, 1.7), (7, -1.8)] if sx > 0 else [(-6.4, 3.6), (-4.6, -1.4), (-.6, -4.2), (4.8, -4.6)]; sp.bezier_points.add(3)
        for b, (x, z) in zip(sp.bezier_points, P): b.co = ((sx * 71 + x) * MM, -.0083, (-213.5 + z) * MM); b.handle_left_type = b.handle_right_type = 'AUTO'
        o = D.objects.new('f', c); sc.collection.objects.link(o); c.materials.append(g)
    rr('dp', [(0, -6), (0, -7.2), (.6, -8.4), (2, -9), (9, -9.2), (12, -8.8), (12.6, -7.6), (12.8, -6.4)], 60, 47, 16, aco.m, False, 0, -201); rr('ok', borda(1.6, -8.2) + [(4, -8.6), (8, -8.7)], 32, 20, 7, tc.m, True, 0, -201)
if __name__ == '__main__':
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(OP.get('am', 64)); cy.use_denoising = False; cy.use_adaptive_sampling = True; cy.adaptive_threshold = float(OP.get('lim', .012)); cy.max_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 4; cy.transparent_max_bounces = 8; cy.sample_clamp_indirect = 2.0; cy.caustics_reflective = False; cy.caustics_refractive = False; cy.seed = 3
    sc.render.film_transparent = True; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(OP.get('nuc', 3)); sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'; sc.view_settings.exposure = float(OP.get('exp', 0)); sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    nomes = OP.get('pecas', '').split(',') if OP.get('pecas') else list(PECAS)
    for nome in nomes:
        for o in list(D.objects): D.objects.remove(o, do_unlink=True)
        f, w, h = PECAS[nome]; f(); luz_kit(); camera(w, h); sc.render.filepath = S + nome + '.png'; bpy.ops.render.render(write_still=True); print('PRONTO', nome)
