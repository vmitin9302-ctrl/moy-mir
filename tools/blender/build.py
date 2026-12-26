"""Build editable farm mascots. Start from Blender with --factory-startup."""
import bpy
from math import pi, sin, cos
from pathlib import Path
from mathutils import Vector
import re
import sys

OUT = Path(__file__).resolve().parents[2] / "art" / "characters"
OUT.mkdir(parents=True, exist_ok=True)
cream, teal, ink = 'fff1d0', '11baa9', '22213c'
orange, peach, cocoa, gold = 'f77b24', 'ffab92', '74392b', 'ffbe25'


def material(color):
    if color not in bpy.data.materials:
        mat = bpy.data.materials.new(color)
        mat.use_nodes = True
        rgb = tuple((int(color[i:i+2], 16)/255)**2.2 for i in (0,2,4))
        mat.diffuse_color = (*rgb, 1)
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = mat.diffuse_color
        bsdf.inputs['Roughness'].default_value = 0.46
    return bpy.data.materials[color]


def part(name, xyz, size, color, bone='body', tilt=0, bevel=0, taper=0):
    if name == 'Wheel':
        bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=size[1], depth=size[0]*2,
                                            location=xyz, rotation=(0,pi/2,0))
        size=(1,1,1)
    elif bevel:
        bpy.ops.mesh.primitive_cube_add(location=xyz)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=10 if name in ("Smile","Bolt") else 24, ring_count=8 if name in ("Smile","Bolt") else 16, location=xyz)
    obj = bpy.context.object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = obj.modifiers.new('Rounded', 'BEVEL')
        mod.width, mod.segments, mod.harden_normals = bevel, 5, True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if taper:
        for v in obj.data.vertices:
            v.co.x *= 1 - taper*v.co.z/size[2]
    obj.rotation_euler.y += tilt
    obj.data.materials.append(material(color))
    for p in obj.data.polygons:
        p.use_smooth = True
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')
    return obj


def eyes(spacing, y, z, radius):
    for s in [-1, 1]:
        x = spacing*s
        part('Eye', (x,y,z), (radius,radius*.7,radius*1.28), ink, 'eyes')
        for r,dx,dz in [(.3,-.26,.48),(.13,.34,-.36)]:
            part('Catchlight', (x+dx*radius,y-.64*radius,z+dz*radius),
                 (radius*r,)*3, 'ffffff','eyes')


def smile(y,z,width,bone):
    for i in range(-8,9):
        u = i/8
        part('Smile',(u*width,y,z+.37*width*u*u),(.029,.021,.021),ink,bone,-u*.68)


def fox():
    part('Coat',(0,0,.92),(.55,.48,.71),orange,taper=.18)
    part('Bib',(0,-.36,.91),(.37,.16,.47),cream)
    part('Tail',(-.63,.5,.76),(.33,.27,.73),orange,'tail',-.77)
    part('Brush',(-1.03,.5,1.17),(.215,.19,.39),cream,'tail',-.77,taper=.39)
    part('Scarf',(0,0,1.42),(.6,.53,.2),teal)
    part('Knot',(.37,-.44,1.27),(.13,.08,.26),teal,tilt=-.36)
    part('Badge',(.35,-.51,1.35),(.08,.035,.08),gold)
    part('Head',(0,0,2.17),(.9,.69,.81),orange,'head',taper=.11)
    for s in [-1,1]:
        ear = f'ear{s}'
        arm = f'arm{s}'
        part('Ear',(s*.59,.01,2.86),(.35,.23,.59),orange,ear,s*.33,taper=.47)
        part('Ear pad',(s*.62,-.148,2.9),(.225,.095,.405),peach,ear,s*.33,taper=.47)
        part('Cheek',(s*.345,-.46,1.91),(.515,.271,.335),cream,'head',-s*.26)
        part('Blush',(s*.6,-.699,1.99),(.112,.025,.057),peach,'head')
        part('Brow',(s*.342,-.574,2.53),(.102,.033,.037),cocoa,'head',s*.29)
        part('Leg',(s*.28,0,.37),(.192,.191,.286),orange)
        part('Boot',(s*.28,-.084,.17),(.222,.305,.17),cocoa)
        part('Arm',(s*.537,-.011,1.022),(.169,.18,.384),orange,arm,-s*.36)
        part('Mitten',(s*.643,-.03,.755),(.173,.186,.175),cocoa,arm)
    part('Muzzle',(0,-.62,1.96),(.35,.187,.237),cream,'head')
    part('Nose',(0,-.8,2.077),(.147,.092,.093),ink,'head',taper=-.15)
    smile(-.797,1.895,.127,'head')
    eyes(.32,-.626,2.263,.131)
    bones = {'body':((0,0,.29),None), 'head':((0,0,1.49),'body'),
             'eyes':((0,0,2.263),'head'),'tail':((-.2,.49,.39),'body')}
    for s in [-1,1]:
        bones[f'arm{s}']=((s*.447,0,1.252),'body')
        bones[f'ear{s}']=((s*.51,0,2.56),'head')
    return bones


