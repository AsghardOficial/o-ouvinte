# ver.py — fotos de conferencia do modelo no Blender:  blender -b -P ver.py -- saida.png "vista1,vista2" [amostras] [portaE em graus]
import bpy, sys, os, runpy, math, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
a = sys.argv[sys.argv.index('--') + 1:]; saida, vistas, am, abre = a[0], a[1].split(','), int(a[2]) if len(a) > 2 else 16, float(a[3]) if len(a) > 3 else 0
bpy.ops.wm.read_factory_settings(use_empty=True)
g = runpy.run_path(os.path.join(AQ, 'carro.py')); from malha import normais
P, PIVO = g['PARTES'], g['PIVO']
COR = dict(dial=(.9, .6, .2, 0, .4), rotulos=(.7, .3, .3, 0, .6), agulha=(.9, .1, .02, 0, .3), capAzul=(.03, .06, .25, 0, .4), capPreto=(.02, .02, .02, 0, .4), bobina=(.3, .3, .02, 0, .5), resistor=(.5, .3, .15, 0, .5), fioVerm=(.5, .02, .02, 0, .5), fioAmar=(.6, .45, .03, 0, .5), batV=(.15, .12, .1, .4, .6), batN=(.6, .45, .1, .6, .35), zinabre=(.6, .75, .7, 0, 1), papel=(.75, .7, .55, 0, .9), fitaK7=(.06, .06, .07, 0, .35), caboVerm=(.45, .03, .02, 0, .3), moeda=(.6, .5, .3, 1, .4), pintura=(.05, .16, .18, .3, .35), cromo=(.75, .75, .75, 1, .12), borracha=(.015, .015, .015, 0, .7), preto=(.008, .008, .008, 0, .8), plastico=(.03, .028, .026, 0, .45), vidro=(.6, .7, .7, 0, .03), vinil=(.16, .09, .05, 0, .5), vinilPreto=(.03, .025, .02, 0, .5), tecido=(.22, .15, .08, 0, .95), couro=(.035, .03, .028, 0, .55), painel=(.05, .045, .04, 0, .5), carpete=(.05, .035, .025, 0, 1), forro=(.45, .40, .32, 0, 1), chassi=(.03, .03, .03, .5, .6), madeira=(.18, .07, .03, 0, .3), papelao=(.2, .14, .08, 0, 1), volante=(.02, .02, .02, 0, .35), refletor=(.8, .8, .8, 1, .1), farolE=(.8, .85, .85, 0, .05), farolD=(.8, .85, .85, 0, .05), lampVerm=(.4, .01, .01, 0, .2), lampAmbar=(.6, .2, .01, 0, .2), lampRe=(.7, .7, .65, 0, .2), pneu=(.02, .02, .02, 0, .85), roda=(.45, .45, .45, .8, .4), espelho=(.8, .8, .8, 1, .02), placa=(.7, .6, .2, 0, .5), mostrador=(.8, .8, .75, 0, .5), emblema=(.3, .02, .02, 0, .3), letreiro=(.7, .7, .7, 1, .2), autofalante=(.03, .03, .03, 0, .9), cheirinho=(.05, .3, .08, 0, .8), bulbo=(.9, .8, .5, 0, .2))
M = {}
def mat(n):
    if n in M: return M[n]
    r, gg, b, me, ro = COR.get(n, (.5, 0, .5, 0, .5)); m = bpy.data.materials.new(n); m.use_nodes = True; s = m.node_tree.nodes['Principled BSDF']; s.inputs['Base Color'].default_value = (r, gg, b, 1); s.inputs['Metallic'].default_value = me; s.inputs['Roughness'].default_value = ro
    if n in ('vidro', 'farolE', 'farolD'): s.inputs['Alpha'].default_value = .18
    M[n] = m; return m
def poe(p, T=None, n=''):
    V, N, F = normais(p['V'], p['F'], p['ang'])
    if T: V = T(V)
    V = np.c_[V[:, 0], -V[:, 2], V[:, 1]] # y para cima -> z para cima
    me = bpy.data.meshes.new(n); me.from_pydata(V.tolist(), [], F.tolist()); me.materials.append(mat(p['m'])); me.polygons.foreach_set('use_smooth', [True] * len(F)); N = np.c_[N[:, 0], -N[:, 2], N[:, 1]]
    if T is None: me.use_auto_smooth = True; me.normals_split_custom_set_from_vertices(N.tolist())
    else: me.use_auto_smooth = True; me.auto_smooth_angle = math.radians(p['ang'])
    o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); return o
