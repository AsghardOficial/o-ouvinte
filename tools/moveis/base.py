# base.py — oficina dos objetos da casa (roda dentro do Blender: blender -b -P tools/moveis/gerar.py -- nome nome ...)
# Uma peca = (V (n,3), F (m,3), U (m,3,2)): vertices em metros (y para cima, frente = +z), triangulos e a textura por canto.
# A textura vai em METROS (u = ao longo do veio da madeira), entao toda tabua tem o veio do mesmo tamanho; no atlas, 0..1.
import sys, os, math, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(os.path.dirname(AQ), 'carro'))
from math import pi, sin, cos, sqrt, exp, atan2, radians, hypot
import malha as M
from malha import V3, norm, lerp, suave, rx, ry, rz, catmull, cantos, reamostra, ret, circ
R = np.random.default_rng(7)

def degrau(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) # 0 em a, 1 em b (a pode ser maior que b)

# ---------- textura ----------
def uvcaixa(V, F, veio=None, giro=0): # projeta cada face pelo eixo dominante; o veio corre no lado mais comprido
    V = np.asarray(V, float); F = np.asarray(F, int); d = V.max(0) - V.min(0); veio = int(np.argmax(d)) if veio is None else veio
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); e = np.argmax(np.abs(n), 1); U = np.zeros((len(F), 3, 2)); of = R.random(2) * 3
    for k in range(3):
        i = np.nonzero(e == k)[0]
        if not len(i): continue
        o = [q for q in range(3) if q != k]; a = veio if veio != k else (o[0] if d[o[0]] >= d[o[1]] else o[1]); b = o[0] if o[1] == a else o[1]; P = V[F[i]]; U[i, :, 0] = P[:, :, a]; U[i, :, 1] = P[:, :, b]
    return U + of
def P(p, veio=None): return p if len(p) == 3 else (p[0], p[1], uvcaixa(p[0], p[1], veio))
def mv(p, t=(0, 0, 0), R=None, s=None): # move, gira, estica
    q = M.move((p[0], np.arange(len(p[1]) * 3).reshape(-1, 3)), t, R, s); i = q[1].reshape(-1); f = np.asarray(p[1]).reshape(-1)[i].reshape(-1, 3); return (q[0], f, np.asarray(p[2]).reshape(-1, 2)[i].reshape(-1, 3, 2)) if len(p) == 3 else (q[0], f)
def junta(*ps):
    V, F, U, n = [], [], [], 0
    for p in ps: p = P(p); V.append(p[0]); F.append(np.asarray(p[1]) + n); U.append(p[2]); n += len(p[0])
    return np.concatenate(V), np.concatenate(F), np.concatenate(U)
def vira(p): return (p[0], p[1][:, ::-1], p[2][:, ::-1]) if len(p) == 3 else (p[0], p[1][:, ::-1])
def esp(p): return vira((p[0] * np.array([-1, 1, 1.]),) + tuple(p[1:]))
def dobra(p, k): p = P(p); return p[0], p[1], p[2] * k

# ---------- formas (com a textura certa em cada uma) ----------
def grade(G, u, v, fu=False, fv=False, vira_=False): # u: (nu[+1],) ou (nu[+1], nv[+1]); idem v — os fechados tem um a mais
    nu, nv = G.shape[:2]; V = G.reshape(-1, 3); a, b = (nu if fu else nu - 1), (nv if fv else nv - 1); u, v = np.asarray(u, float), np.asarray(v, float)
    u = np.repeat(u[:, None], b + 1, 1) if u.ndim == 1 else u; v = np.repeat(v[None], a + 1, 0) if v.ndim == 1 else v; I, J = np.meshgrid(np.arange(a), np.arange(b), indexing='ij'); I, J = I.reshape(-1), J.reshape(-1)
    c = [(I, J), (I + 1, J), (I + 1, J + 1), (I, J + 1)]; q = np.stack([(i % nu) * nv + (j % nv) for i, j in c], 1); t = np.stack([np.stack([u[i, j], v[i, j]], -1) for i, j in c], 1)
    d = (np.linalg.norm(V[q[:, 0]] - V[q[:, 2]], axis=1) <= np.linalg.norm(V[q[:, 1]] - V[q[:, 3]], axis=1) + 1e-9); A = np.where(d[:, None], [0, 1, 2], [0, 1, 3]); B = np.where(d[:, None], [0, 2, 3], [1, 2, 3]); L = np.arange(len(q))[:, None]
    F = np.concatenate([q[L, A], q[L, B]]); U = np.concatenate([t[L, A], t[L, B]])
    if vira_: F, U = F[:, ::-1], U[:, ::-1]
    ar = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); k = ar > 1e-13; return V, F[k], U[k]
