"""Build Sada's astrolabe with Blender 5.3 in an empty background scene.

From this checkout use blender -b --factory-startup --python-exit-code 1
--python tools/prism-collar.py -- /absolute/output/prism-collar.glb
The destination must be new. Review before replacing a versioned asset.
"""
import math
from pathlib import Path
import sys
import bpy

target = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
if target.exists() or target.suffix != '.glb' or not bpy.app.background:
    raise ValueError('Run in background and choose an unused GLB path')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24
scene.frame_start, scene.frame_end = 0, 96
points, faces, finishes = [], [], []


def band(r, radial, height, z, finish, steps=64):
    start = len(points)
    for i in range(steps):
        angle = math.tau * i / steps
        for j in range(6):
            cross = math.tau * j / 6
            radius = r + radial * math.cos(cross)
            points.append((radius * math.cos(angle), radius * math.sin(angle), z + height * math.sin(cross)))
        a, b = start + i * 6, start + (i + 1) % steps * 6
        for j in range(6):
            k = (j + 1) % 6
            faces.append((a + j, b + j, b + k, a + k))
            finishes.append(finish)


def stud(angle, radius, length, width, depth, finish, z=0):
    # A faceted lozenge, aligned to the radius of the two rails.
    base = len(points)
    for x, y, h in [(length, 0, 0), (0, width, 0), (-length, 0, 0),
                    (0, -width, 0), (0, 0, depth), (0, 0, -depth)]:
        points.append(((radius + x) * math.cos(angle) - y * math.sin(angle),
                       (radius + x) * math.sin(angle) + y * math.cos(angle), h + z))
    for j in range(4):
        a, b = base + j, base + (j + 1) % 4
        faces.extend([(a, b, base + 4), (b, a, base + 5)])
        finishes.extend([finish, finish])


band(0.629, 0.016, 0.032, 0, 0)
band(0.713, 0.018, 0.025, 0, 0)
band(0.715, 0.009, 0.009, 0.022, 1)
for i in range(48):
    angle = math.tau * i / 48
    if i % 6 == 0:
        stud(angle, 0.68, 0.106, 0.061, 0.045, 1)
        stud(angle, 0.68, 0.058, 0.038, 0.052, 2, 0.031)
    else:
        stud(angle, 0.67, 0.052, 0.011, 0.013, 1 if i % 2 else 0)

mesh = bpy.data.meshes.new('Double rail')
mesh.from_pydata(points, [], faces)
mesh.update()
collar = bpy.data.objects.new('PrismCollar', mesh)
scene.collection.objects.link(collar)
for label, tint, metal, rough, glow in [
    ('Verdigris', (0.047, 0.109, 0.104, 1), 0.6, 0.53, 0),
    ('Hammered brass', (0.75, 0.36, 0.09, 1), 0.7, 0.31, 0),
    ('Skyglass', (0.055, 0.59, 0.79, 1), 0.1, 0.21, 0.95),
]:
    material = bpy.data.materials.new(label)
    inputs = material.node_tree.nodes.get('Principled BSDF').inputs
    inputs['Base Color'].default_value = tint
    inputs['Metallic'].default_value = metal
    inputs['Roughness'].default_value = rough
    if glow:
        inputs['Emission Color'].default_value = tint
        inputs['Emission Strength'].default_value = glow
    mesh.materials.append(material)
for face, finish in zip(mesh.polygons, finishes, strict=True):
    face.material_index = finish
    face.use_smooth = len(face.vertices) == 4

# The eight repeating jewels line up again after a 45 degree turn.
for i in range(97):
    t = i / 96
    collar.rotation_euler = (math.radians(10) * math.sin(math.tau * t), 0, math.pi / 4 * t)
    collar.keyframe_insert(data_path='rotation_euler', frame=i)
collar.animation_data.action.name = 'PrismTilt'
scene.frame_set(0)
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_yup=True,
                          export_animations=True, export_animation_mode='ACTIONS',
                          export_force_sampling=True, export_cameras=False, export_lights=False)