def gira(piv, ang):
    c, s = math.cos(ang), math.sin(ang); pv = np.array(piv)
    return lambda V: np.c_[(V - pv)[:, 0] * c + (V - pv)[:, 2] * s, (V - pv)[:, 1], -(V - pv)[:, 0] * s + (V - pv)[:, 2] * c] + pv
rodas = {'roda': [(.690, .305, 1.36, 1), (-.690, .305, 1.36, -1), (.690, .305, -1.22, 1)], 'rodaMurcha': [(-.690, .240, -1.22, -1)]}
L = []
for p in P: # lado espelhado
    L.append(p)
    if p['par']: L.append(dict(p, V=p['V'] * np.array([-1, 1, 1.]), F=p['F'][:, ::-1]))
    elif p['g'] in ('portaE', 'vidroE'): L.append(dict(p, g='portaD', V=p['V'] * np.array([-1, 1, 1.]), F=p['F'][:, ::-1]))
P = L
for p in P:
    if p['g'] in rodas:
        for x, y, z, s in rodas[p['g']]: poe(p, (lambda x, y, z, s: lambda V: V * np.array([s, 1, s]) + np.array([x, y, z]))(x, y, z, s))
    elif 'dentro' in vistas and p['g'] in ('radioFrente', 'agulha', 'botaoVol', 'botaoSin'): continue
    elif 'tralha' in vistas and p['g'] == 'tampaLuvas': continue
    elif abre and p['g'] in ('portaE', 'vidroE', 'pinoE', 'retrovisor'): poe(p, gira(PIVO['portaE'], -math.radians(abre)))
    else: poe(p)
bpy.ops.mesh.primitive_plane_add(size=60); ch = bpy.context.object; ch.data.materials.append(mat('chassi') if 0 else mat('forro'))
w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
def luz(t, loc, e, tam=1, rot=None): l = bpy.data.lights.new('l', t); l.energy = e; o = bpy.data.objects.new('l', l); o.location = loc; bpy.context.collection.objects.link(o); (setattr(l, 'size', tam) if t == 'AREA' else None); return o
s = luz('SUN', (0, 0, 5), 2.6); s.rotation_euler = (.7, .35, .6)
VISTAS = dict(radio=((-.03, .84, .30), (-.012, .744, .66), 60), dentro=((-.03, .84, .34), (-.012, .744, .70), 60), tralha=((-.39, .93, .36), (-.41, .72, .74), 34), bico=((1.5, 1.35, 2.5), (.62, .82, 1.85), 60), rabo=((1.6, 1.3, -2.6), (.62, .80, -1.95), 60), frente=((2.9, 1.25, 4.6), (0, .62, .3), 40), tras=((-2.9, 1.35, -4.6), (0, .62, -.2), 40), lado=((6.5, .95, 0), (0, .72, 0), 50), cima=((3.2, 3.6, 2.8), (0, .5, 0), 40), motorista=((.36, 1.22, -.20), (.16, .84, .80), 18), carona=((-.62, 1.12, -.45), (.30, .82, .55), 18), porta=((2.3, 1.35, -.6), (.45, .72, .15), 32), bancos=((0, 1.22, .50), (0, .62, -.8), 17), luvas=((-.36, 1.02, .02), (-.36, .72, .75), 26), grade=((.9, .9, 3.4), (0, .68, 1.9), 50), roda=((2.0, .5, 1.9), (.75, .4, 1.36), 45), volante=((.36, 1.14, .02), (.36, .86, .62), 24), macaneta=((1.6, 1.0, -.6), (.8, .8, -.1), 50))
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = am; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 5; sc.render.resolution_x, sc.render.resolution_y = 720, 405; sc.view_settings.view_transform = 'Standard'
c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(co); sc.camera = co; c.clip_start = .01
from mathutils import Vector
if any(v in ('motorista', 'carona', 'bancos', 'luvas', 'volante', 'radio', 'dentro', 'tralha') for v in vistas): L = luz('POINT', (0, .25, 1.28), 7); 
for v in vistas:
    (x, y, z), (ax, ay, az), f = VISTAS[v]; co.location = (x, -z, y); co.rotation_euler = (Vector((ax, -az, ay)) - co.location).to_track_quat('-Z', 'Y').to_euler(); c.lens = f; sc.render.filepath = saida.replace('.png', '_' + v + '.png'); bpy.ops.render.render(write_still=True)