def comp(C): return np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
def torno(perfil, n=24, eixo='y', a0=0, a1=2 * pi, liso=None): # perfil [(raio, altura)] de baixo para cima; veio na altura
    p = np.asarray(perfil, float); p = suaviza(p, liso) if liso else p; fech = abs(a1 - a0 - 2 * pi) < 1e-6; a = np.linspace(a0, a1, n, endpoint=False) if fech else np.linspace(a0, a1, n)
    G = np.stack([np.cos(a)[:, None] * p[None, :, 0], np.broadcast_to(p[None, :, 1], (len(a), len(p))), -np.sin(a)[:, None] * p[None, :, 0]], -1); rm = max(.004, float(np.abs(p[:, 0]).max()) * .8)
    aa = np.linspace(a0, a1, n + 1) if fech else a; q = grade(G, aa * rm, comp(p), fech, False); q = (q[0], q[1], q[2][:, :, ::-1] + R.random(2) * 3)
    E = {'y': np.eye(3), 'x': np.array([[0, 1, 0], [-1, 0, 0], [0, 0, 1.]]), 'z': np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]])}[eixo]; return q[0] @ E.T, q[1], q[2]
def suaviza(p, n): return catmull(p, n) # perfil arredondado (n amostras por trecho)
def varrer(C, S, ref=(0, 1, 0), fech=False, tampas=True, esc=None): # leva a secao S pela curva C
    C, S = np.asarray(C, float), np.asarray(S, float); n = len(C); T = norm(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fech else norm(np.gradient(C, axis=0)); Rf = np.broadcast_to(np.asarray(ref, float), C.shape); A = norm(np.cross(Rf, T)); B = np.cross(T, A)
    e = np.ones(n) if esc is None else np.asarray(esc, float); e = np.broadcast_to(e[:, None] if e.ndim == 1 else e, (n, 2)); G = C[:, None] + S[None, :, :1] * A[:, None] * e[:, None, :1] + S[None, :, 1:] * B[:, None] * e[:, None, 1:]
    lu = comp(np.concatenate([C, C[:1]]) if fech else C); lv = comp(np.concatenate([S, S[:1]])) * float(e.mean()); q = grade(G, lu, lv, fech, True, True); q = (q[0], q[1], q[2] + R.random(2) * 3)
    if tampas and not fech:
        m = len(S); a = np.arange(m); t = np.stack([a, (a + 1) % m, np.full(m, m)], 1); st = np.concatenate([S, S.mean(0)[None]])
        for k, inv in ((0, True), (n - 1, False)): c = np.concatenate([G[k], G[k].mean(0)[None]]); f = t[:, ::-1] if inv else t; q = junta(q, (c, f, st[f]))
    return q
def tubo(C, r, n=8, fech=False, tampas=True):
    C = np.asarray(C, float); T = norm(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if fech else norm(np.gradient(C, axis=0)); up = np.zeros_like(C); u = V3(0, 1, 0) if abs(T[0][1]) < 0.9 else V3(1, 0, 0)
    for i in range(len(C)): u = u - T[i] * (u @ T[i]); u = u / np.linalg.norm(u); up[i] = u
    return varrer(C, circ(1, n), up, fech, tampas, esc=np.broadcast_to(np.asarray(r, float), len(C)))
def caixa(w, h, d, r=.004, seg=1, veio=None, corte=.22): # tabua com quina arredondada, dividida em pedacos (a sombra dos cantos fica no canto)
    dim = np.array([w, h, d], float); r = min(r, *(dim * .49)); H = dim / 2 - r; ps = []
    lin = []
    for k in range(3): m = max(1, int(round(2 * H[k] / corte))) if corte else 1; lin.append(np.linspace(-H[k], H[k], m + 1))
    g = np.tan(np.linspace(0, pi / 4, seg + 1))
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3
        def borda(L): return [(L[0], -t) for t in g[:0:-1]] + [(x, 0.) for x in L] + [(L[-1], t) for t in g[1:]]
        lu, lv = borda(lin[u]), borda(lin[v])
        for sg in (1, -1):
            G = np.zeros((len(lu), len(lv), 3)); n3 = np.zeros((len(lu), len(lv), 3)); n3[..., ax] = sg; n3[..., u] = np.array([t for _, t in lu])[:, None]; n3[..., v] = np.array([t for _, t in lv])[None]; n3 = norm(n3)
            G[..., ax] = sg * H[ax]; G[..., u] = np.array([x for x, _ in lu])[:, None]; G[..., v] = np.array([x for x, _ in lv])[None]; G = G + n3 * r; q = grade(G, np.arange(len(lu)), np.arange(len(lv)), vira_=sg < 0); ps.append(q[:2])
    V, F = M.junta(*ps); return V, F, uvcaixa(V, F, veio)
def cx(w, h, d, x=0, y=0, z=0, r=.004, seg=1, veio=None, corte=.22, Rt=None): return mv(caixa(w, h, d, r, seg, veio, corte), (x, y, z), Rt)
def moldura(per, w, h, n=1, fech=True): # perfil [(para fora, para frente)] corrido em volta de um retangulo w x h, com canto em meia-esquadria
    per = np.asarray(per, float); ps = []; c = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]; dg = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for k in range(4):
        a, b, da, db = np.array(c[k]), np.array(c[(k + 1) % 4]), np.array(dg[k]), np.array(dg[(k + 1) % 4]); t = np.linspace(0, 1, n + 1)
        G = np.zeros((n + 1, len(per), 3)); pa = a[None] + per[:, :1] * da; pb = b[None] + per[:, :1] * db; G[..., :2] = pa[None] * (1 - t[:, None, None]) + pb[None] * t[:, None, None]; G[..., 2] = per[None, :, 1]
        L = np.linalg.norm(b - a); q = grade(G, np.linspace(0, L, n + 1), comp(per)); ps.append((q[0], q[1], q[2] + R.random(2) * 3))
    return certo(junta(*ps))
def certo(q, eixo=2): # vira a pele se ela estiver do avesso (a frente aponta para +z, ou outro eixo)
    n = np.cross(q[0][q[1][:, 1]] - q[0][q[1][:, 0]], q[0][q[1][:, 2]] - q[0][q[1][:, 0]]); return q if n[:, eixo].sum() > 0 else vira(q)
def cornija(per, w, d, volta=True): # perfil [(para fora, altura)] nos lados e na frente de um movel (w x d); atras fica reto
    per = np.asarray(per, float); ps = []; cam = [((-w / 2, -d / 2), (-1, 0)), ((-w / 2, d / 2), (-1, 1)), ((w / 2, d / 2), (1, 1)), ((w / 2, -d / 2), (1, 0))]
    for k in range(3):
        (a, da), (b, db) = cam[k], cam[k + 1]; a, b, da, db = map(np.array, (a, b, da, db)); G = np.zeros((2, len(per), 3))
        for i, (c, e) in enumerate(((a, da), (b, db))): G[i, :, 0] = c[0] + per[:, 0] * e[0]; G[i, :, 2] = c[1] + per[:, 0] * e[1]; G[i, :, 1] = per[:, 1]
        L = np.linalg.norm(b - a); q = grade(G, [0, L], comp(per)); ps.append((q[0], q[1], q[2] + R.random(2) * 3))
    return junta(*ps)
def extruda(pts, d, r=0., furos=(), seg=2): # contorno fechado (x, y) com espessura d (centrado em z), quina chanfrada
    import bpy, bmesh
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(1e-4, d / 2 - r); cu.bevel_depth = r; cu.bevel_resolution = seg - 1; cu.offset = -r
    for c in [pts, *furos]:
        s = cu.splines.new('POLY'); s.points.add(len(c) - 1); s.use_cyclic_u = True
        for i, (x, y) in enumerate(c): s.points[i].co = (x, y, 0, 1)
    o = bpy.data.objects.new('c', cu); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles()
    V = np.array([v.co[:] for v in me.vertices]); F = np.array([t.vertices[:] for t in me.loop_triangles], int); o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); return V, F, uvcaixa(V, F)
