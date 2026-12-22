# abre a malha em ilhas de textura (corta nas costuras dadas), iguala a escala, aplica um peso por grupo e empacota
# blender -b -P uv_blender.py -- entrada.npz saida.npz      (V, F quads, costuras (n,2), grupo por face, peso por grupo)
import bpy, bmesh, sys, numpy as np
ent, sai = sys.argv[sys.argv.index('--') + 1:][:2]; d = np.load(ent); V, F, C, G, K = d['V'], d['F'], d['costuras'], d['grupo'], d['peso']; bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F.tolist()); me.uv_layers.new(name='uv'); me.update(); o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
cos = {(min(a, b), max(a, b)) for a, b in C.tolist()}
for e in me.edges: e.use_seam = tuple(sorted(e.vertices)) in cos
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.002); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
uv = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 4, 2) * K[G][:, None, None]; me.uv_layers[0].data.foreach_set('uv', uv.astype(np.float32).ravel())
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.0035, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); uv = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); np.savez(sai, uv=uv.reshape(-1, 4, 2)); print('UV ok', uv.min(), uv.max())
