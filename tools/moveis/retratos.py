# retratos.py — a familia Moura e os antepassados, para os quadros da casa (roda dentro do Blender; depois tools/moveis/oleo.py pinta):
# MH_DADOS=<pasta data do MakeHuman> blender -b -P tools/moveis/retratos.py -- <pasta de saida> [nomes...]
# Corpo, idade, rosto, cabelo e roupa vem das pecas livres (CC0) do MakeHuman; cada pessoa tem o rosto sorteado pela propria semente.
import bpy, sys, os, json, math, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(AQ), 'pessoa')); import mh
D = mh.D; arg = sys.argv[sys.argv.index('--') + 1:]; SAI = arg[0]; pi = math.pi
liso = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def corpo(p):
    b = mh.malha(D + '/3dobjs/base.npz'); V = b['v'].copy(); sx = p['sexo']
    def soma(n, k):
        if abs(k) < 1e-4: return
        a = mh.alvo(n)
        if a is None: print('sem alvo', n); return
        V[a[0]] += a[1] * 1e-3 * k
    racas = p.get('raca', {'caucasian': 1}); peso = p.get('peso', 0) # -1 magro .. 1 gordo
    for a, ka in p['idade'].items():
        for r, kr in racas.items(): soma(f'macrodetails/{r}-{sx}-{a}', ka * kr)
        soma(f'macrodetails/universal-{sx}-{a}-averagemuscle-averageweight', ka * (1 - abs(peso)))
        if peso: soma(f'macrodetails/universal-{sx}-{a}-averagemuscle-{"maxweight" if peso > 0 else "minweight"}', ka * abs(peso))
    # rosto proprio: um pouco de cada forma, sorteado
    r = np.random.default_rng(p.get('sem', 1)); f = p.get('var', .55)
    for base, lados in (('head/head-scale-horiz', 'di'), ('head/head-scale-vert', 'di'), ('nose/nose-scale-horiz', 'di'), ('nose/nose-scale-vert', 'di'), ('nose/nose-scale-depth', 'di'), ('nose/nose-hump', 'di'), ('nose/nose-point-width', 'di'), ('nose/nose-nostrils-width', 'di'), ('mouth/mouth-scale-horiz', 'di'), ('mouth/mouth-lowerlip-height', 'di'), ('mouth/mouth-upperlip-height', 'di'), ('chin/chin-width', 'di'), ('chin/chin-height', 'di'), ('chin/chin-prominent', 'di'), ('chin/chin-bones', 'di')):
        k = (r.random() * 2 - 1) * f; n = base + ('-incr' if k > 0 else '-decr')
        if mh.alvo(n) is not None: soma(n, abs(k))
    for base in ('eyes/{}-eye-scale', 'eyes/{}-eye-height2', 'cheek/{}-cheek-bones', 'cheek/{}-cheek-volume'):
        k = (r.random() * 2 - 1) * f
        for l in 'lr':
            n = base.format(l) + ('-incr' if k > 0 else '-decr')
            if mh.alvo(n) is not None: soma(n, abs(k))
    for n, k in p.get('extras', []): soma(n, k)
    b['v'] = V; return b
def junta(b, n): i = b['nomes'].index('joint-' + n); return b['v'][np.unique(b['f'][b['g'] == i])].mean(0)
def gira(V, c, eixo, a):
    c0, s = np.cos(a), np.sin(a); d = V - c; o = d.copy()
    if eixo == 'z': o[:, 0] = d[:, 0] * c0 - d[:, 1] * s; o[:, 1] = d[:, 0] * s + d[:, 1] * c0
    elif eixo == 'y': o[:, 0] = d[:, 0] * c0 + d[:, 2] * s; o[:, 2] = -d[:, 0] * s + d[:, 2] * c0
    else: o[:, 1] = d[:, 1] * c0 - d[:, 2] * s; o[:, 2] = d[:, 1] * s + d[:, 2] * c0
    return o + c

IM = {}
def imagem(c, cor=True):
    k = (c, cor)
    if k not in IM: IM[k] = bpy.data.images.load(c); IM[k].colorspace_settings.name = 'sRGB' if cor else 'Non-Color'
    return IM[k]