def esfera(r, n=16, m=10): a = np.linspace(-pi / 2, pi / 2, m); return torno(np.stack([np.cos(a) * r, np.sin(a) * r], 1), n)
def bola(x, y, z, r, n=14, m=9, s=None): return mv(esfera(r, n, m), (x, y, z), s=s)
def superf(f, nu, nv, su=1, sv=1, vira_=False): # superficie f(u, v) -> (x, y, z), u e v de 0 a 1
    G = np.array([[f(u, v) for v in np.linspace(0, 1, nv)] for u in np.linspace(0, 1, nu)], float); return grade(G, np.linspace(0, su, nu), np.linspace(0, sv, nv), vira_=vira_)
def disco(r, n=20, x=0, y=0, z=0): # disco virado para +z com a textura 0..1
    a = np.linspace(0, 2 * pi, n, endpoint=False); V = np.concatenate([np.stack([np.cos(a) * r + x, np.sin(a) * r + y, np.full(n, z)], 1), [[x, y, z]]]); i = np.arange(n); F = np.stack([i, (i + 1) % n, np.full(n, n)], 1); t = np.concatenate([np.stack([np.cos(a), np.sin(a)], 1) / 2 + .5, [[.5, .5]]]); return V, F, t[F]
def retg(w, h, x=0, y=0, z=0): V = np.array([[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]]); F = np.array([[0, 1, 2], [0, 2, 3]]); t = np.array([[0, 0], [1, 0], [1, 1], [0, 1.]]); return V, F, t[F]
def noAtlas(p, reg, tam=2048): # leva a textura 0..1 para um retangulo (x0, y0, x1, y1 em pontos, y de cima para baixo) da folha
    x0, y0, x1, y1 = reg; U = np.clip(p[2], 0, 1); return p[0], p[1], np.stack([(x0 + 1 + U[..., 0] * (x1 - x0 - 2)) / tam, 1 - (y1 - 1 - U[..., 1] * (y1 - y0 - 2)) / tam], -1)
