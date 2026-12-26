"""Editable workshop contact sheet. Kept outside the export scene until the last prop."""
import bpy
import re
from math import pi
from mathutils import Vector
from pathlib import Path

scene = bpy.data.scenes.new("Мастерская")
catalog = []
rows = (
    'Ракета и игрушки',
    'Персонажи',
    'Прогулка и транспорт',
    'Натюрморты и буквы',
    'Предметы и одежда',
    'Общение и алфавит',
    'Числа и монеты',
)


def collection(title, parent):
    group = bpy.data.collections.new(title)
    parent.children.link(group)
    return group


def collect(stage, name, angle, center, finish):
    row, col = divmod(len(catalog), 10)
    folder = f'{row+1:02}  {rows[row]}'
    parent = scene.collection.children.get(folder) or collection(folder, scene.collection)
    group = collection(name, parent)
    group.color_tag = f'COLOR_{1+row:02}'
    root = bpy.data.objects.new(name, None)
    root.empty_display_type = 'PLAIN_AXES'
    root.empty_display_size = .14
    root['asset'] = name
    root.rotation_euler.x = angle
    root.location = ((col-4.5)*4.25-center.x, center.z, (3-row)*4.25-center.y)
    group.objects.link(root)
    for idx, piece in enumerate(list(stage.objects)):
        if piece.type not in ('MESH','CURVE'):
            continue
        group.objects.link(piece)
        stage.collection.objects.unlink(piece)
        piece.name = f'{name}.{idx:02}'
        piece.data.name = piece.name
        piece.parent = root
        surface, roughness, metal = finish
        original=piece.data.materials[0]
        key=surface+' '+original.name
        if key not in bpy.data.materials:
            variant=original.copy()
            variant.name=key
            params=variant.node_tree.nodes.get('Principled BSDF').inputs
            params['Roughness'].default_value=roughness
            params['Metallic'].default_value=metal
            if surface=='Felt' and 'Sheen Weight' in params:
                params['Sheen Weight'].default_value=.16
        piece.data.materials[0]=bpy.data.materials[key]
    catalog.append(name)


def rig():
    equipment = collection('Студия', scene.collection)
    def add(data, position):
        obj = bpy.data.objects.new(data.name, data)
        equipment.objects.link(obj)
        obj.location = position
        obj.rotation_euler = (-Vector(position)).to_track_quat('-Z','Y').to_euler()
        obj.hide_select = True
        return obj
    cam = scene.camera = add(bpy.data.cameras.new('Весь набор'), (0,-60,0))
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 43.4
    for label, loc, power, width, color in (
        ('Основной', (-24,-29,33),24500,21,(1,.927,.82)),
        ('Заполняющий',(18,-24,3),12700,24,(.76,.91,1)),
        ('Контровой',(14,13,28),23200,15,(1,.92,.79)),
    ):
        light = bpy.data.lights.new(label,'AREA')
        light.energy, light.size, light.color = power,width,color
        add(light, loc)
    scene.world = bpy.data.worlds.new('Дневной свет')
    scene.world.color = (.675,.753,.844)
    scene.view_settings.view_transform = 'Khronos PBR Neutral'
    render = scene.render
    render.engine = 'CYCLES'
    scene.cycles.samples = 16
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    render.resolution_x,render.resolution_y = 2200,1540
    render.resolution_percentage = 100
    render.image_settings.file_format = 'PNG'
    render.filepath = '//renders/workshop'


def save(stage, directory, names):
    assert len(catalog) == len(names) == len(set(catalog)) == 70
    assert set(catalog) == set(names)
    rig()
    bpy.context.window.scene = scene
    bpy.data.scenes.remove(stage)
    bpy.data.orphans_purge(do_recursive=True)
    bpy.context.view_layer.update()
    for area in bpy.context.screen.areas:
        if area.type != 'VIEW_3D': continue
        view = area.spaces.active
        view.region_3d.view_perspective = 'CAMERA'
        view.region_3d.view_camera_zoom = 7
        view.overlay.show_floor = False
        view.overlay.show_cursor = False
        view.overlay.show_extras = False
        view.overlay.show_relationship_lines = False
        view.shading.type = 'SOLID'
        view.shading.color_type = 'MATERIAL'
        view.shading.show_cavity = True
        view.shading.cavity_type = 'WORLD'
    bpy.context.preferences.filepaths.save_version = 0
    path = directory / 'workshop.blend'
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=False)
    # Empty the default file-browser directory without changing Blender DNA block offsets.
    raw = path.read_bytes()
    safe = re.sub(rb'(?i)[a-z]:[\\/]Users[\\/][ -~]+', lambda m: b'//' + bytes(len(m[0])-2), raw)
    if re.search(rb'(?i)[a-z]:[\\/][ -~]{3,}|/(home|Users)/',safe) or Path.home().name.lower().encode() in safe.lower():
        raise RuntimeError('Local path in Blender file')
    path.write_bytes(safe)
    bpy.ops.wm.open_mainfile(filepath=str(path))
    assert bpy.context.scene.camera and len(bpy.data.scenes)==1
    assert not bpy.data.libraries
    assert not [p for p in bpy.utils.blend_paths(absolute=False) if p and p != '//renders/workshop']
    for name in catalog:
        assert len(bpy.data.collections[name].objects) >= 2
        assert bpy.data.objects[name].get('asset') == name
    print('Reopened', path.name, len(catalog), 'assets', len(bpy.data.objects), 'objects')