def material(nome, difusa, tinta=(1, 1, 1), sat=1., val=1., rug=.5, sss=0, alfa=False, normal=None, spec=.4, lisa=None):
    m = bpy.data.materials.new(nome); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; t = N.new('ShaderNodeTexImage'); t.image = imagem(difusa); h = N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; x.inputs[7].default_value = (*tinta, 1)
    L.new(t.outputs['Color'], h.inputs['Color']); L.new(h.outputs['Color'], x.inputs[6]); L.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = rug; b.inputs['Specular IOR Level'].default_value = spec
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.010, .0035, .002); b.inputs['Subsurface Scale'].default_value = 1
    if lisa: x.inputs[0].default_value = 0; h.inputs['Value'].default_value = 0; L.remove(b.inputs['Base Color'].links[0]); b.inputs['Base Color'].default_value = (*lisa, 1)
    if alfa: L.new(t.outputs['Alpha'], b.inputs['Alpha'])
    if normal: n = N.new('ShaderNodeTexImage'); n.image = imagem(normal, False); q = N.new('ShaderNodeNormalMap'); L.new(n.outputs['Color'], q.inputs['Color']); L.new(q.outputs['Normal'], b.inputs['Normal'])
    return m
def mhmat(p):
    o = {}
    for l in open(p, errors='ignore'):
        w = l.split()
        if len(w) > 1 and w[0] in ('diffuseTexture', 'normalmapTexture'): o[w[0]] = os.path.join(os.path.dirname(p), w[1])
    return o
def malha(nome, V, F, UV, FUV, mat, sub=1): # metros, y para cima -> Blender
    F = [tuple(int(v) for v in (q if q[3] != q[0] and q[3] != q[2] else q[:3])) for q in F]; uv = []; me = bpy.data.meshes.new(nome); me.from_pydata([(float(v[0]), -float(v[2]), float(v[1])) for v in V], [], F)
    for q, f in zip(FUV, F): uv += [UV[int(q[k])] for k in range(len(f))]
    l = me.uv_layers.new(); l.data.foreach_set('uv', np.asarray(uv, np.float32).reshape(-1)); me.polygons.foreach_set('use_smooth', [True] * len(F)); me.materials.append(mat); ob = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(ob)
    if sub: s = ob.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return ob