def frente(p, x0, y0, x1, y1): # textura 0..1 projetada de frente (plano xy)
    V = p[0][p[1]]; return p[0], p[1], np.stack([(V[..., 0] - x0) / (x1 - x0), (V[..., 1] - y0) / (y1 - y0)], -1)

# ---------- ruido ----------
def ruido(V, esc=1., of=0): from mathutils import noise, Vector; return np.array([noise.noise(Vector(tuple(v * esc + of))) for v in np.asarray(V, float)])
def fbm(V, esc=1., of=0, n=4): return sum(ruido(V, esc * 2 ** k, of + k * 7.3) / 2 ** k for k in range(n))

# ---------- escultura: junta formas, refaz a pele por cima e alisa ----------
def objeto(V, F, nome='o'):
    import bpy
    me = bpy.data.meshes.new(nome); me.from_pydata(np.asarray(V, float).tolist(), [], np.asarray(F, int).tolist()); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o); return o
def dados(o): # malha final de um objeto (com os modificadores)
    import bpy
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n = len(me.vertices); V = np.zeros(n * 3); me.vertices.foreach_get('co', V); F = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', F); e.to_mesh_clear(); return V.reshape(-1, 3), F.reshape(-1, 3)
def tira(o): import bpy; bpy.data.objects.remove(o, do_unlink=True)
def esculpe(pecas, voxel=.006, alisa=6, tris=3000, f=.6, deforma=None): # pecas fechadas -> uma pele so
    import bpy
    V, F = M.junta(*[(p[0], p[1]) for p in pecas]); o = objeto(V, F); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel
    if alisa: s = o.modifiers.new('s', 'SMOOTH'); s.iterations = alisa; s.factor = f
    V, F = dados(o); tira(o)
    if deforma: V = deforma(V)
    return reduz(V, F, tris)
def reduz(V, F, tris, uv=None): # menos triangulos sem perder a forma
    if len(F) <= tris: return V, F
    o = objeto(V, F); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / len(F); r = dados(o); tira(o); return r

