# solta o pano da calca em cima do corpo (simulacao de tecido do Blender): dobras, tiras penduradas e cintura amarrada
# blender -b -P pano_blender.py -- entrada.npz saida.npz      (V, T do pano ja cortado; preso 0..1; CV, CF do corpo)
import bpy, sys, numpy as np
ent, sai = sys.argv[sys.argv.index('--') + 1:][:2]; d = np.load(ent); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); QUADROS = int(d['quadros'])
def malha(nome, V, F): me = bpy.data.meshes.new(nome); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new(nome, me); sc.collection.objects.link(o); return o
corpo = malha('corpo', d['CV'], d['CF']); corpo.modifiers.new('c', 'COLLISION'); corpo.collision.thickness_outer = .0035; corpo.collision.thickness_inner = .02; corpo.collision.cloth_friction = 18; corpo.collision.damping = .6
o = malha('pano', d['V'], d['T']); g = o.vertex_groups.new(name='preso')
for i, w in enumerate(d['preso'].tolist()):
    if w > .01: g.add([i], w, 'REPLACE')
m = o.modifiers.new('p', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = .35; s.air_damping = 2.2; s.tension_stiffness = 18; s.compression_stiffness = 14; s.shear_stiffness = 6; s.bending_stiffness = .35; s.tension_damping = 6; s.compression_damping = 6; s.shear_damping = 6; s.bending_damping = .5; s.vertex_group_mass = 'preso'; s.pin_stiffness = 1; s.shrink_min = float(d['folga'])
c = m.collision_settings; c.collision_quality = 3; c.distance_min = .0035; c.use_self_collision = True; c.self_distance_min = .0030; c.self_friction = 4; m.point_cache.frame_start = 1; m.point_cache.frame_end = QUADROS; sc.frame_start = 1; sc.frame_end = QUADROS
for f in range(1, QUADROS + 1): sc.frame_set(f)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); X = np.zeros(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', X); np.savez(sai, V=X.reshape(-1, 3)); print('PANO ok', len(X) // 3, 'andou', float(np.linalg.norm(X.reshape(-1, 3) - d['V'], axis=1).max()))
