# sombra de contato por vertice (Cycles no Blender): blender -b -P ao.py -- entrada.pkl saida.pkl
import bpy, sys, pickle, numpy as np
ent, sai = sys.argv[sys.argv.index('--') + 1:][:2]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; P = pickle.load(open(ent, 'rb')); obs = {}
for n, (V, F, fecha) in P.items():
    me = bpy.data.meshes.new(n); me.from_pydata(np.asarray(V).tolist(), [], [tuple(f) if f[3] != f[0] and f[3] != f[2] else tuple(f[:3]) for f in np.asarray(F).tolist()]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); obs[n] = o; mt = bpy.data.materials.new(n); mt.use_nodes = True; me.materials.append(mt); me.color_attributes.new(name='ao', type='FLOAT_COLOR', domain='POINT')
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .28
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96; sc.render.bake.target = 'VERTEX_COLORS'; r = {}
for n, o in obs.items():
    if not P[n][2]: continue
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO')
    a = np.zeros(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', a); r[n] = a.reshape(-1, 4)[:, 0]
pickle.dump(r, open(sai, 'wb')); print('AO', {k: (round(float(v.mean()), 3), round(float(v.min()), 3)) for k, v in r.items()})