def pessoa(p, x=0., z=0., vira=0.):
    b = corpo(p); V0 = b['v']; corpoF = b['g'] == 0; ids = np.unique(b['f'][corpoF]); y0 = V0[ids, 1].min(); esc = .1 * p.get('esc', 1); pontos = {}
    omb = {s: junta(b, s + '-shoulder') for s in 'lr'}; mao = {s: junta(b, s + '-hand') for s in 'lr'}; pesc = junta(b, 'neck'); cab = junta(b, 'head'); olho = {s: junta(b, s + '-eye') for s in 'lr'}
    def pose(V): # abaixa os bracos, gira e inclina a cabeca, vira o corpo
        V = V.copy()
        for s, sg in (('l', 1), ('r', -1)):
            if omb[s][0] * sg < 0: sg = -sg
            d = mao[s] - omb[s]; ang = math.atan2(abs(d[0]), -d[1]) - math.radians(p.get('braco', 9)); ax = d / np.linalg.norm(d); rel = V - omb[s]; tt = rel @ ax; fora = np.linalg.norm(rel - np.clip(tt, 0, None)[:, None] * ax, axis=1); e0 = np.linalg.norm(d) / 5.3; dentro = np.clip(abs(omb[s][0]) * .86 - V[:, 0] * sg, 0, None) * (tt > .2); w = liso(-.25 * e0, .85 * e0, tt) * (1 - liso(.74 * e0, 1.40 * e0, fora - .10 * np.clip(tt, 0, 3))) * (1 - liso(0, .45 * e0, dentro)); W = gira(V, omb[s], 'z', -sg * ang); V = V * (1 - w[:, None]) + W * w[:, None]
        a = math.radians(p.get('cabeca', 0)); ic = math.radians(p.get('inclina', 0)); w = liso(pesc[1] - .35, cab[1] + .35, V[:, 1]) * (np.abs(V[:, 0]) < 1.9)
        for e, q in (('y', a), ('z', ic)):
            if q: W = gira(V, cab if e == 'z' else pesc, e, q); V = V * (1 - w[:, None]) + W * w[:, None]
        V = V - [0, y0, 0]; V = gira(V, np.zeros(3), 'y', math.radians(vira)) * esc; return V + [x, 0, z]
    apaga = np.zeros(len(V0), bool); obs = []; roupas = [k for k in ('roupa',) if p.get(k)]
    for k in roupas: c = mh.mhclo(f'{D}/clothes/{p[k]}/{p[k]}.mhclo'); apaga[c['apaga']] = True
    VP = pose(V0); F = b['f'][corpoF]; U = b['fuv'][corpoF]; q = ~apaga[F].any(1); sk = p['pele']; t = sorted(f for f in os.listdir(f'{D}/skins/{sk}') if f.endswith('.mhmat') and 'special' not in f); mt = mhmat(f'{D}/skins/{sk}/{t[0]}')
    obs.append(malha('corpo', VP, F[q], b['uv'], U[q], material('pele', mt['diffuseTexture'], p.get('tomPele', (1, 1, 1)), p.get('satPele', .92), p.get('valPele', 1.), .50, .22, spec=.35)))
    def peca(cam, nome, mat, sub=1, giraOlho=None):
        c = mh.mhclo(cam + '.mhclo'); m = mh.malha(cam + '.npz'); W = mh.ajustar(c, V0)
        if giraOlho is not None: # olhos: cada globo vira para a camera
            for s in 'lr':
                e = W[:, 0] * np.sign(olho[s][0]) > 0; W[e] = gira(gira(W[e], olho[s], 'y', math.radians(giraOlho[0])), olho[s], 'x', math.radians(giraOlho[1]))
        obs.append(malha(nome, pose(W), m['f'], m['uv'], m['fuv'], mat, sub))
    mo = mhmat(f'{D}/eyes/materials/{p.get("olho", "brown")}.mhmat'); me = material('olho', mo['diffuseTexture'], rug=.08, alfa=True, spec=.8); peca(f'{D}/eyes/high-poly/high-poly', 'olhos', me, 1, (-(vira + p.get('cabeca', 0)) * .92 + p.get('olhar', 0), p.get('olharY', 0)))
    cc = p.get('corCabelo', (1, 1, 1)); so = p.get('sobrancelha', 'eyebrow001'); ms = material('sobr', f'{D}/eyebrows/{so}/{so}.png' if os.path.exists(f'{D}/eyebrows/{so}/{so}.png') else mhmat(f'{D}/eyebrows/{so}/{so}.mhmat')['diffuseTexture'], p.get('corSobr', cc), rug=.7, alfa=True); peca(f'{D}/eyebrows/{so}/{so}', 'sobr', ms, 0)
    ci = p.get('cilios', 'eyelashes01'); mc = [f for f in os.listdir(f'{D}/eyelashes/{ci}') if f.endswith('.png')][0]; peca(f'{D}/eyelashes/{ci}/{ci}', 'cilios', material('cil', f'{D}/eyelashes/{ci}/{mc}', rug=.7, alfa=True), 0)
    if p.get('cabelo'): h = p['cabelo']; mh1 = mhmat(f'{D}/hair/{h}/{h}.mhmat'); peca(f'{D}/hair/{h}/{h}', 'cabelo', material('cab', mh1['diffuseTexture'], cc, p.get('satCab', 1.), p.get('valCab', 1.), .42, alfa=True, spec=.5), 0)
    for k in roupas: r = p[k]; m1 = mhmat(f'{D}/clothes/{r}/{r}.mhmat'); peca(f'{D}/clothes/{r}/{r}', 'roupa', material('roupa', m1['diffuseTexture'], p.get('corRoupa', (1, 1, 1)), p.get('satRoupa', 1.), p.get('valRoupa', 1.), .85, normal=m1.get('normalmapTexture'), spec=.2, lisa=p.get('lisa')))
    if p.get('chapeu'): peca(f'{D}/clothes/fedora01/fedora', 'chapeu', material('chap', mhmat(f'{D}/clothes/fedora01/materials/' + sorted(f for f in os.listdir(f'{D}/clothes/fedora01/materials') if f.endswith('.mhmat'))[0])['diffuseTexture'], p.get('corChapeu', (.5, .45, .4)), rug=.9, spec=.1))
    q = V0[ids]; q = q[(np.abs(q[:, 0]) < .06) & (q[:, 1] > olho['l'][1] - 1.35) & (q[:, 1] < olho['l'][1] + .1)]; q = q[q[:, 2] > olho['l'][2] - .3]; q = q[np.argsort(-q[:, 1])]; ys = np.linspace(q[0, 1], q[-1, 1], 90); zs = np.array([max([z for x, y, z in q if abs(y - yy) < .035] or [np.nan]) for yy in ys]); zs = np.interp(np.arange(90), np.arange(90)[~np.isnan(zs)], zs[~np.isnan(zs)]); nariz = int(np.argmax(zs[:60])); i = nariz
    while i < 86 and zs[i + 1] <= zs[i] + 1e-6: i += 1
    base = i; j = i
    while j < 86 and zs[j + 1] >= zs[j] - 1e-6: j += 1
    lab = np.array([0, ys[j], zs[j]]); filt = np.array([0, ys[base], zs[base]])
    P = pose(np.array([olho['l'], olho['r'], lab, filt, cab, pesc])); g = lambda n: P[n]; return dict(olhoE=P[0], olhoD=P[1], boca=P[2], queixo=P[3], cab=P[4], pesc=P[5], olhoL=float(np.linalg.norm(P[0] - P[1])))

