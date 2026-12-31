"""La bandera de la escena 8 como tela de verdad. La usa Blender:
  blender -b --factory-startup --python bandera.py -- tela.png carpeta mueve          (calcula la tela, una vez)
  blender -b --factory-startup --python bandera.py -- tela.png carpeta pinta 0 197    (pinta esos cuadros; se puede repartir)
VIAJE=baja o VIAJE=sube, para la escena 7: 98 cuadros; la nuestra baja casi sin viento, la de España sube y se abre.
Sube por el asta y se abre al viento; un cuadro por cada 1/12 s desde F.valle (pruebas/intro.html)."""
import bpy, sys, math, os
import numpy as np
from mathutils import Vector
tela, sale, modo, *r = sys.argv[sys.argv.index('--') + 1:]
VIENTO = float(os.environ.get('VIENTO', 350)); MIDE = 'MIDE' in os.environ   # para afinar: solo dice cuánto se abre
FPS, PRE, N = 24, 48, 98 if 'VIAJE' in os.environ else 197            # 197 cuadros de 1/12 s
bpy.ops.wm.read_factory_settings(use_empty=True)
e = bpy.context.scene; e.render.fps = FPS; e.frame_start = 1; e.frame_end = PRE + N * 2 + 2
L, A = 1.52, 1.0; nx, ny = 76, 50
v = [(-L * i / nx, .02 * math.sin(i * .4), -A * j / ny) for j in range(ny + 1) for i in range(nx + 1)]
f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
m = bpy.data.meshes.new('b'); m.from_pydata(v, [], f); o = bpy.data.objects.new('b', m); e.collection.objects.link(o)
uv = m.uv_layers.new()
for l in m.loops: p = v[l.vertex_index]; uv.data[l.index].uv = (1 + p[0] / L, 1 + p[2] / A)   # el asta, a la derecha
for p in m.polygons: p.use_smooth = True
g = o.vertex_groups.new(name='asta'); g.add([j * (nx + 1) for j in range(ny + 1) if j % 10 == 0 or j == ny], 1, 'REPLACE')
# Sube 4 anchos de bandera con el mismo ritmo que la cámara.
S = lambda k: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, k)))
VIAJE = os.environ.get('VIAJE', ''); VIAJES = {'': lambda t: 4.06 * S((t - 1.4) / 6.2), 'baja': lambda t: -5.2 * S((t - .4) / 7.6), 'sube': lambda t: 5.2 * S((t - .3) / 5.4)}
for c in range(1, e.frame_end + 1):
    t = (c - 1 - PRE) / FPS; o.location.z = VIAJES[VIAJE](t); o.keyframe_insert('location', frame=c)
q = o.modifiers.new('tela', 'CLOTH'); s = q.settings; s.quality = 10; s.mass = .25; s.air_damping = 1.2
s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .12; s.vertex_group_mass = 'asta'
s.effector_weights.gravity = float(os.environ.get('PESO', .3))
q.collision_settings.use_self_collision = True; q.collision_settings.self_distance_min = .008
q.point_cache.frame_start = 1; q.point_cache.frame_end = e.frame_end
sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = sub.render_levels = 1
def campo(tipo, fuerza, giro=(0, 0, 0), **k):
    x = bpy.data.objects.new(tipo, None); e.collection.objects.link(x); x.rotation_euler = giro
    bpy.context.view_layer.objects.active = x; x.select_set(True); bpy.ops.object.forcefield_toggle(); x.field.type = tipo; x.select_set(False)
    for a, b in k.items(): setattr(x.field, a, b)
    for t, y in fuerza: x.field.strength = y * VIENTO; x.keyframe_insert('field.strength', frame=PRE + 1 + int(t * FPS))
    return x
campo('WIND', {'baja': [(-2, 7), (0, 7), (6, 3), (9, 2)], 'sube': [(-2, 4), (0, 5), (3, 10), (6, 15), (9, 14)]}.get(VIAJE, [(-2, 5), (1.4, 5), (5, 8), (8, 15), (16, 14)]), (0, math.radians(-90), math.radians(14)), noise=2)
campo('TURBULENCE', [(-2, 3), (1.4, 3), (7, 7), (16, 8)], size=.9, noise=1)
mat = bpy.data.materials.new('t'); mat.use_nodes = True; n = mat.node_tree; n.nodes.clear()
i = n.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(tela); d = n.nodes.new('ShaderNodeBsdfDiffuse'); tr = n.nodes.new('ShaderNodeBsdfTranslucent')
mx = n.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .38; out = n.nodes.new('ShaderNodeOutputMaterial')
for a, b in ((i.outputs[0], d.inputs[0]), (i.outputs[0], tr.inputs[0]), (d.outputs[0], mx.inputs[1]), (tr.outputs[0], mx.inputs[2]), (mx.outputs[0], out.inputs[0])): n.links.new(a, b)
m.materials.append(mat)
# El sol del cuadro: bajo, a la derecha y detrás. El cielo rellena desde arriba.
def sol(de, fuerza, color, ang):
    l = bpy.data.lights.new('l', 'SUN'); l.energy = fuerza; l.color = color; l.angle = ang; x = bpy.data.objects.new('l', l); e.collection.objects.link(x)
    x.rotation_euler = Vector(de).to_track_quat('Z', 'Y').to_euler()
sol((.8, .55, .28), 5.2, (1, .86, .66), .12); sol((.75, -.65, .55), 1.5, (1, .92, .82), .5)
w = bpy.data.worlds.new('w'); e.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .45, .5, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2; co = bpy.data.objects.new('c', cam); e.collection.objects.link(co); e.camera = co
co.rotation_euler = (math.radians(90), 0, 0)
R = e.render; R.engine = 'CYCLES'; e.cycles.samples = 24; e.cycles.use_denoising = False; R.film_transparent = True; R.resolution_x = R.resolution_y = 256; R.resolution_percentage = 100
R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; e.view_settings.view_transform = 'Standard'
if modo == 'mueve':
    sub.show_viewport = False; todo = np.zeros((N, len(v), 3), 'f4')
    for c in range(1, e.frame_end + 1):
        e.frame_set(c); k = c - 1 - PRE
        if k < 0 or k % 2 or k // 2 >= N: continue
        p = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices; p.foreach_get('co', todo[k // 2].reshape(-1))
        if MIDE and k % 36 == 0: libre = todo[k // 2].reshape(ny + 1, nx + 1, 3)[:, nx].mean(0); print('MIDE', k / FPS, 'largo', round(float(-libre[0]), 2), 'cae', round(float(-libre[2]), 2))
    np.save(f'{sale}/movimiento.npy', todo)
else:
    todo = np.load(f'{sale}/movimiento.npy'); o.modifiers.remove(q); o.animation_data_clear(); o.location = (0, 0, 0)
    co.location = (-.85, -10, -.8)       # ventana: x de -1.85 a .15, z de -1.8 a .2
    for k in range(int(r[0]), min(N, int(r[1])), int(r[2]) if len(r) > 2 else 1):
        m.vertices.foreach_set('co', todo[k].reshape(-1)); m.update(); R.filepath = f'{sale}/{k:03d}.png'; bpy.ops.render.render(write_still=True)
