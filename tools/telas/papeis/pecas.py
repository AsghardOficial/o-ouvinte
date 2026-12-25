# pecas.py — o que as fotos antigas tem em comum: madeira e caixas (cena da porta), as pessoas (quadros da casa) com bracos que dobram, galho de pinheiro, trico, luz e camera
import bpy, os, sys, math, random
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.abspath(AQUI + '/../../..'); SA = os.environ.get('SAIDA', '.') + '/'
A = dict(a.split('=') for a in sys.argv[sys.argv.index('--') + 1:])
# ---------- pecas prontas: madeira, papel de parede e caixas (cena da porta) e as pessoas (quadros da casa) ----------
src = open(RAIZ + '/tools/telas/porta/cena.py', encoding='utf-8').read(); src = src[:src.index('# ---------------------------------------------------------------- materiais')]
sys.argv = ['x', '--']; P = dict(__file__=RAIZ + '/tools/telas/porta/cena.py'); exec(compile(src, 'cena', 'exec'), P); globals().update({k: v for k, v in P.items() if not k.startswith('__') and k not in ('A', 'T', 'AQUI')})
src = open(RAIZ + '/tools/moveis/retratos.py', encoding='utf-8').read(); src = src[:src.index('CENAS = {')]
# bracos que dobram no cotovelo (para segurar o presente e abracar)
alvo_txt = "        a = math.radians(p.get('cabeca', 0)); ic"
assert src.count(alvo_txt) == 1
src = src.replace("        V = V.copy()\n", "        V = V.copy(); VR = V.copy(); ANG = {}\n", 1).replace("W = gira(V, omb[s], 'z', -sg * ang); V =", "ANG[s] = -sg * ang; W = gira(V, omb[s], 'z', -sg * ang); V =", 1).replace(alvo_txt, """        for s, dob in p.get('dobra', {}).items():
            co = junta(b, s + '-elbow'); ma = mao[s]; e = (ma - co) / np.linalg.norm(ma - co); r0 = VR - co; t0 = r0 @ e; di = np.linalg.norm(r0 - t0[:, None] * e, axis=1); w = liso(-.42, .42, t0) * (1 - liso(1.25, 1.6, di - .55 * np.clip(t0 - 1, 0, 3)))
            c1 = gira(co[None], omb[s], 'z', ANG[s])[0]
            for ex, gr in dob: V = gira(V, c1, ex, math.radians(gr) * w)
            if p.get('levanta', {}).get(s): # o braco inteiro sai um pouco para a frente
                q0 = VR - omb[s]; ex2 = (ma - omb[s]) / np.linalg.norm(ma - omb[s]); t2 = q0 @ ex2; d2 = np.linalg.norm(q0 - t2[:, None] * ex2, axis=1); w2 = liso(-.2, .9, t2) * (1 - liso(1.25, 1.7, d2 - .4 * np.clip(t2 - 3, 0, 4)))
                for ex, gr in p['levanta'][s]: V = gira(V, omb[s], ex, math.radians(gr) * w2)
""" + alvo_txt, 1)
assert src.count("P = pose(np.array([olho['l'], olho['r'], lab, filt, cab, pesc]))") == 1 and src.count('return dict(olhoE=P[0]') == 1
src = src.replace("lab, filt, cab, pesc]))", "lab, filt, cab, pesc, mao['l'], mao['r']]))").replace('return dict(olhoE=P[0]', 'return dict(maoE=P[6], maoD=P[7], olhoE=P[0]')
assert src.count('fora - .10 * np.clip(tt, 0, 3)') == 1; src = src.replace('fora - .10 * np.clip(tt, 0, 3)', 'fora - .10 * np.clip(tt, 0, 3) - .5 * np.clip(tt - 1.3 * e0, 0, 5)') # os dedos abertos tambem descem com o braco
sys.argv = ['x', '--', SA]; R = dict(__file__=RAIZ + '/tools/moveis/retratos.py'); exec(compile(src, 'retratos', 'exec'), R)
TX = RAIZ + '/assets/tex/2k/'; P['TX'] = TX; rnd = random.Random(7)
# ---------- galho de pinheiro ----------
ver = N(mat('agulha')); no = ver.n('ShaderNodeObjectInfo'); cr = ver.n('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.018, .060, .020, 1); cr.color_ramp.elements[1].color = (.050, .125, .035, 1); ver.l(no.outputs['Random'], cr.inputs['Fac']); ver.l(cr.outputs['Color'], ver.b.inputs['Base Color']); ver.p(Roughness=.55)
gal = N(mat('galho')).p(Base_Color=(.05, .028, .014), Roughness=.9)
def ramo(sem):
    r = random.Random(sem); vs = []; fs = []; mi = []
    def talo(p0, d, comp, rr, n=9):
        pts = [np.array(p0) + np.array(d) * comp * k / n + np.array([0, 0, -.10 * comp * (k / n) ** 2 + .05 * comp * (k / n) ** 4]) for k in range(n + 1)]
        for k in range(n):
            b0 = len(vs)
            for q, rad in ((pts[k], rr * (1 - k / n * .7)), (pts[k + 1], rr * (1 - (k + 1) / n * .7))):
                for j in range(4): a = j * math.pi / 2; vs.append(tuple(q + np.array([0, math.cos(a) * rad, math.sin(a) * rad])))
            for j in range(4): fs.append((b0 + j, b0 + (j + 1) % 4, b0 + 4 + (j + 1) % 4, b0 + 4 + j)); mi.append(1)
        for k in range(int(comp * 620)): # agulhas
            t = r.random() ** .8; i = min(n - 1, int(t * n)); q = pts[i] + (pts[i + 1] - pts[i]) * (t * n - i); a = r.uniform(0, 2 * math.pi); u = np.array(d) * r.uniform(.45, .9) + np.array([-d[1] * math.cos(a), d[0] * math.cos(a), math.sin(a)]) * .8; u /= np.linalg.norm(u); c = r.uniform(.016, .030); l = np.cross(u, [r.random(), r.random(), r.random()]); l /= np.linalg.norm(l) + 1e-9
            b0 = len(vs); vs.extend([tuple(q - l * .0011), tuple(q + l * .0011), tuple(q + u * c)]); fs.append((b0, b0 + 1, b0 + 2)); mi.append(0)
        return pts
    p = talo((0, 0, 0), (1, 0, 0), .62, .006, 10)
    for k in range(2, 10):
        for sg in (-1, 1):
            a = math.radians(r.uniform(38, 56)) * sg; talo(tuple(p[k]), (math.cos(a), math.sin(a), r.uniform(-.05, .12)), .30 * (1 - k / 13) * r.uniform(.8, 1.15), .003, 5)
    me = D.meshes.new('ramo%d' % sem); me.from_pydata(vs, [], fs); me.materials.append(ver.m); me.materials.append(gal.m); me.polygons.foreach_set('material_index', mi); me.update(); return me
# ---------- roupa de la ----------
def trico(nome, c1, c2, corte, baixo, esc=150):
    """malha de la com faixa de losangos no peito; abaixo de 'corte' vira calca/saia"""
    m = N(mat(nome)); g = m.n('ShaderNodeNewGeometry'); s = m.n('ShaderNodeSeparateXYZ'); m.l(g.outputs['Position'], s.inputs['Vector'])
    co = m.n('ShaderNodeTexCoord'); w1 = m.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='X'); w1.inputs['Scale'].default_value = esc / 6; w1.inputs['Distortion'].default_value = 3.2; w1.inputs['Detail Scale'].default_value = 5; m.l(g.outputs['Position'], w1.inputs['Vector']); w2 = m.n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Z'); w2.inputs['Scale'].default_value = esc / 4.2; w2.inputs['Distortion'].default_value = 1.; m.l(g.outputs['Position'], w2.inputs['Vector'])
    mu = m.n('ShaderNodeMath', operation='MULTIPLY'); m.l(w1.outputs['Fac'], mu.inputs[0]); m.l(w2.outputs['Fac'], mu.inputs[1]); bp = m.n('ShaderNodeBump'); bp.inputs['Strength'].default_value = .30; bp.inputs['Distance'].default_value = .004; m.l(mu.outputs[0], bp.inputs['Height']); m.l(bp.outputs['Normal'], m.b.inputs['Normal'])
    mx = m.n('ShaderNodeMix', data_type='RGBA'); mx.inputs['A'].default_value = (*c1, 1); mx.inputs['B'].default_value = (*c2, 1)
    if corte: # losangos
        ch = m.n('ShaderNodeMath', operation='PINGPONG'); ch.inputs[1].default_value = .030; m.l(s.outputs['X'], ch.inputs[0]); ad = m.n('ShaderNodeMath', operation='ADD'); m.l(ch.outputs[0], ad.inputs[0]); dz = m.n('ShaderNodeMath', operation='SUBTRACT'); m.l(s.outputs['Z'], dz.inputs[0]); dz.inputs[1].default_value = corte + .34; ab = m.n('ShaderNodeMath', operation='ABSOLUTE'); m.l(dz.outputs[0], ab.inputs[0]); m.l(ab.outputs[0], ad.inputs[1]); a1 = m.n('ShaderNodeMath', operation='LESS_THAN'); a1.inputs[1].default_value = .032; m.l(ad.outputs[0], a1.inputs[0])
        f1 = m.n('ShaderNodeMath', operation='SUBTRACT'); m.l(ab.outputs[0], f1.inputs[0]); f1.inputs[1].default_value = .050; f2 = m.n('ShaderNodeMath', operation='ABSOLUTE'); m.l(f1.outputs[0], f2.inputs[0]); f3 = m.n('ShaderNodeMath', operation='LESS_THAN'); f3.inputs[1].default_value = .006; m.l(f2.outputs[0], f3.inputs[0]); so = m.n('ShaderNodeMath', operation='MAXIMUM'); m.l(a1.outputs[0], so.inputs[0]); m.l(f3.outputs[0], so.inputs[1]); m.l(so.outputs[0], mx.inputs['Factor'])
    else: mx.inputs['Factor'].default_value = 0
    m2 = m.n('ShaderNodeMix', data_type='RGBA'); m2.inputs['B'].default_value = (*baixo, 1); me = m.n('ShaderNodeMath', operation='LESS_THAN'); me.inputs[1].default_value = corte or 0; m.l(s.outputs['Z'], me.inputs[0]); m.l(me.outputs[0], m2.inputs['Factor']); m.l(mx.outputs['Result'], m2.inputs['A']); m.l(m2.outputs['Result'], m.b.inputs['Base Color']); m.p(Roughness=.95, Sheen_Weight=.12, Specular_IOR_Level=.15); return m.m
from mathutils import Vector
def poe(nome, tipo, loc, alvo, cor, w, **k):
    l = D.lights.new(nome, tipo); l.energy = w; l.color = cor
    for a, v in k.items(): setattr(l, a, v)
    o = D.objects.new(nome, l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(alvo) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
def camera(pos, alvo, lente, gira=0., exp=.2, foco=None):
    cam = D.cameras.new('c'); co = D.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = pos; co.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); co.rotation_euler[1] += math.radians(gira); cam.sensor_width = 36; cam.lens = lente
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = int(A.get('am', 40)); cy.use_denoising = False; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.max_bounces = 5; cy.diffuse_bounces = 2; cy.glossy_bounces = 2; cy.transparent_max_bounces = 10; cy.sample_clamp_indirect = 3; cy.sample_clamp_direct = 12
    rx = int(A.get('larg', 640)); sc.render.resolution_x = rx; sc.render.resolution_y = rx * 3 // 4; sc.render.resolution_percentage = 100; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(A.get('nuc', 4))
    sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'; sc.view_settings.exposure = float(A.get('exp', exp)); sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = SA + A.get('saida', 'teste') + '.png'
    bpy.ops.render.render(write_still=True); print('PRONTO')
