# simula.py — a parede de tijolos do porao caindo de verdade (fisica do Blender, sem janela).
# uso: blender -b -P tools/parede/simula.py -- saida.json
# Espaco: x ao longo da parede, y para cima, z+ para o porao (quem quebra), z- para a passagem escondida.
# (no Blender: X = x, Y = -z, Z = y)
import bpy, sys, json, math, random
from mathutils import Matrix, Quaternion, Vector, Euler
SAIDA = sys.argv[sys.argv.index('--') + 1]
FPS, SUB = 60, 14
L, H, D, J = 0.215, 0.065, 0.105, 0.012            # tijolo (comprimento, altura, fundo) e a junta de massa
LIN, CEL = 26, L + J                               # fiadas; passo na horizontal
W = J + 7 * CEL + (CEL / 2 - J) + J                # largura do vao: 7 inteiros e um meio
ZC = 0.100 - D / 2                                 # a face da frente fica 3 cm para dentro da parede do porao
MEIO = CEL / 2 - J
R = random.Random(41)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS; sc.gravity = (0, 0, -9.81)
bpy.ops.rigidbody.world_add(); rw = sc.rigidbody_world; rw.substeps_per_frame = SUB; rw.solver_iterations = 24
col = bpy.data.collections.new('corpos'); sc.collection.children.link(col); rw.collection = col
P = lambda x, y, z: Vector((x, -z, y))             # palco -> Blender

def malha(nome, vs, fs):
    m = bpy.data.meshes.new(nome); m.from_pydata(vs, [], fs); m.update(); return m
def caixa(nome, sx, sy, sz):                       # sx em x, sy em y (altura), sz em z (fundo)
    a, b, c = sx / 2, sz / 2, sy / 2
    v = [(-a, -b, -c), (a, -b, -c), (a, b, -c), (-a, b, -c), (-a, -b, c), (a, -b, c), (a, b, c), (-a, b, c)]
    return malha(nome, v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
# pedaco de tijolo quebrado: o corte e torto (a face de fora do corte anda com a altura e o fundo)
CORTE = 0.055                                      # fracao: o pedaco A vai de -0.5 L a +0.055 L
def pedaco(nome, lado):
    a, b, c = L / 2, D / 2, H / 2; k = CORTE * L; vs = []
    f = lambda y, z: k + 0.011 * (y / b) - 0.006 * (z / c)     # onde o corte passa (y de Blender = -z)
    x0 = -a if lado == 0 else None
    cen = (-a + k) / 2 if lado == 0 else (a + k) / 2
    for z in (-c, c):
        for y in (-b, b):
            if lado == 0: vs += [(-a - cen, y, z), (f(y, z) - 0.0008 - cen, y, z)]
            else: vs += [(f(y, z) + 0.0008 - cen, y, z), (a - cen, y, z)]
    return malha(nome, vs, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]), cen
M = {'i': caixa('i', L, H, D), 'm': caixa('m', MEIO, H, D)}
MA, CA = pedaco('a', 0); MB, CB = pedaco('b', 1)

def corpo(nome, me, loc, rot=None, tipo='ACTIVE', forma='BOX', massa=2.6, atrito=0.72, quica=0.10):
    o = bpy.data.objects.new(nome, me); col.objects.link(o); o.location = loc
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rot or Quaternion((1, 0, 0, 0))
    b = o.rigid_body
    if b is None:
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(); o.select_set(False); b = o.rigid_body
    b.type = tipo; b.collision_shape = forma; b.friction = atrito; b.restitution = quica; b.use_margin = True; b.collision_margin = 0.0012
    if tipo == 'ACTIVE': b.mass = massa; b.linear_damping = 0.05; b.angular_damping = 0.22
    return o

