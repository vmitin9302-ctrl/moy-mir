"""blender -b -t 6 -P packages/lesson-engine/workshop.py [-- shapes ball ...]"""
import bpy, sys, random
from math import pi, sin, cos, atan, sqrt
from pathlib import Path
from mathutils import Vector

out = Path(__file__).with_name("workshop")
out.mkdir(exist_ok=True)
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
models = "--glb" in args
library = None
if models:
    import runpy
    tools = Path(__file__).resolve().parents[2] / "tools/blender"
    exporter = runpy.run_path(str(tools / "workshop_models.py"))
    args = [name for name in args if name != '--glb'] or exporter["models"]
    if set(args) - set(exporter['models']):
        raise ValueError('Unknown workshop asset')
bpy.ops.wm.read_factory_settings(use_empty=True)
if models and set(args) == set(exporter["models"]):
    library = runpy.run_path(str(tools / "workshop_library.py"))
s = bpy.context.scene
r = s.render
r.engine = "CYCLES"
s.cycles.samples = 8
s.cycles.use_denoising = True
s.cycles.max_bounces = 3
s.cycles.diffuse_bounces = 2
s.cycles.seed = 47
pref = bpy.context.preferences.addons["cycles"].preferences
for api in ("OPTIX", "CUDA"):
    if api not in {x[0] for x in pref.get_device_types(bpy.context)}: continue
    pref.compute_device_type = api
    pref.refresh_devices()
    if any(d.type == api for d in pref.devices):
        for d in pref.devices: d.use = d.type == api
        s.cycles.device = "GPU"
        break
s.view_settings.view_transform = "Khronos PBR Neutral"
r.image_settings.file_format = "WEBP"
r.image_settings.quality = 93
r.image_settings.color_mode = "RGBA"
r.resolution_percentage = 100
s.world = bpy.data.worlds.new("Skylight")
s.world.color = (.65,.74,.88)
bpy.ops.object.camera_add()
camera = s.camera = bpy.context.object
camera.data.type = "ORTHO"
ink, white, cream, butter, orange, red = "233754","fffaf2","ffe4b6","ffc437","ff9034","ee5643"
blue, navy, mint, teal, leaf, jade = "61bfea","4868b7","92dbc1","259799","a6d658","469764"
wood, oak, pink, grape, peach = "af5b37","e99e5a","f792a1","9469bb","ffcba5"
R = random.Random(29)
mats = {}

def mat(c):
    if c not in mats:
        m = bpy.data.materials.new(c)
        m.use_nodes = True
        bs = m.node_tree.nodes.get("Principled BSDF")
        color = [(v/255)**2.2 for v in bytes.fromhex(c)]
        if library: m.diffuse_color = (*color,1)
        bs.inputs['Base Color'].default_value = (*color,1)
        bs.inputs['Roughness'].default_value = .42 if c != ink else .24
        if c in (oak,wood):
            tree=m.node_tree
            noise=tree.nodes.new("ShaderNodeTexNoise")
            noise.inputs['Scale'].default_value=7
            noise.inputs['Detail'].default_value=2
            coord=tree.nodes.new("ShaderNodeTexCoord")
            scale=tree.nodes.new("ShaderNodeVectorMath")
            scale.operation="MULTIPLY"
            scale.inputs[1].default_value=(.42,2,5)
            ramp=tree.nodes.new("ShaderNodeValToRGB")
            for j,f in enumerate((.65,1.3)):
                ramp.color_ramp.elements[j].color=(*(a*f for a in color),1)
            for a,b in [(coord.outputs['Generated'],scale.inputs[0]),(scale.outputs[0],noise.inputs[0]),(noise.outputs[0],ramp.inputs[0]),(ramp.outputs[0],bs.inputs[0])]:
                tree.links.new(a,b)
        mats[c]=m
    return mats[c]

def obj(x,y,z,c,tilt=0):
    o=bpy.context.object
    o.data.materials.append(mat(c))
    for p in o.data.polygons: p.use_smooth=True
    o.rotation_euler[1]=tilt
    o.location=(x,y,z)
    return o

def ball(x,y,z,c,a,b=None,d=None,tilt=0):
    n = 10 if a<.126 else 14 if a<.32 else 22 if a<.75 else 32
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n if models else 36,ring_count=n//2 if models else 24)
    o=obj(x,y,z,c,tilt)
    o.scale=(a,b or a,d or a)
    return o

def edge(o,e):
    if e:
        bevel=o.modifiers.new("Chamfer","BEVEL")
        bevel.width=e
        bevel.segments=(2 if e<.14 else 3) if models else 5
    o.modifiers.new("Normals","WEIGHTED_NORMAL")
    return o