def tractor():
    part('Chassis',(0,0,.72),(.78,1.17,.28),teal,bevel=.18)
    part('Cab',(0,.38,1.55),(.74,.68,.875),teal,bevel=.21)
    part('Glass',(0,.38,1.93),(.762,.716,.471),cream,bevel=.18)
    part('Roof',(0,.38,2.438),(.876,.805,.153),gold,bevel=.145)
    part('Bonnet',(0,-.761,1.118),(.725,.651,.437),teal,bevel=.186)
    part('Bumper',(0,-1.41,.759),(.791,.137,.118),ink,bevel=.107)
    part('Exhaust',(-.64,-.644,1.652),(.091,.091,.384),ink,bevel=.072)
    part('Cap',(-.64,-.644,2.015),(.129,.117,.077),gold,bevel=.06)
    for s in [-1,1]:
        for axle,y,r in [('wheel_rear',.619,.712),('wheel_front',-.851,.456)]:
            for dx,scale,c in [(0,1,ink),(.117,.61,gold),(.193,.302,teal)]:
                part('Wheel',(s*(.885+dx),y,r),(.221-dx*.5,r*scale,r*scale),c,axle,bevel=.179-dx*.49)
            for bolt in range(5):
                angle = bolt*2*pi/5
                part('Bolt',(s*1.159, y+.439*r*sin(angle), r+.439*r*cos(angle)),
                     (.022,.074*r,.074*r),cream,axle)
        part('Lamp',(s*.492,-1.4,1.217),(.134,.071,.134),gold)
        part('Lens',(s*.492,-1.45,1.217),(.097,.05,.097),cream)
    eyes(.303,-.351,1.979,.122)
    smile(-1.416,1.093,.245,'body')
    return {'body':((0,0,.025),None),'eyes':((0,0,1.979),'body'),
            'wheel_front':((0,-.851,.456),'body'), 'wheel_rear':((0,.619,.712),'body')}


def rig(parts):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.join()
    mesh = bpy.context.object
    mesh.name = 'Model'
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    data = bpy.data.armatures.new('Rig')
    arm = bpy.data.objects.new('Rig',data)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(point,parent) in parts.items():
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = point, Vector(point)+Vector((0,0,.26))
        if parent:
            bone.parent = data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')

    mesh.modifiers.new('Pose','ARMATURE').object = arm
    return arm


def animate(arm, name, channels):
    ad = arm.animation_data_create()
    ad.action = bpy.data.actions.new(name)
    for bone,prop,axis,values in channels:
        target = arm.pose.bones[bone]
        target.rotation_mode = 'XYZ'
        for i,v in enumerate(values):
            getattr(target,prop)[axis]=v
            target.keyframe_insert(data_path=prop,index=axis,frame=1+i*48/(len(values)-1))
    action = ad.action
    ad.action = None
    track = ad.nla_tracks.new()
    track.name = name
    track.strips.new(name,1,action)
    track.mute = True


def render(scene, path, frame, angle):
    scene.frame_set(frame)
    cam=scene.camera
    cam.location = (8*sin(angle),-8*cos(angle),3.49)
    cam.rotation_euler = (Vector((0,0,1.62))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


for name,build in [('luchik',fox),('tosha',tractor)]:
    if '--' in sys.argv and name not in sys.argv[sys.argv.index('--')+1:]:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    dest = OUT/name
    dest.mkdir(exist_ok=True)
    scene = bpy.context.scene
    scene.frame_end = 49
    scene.render.fps = 24
    arm = rig(build())
    rot = 'rotation_euler'
    animate(arm,'blink',[('eyes','scale',1,[1,1,1,1,.055,1,1,1,1])])
    if name == 'luchik':
        animate(arm,'wave',[('arm1',rot,2,[0,1.22,1.72,1.24,1.72,1.22,0]),
                            ('head',rot,2,[0,-.123,0])])
        animate(arm,'idle',[('tail',rot,2,[0,.22,0]),('head',rot,0,[0,.06,0]),
                            ('ear1',rot,2,[0,0,.11,0,0])])
    else:
        animate(arm,'happy',[('body','scale',1,[1,.93,1.08,.96,1.05,1])])
    bpy.ops.export_scene.gltf(filepath=str(dest/f'{name}.glb'),export_format='GLB',
        export_animation_mode='ACTIONS', export_force_sampling=True, export_texcoords=False, export_tangents=False)
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=384
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.65,.7,.8)
    for loc,power in [((-4,-5,7),510),((3,3,6),430)]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.data.energy,light.data.size=power,5
        light.rotation_euler=(Vector((0,0,1.5))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add()
    scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=4.3
    arm.animation_data.nla_tracks[1].mute=False
    render(scene,dest/'pose.png',17,.38)
    render(scene,dest/'side.png',1,pi/2)
    render(scene,dest/'back.png',1,pi)
    render(scene,dest/'front.png',1,0)
    scene.render.filepath='_'*768
    scene.render.filepath='//renders/'
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/f'{name}.blend'),compress=False)

    # A factory File Browser area can retain the user's Documents path.
    # Only replace printable path bytes, preserving DNA block lengths.
    source = dest/f'{name}.blend'
    raw = source.read_bytes()
    safe = re.sub(rb'(?i)[a-z]:[\\/]Users[\\/][ -~]+',lambda m: b'//' + bytes(len(m[0])-2),raw)
    if Path.home().name.lower().encode() in safe.lower():
        raise RuntimeError('Personal path in blend, do not distribute')
    source.write_bytes(safe)
    bpy.ops.wm.open_mainfile(filepath=str(source))
    assert bpy.data.objects['Rig'].animation_data