# ---------- o lugar: chao, paredes do porao e da passagem, e quem nao pode levar tijolada (o Davi) ----------
def fixo(nome, sx, sy, sz, x, y, z, rot=None): return corpo(nome, caixa(nome, sx, sy, sz), P(x, y, z), rot, 'PASSIVE')
fixo('chaoPorao', 6, 0.2, 4, 0, -0.1, 2.13); fixo('chaoNicho', 2.6, 0.2, 3.2, 0, -0.085, -1.47)
fixo('pe', W, 0.2, 0.26, 0, -0.1, 0)
fixo('ladoE', 1.2, 3, 0.26, -W / 2 - 0.6, 1.5, 0); fixo('ladoD', 1.2, 3, 0.26, W / 2 + 0.6, 1.5, 0); fixo('cima', W, 0.9, 0.26, 0, 2.03 + 0.45, 0)
fixo('nichoE', 0.2, 2.6, 3.0, -1.22, 1.3, -1.6); fixo('nichoD', 0.2, 2.6, 3.0, 1.22, 1.3, -1.6)
fixo('davi', 0.62, 1.0, 0.66, -0.66, 0.5, -1.62)

# ---------- os tijolos ----------
def dentro(x, y):                                  # o buraco final: porta torta, com soleira de duas fiadas
    if y < 0.165: return False
    m = 0.585 + 0.03 * math.sin(y * 9.0)
    if y > 1.02:
        q = (y - 1.02) / 0.66
        if q >= 1: return False
        m *= math.sqrt(1 - q * q)
    return -m - 0.02 < x < m + 0.03
T = []                                             # todos os corpos: tipo, posicao, giro, grupo (quando cai)
for r in range(LIN):
    par = r % 2 == 0
    for c in range(8):
        meio = (c == 7) if par else (c == 0)
        comp = MEIO if meio else L
        x0 = -W / 2 + J + (c * CEL if par else (0 if c == 0 else CEL / 2 + (c - 1) * CEL))
        x = x0 + comp / 2; y = J + H / 2 + r * (H + J)
        onda = 0.0035 * math.sin(x * 3.1 + r * 0.35) + R.uniform(-0.0012, 0.0012)
        loc = P(x + R.uniform(-0.0016, 0.0016), y + onda, ZC + R.uniform(-0.0045, 0.0045))
        rot = Euler((R.uniform(-0.018, 0.018), R.uniform(-0.010, 0.010), R.uniform(-0.016, 0.016))).to_quaternion()
        T.append({'k': 'm' if meio else 'i', 'r': r, 'c': c, 'x': x, 'y': y, 'loc': loc, 'rot': rot, 'cai': dentro(x, y), 'g': -1})
perto = lambda q, cx, cy, ex=1.0: math.hypot((q['x'] - cx) / ex, q['y'] - cy)
cai = [q for q in T if q['cai']]
p0 = min((q for q in cai if q['k'] == 'i'), key=lambda q: perto(q, 0.05, 1.05)); p0['g'] = 0
def marca(g, cx, cy, raio, ex=1.35):
    for q in cai:
        if q['g'] < 0 and perto(q, cx, cy, ex) < raio * R.uniform(0.88, 1.12): q['g'] = g
C0 = (p0['x'], p0['y']); GOLPES = [(1, 3.35, C0[0] - 0.02, C0[1] + 0.02), (2, 4.55, C0[0] - 0.17, C0[1] + 0.13), (3, 6.0, C0[0] + 0.17, C0[1] - 0.03), (4, 7.2, C0[0] - 0.02, C0[1] + 0.31), (5, 8.95, 0.0, 0.62)]
marca(1, GOLPES[0][2], GOLPES[0][3], 0.155); marca(2, GOLPES[1][2], GOLPES[1][3], 0.235); marca(3, GOLPES[2][2], GOLPES[2][3], 0.27); marca(4, GOLPES[3][2], GOLPES[3][3], 0.22)
topo = [q for q in cai if q['g'] < 0 and q['y'] > 1.36]; topo.sort(key=lambda q: -q['y'])
tarde = [topo[2], topo[7], topo[4]] if len(topo) > 8 else topo[:3]
for n, q in enumerate(tarde): q['g'] = 6 + n
for q in cai:
    if q['g'] < 0: q['g'] = 5
TARDE = {6: 10.2, 7: 11.3, 8: 12.5}