# ---------- tecido ----------
def tecido(V, F4, colide, quadros=60, preso=None, massa=.35, rigido=.8, folga=.006, atrito=8, vento=None, ajuda=None, sub=8, encolhe=0, cost=None, press=0): # V, F4 (quads) -> V depois de cair (guarda o resultado: a mesma conta nao e refeita)
    import bpy, hashlib, tempfile
    h = hashlib.md5(); [h.update(np.round(np.asarray(a, float), 5).tobytes()) for a in [V, F4, *[c[0] for c in colide], preso if preso is not None else [0], [quadros, massa, rigido, folga, atrito, sub, encolhe, press]]]; cam = os.path.join(os.environ.get('PANOS', tempfile.gettempdir()), 'pano_' + h.hexdigest() + '.npy')
    if os.path.exists(cam): return np.load(cam)
    sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); sc.frame_start = 1; sc.frame_end = quadros + 1; sc.frame_set(1); objs = []
    for p in colide: c = objeto(p[0], p[1], 'col'); k = c.modifiers.new('c', 'COLLISION'); c.collision.thickness_outer = folga; c.collision.thickness_inner = .02; c.collision.cloth_friction = atrito; c.collision.use_culling = False; objs.append(c)
    o = objeto(V, F4, 'pano')
    if preso is not None: g = o.vertex_groups.new(name='p'); g.add([int(i) for i in preso], 1., 'REPLACE')
    m = o.modifiers.new('p', 'CLOTH'); s = m.settings; s.quality = sub; s.mass = massa; s.tension_stiffness = s.compression_stiffness = 15 * rigido; s.shear_stiffness = 5 * rigido; s.bending_stiffness = .5 * rigido; s.tension_damping = s.compression_damping = 5; s.shear_damping = 5; s.bending_damping = .5; s.air_damping = 1.; s.bending_model = 'ANGULAR'
    if encolhe: s.shrink_min = encolhe
    if press: s.use_pressure = True; s.uniform_pressure_force = press
    if preso is not None: s.vertex_group_mass = 'p'; s.pin_stiffness = 1
    c = m.collision_settings; c.collision_quality = 4; c.distance_min = folga; c.use_self_collision = True; c.self_distance_min = folga * .8; c.self_friction = 5; m.point_cache.frame_start = 1; m.point_cache.frame_end = quadros + 1
    for f in range(1, quadros + 2): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); me = e.to_mesh(); r = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', r); e.to_mesh_clear(); [tira(q) for q in [o, *objs]]; sc.frame_set(1); np.save(cam, r.reshape(-1, 3)); return r.reshape(-1, 3)

# ---------- normal por canto e uniao dos cantos iguais ----------
def fecha(V, F, U, C, ang): # -> vertices unicos (pos, normal, uv, cor) e indices
    k = np.round(V / 1e-5).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); Vs = V[i]; Fs = inv[F]; fn = np.cross(Vs[Fs[:, 1]] - Vs[Fs[:, 0]], Vs[Fs[:, 2]] - Vs[Fs[:, 0]]); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-12; F, U, Fs = F[ok], U[ok], Fs[ok]; fn = fn[ok] / ar[ok][:, None]; ar = ar[ok]; m = len(F); cv, cf = Fs.reshape(-1), np.repeat(np.arange(m), 3)
    def an(i): p, q, r = Vs[Fs[:, i]], Vs[Fs[:, (i + 1) % 3]], Vs[Fs[:, (i + 2) % 3]]; return np.arccos(np.clip((norm(q - p) * norm(r - p)).sum(1), -1, 1))
    w = np.stack([an(0), an(1), an(2)], 1).reshape(-1) * ar[cf]; o = np.argsort(cv, kind='stable'); cs = cv[o]; ini = np.searchsorted(cs, np.arange(len(Vs))); fim = np.searchsorted(cs, np.arange(len(Vs)), 'right'); N = np.zeros((3 * m, 3)); lim = cos(radians(ang)); val = fim - ini
    for g in np.unique(val):
        if g == 0: continue
        vs = np.nonzero(val == g)[0]; Cc = o[ini[vs][:, None] + np.arange(g)]; f = fn[cf[Cc]]; D = np.einsum('aik,ajk->aij', f, f) >= lim; N[Cc.reshape(-1)] = np.einsum('aij,ajk->aik', D * w[Cc][:, None, :], f).reshape(-1, 3)
    z = np.linalg.norm(N, axis=1) < 1e-20; N[z] = fn[cf[z]]; N = norm(N); cc = C[F.reshape(-1)]; uu = U.reshape(-1, 2); ch = np.concatenate([cv[:, None], np.round(N * 250).astype(np.int64), np.round(uu * 4096).astype(np.int64)], 1); _, i, inv = np.unique(ch, axis=0, return_index=True, return_inverse=True); return Vs[cv[i]], N[i], uu[i], cc[i], inv.reshape(-1, 3)

