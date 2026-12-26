"""Home illustration. Render only the project's own rigs and handmade scenery.
blender -b -t 6 --python tools/blender/cover.py -- 1560 18
"""
import bpy
from math import sin, cos, pi, radians
from mathutils import Vector
from pathlib import Path
from random import Random
import sys

root = Path(__file__).resolve().parents[2]
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
width,samples = map(int,args[:2]) if args else (1560,18)
random=Random(250)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=samples
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.resolution_percentage=100
scene.render.resolution_x=width
scene.render.resolution_y=int(width*.56)
scene.render.film_transparent=False
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=-.39
scene.world=bpy.data.worlds.new('Daylight')
scene.world.color=(.53,.65,.82)
scene.frame_set(17)
mats={}
def paint(code):
    if code not in mats:
        mat=bpy.data.materials.new(code)
        rgb=tuple((int(code[k:k+2],16)/255)**2.2 for k in (0,2,4))
        mat.diffuse_color=(*rgb,1)
        mat.roughness=.68
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value=(*rgb,1)
        shader.inputs['Roughness'].default_value=.68
        if code in ['a1e4f5','fffde7']:
            shader.inputs['Emission Color'].default_value=(*rgb,1)
            shader.inputs['Emission Strength'].default_value=.88
        mats[code]=mat
    bpy.context.object.data.materials.append(mats[code])
def oval(x,y,z,w,d,h,c,a=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(x,y,z),rotation=(0,a,0))
    ob=bpy.context.object
    ob.scale=(w,d,h)
    paint(c)
    for p in ob.data.polygons:p.use_smooth=True
    return ob
def box(x,y,z,w,d,h,c,a=0):
    bpy.ops.mesh.primitive_cube_add(location=(x,y,z))
    ob=bpy.context.object
    ob.scale=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.rotation_euler[1]=a
    mod=ob.modifiers.new('Smooth edges','BEVEL')
    mod.width=min(.083,min(w,d,h)*.64)
    mod.segments=4
    paint(c)
def guide(name,pos,size,angle,clip):
    with bpy.data.libraries.load(str(root/'art'/'characters'/name/(name+'.blend')),link=False) as (src,dst):
        dst.objects=src.objects
    anchor=bpy.data.objects.new(name,None)
    scene.collection.objects.link(anchor)
    for obj in dst.objects:
        if not obj or obj.type not in ['MESH','ARMATURE'] or 'Shadow catcher' in obj.name: continue
        scene.collection.objects.link(obj)
        if obj.parent is None:obj.parent=anchor
        if obj.animation_data:
            obj.animation_data.action=None
            for track in obj.animation_data.nla_tracks:track.mute=track.name!=clip
    anchor.location=pos
    anchor.rotation_euler.z=angle
    anchor.scale=(size,)*3
guide('luchik',(-.08,-.04,.02),.96,-.065,'wave')
guide('sonya',(-2.26,.39,.015),.67,.39,'happy')
guide('plyusha',(2.31,.16,.01),.79,-.32,'wave')
scene.frame_set(16)
box(0,1,-.155,14,12,.154,'a1ce65')
box(0,11,4,19,.6,8,'a1e4f5')
for x,z in [(-3.4,3.65),(2.83,3.45),(.33,4.42)]:
    for k in range(-1,2):
        oval(x+.42*k,8.9,z-.14*abs(k),.53,.48,.39-.13*abs(k),'fffde7')
for i in range(12):
    oval(-10+i*1.75,8,.45+random.random(),2.66,2.1,1.46,['74bca8','91cad0','9ad5b9'][i%3])
for side in [-1,1]:
    for i in range(2):
        x=side*(3.82+i*1.63)
        y=3.3+i*.88
        oval(x,y,1,.16,.19,1.36,'936040')
        for j in range(6):
            oval(x+.57*sin(j),y+.51*cos(j),2.24+.32*(j%3),.83,.76,1.09,['4bae81','71be63','92cb54'][j%3])
    for i in range(11):
        x=(i*.49+1.38)*side
        box(x,2.43,.44,.182,.049,.45,'fce4bb')
    for z in [.29,.63]:box(4.03*side,2.57,z,2.8,.041,.052,'ecc287')
    for i in range(21):
        x=side*(2.84+random.random()*2.6)
        y=-2+random.random()*3.36
        r=.18+random.random()*.22
        oval(x,y,r*.44,r,r,r,['62af52','89c058','528b54'][i%3])
        if i%2:
            for k in range(5):
                a=k*pi*.4
                oval(x+sin(a)*.1,y-.09,r*1.43+.09+cos(a)*.1,.058,.046,.103,['fff4d7','fccee5'][i%3==0],a)
            oval(x,y-.14,r*1.43+.09,.074,.085,.074,'ffb526')
# A storybook with fanned pages.
for a in [-1,1]:
    x=a*.58
    box(x,-1.56,.14,.665,.49,.061,'157d88',-.18*a)
    for i in range(5): box(x,-1.56,.22+i*.049,.589,.44,.027,'ffedd2',-a*(.16+i*.032))
for i in range(5):
    x=1.79+(i%3)*.47
    z=.235+(i//3)*.47
    box(x,-1.57,z,.226,.226,.226,['fbbb32','ed704d','416bab','59b5a5','eb9558'][i])
    for k in range(1+i%3):oval(x+(k-(i%3)*.5)*.105,-1.797,z,.038,.018,.038,'fffad7')
for i in range(3):
    oval(-1.89+i*.23,-1.35+i%2*.26,.239,.253,.245,.241,['e53536','f7b231','e33829'][i])
    oval(-1.82+i*.23,-1.35+i%2*.26,.51,.129,.067,.038,'39864b',-.46)
for i in range(75):
    x=random.uniform(-5,5)
    y=random.uniform(-2,4.4)
    if abs(x)<2.98 and y<.87: continue
    for j in range(-1,2):
        oval(x+.05*j,y,.075,.022,.032,.102,'7fc24b' if j else '80ab49',j*.48)
for x,y,z,a in [(-2.21,1.14,2.73,.18),(1.68,.64,3.08,-.14)]:
    for side in [-1,1]:
        oval(x+side*.09,y,z+side*a*.24,.073,.058,.131,'ffc334',side*.6+a)
        oval(x+side*.065,y,z-.109+side*a*.14,.057,.056,.078,'ed7938',-side*.49+a)
    oval(x,y-.031,z-.044,.022,.026,.1,'874a2b',a)
for pos,power,tint,size in [((-3,-5,7),606,(1,.94,.82),4.8),((3,3,6),820,(1,.88,.66),4),((3,-5,4),214,(.76,.91,1),4.5)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    l=bpy.context.object
    l.data.energy=power
    l.data.size=size
    l.data.color=tint
    l.rotation_euler=(Vector((0,0,1.5))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-13.75,4.14))
cam=scene.camera=bpy.context.object
target=Vector((0,0,1.5))
cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=55
cam.data.dof.use_dof=True
cam.data.dof.focus_distance=(target-cam.location).length-.33
cam.data.dof.aperture_fstop=.63
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=93
scene.render.filepath=str(root/'art'/'posters'/'welcome.webp') if width>=1400 else str(root/'.local'/'cover.webp')
bpy.ops.render.render(write_still=True)