corpos = []
def solta(o, q, t0, vel, gira, pre=None):          # fica preso ate t0; nos ultimos quadros ja vem andando (a fisica herda a velocidade)
    f0 = int(round(t0 * FPS)) + 1; b = o.rigid_body; b.kinematic = True; b.keyframe_insert('kinematic', frame=1); b.keyframe_insert('kinematic', frame=f0)
    b.kinematic = False; b.keyframe_insert('kinematic', frame=f0 + 1)
    for cv in o.animation_data.action.fcurves:
        for kp in cv.keyframe_points: kp.interpolation = 'CONSTANT'
    base, br = o.location.copy(), o.rotation_quaternion.copy(); o.keyframe_insert('location', frame=1); o.keyframe_insert('rotation_quaternion', frame=1)
    if pre:
        for (tt, dl, dr) in pre:
            o.location = base + dl; o.rotation_quaternion = dr @ br; ff = max(2, int(round(tt * FPS)) + 1); o.keyframe_insert('location', frame=ff); o.keyframe_insert('rotation_quaternion', frame=ff)
        base, br = o.location.copy(), o.rotation_quaternion.copy()
    o.location = base; o.rotation_quaternion = br; o.keyframe_insert('location', frame=f0 - 2); o.keyframe_insert('rotation_quaternion', frame=f0 - 2)
    dt = 2 / FPS; o.location = base + vel * dt; w = Vector(gira); a = w.length * dt; o.rotation_quaternion = (Quaternion(w.normalized(), a) @ br) if a > 1e-6 else br
    o.keyframe_insert('location', frame=f0); o.keyframe_insert('rotation_quaternion', frame=f0)
    for cv in o.animation_data.action.fcurves:
        if 'kinematic' not in cv.data_path:
            for kp in cv.keyframe_points: kp.interpolation = 'LINEAR'
    # quem ainda nao caiu volta para o lugar exato no quadro 1
def vetor(q, g):
    if g == 0: return P(0.05, 0.35, 0.95) - Vector((0, 0, 0)), (6.0, 0.6, 1.0)
    n, t0, cx, cy = GOLPES[g - 1] if g <= 5 else (g, 0, 0, 0)
    d = perto(q, cx, cy, 1.3); dx = (q['x'] - cx)
    if g == 5:                                     # o chute: empurra a parte de baixo para dentro; a de cima desaba sozinha
        if q['y'] > 0.98: return P(R.uniform(-0.12, 0.12), R.uniform(-0.35, 0.0), R.uniform(-0.45, 0.55)), (R.uniform(-2.5, 2.5), R.uniform(-1, 1), R.uniform(-1.5, 1.5))
        f = max(0.30, 1 - d / 0.66); return P(dx * 1.5 + R.uniform(-0.3, 0.3), R.uniform(0.0, 0.7) * f, -(1.1 + 3.4 * f) * R.uniform(0.75, 1.15)), (R.uniform(-7, 3), R.uniform(-3, 3), R.uniform(-3, 3))
    if g >= 6: return P(R.uniform(-0.1, 0.1), -0.1, R.uniform(-0.15, 0.5)), (R.uniform(-3, 3), R.uniform(-1, 1), R.uniform(-2, 2))
    f = max(0.22, 1 - d / 0.40); volta = R.random() < (0.10 if g == 1 else 0.24)
    vz = (0.7 + 0.5 * R.random()) if volta else -(0.8 + 2.6 * f) * R.uniform(0.8, 1.2)
    return P(dx * 2.2 + R.uniform(-0.3, 0.3), R.uniform(-0.1, 0.7) * f, vz), (R.uniform(-8, 5), R.uniform(-4, 4), R.uniform(-4, 4))
def quando(q, g):
    if g == 0: return 1.05
    if g in TARDE: return TARDE[g]
    n, t0, cx, cy = GOLPES[g - 1]; d = perto(q, cx, cy, 1.3)
    if g == 5 and q['y'] > 0.98: return t0 + 0.10 + 0.42 * (q['y'] - 0.98) / 0.7 + R.uniform(0, 0.14)
    if g in (2, 3, 4) and q['y'] > cy + 0.16: return t0 + 0.06 + R.uniform(0.0, 0.22)
    return t0 + min(0.05, d * 0.10)