# ---------- quem e quem ----------
ART = dict(sexo='male', idade={'young': .68, 'old': .32}, sem=7, pele='middleage_caucasian_male', cabelo='short02', corCabelo=(.34, .22, .15), roupa='male_elegantsuit01', olho='brown', sobrancelha='eyebrow012', corSobr=(.3, .2, .14), extras=[('nose/nose-hump-incr', .5), ('chin/chin-width-incr', .4)], peso=.12)
HEL = dict(sexo='female', idade={'young': .74, 'old': .26}, sem=12, pele='middleage_caucasian_female', cabelo='long01', corCabelo=(.62, .42, .30), roupa='female_elegantsuit01', olho='green', sobrancelha='eyebrow006', corSobr=(.35, .24, .16), lisa=(.17, .018, .022), var=.4)
CLA = dict(sexo='female', idade={'child': .88, 'baby': .12}, sem=21, pele='young_caucasian_female', cabelo='long01', corCabelo=(1.7, 1.25, .85), roupa='female_elegantsuit01', olho='green', sobrancelha='eyebrow010', corSobr=(.5, .34, .22), var=.3, lisa=(.020, .034, .085)) # vestido azul-escuro: de longe e em sepia nunca pode ficar da cor da pele
DAV = dict(sexo='male', idade={'child': .96, 'baby': .04}, sem=33, pele='young_caucasian_male', cabelo='short02', corCabelo=(.75, .55, .42), roupa='male_casualsuit03', olho='brown', sobrancelha='eyebrow005', corSobr=(.35, .24, .16), var=.35, satRoupa=.2, lisa=(.05, .07, .10))
AVO = dict(sexo='male', idade={'old': .86, 'young': .14}, sem=41, pele='old_caucasian_male', cabelo='short04', corCabelo=(5., 4.8, 4.4), satCab=0, valCab=2.2, roupa='male_elegantsuit01', olho='grey', sobrancelha='eyebrow009', corSobr=(2.5, 2.4, 2.2), peso=-.35)
AVA = dict(sexo='female', idade={'old': .90, 'young': .10}, sem=52, pele='old_caucasian_female', cabelo='ponytail01', corCabelo=(3.0, 2.9, 2.7), satCab=0, valCab=1.5, roupa='female_elegantsuit01', olho='grey', sobrancelha='eyebrow010', corSobr=(1.8, 1.8, 1.7), lisa=(.018, .016, .017), peso=-.2)
BIS = dict(sexo='male', idade={'old': .55, 'young': .45}, sem=63, pele='middleage_caucasian_male', cabelo='short01', corCabelo=(1.2, .9, .7), roupa='male_elegantsuit01', olho='ice', sobrancelha='eyebrow009', corSobr=(.4, .3, .22), chapeu=1, peso=.25)
TIA = dict(sexo='female', idade={'young': .92, 'old': .08}, raca={'african': .8, 'caucasian': .2}, sem=74, pele='young_african_female', cabelo='afro01', roupa='female_elegantsuit01', olho='brown', sobrancelha='eyebrow006', lisa=(.05, .16, .13), valPele=1.35)
TIO = dict(sexo='male', idade={'young': .85, 'old': .15}, raca={'african': .55, 'caucasian': .45}, sem=85, pele='middleage_african_male', cabelo='short04', roupa='male_casualsuit05', olho='brown', sobrancelha='eyebrow008', valPele=1.2, satRoupa=.4)
MOCA = dict(sexo='female', idade={'young': 1.}, sem=96, pele='young_caucasian_female', cabelo='bob01', corCabelo=(1.6, 1.0, .7), roupa='female_elegantsuit01', olho='deepblue', sobrancelha='eyebrow003', corSobr=(.35, .24, .16), lisa=(.09, .12, .20), var=.45)
JOV = lambda p, i: dict(p, idade={'young': 1 - i, 'old': i}) if i else dict(p, idade={'young': 1.})
q = lambda p, **k: dict(p, **k)
CENAS = { # nome: ([(pessoa, x, z, vira)], topo, altura do quadro, luz)
    'familia': ([(q(ART, cabeca=-6), -.16, -.20, 14), (q(HEL, cabeca=8, inclina=-2), .20, -.08, -18), (q(CLA, cabeca=3), .00, .26, 4)], 1.86, .92), 'casal': ([(q(JOV(ART, .06), cabeca=-8, sem=7), -.17, -.06, 18), (q(JOV(HEL, 0), cabeca=10, lisa=(.022, .060, .044)), .19, .04, -22)], 1.92, .86), 'mae': ([(q(HEL, cabeca=6, inclina=3), .12, -.10, -14), (q(CLA, cabeca=-4, inclina=-3), -.17, .16, 10)], 1.78, 1.02),
    'artur': ([(q(ART, cabeca=-14), 0, 0, 30)], None, .66), 'helena': ([(q(HEL, cabeca=12), 0, 0, -28)], None, .62), 'clara': ([(q(CLA, cabeca=0, olharY=0), 0, 0, 0)], None, .54),
    'avo': ([(q(AVO, cabeca=-16), 0, 0, 34)], None, .66), 'ava': ([(q(AVA, cabeca=14), 0, 0, -30)], None, .60), 'bisavo': ([(q(BIS, cabeca=-10), 0, 0, 24)], None, .72), 'tia': ([(q(TIA, cabeca=12, inclina=2), 0, 0, -26)], None, .66), 'tio': ([(q(TIO, cabeca=-12), 0, 0, 28)], None, .66), 'moca': ([(q(MOCA, cabeca=18, inclina=3), 0, 0, -44)], None, .62), 'menino': ([(q(DAV, cabeca=-6), 0, 0, 14)], None, .54), 'irmaos': ([(q(CLA, cabeca=-5), -.15, .06, 12), (q(DAV, cabeca=5, sem=35), .16, 0, -12)], 1.50, .84),
}
W, H = 700, 912
def cena(nome):
    IM.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = int(os.environ.get('AMOSTRAS', 56)); s.cycles.use_denoising = False; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 24; s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = W, H; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.cycles.sample_clamp_indirect = 3
    gente, topo, alt = CENAS[nome]; L = [pessoa(*g) for g in gente]
    if topo is None: topo = L[0]['cab'][1] + alt * .335
    cy = topo - alt / 2; cx = 0 if len(gente) > 1 else float(L[0]['cab'][0]) * .8; dist = 3.2; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); s.camera = cam; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 24; cam.data.lens = 24 * dist / alt; cam.location = (cx, -dist, cy + .06); cam.rotation_euler = (pi / 2 - .06 / dist, 0, 0)
    def luz(t, pos, e, cor, tam): o = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); o.data.energy = e; o.data.color = cor; o.data.size = tam; o.location = pos; bpy.context.collection.objects.link(o); d = np.array([cx, 0, cy + alt * .15]) - np.array(pos); import mathutils; o.rotation_euler = mathutils.Vector(d).to_track_quat('-Z', 'Y').to_euler()
    luz('chave', (cx - 1.25, -1.35, cy + 1.05), 62, (1, .86, .68), .55); luz('contra', (cx + 1.3, .9, cy + .7), 26, (.75, .85, 1), .7); luz('enche', (cx + 1.6, -2.2, cy - .1), 7, (1, .9, .8), 1.6)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .042, .032, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .5
    s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = os.path.join(SAI, nome + '.png'); bpy.context.view_layer.update(); bpy.ops.render.render(write_still=True)
    from bpy_extras.object_utils import world_to_camera_view as proj; import mathutils
    def px(v): u = proj(s, cam, mathutils.Vector((v[0], -v[2], v[1]))); return [round(u.x * W, 1), round((1 - u.y) * H, 1)]
    json.dump([{k: (px(v) if not isinstance(v, float) else v * H / alt) for k, v in l.items()} for l in L], open(os.path.join(SAI, nome + '.json'), 'w'))
for n in (arg[1:] or list(CENAS)): cena(n); print('## ok', n)