def box(x,y,z,c,a,b,d,e=.08,tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=obj(x,y,z,c,tilt)
    for v in o.data.vertices:
        v.co.x*=a
        v.co.y*=b
        v.co.z*=d
    return edge(o,min(e,min(a,b,d)*.49))

def rod(x,y,z,c,a,h,tilt=0,t=None,e=.04):
    n = 12 if a<.2 else 18 if a<.54 else 28 if a<1 else 36
    bpy.ops.mesh.primitive_cone_add(vertices=n if models else 48,radius1=a,radius2=a if t is None else t,depth=h)
    return edge(obj(x,y,z,c,tilt),e)

def disc(x,y,z,c,a,h):
    o=rod(x,y,z,c,a,h,e=min(.07,h*.45))
    o.rotation_euler[0]=pi/2
    return o

def ring(x,y,z,c,a,w,angle=pi/2,tilt=0):
    bpy.ops.mesh.primitive_torus_add(major_radius=a,minor_radius=w,major_segments=32 if models else 64,minor_segments=8 if models else 12)
    o=obj(x,y,z,c,tilt)
    o.rotation_euler[0]=angle
    return o

def wire(coords,c,w):
    curve=bpy.data.curves.new("Cord","CURVE")
    curve.dimensions='3D'
    curve.bevel_depth=w
    curve.bevel_resolution=1 if models else 3
    if models: curve.resolution_u=5
    spline=curve.splines.new("BEZIER")
    spline.bezier_points.add(len(coords)-1)
    for p,pt in zip(spline.bezier_points,coords):
        p.co=pt
        p.handle_left_type=p.handle_right_type="AUTO"
    o=bpy.data.objects.new("Curve",curve)
    curve.materials.append(mat(c))
    s.collection.objects.link(o)
    for pt in (coords[0],coords[-1]): ball(*pt,c,w)

def light(loc,power,width,color):
    bpy.ops.object.light_add(type="AREA",location=loc)
    o=bpy.context.object
    o.rotation_euler=(-Vector(loc)).to_track_quat("-Z","Y").to_euler()
    o.data.energy=power
    o.data.shape="DISK"
    o.data.size=width
    o.data.color=color

def bake(name,w=20,h=3.45,angle=.207):
    if models:
        exporter["write_model"](name,angle,globals())
        if not library: clear_stage()
        return
    world=w==20
    q=1 if world else .27
    light((-11*q,-8*q,16*q),3150*q*q,9*q,(1,.91,.8))
    light((9*q,-9*q,10*q),1200*q*q,8*q,(.78,.9,1))
    light((5*q,4*q,13*q),2200*q*q,6*q,(1,.88,.72))
    if not world: light((1,-5,-2.4),207,6,(1,.93,.84))
    camera.location=(0,-30,h+angle*30)
    camera.rotation_euler=(pi/2-atan(angle),0,0)
    camera.data.ortho_scale=w
    r.film_transparent=not world
    r.resolution_x,r.resolution_y=(1800,900) if world else (420,420)
    r.filepath=str(out/(name+".webp"))
    bpy.ops.render.render(write_still=True)
    clear_stage()

def clear_stage():
    for o in list(s.objects):
        if o!=camera: bpy.data.objects.remove(o,do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)
    mats.clear()

def star(x,y,z,c,a):
    points=[(a*sin(j*pi/5)*(1 if j%2==0 else .56),a*cos(j*pi/5)*(1 if j%2==0 else .56)) for j in range(10)]
    prism(points,x,y,z,c,a*.49,a*.105)

def prism(points,x,y,z,c,depth,e):
    mesh=bpy.data.meshes.new("Cut")
    n=len(points)
    mesh.from_pydata([(u,v,d) for v in (-depth/2,depth/2) for u,d in points],[],[tuple(reversed(range(n))),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
    o=bpy.data.objects.new("Piece",mesh)
    s.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    edge(obj(x,y,z,c),e)

def room(wall,floor):
    box(0,7,-1,wall,26,.4,24)
    for j in range(14): box(0,6.15-j*1.22,-.2,floor,24,1.218,.4,.028)
    box(0,6.6,.22,cream,22,.4,.45)

def cloud(x,z,a):
    for u,v,w in [(-.63,0,.52),(0,.28,.8),(.72,0,.52)]:
        ball(x+a*u,5.4,z+a*v,white,a*w,a*.41,a*w*.8)

def space():
    room("384286","647dc1")
    for j in range(48):
        x=R.uniform(-11,11)
        z=R.uniform(0,7)
        if j%3: ball(x,6.52,z,white,R.uniform(.03,.064))
        else: star(x,6.42,z,butter,R.uniform(.16,.34))
    for i in (-1,1):
        x=i*7.9
        z=4.7+i*.83
        ball(x,3,z,orange if i==-1 else blue,1.28)
        ring(x,3,z,butter if i==-1 else mint,1.87,.16,.18*i,-.26*i)
        ball(x+i*1.9,3,z+1.3,pink,.4)
        for j in range(3):
            x=i*(6.6+j*1.6)
            h=2.3-j*.55 if i<0 else 1.3+j*.48
            box(x,1,h/2,navy,1.45,1.5,h,.2)
            box(x,1,h,white,1.55,1.6,.28)
            for k,c in enumerate([mint,butter,red]): disc(x,.21,h-.45-.45*k,c,.12,.09)
            for j2 in range(2): box(x+.43,.25,h-.62-j2*.26,ink,.14,.1,.13)
        for j in range(6):
            ball(i*(5+j*1.2),-4.8,.15,white,.94,.78,R.uniform(.56,1.25))
            ball(i*(5.3+j*1.2),-6.2,.12,"c7def9",.85,.72,R.uniform(.4,.92))

if not args or "shapes" in args:
    space()
    bake("shapes")

def tree(x,y,h,c,pine=False):
    rod(x,y,h*.27,wood,h*.073,h*.54,t=h*.049)
    if pine:
        for j,k in enumerate((c,jade,c)):
            rod(x,y,h*(.44+.18*j),k,h*(.31-.046*j),h*.41,t=.09,e=.15)
    else:
        for j in (-1,1,0):
            ball(x+.15*h*j,y-abs(j)*.25,h*(.81-.21*abs(j)),c,h*.22,h*.21,h*.24)
        for j in range(5):
            u=sin(j*3)*.12
            ball(x+h*u,y-.21*h,h*(.48+j*.1),orange if j%2 else butter,.15)

def blossom(x,y,z,c,a):
    for j in range(5):
        angle=2*pi*j/5
        ball(x+a*sin(angle),y,z+a*cos(angle),c,.68*a,.4*a,.82*a,angle)
    ball(x,y-a*.35,z,butter,a*.58)

def border(reef=False):
    for i in (-1,1):
        for j in range(5):
            x=i*(5.4+j*1.05)
            y=R.uniform(-5.8,-4)
            ball(x,y,0,R.choice([mint,grape,navy] if reef else [jade,leaf,"56bd92"]),1,1,R.uniform(.6,1.25))
            for k in (-1,1):
                ball(x+.1*k,y-1,.4,teal if reef else leaf,.17,.12,.5,.56*k)
            if not reef: blossom(x,y-1,.74,pink if j%2 else white,.15)

def park(name):
    room(dict(seasons="c7dbfd",autumn="ffdeab").get(name,"a2dbff"),dict(seasons=white,autumn="f2aa5d").get(name,"9dcc61"))
    for i in (-1,1):
        cloud(7.8*i,5.4,.94)
        for j in range(4):
            ball(i*(3+j*2.5),4.8,-.4,mint if j%2 else "70b6ad",2.8,1.25,2+j%3)
        if name=="travel":
            for j,c in enumerate((red,butter,teal)):
                x=(6+j*1.7)*i
                h=2.5+((j+i)%3)
                box(x,2,h/2,c,1.65,1.65,h,.14)
                box(x,2,h,cream,1.85,1.85,.27)
                for k in range(int(h)):
                    for u in (-.37,.37):
                        box(x+u,1.15,k+.6,white,.58,.22,.72)
                        box(x+u,1.04,k+.6,blue,.44,.13,.57)
            tree(i*8,.1,2.75,leaf)
        elif name=="compare":
            for j in range(2):
                x=i*(7+j*2.4)
                h=4.7-j
                rod(x,3,h/2,"47948d",2,h,t=.17,e=.15)
                rod(x,3,h*.89,cream,.61,h*.25,t=.13,e=.13)
            for j in range(3):
                x=i*(7+j*1.5)
                rod(x,-.4,1,wood,.11,2)
                for k in range(-2,3): ball(x+.4*k,-.5,2.15,leaf if k%2 else jade,.23,.25,.78,k*.72)
        else:
            foliage=dict(autumn=(red,butter,orange),spring=(pink,leaf,"ffc9c2")).get(name,(jade,leaf,"77bd5a"))
            for j,c in enumerate(foliage):
                x=i*(6.3+j*1.83)
                tree(x,1.6-j%2,5.42 if j==1 else 3.7,c,name=="seasons" or j==0)
            if name=="habitats":
                for j in range(3):
                    x=i*(6.8+j*1.13)
                    rod(x,-2,.58,cream,.22,1.16,t=.15)
                    ball(x,-2,1.14,red,.63,.63,.47)
                    for k in (-1,1):ball(x+.29*k,-2.48,1.29,white,.112)
            elif name=="seasons":
                x=i*7.8
                ball(x,-2,.88,white,.98)
                ball(x,-2,2.18,white,.76)
                box(x,-2,1.57,red,1.54,1.5,.35,.17)
                rod(x,-2,2.83,teal,.78,.49,t=.18,e=.14)
                ball(x,-2,3.12,butter,.24)
                for j in (-1,1): ball(x+j*.28,-2.68,2.25,ink,.093)
                ball(x,-2.8,2.04,orange,.12,.26,.13)
            else:
                for j in range(4):
                    x=i*(5.8+1.31*j)
                    if name=="autumn":
                        ball(x,-2,.61,orange,.76,.68,.62)
                        rod(x,-2,1.3,wood,.133,.34,.22)
                    else:
                        rod(x,-2,.72,jade,.092,1.39)
                        blossom(x,-2,1.55,butter if name=="summer" else white,.446)
    if name=="travel":
        box(0,-2,.02,"637794",22,3,.09)
        for j in range(-8,9):box(j*1.5,-2,.08,white,.94,.17,.055)
    if name!="seasons": border()
    else:
        for i in range(-7,8):ball(i*1.65,-5.8,.1,white,1.6,1,R.uniform(.54,1.22))

def reef():
    room("54bbc6","ffda91")
    for i in (-1,1):
        for j in range(8):
            x=R.uniform(5.8,10)*i
            ball(x,5,1,teal,.43,.53,R.uniform(1.6,4),R.uniform(-.6,.6))
            ring(x,3,R.uniform(3,7),mint,R.uniform(.12,.43),.045)
        for j,c in enumerate((red,pink,orange)):
            x=i*(6+j*1.6)
            h=4-j
            wire([(x,.6,0),(x-.23,.6,h*.5),(x,.6,h)],c,.22)
            for k in (-1,1):
                wire([(x,.6,h*.35),(x+.65*k,.6,h*.53),(x+.7*k,.6,h*.7)],c,.15)
        for j in range(5):
            x=i*(6+j)
            for k in (-1,0,1):
                ball(x+k*.26,-2,.8,jade if k else mint,.23,.3,1.1,k*.52)
        for j in range(3):star(i*(6+j*1.5),-3,.55,butter if j%2 else orange,.54)
    border(True)

for world in ("habitats","seasons","travel","compare","reef","spring","summer","autumn"):
    if args and world not in args: continue
    R.seed(world)
    if world=="reef": reef()
    else: park(world)
    bake(world)


def pencil(x,y,h,c,tilt):
    def point(z): return x+z*sin(tilt),y,z*cos(tilt)
    rod(*point(h*.5),c,.24,h,tilt)
    rod(*point(h+.21),cream,.24,.44,tilt,.08)
    rod(*point(h+.49),ink,.085,.18,tilt,.02)

def block(x,y,z,c,token):
    box(x,y,z,c,1.65,1.6,1.65,.21)
    box(x,y-.776,z,cream,1.36,.16,1.36,.065)
    if token==0: star(x,y-.92,z,c,.57)
    if token==1: disc(x,y-.907,z,c,.47,.13)
    if token==2: box(x,y-.91,z,c,.74,.14,.74,.08,.78)

def shop(name):
    wall=dict(counting="85cdbb",letters="c4abed",emotions="ecbbd7",routine="88cbcb",palette="ffd697",market="ffe4ae")
    room(wall[name],oak)
    colors=(red,teal,butter,grape,blue)
    for i in (-1,1):
        x=i*7.7
        if name=="market":
            for j in range(6):
                u=(5+j)*i
                box(u,1.4,6.54,red if j%2 else cream,1,3,1,.09)
                ball(u,.03,6,red if j%2 else cream,.5,.21,.49)
            for j,c in enumerate((butter if i<0 else leaf,red if i<0 else orange)):
                y,z=1-j*2,2.4-j*1.32
                box(x,y,z*.5-.27,wood,4.6,2,z-.54)
                for k in range(3): box(x,y-1,z-.18-k*.37,oak,4.61,.16,.345)
                for k in range(4):
                    for l in range(2):
                        u=x-1.61+k*1.07
                        v=y-.45+l*.93
                        ball(u,v,z+.21,c,.54)
                        rod(u,v,z+.78,wood,.046,.26,-.2)
                        ball(u+.18,v,z+.78,jade,.22,.1,.09,-.48)
        else:
            for j in range(-3,4): box(x+j,6.74,3.4,cream,.075,.079,9,.025)
            if name in ("routine","palette"):
                box(x,4,3.96,oak,4,1,4.69,.21)
                box(x,3.48,3.96,cream,3.82,.32,4.46,.16)
                box(x,3.31,3.96,blue,3.42,.21,4.12,.1)
                for j in (0,1):
                    box(x,3.11,3.96,white,.18 if j else 3.61,.18,4.26 if j else .18)
                box(x,3,1.8,oak,4.13,.89,.23)
                if name=="routine":
                    for k in range(4):
                        for j in range(4):ball(x+(k-1.5)*.8,3.16,2.51+j*.92,white,.049,.07,.235,.49)
                    for j in (-1,1):
                        box(x+j*1.76,2.94,3.96,butter,.78,.65,4.78,.31)
                        box(x+j*1.76,2.9,3.81,orange,.82,.74,.29)
                    for j in (-1,1):
                        u=x+.64*j
                        box(u,0,.44,red,1.12,2.3,.87,.42)
                        box(u,.5,1.08,red,1.1,1.26,1.98,.37)
                        box(u,.5,1.91,butter,1.21,1.38,.39,.18)
                        box(u,0,.18,ink,1.16,2.36,.29,.14)
                else:
                    for k in range(5):
                        pencil(x+(k-2)*.22,(-1)**k*.37,R.uniform(3.5,4.47),colors[k],(k-2)*.127)
                    rod(x,0,1.11,teal if i>0 else red,1,2.26,t=1.23,e=.19)
                    ring(x,0,2.18,cream,1.22,.11,0)
                    star(x,-1.14,1.18,butter,.62)
            else:
                for j in range(2):
                    z=2.6+j*2.66
                    box(x,3,z,oak,4.28,1.72,.23)
                    if name=="letters":
                        for k in range(6):
                            u=x-1.65+k*.54
                            h=R.uniform(1.45,2.16)
                            box(u,3,z+h*.5+.12,colors[(k+j+i)%5],.5,1.48,h)
                            for v in (.36,.64):box(u,2.24,z+v,cream,.46,.1,.13)
                    elif name=="counting":
                        for k in range(2):
                            block(x-.94+1.88*k,3,z+.95,colors[(j+k+i)%5],(k+i+j)%3)
                    else:
                        for k in range(3):
                            u=x+1.28*(k-1)
                            ball(u,3,z+.81,colors[(j+k+i)%5],.62,.57,.67)
                            for l in (-1,1):ball(u+.22*l,2.47,z+.89,ink,.073)
                            wire([(u-.15,2.46,z+.66),(u,2.44,z+.58),(u+.15,2.46,z+.66)],ink,.036)
                            ball(u,3,z+1.63,leaf,.39,.2,.14,-.26)
                if name=="emotions":
                    for k in (-1,1):
                        ball(x+k*.58,.1,1.25,red,.87,.65,1.24,.71*k)
                    ball(x,.1,.64,red,.72,.58,.61)
                else:
                    for k in range(2):block(x-.91+1.82*k,.36,.83,colors[(k+i)%5],(k+i)%3)
                    block(x,.36,2.49,butter,0)
        for k in range(4):
            u=i*(5.93+k*1.34)
            if name in ("palette","market"):
                c=colors[(k+i)%5]
                rod(u,-4,.41+(.17 if k%2 else 0),c,.54,.82+(.34 if k%2 else 0),e=.16)
                rod(u,-4,.91+(.34 if k%2 else 0),cream,.51,.24,e=.08)
            else:
                star(u,-4,.54,colors[(k+i)%5],.59)

for world in ("market","letters","counting","routine","palette","emotions"):
    if args and world not in args: continue
    R.seed(world)
    shop(world)
    bake(world)


def eye(x,y,z,a):
    ball(x,y,z,ink,a,a*.71,a*1.21)
    ball(x-.28*a,y-.63*a,z+.33*a,white,a*.29)

def smile(x,y,z,a,c=ink):
    wire([(x-a,y,z+a*.36),(x,y,z),(x+a,y,z+a*.36)],c,.053)

def rocket(n):
    for i in (-1,1):
        ball(i*.97,.12,-.61,red,.37,.37,.86,-.39*i)
        ball(i*1.19,.12,-1.22,orange,.257,.32,.2)
    rod(0,0,-1.24,ink,.66,.41,t=.44)
    rod(0,0,-1.39,navy,.72,.18)
    box(0,0,-.23,butter if n>=2 else "a1b1c9",1.94,1.53,1.94,.19)
    for i in (-1,1):
        for j in (-1,1):disc(i*.756,-.76,j*.75-.23,cream,.07,.075)
    prism([(-1.09,.75),(0,2.04),(1.09,.75)],0,0,0,red if n>=3 else "acbad1",1.56,.127)
    disc(0,-.81,-.22,cream,.694,.17)
    disc(0,-.91,-.22,blue if n else navy,.584,.163)
    if n:
        for i in (-1,1):
            eye(.24*i,-1,-.124,.098)
            ball(.36*i,-1,-.32,pink,.104,.026,.053)
        smile(0,-1,-.44,.16)

def toy(name):
    if name=="ball":
        ball(0,0,0,blue,1.49)
        for i in (-1,1):
            z=i*.68
            for j,c in enumerate((white,red,orange)):
                v=z+j*.16
                ring(v*sin(-.54),0,v*cos(-.54),c,sqrt(1.42**2-v*v),.121,0,-.54)
        star(-.14,-1.47,-.14,butter,.42)
    if name=="car":
        box(0,0,-.28,red,3.03,1.49,1.2,.41)
        box(-.22,0,.51,red,1.97,1.28,1.35,.43)
        for i in (-1,1):
            box(-.22+i*.414,-.624,.669,blue,.708,.166,.635,.08)
            disc(i*.91,-.637,-.74,ink,.536,.55)
            disc(i*.91,-.934,-.74,cream,.305,.129)
            disc(i*.91,-1.01,-.74,butter,.147,.084)
        ball(1.34,-.56,-.194,butter,.212,.167,.203)
        star(0,-.762,-.3,cream,.31)
    if name=="duck":
        ball(.2,0,-.59,butter,1.23,.84,.81)
        ball(1.16,0,-.36,butter,.38,.46,.74,.79)
        ball(.39,-.69,-.55,orange,.71,.22,.41,-.32)
        ball(-.52,0,.603,butter,.876)
        eye(-.81,-.79,.787,.163)
        ball(-.475,-.844,.43,pink,.188,.051,.093)
        ball(-1.24,-.36,.315,orange,.509,.52,.189)
        ball(-.41,0,1.42,butter,.13,.23,.31,.74)
    if name in ("circle","triangle","square"):
        if name=="circle":disc(0,0,0,blue,1.47,.56)
        if name=="square":box(0,0,0,butter,2.66,.55,2.66,.24)
        if name=="triangle":prism([(-1.67,-1.23),(0,1.59),(1.67,-1.23)],0,0,0,red,.61,.19)

def animal(name):
    if name=="fish":
        for i in (-1,1):
            ball(1.17,0,i*.32,red,.47,.22,.33,-i*.67)
            ball(-.26,0,i*.91,red,.49,.21,.243)
        ball(-.301,0,0,orange,1.29,.77,.97)
        if models:
            for x in (-.19,.44):
                radius = sqrt(1 - ((x+.301)/1.29)**2)
                band = ring(x,0,0,cream,radius-.031,.101,0,pi/2)
                band.scale=(.97,.77,1)
        else:
            for x,b,h in [(-.19,.78,.97),(.44,.644,.814)]:
                ball(x,0,0,cream,.238,b,h,.09)
        eye(-.974,-.62,.15,.184)
        ball(-.77,-.71,-.174,pink,.147,.044,.084)
        smile(-1.13,-.554,-.277,.19)
    if name=="bird":
        ball(0,0,-.33,blue,1.17,.97,1.13)
        ball(0,-.69,-.58,cream,.856,.32,.71)
        ball(0,0,.49,blue,1.16,.976,.96)
        for i in (-1,1):
            ball(1.1*i,-.17,-.39,teal,.342,.38,.707,-.64*i)
            ball(.44*i,-.43,-1.38,orange,.39,.39,.19)
            ball(.68*i,-.79,.21,pink,.186,.061,.112)
            eye(.473*i,-.89,.61,.163)
        ball(0,-1,.302,orange,.347,.328,.19)
        ball(.213,.09,1.372,blue,.173,.176,.346,.93)
    if name in ("bear","squirrel"):
        c=orange if name=="squirrel" else oak
        if name=="squirrel":
            ball(.97,.67,.18,orange,.69,.507,1.21,.25)
            ball(1.04,.67,1.03,cream,.58,.55,.57)
            ball(-.24,0,-.76,c,.79,.59,.79)
            ball(-.25,-.52,-.79,cream,.59,.26,.57)
            for i in (-1,1):
                ball(-.25+i*.51,-.52,-1.31,wood,.371,.451,.23)
                ball(-.25+i*.52,-.54,-.64,c,.254,.31,.413,-.58*i)
        x,z=(-.25,.34) if name=="squirrel" else (0,0)
        a=1 if name=="squirrel" else 1.29
        ball(x,0,z,c,a,a*.748,a*.893)
        for i in (-1,1):
            u=x+i*a*.71
            ball(u,0,z+.71*a,c,.396,.29,.41)
            ball(u,-.21,z+.71*a,peach,.23,.11,.23)
            eye(x+.47*i*a,-.68*a,z+.09,.127*a)
            ball(x+.64*i*a,-.56*a,z-.16,pink,.151,.07,.09)
        ball(x,-.67*a,z-.276,cream,.54*a,.24,.347*a)
        ball(x,-.67*a-.24,z-.147,ink,.165,.123,.116)
        smile(x,-.67*a-.24,z-.389,.168)
    if name in ("glad","sad","surprised","asking"):
        rod(0,0,1,ink,.064,.7)
        ball(0,0,1.439,orange,.226)
        box(0,0,0,teal,3.36,.73,1.12,.349)
        box(0,0,0,mint,2.93,1.48,2.47,.651)
        box(0,-.671,-.09,ink,2.49,.486,1.85,.239)
        for i in (-1,1):
            ball(i*.613,-.929,.034,white,.181,.069,.2 if name=="glad" else .289)
            ball(i*.785,-.951,-.349,pink,.204,.04,.101)
            if name=="sad":ball(i*.687,-.937,.46,mint,.276,.046,.062,.363*i)
        if name=="glad":smile(0,-.948,-.51,.384,white)
        elif name=="surprised":ball(0,-.937,-.466,white,.17,.068,.23)
        else:smile(0,-.943,-.345,-.311 if name=="sad" else .113,white)

for n in range(4):
    name="rocket"+str(n)
    if args and name not in args: continue
    rocket(n)
    bake(name,4.12,.15,.06)
for name in "car ball duck triangle square circle fish bird squirrel bear glad sad surprised asking".split():
    if args and name not in args: continue
    toy(name)
    animal(name)
    bake(name,3.7,0,.116)


for n in range(5):
    name="rabbit"+str(n)
    if args and name not in args:continue
    fur="efc798"
    ball(0,0,-.777,butter if n else fur,.72,.64,.79)
    if n:
        rod(0,0,-.881,butter,.82,1.045,t=.562,e=.09)
        box(0,-.72,-.929,cream,.07,.16,.85,tilt=0).rotation_euler[0]=-.23
    if n==4:box(0,.41,-.74,navy,1.97,.74,1.52,.36)
    for i in (-1,1):
        ball(.709*i,-.18,-.79,butter if n else fur,.23,.245,.448,-.384*i)
        if n==4:ball(.451*i,-.56,-.72,navy,.125,.098,.427,.254*i)
        ball(.51*i,0,1.28,fur,.294,.23,.764,.367*i)
        ball(.55*i,-.157,1.297,pink,.151,.092,.565,.367*i)
        u=i*.409
        shoe=red if n>=3 else teal if n==2 else fur
        ball(u,-.324,-1.531,shoe,.382,.526,.281)
        if n>=2:rod(u,-.246,-1.38,shoe,.363,.401)
    ball(0,0,.329,fur,1.154,.879,.897)
    for i in (-1,1):
        eye(.452*i,-.811,.486,.169)
        ball(.699*i,-.67,.19,pink,.213,.082,.097)
        ball(.149*i,-.82,.168,cream,.24,.151,.164)
    ball(0,-.966,.251,wood,.121,.079,.094)
    bake(name,4.08,.035,.077)


def vehicles(name):
    if name=="plane":
        ball(-1.13,0,.46,red,.229,.225,.829,-.45)
        ball(.03,0,0,blue,1.66,.508,.463,-.14)
        for i in range(5):disc(-.66+i*.318,-.49,.054+i*.032,ink,.096,.067)
        prism([(-.69,1.21),(-.28,1.21),(.54,.12),(-.04,.12)],0,.24,0,orange,.276,.061)
        prism([(-.79,-1.19),(-.31,-1.19),(.63,-.13),(-.03,-.13)],0,-.51,0,red,.34,.081)
        ball(1.14,-.294,.342,ink,.284,.128,.126,.11)
    elif name=="ship":
        prism([(-1.11,-1.08),(-1.73,-.041),(1.73,-.041),(1.11,-1.08)],0,0,0,teal,1.18,.112)
        box(0,0,-.966,red,2.36,1.26,.29,.113)
        for i in range(4):disc(-.831+i*.548,-.59,-.42,cream,.167,.08)
        box(0,0,.056,butter,2.618,.99,.304)
        box(.259,0,.444,blue,1.15,.815,.602,.128)
        box(-.795,0,.711,ink,.502,.63,1.083)
        box(-.795,0,1.08,red,.57,.69,.175)
        rod(.54,0,1.077,wood,.054,.89)
        prism([(.53,1.54),(1.56,1.326),(.53,1.095)],0,0,0,red,.142,.065)
    elif name=="train":
        box(-.885,0,.279,teal,1.29,1.2,1.732,.161)
        box(-.885,-.606,.531,cream,.77,.13,.688)
        box(-.885,0,1.147,red,1.455,1.38,.253)
        box(.614,0,-.12,teal,1.718,1.26,.91,.137)
        rod(.872,0,.671,ink,.251,.755,t=.355)
        rod(.872,0,1.021,ink,.442,.19)
        box(0,0,-.53,red,3.321,1.318,.292)
    else:
        box(0,0,.067,butter,3.285,1.35,2.08,.343)
        for i in range(4):box(-1.127+.745*i,-.671,.436,blue,.582,.142,.713,.067)
        box(0,-.671,-.217,orange,3.121,.117,.162)
        ball(1.383,-.57,-.535,cream,.155)
    if name in ("train","bus"):
        for x in ([-.9,.35,1.09] if name=="train" else [-.91,.91]):
            a=.557 if x<0 and name=="train" else .361
            disc(x,-.63,a-1.337,ink,a,.392)
            disc(x,-.838,a-1.337,cream,a*.544,.115)

def produce(name):
    if name in ("apple","pear"):
        apple=name=="apple"
        rod(-.054,0,1.023,wood,.091,.868,-.21)
        ball(.478,0,1.32,leaf,.514,.233,.196,-.326)
        if apple:
            for i in (-1,1):ball(i*.46,0,-.198,red,.913,1.101,1.193,.227*i)
        else:
            ball(0,0,-.494,leaf,1.112,1.071,.984)
            rod(0,0,.383,leaf,.982,1.317,t=.443,e=.311)
    if name=="bun":
        ball(0,0,-.157,oak,1.572,1.25,1.055)
        for i in (-1,0,1):
            wire([(i*.64,-1.18+i*i*.12,.194),(i*.64-.11,-.982+i*i*.15,.513),(i*.64,-.52,.801-i*i*.127)],cream,.094)
    if name=="carrot":
        rod(-.23,0,-.344,orange,.132,2.72,.688,.713,.156)
        for i in (-1,0,1):ball(.764+.377*i,0,1.096-.28*i,jade,.207,.224,.588,.723+i*.533)
        for i in range(3):ball(.086-i*.325,-.592+i*.127,.114-.37*i,red,.22,.061,.063,.628)
    if name=="honey":
        rod(0,0,-.22,orange,1.133,2.239,e=.281)
        rod(0,0,1.126,oak,1.016,.538,e=.147)
        rod(0,0,-.238,cream,1.165,1.142)
        blossom(0,-1.169,-.063,red,.279)

def homes(name):
    if name=="hollow":
        rod(0,0,-.082,wood,1.424,2.913,t=1.187,e=.22)
        disc(0,-1.124,0,oak,1.027,.55)
        disc(0,-1.418,0,"5a2814",.82,.061)
        ball(.981,-.41,1.202,leaf,.36,.245,.696,.864)
    elif name=="nest":
        for i in (-1,0,1):ball(i*.758,0,.154,cream,.413,.456,.694,.21*i)
        for i in range(4):
            ring(0,0,i*.221-.712,oak if i%2 else wood,.81+.17*i,.18,.169,.124*(-1)**i)
        for i in (-1,1):ball(i*1.17,-.63,.072,leaf,.18,.228,.563,i*1.038)
    else:
        ball(0,0,-.636,blue,1.65,1.293,.447)
        for x in (-1.073,-.735):
            rod(x,.46,.387,jade,.049,1.68)
            rod(x,.46,1.019,wood,.127,.72,e=.116)
        for i in (-1,0,1):ball(.607,-.773,-.284,pink,.173,.192,.338,.921*i)
        ball(.607,-.773,-.546,jade,.641,.321,.109)
        wire([(-1,-.91,-.638),(-.67,-1.22,-.64),(-.219,-1.248,-.637)],cream,.043)

for name in "train bus plane ship apple pear carrot honey bun hollow pond nest".split():
    if args and name not in args: continue
    if name in ("train","bus","plane","ship"): vehicles(name)
    elif name in ("pond","nest","hollow"): homes(name)
    else:produce(name)
    bake(name,3.74,0,.168)


for name in "poppy catfish house juice smoke bridge cheese dino".split():
    if args and name not in args:continue
    if name=="poppy":
        rod(0,0,-.65,jade,.088,2)
        for i in (-1,1):ball(i*.524,-.11,-.91,jade,.279,.172,.738,i*1.03)
        for j in range(6):
            a=j*pi/3
            ball(.641*sin(a),.07*(j%2),.51+.572*cos(a),red if j%2 else "f83939",.66,.29,.653,a)
        disc(0,-.251,.51,ink,.523,.36)
        for j in range(10):ball(.366*sin(j*pi/5),-.444,.51+.366*cos(j*pi/5),butter,.053)
    if name=="catfish":
        ball(-.15,0,.037,teal,1.28,.592,.776)
        ball(-.74,-.25,-.157,mint,.77,.461,.611)
        for i in (-1,1):
            ball(1.16,0,.037+i*.31,teal,.188,.17,.78,i*.81)
            wire([(-1.212,-.728,-.163),(-1.245+.34*i,-.763,-.693),(-1.02+.64*i,-.725,-.934)],ink,.047)
        eye(-1.123,-.54,.23,.174)
    if name in ("house","smoke"):
        z=-.764 if name=="smoke" else -.184
        box(0,0,z,cream,2.228,1.812,1.964)
        box(.582,0,z+.998,wood,.472,.61,1.573)
        prism([(-1.548,.661),(0,1.912),(1.548,.661)],0,0,z,red,2.14,.11)
        box(-.407,-.91,z-.283,oak,.723,.151,1.313)
        ball(-.179,-1.019,z-.373,butter,.089)
        box(.563,-.949,z,blue,.716,.169,.776)
        if name=="smoke":
            for j in range(5):ball(.558-.24*j,0,1.067+j*.094,"8a97b1",.196+j*.079)
    if name=="juice":
        box(0,0,-.27,orange,1.772,1.315,2.427,.148)
        prism([(-.864,.789),(-.4,1.363),(.4,1.363),(.864,.789)],0,0,0,cream,1.3,.066)
        wire([(.167,0,1.343),(.379,0,1.541),(1.023,0,1.712)],red,.081)
        disc(0,-.695,-.252,cream,.647,.083)
        ball(0,-.759,-.357,red,.401,.114,.447)
        ball(.211,-.789,.078,jade,.215,.079,.098,-.344)
    if name=="bridge":
        box(0,.11,-1,blue,3.392,1.658,.314,.144)
        for i in (-1,1):
            box(i*1.203,0,-.39,wood,.48,.91,1.428)
            box(i*1.203,0,.64,oak,.249,.217,1.052)
        box(0,0,.244,oak,3.486,1.116,.331)
        wire([(-1.586,0,.78),(0,0,1.134),(1.586,0,.78)],wood,.101)
        for i in range(-1,2):rod(i*.61,0,.742,wood,.079,.69)
    if name=="cheese":
        prism([(-1.572,-.927),(-1.572,1.126),(1.62,-.349),(1.62,-.927)],0,0,0,butter,1.436,.108)
        for x,z,a in [(-1.03,.412,.264),(-.793,-.45,.217),(.013,-.229,.296),(.967,-.504,.128)]:
            disc(x,-.71,z,orange,a,.053)
    if name=="dino":
        for i in range(4):ball(-1.2+i*.285,.1,-.32+i*.492,orange,.482)
        ball(-.46,.27,-.937,mint,.763,.537,.841)
        ball(-.394,0,.353,jade,1.134,.738,1.131)
        ball(.505,0,-.122,leaf,1.123,.728,.768)
        eye(-.439,-.719,.597,.229)
        ball(-.784,-.704,.094,pink,.188,.054,.109)
        smile(.612,-.728,-.361,.467)
        ball(1.056,-.618,.114,jade,.093)
    bake(name,3.89,0,.131)

if models:
    for name in exporter["clothing"]:
        if name in args:
            exporter["dress"](name,globals())
            bake(name,4,0,.16)
    for name in exporter["symbols"]:
        if name in args:
            exporter["symbol"](name,globals())
            bake(name,4,0,.07)
    if library:
        library['save'](s, exporter['directory'], exporter['models'])