quebra = 0
for q in T:
    g = q['g']
    if g < 0:
        o = corpo('t', M[q['k']], q['loc'], q['rot'], 'PASSIVE'); corpos.append((o, q, q['k'], None)); continue
    vel, gira = vetor(q, g); t0 = quando(q, g)
    parte = q['k'] == 'i' and g in (1, 2, 3, 4) and R.random() < (0.5 if g < 4 else 0.22)
    if parte:
        quebra += 1
        for lado, me, cen in ((0, MA, CA), (1, MB, CB)):
            loc = q['loc'] + q['rot'] @ Vector((cen, 0, 0)); o = corpo('p', me, loc, q['rot'], 'ACTIVE', 'CONVEX_HULL', 1.3)
            s = -1 if lado == 0 else 1; vv = vel * R.uniform(0.8, 1.15) + Vector((s * R.uniform(0.1, 0.6), 0, R.uniform(-0.1, 0.35)))
            solta(o, q, t0, vv, (gira[0] * R.uniform(0.6, 1.4), gira[1] + s * R.uniform(0, 4), gira[2] + s * R.uniform(-4, 4))); corpos.append((o, q, 'ab'[lado], t0))
    else:
        o = corpo('t', M[q['k']], q['loc'], q['rot'], 'ACTIVE', 'BOX', 2.6 if q['k'] == 'i' else 1.25)
        pre = None
        if g == 0:                                 # a alavanca: o tijolo mexe, sai aos poucos torto e pula fora
            z = lambda d, a, b: (P(0, 0.0, d), Quaternion((0, 0, 1), -a) @ Quaternion((1, 0, 0), b))  # (a ponta da direita sai primeiro: e ali que entra o pe de cabra)
            pre = [(0.16, *z(0, 0, 0)), (0.26, *z(0.010, 0.05, 0.02)), (0.36, *z(0.006, 0.02, 0.0)), (0.50, *z(0.024, 0.09, 0.03)), (0.60, *z(0.020, 0.05, 0.02)), (0.76, *z(0.050, 0.12, 0.05)), (0.86, *z(0.056, 0.10, 0.05)), (1.0, *z(0.088, 0.13, 0.08))]
        solta(o, q, t0, vel, gira, pre); corpos.append((o, q, q['k'], t0))
FIM = 14.2; NF = int(FIM * FPS); sc.frame_start = 1; sc.frame_end = NF; rw.point_cache.frame_start = 1; rw.point_cache.frame_end = NF
print('tijolos', len(T), 'caem', len(cai), 'quebram', quebra, 'corpos', len(corpos), {g: sum(1 for q in cai if q['g'] == g) for g in range(9)})

mov = [i for i, c in enumerate(corpos) if c[3] is not None]; traj = {i: [] for i in mov}
for f in range(1, NF + 1):
    sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
    for i in mov:
        m = corpos[i][0].evaluated_get(dg).matrix_world; p = m.translation; q = m.to_quaternion(); traj[i].append((p.x, p.y, p.z, q.w, q.x, q.y, q.z))
# Blender (x, -z, y) -> palco: posicao (x, z, -y); o giro troca os eixos do mesmo jeito
cv = lambda p: (p[0], p[2], -p[1]); cq = lambda w, x, y, z: (x, z, -y, w)
out = {'L': L, 'H': H, 'D': D, 'J': J, 'W': W, 'ZC': ZC, 'corte': CORTE, 'fps': FPS, 'golpes': GOLPES, 'p0': [p0['x'], p0['y']], 'tarde': TARDE, 'corpos': [], 'traj': []}
for i, (o, q, k, t0) in enumerate(corpos):
    loc = q['loc'] + (q['rot'] @ Vector((CA if k == 'a' else CB, 0, 0)) if k in 'ab' else Vector((0, 0, 0)))
    out['corpos'].append({'k': k, 'r': q['r'], 'c': q['c'], 'g': q['g'], 'p': cv(loc), 'q': cq(*q['rot']), 't0': t0, 'n': traj and (mov.index(i) if t0 is not None else -1)})
for i in mov: out['traj'].append([list(cv(a[:3])) + list(cq(*a[3:])) for a in traj[i]])
json.dump(out, open(SAIDA, 'w'))
fim = [t[-1] for t in out['traj']]; print('fim: z min %.2f max %.2f  y max %.2f' % (min(p[2] for p in fim), max(p[2] for p in fim), max(p[1] for p in fim)))
print('para fora (z>0.13):', sum(1 for p in fim if p[2] > 0.13), 'para dentro (z<-0.13):', sum(1 for p in fim if p[2] < -0.13), 'na soleira:', sum(1 for p in fim if -0.13 <= p[2] <= 0.13))