# ---------- um objeto da casa ----------
def srgb(h): h = h.lstrip('#'); c = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
NAFOLHA = {'gav4', 'atlas5', 'papel5', 'laca5'} # materiais que ja usam o desenho 0..1 da folha
class Movel:
    def __init__(s, nome, chao=0., teto=None, parede=None, solo=True, ao=1., alc=.6): s.nome = nome; s.p = []; s.chao = chao; s.parede = parede; s.solo = solo; s.ao = ao; s.alc = alc; s.extra = []; s.pontos = {}
    # g: 'fixo' ou o nome de um grupo que se mexe (com o eixo em s.pontos[g]); cor: '#hex' (tinta por cima do material) ou funcao(V) -> (n,3) linear
    def add(s, mat, peca, cor=None, ang=38, g='fixo', veio=None, atlas=False, ao=None): s.p.append(dict(m=mat, q=P(peca, veio), c=cor, a=ang, g=g, atlas=atlas or mat in NAFOLHA, ao=ao)); return s # ao: 0 = sem sombra de contato
    def par(s, mat, peca, **k): peca = P(peca); s.add(mat, peca, **k); return s.add(mat, esp(peca), **k)
    def ocupa(s, peca): s.extra.append(peca) # so para fazer sombra (nao aparece)
    def tris(s): return sum(len(q['q'][1]) for q in s.p)
    def sombra(s, raios=48):
        from mathutils.bvhtree import BVHTree; from mathutils import Vector
        Vs, Fs, n = [], [], 0
        for q in [*[(x['q'][0], x['q'][1]) for x in s.p if x['m'] != 'vidro'], *s.extra]: Vs.append(q[0]); Fs.append(np.asarray(q[1]) + n); n += len(q[0])
        if s.solo: Vs.append(np.array([[-6, s.chao, -6], [6, s.chao, -6], [6, s.chao, 6], [-6, s.chao, 6.]])); Fs.append(np.array([[0, 2, 1], [0, 3, 2]]) + n); n += 4
        if s.parede is not None: z = s.parede; Vs.append(np.array([[-6, -6, z], [6, -6, z], [6, 6, z], [-6, 6, z.real if hasattr(z, 'real') else z]], float)); Fs.append(np.array([[0, 1, 2], [0, 2, 3]]) + n)
        arv = BVHTree.FromPolygons(np.concatenate(Vs).tolist(), np.concatenate(Fs).tolist(), all_triangles=True); k = np.arange(raios) + .5; r = np.sqrt(k / raios); a = pi * (1 + 5 ** .5) * k; D0 = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - r * r)], 1); rc = arv.ray_cast; alc = s.alc
        def f(V, N):
            h = np.where(np.abs(N[:, :1]) < .8, [[1., 0, 0]], [[0, 1., 0]]); t = norm(np.cross(N, h)); b = np.cross(N, t); D = D0[None, :, :1] * t[:, None] + D0[None, :, 1:2] * b[:, None] + D0[None, :, 2:] * N[:, None]; O = V + N * .003; out = np.zeros(len(V))
            for i in range(len(V)):
                o = Vector(O[i]); x = 0.
                for d in D[i].tolist():
                    q = rc(o, d, alc)[3]; x += 1. if q is None else min(1., q / alc) ** .8
                out[i] = x / raios
            return out
        return f
    def pronto(s, raios=48):
        f = s.sombra(raios); G = {}
        for q in s.p:
            V, F, U = q['q']; c = q['c']; C = np.ones((len(V), 3)) if c is None else np.repeat(srgb(c)[None], len(V), 0) if isinstance(c, str) else np.asarray(c(V), float)
            V2, N, U2, C2, F2 = fecha(np.asarray(V, float), np.asarray(F, int), np.asarray(U, float), C, q['a']); ao = s.ao if q['ao'] is None else q['ao']; A = f(V2, N) if ao else np.ones(len(V2)); A = 1 - ao * (1 - A)
            # suaviza um pouco entre vizinhos (tira o grao dos raios)
            i = np.concatenate([F2[:, 0], F2[:, 1], F2[:, 2], F2[:, 1], F2[:, 2], F2[:, 0]]); j = np.concatenate([F2[:, 1], F2[:, 2], F2[:, 0], F2[:, 0], F2[:, 1], F2[:, 2]]); so, qt = np.zeros(len(V2)), np.zeros(len(V2)); np.add.at(so, i, A[j]); np.add.at(qt, i, 1); A = A * .6 + .4 * np.where(qt > 0, so / np.maximum(qt, 1), A)
            piv = np.asarray(s.pontos.get(q['g'], (0, 0, 0)), float); d = G.setdefault((q['g'], q['m'], q['atlas']), dict(V=[], N=[], U=[], C=[], F=[], n=0)); d['V'].append(V2 - piv); d['N'].append(N); d['U'].append(U2); d['C'].append(np.clip(C2 * A[:, None], 0, 1)); d['F'].append(F2 + d['n']); d['n'] += len(V2)
        return [dict(g=k[0], m=k[1], atlas=k[2], **{x: np.concatenate(d[x]) for x in 'VNUCF'}) for k, d in G.items()]
def limpa():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
