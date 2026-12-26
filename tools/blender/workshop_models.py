"""blender -b --python-exit-code 1 -P packages/lesson-engine/workshop.py -- --glb [rocket3 ...]"""
import bpy, json, struct
from math import atan, pi, sin, cos, sqrt, ceil
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path

directory = Path(__file__).resolve().parents[2] / "art/workshop"
directory.mkdir(exist_ok=True)
clothing = "cap scarf coat socks boots pack shoes sandals".split()
digits = "one two three four five".split()
symbols = "quiet drink help friend nearby rest em es de".split() + digits + ["price"+str(i) for i in range(1,6)]
models = """
rocket0 rocket1 rocket2 rocket3 car ball duck triangle square circle
fish bird squirrel bear glad sad surprised asking
rabbit0 rabbit1 rabbit2 rabbit3 rabbit4
train bus plane ship apple pear carrot honey bun hollow pond nest
poppy catfish house juice smoke bridge cheese dino
""".split() + clothing + symbols


def finish(name):
    """A single physically based finish per object, with no extra draw calls."""
    if name in clothing or name.startswith("rabbit") or name in ("squirrel","bear","bird","dino"):
        return "Felt", .79, 0
    if name.startswith("price"):
        return "Brass", .31, .42
    if name in digits or name in ("em","es","de","circle","triangle","square"):
        return "Lacquer", .32, .034
    if name in ("house","smoke","bridge","nest","hollow"):
        return "Carved", .58, 0
    if name in ("apple","pear","carrot","poppy"):
        return "Fruit", .32, 0
    if name in ("bun","cheese"):
        return "Matte", .72, 0
    if name.startswith("rocket") or name in ("bus","train","car","plane","ship","glad","surprised","sad","asking"):
        return "Enamel", .264, .126
    if name in ("pond","fish","catfish","honey","juice","drink"):
        return "Glaze", .245, .041
    return "Satin", .387, 0


def refine_strokes(stage):
    # Match end-cap rings to the swept tubes. An eight-sided tube leaves
    # a scallop where it meets its spherical cap on large class displays.
    import bmesh
    for piece in stage.objects:
        if piece.type=="CURVE":
            piece.data.bevel_resolution=3
            piece.data.resolution_u=8
        if piece.type=="MESH" and len(piece.data.vertices)==86:
            # 14 longitudes and seven rings in the shared studio sphere.
            mesh=bmesh.new()
            bmesh.ops.create_uvsphere(mesh,u_segments=16,v_segments=10,radius=1.)
            for face in mesh.faces:face.smooth=True
            mesh.to_mesh(piece.data)
            mesh.free()
            piece.data.update()


def bake_contacts(vertices, indices, bounds):
    """Integrate short-range ambient visibility directly on the final indexed mesh."""
    points = [Vector(vertex[:3]) for vertex in vertices]
    triangles = list(zip(indices[::3], indices[1::3], indices[2::3]))
    tree = BVHTree.FromPolygons(points, triangles, all_triangles=True)
    extent = max(max(axis)-min(axis) for axis in bounds)
    radius, bias = .107*extent, .0007*extent
    # A reproducible cosine-weighted hemisphere. Each sample represents equal flux.
    rays = []
    for i in range(32):
        a = i*pi*(3-sqrt(5))
        t = (i+.5)/32
        rays.append(Vector((sqrt(t)*cos(a), sqrt(t)*sin(a), sqrt(1-t))))
    top = Vector((0,0,1))
    for point, vertex in zip(points, vertices):
        normal = Vector(vertex[3:6]).normalized()
        orient = top.rotation_difference(normal)
        origin = point+normal*bias
        occlusion = 0.
        for v in rays:
            distance = tree.ray_cast(origin, orient @ v, radius)[3]
            if distance is not None:
                u = min(1., distance/radius)
                occlusion += (1-u)**2*(1+2*u)
        factor = 1-.21*occlusion/len(rays)
        # Preserve the limit even after quantization of very dark pigments.
        rgb = [max(ceil(c*.79), round(c*factor)) for c in vertex[6:]]
        yield struct.pack('<6f4B', *vertex[:6], *rgb, 255)


def write_model(name, angle, studio):
    detail(name, studio)
    if name in digits or name in ("em","es","de"):
        refine_strokes(studio["s"])
    surface, roughness, metal=finish(name)
    # Rotate Blender's -Y view to Three's +Z, preserving the camera elevation.
    slope = dict(sandals=.89,shoes=.56,boots=.28,cap=.28,pond=.43,nest=.31).get(name,angle)
    view = Matrix.Rotation(atan(slope)-pi/2, 4, 'X')
    deps = bpy.context.evaluated_depsgraph_get()
    vertices, indices = {}, []
    for source in studio["s"].objects:
        if source.type not in ("CURVE", "MESH"):
            continue
        obj = source.evaluated_get(deps)
        mesh = obj.to_mesh()
        transform = view @ obj.matrix_world
        normals = transform.to_3x3().inverted().transposed()
        color = source.data.materials[0].name
        base = [(c / 255)**2.2 for c in bytes.fromhex(color)]
        positions = [transform @ vertex.co for vertex in mesh.vertices]
        mesh.calc_loop_triangles()
        cache = []
        for loop, corner in zip(mesh.loops, mesh.corner_normals):
            p = positions[loop.vertex_index]
            n = (normals @ corner.vector).normalized()
            # Gentle warm bounce under the chin and painted grain along wooden pieces.
            gain = 1 + .079 * n.y - .027*n.x
            if surface=="Felt":
                gain *= 1+.023*sin(51*p.x+7*p.z)*sin(29*p.y+11*p.x)
            if color in (studio["wood"],studio["oak"]):
                gain += .064*sin(p.y*24 + 1.7*sin(4*p.x) + p.z*6)
            rgb = tuple(min(255,round(c*gain*255)) for c in base)
            key = (*p, *(round(c,4) for c in n), *rgb)
            cache.append(vertices.setdefault(key, len(vertices)))
        for tri in mesh.loop_triangles:
            ids = [cache[i] for i in tri.loops]
            if len(set(ids)) == 3:
                indices.extend(ids)
        obj.to_mesh_clear()

    count = len(vertices)
    assert count < 65536
    stride = 28
    bounds = list(zip(*vertices))[:3]
    payload = b''.join(bake_contacts(vertices, indices, bounds))
    data = payload + struct.pack('<%dH' % len(indices), *indices)
    primitive = dict(attributes=dict(POSITION=0,NORMAL=1,COLOR_0=2),indices=3,material=0)
    meta = dict(
        asset=dict(version='2.0',generator='Moy Mir / Workshop'),
        scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name=name,mesh=0)],
        meshes=[dict(name=name,primitives=[primitive])],
        materials=[dict(name=surface,pbrMetallicRoughness=dict(
            roughnessFactor=roughness, metallicFactor=metal))],
        accessors=[
            dict(bufferView=0,componentType=5126,count=count,type='VEC3',min=list(map(min,bounds)),max=list(map(max,bounds))),
            dict(bufferView=0,byteOffset=12,componentType=5126,count=count,type='VEC3'),
            dict(bufferView=0,byteOffset=24,componentType=5121,count=count,type='VEC4',normalized=True),
            dict(bufferView=1,componentType=5123,count=len(indices),type='SCALAR')
        ],
        buffers=[dict(byteLength=len(data))],
        bufferViews=[
            dict(buffer=0,byteLength=len(payload),byteStride=stride,target=34962),
            dict(buffer=0,byteOffset=len(payload),byteLength=len(indices)*2,target=34963)
        ])
    text = json.dumps(meta,separators=(',',':'),allow_nan=False).encode()
    text += b' ' * (-len(text)%4)
    data += bytes(-len(data)%4)
    header = struct.pack('<4sIII4s',b'glTF',2,28+len(text)+len(data),len(text),b'JSON')
    glb = header + text + struct.pack('<I4s',len(data),b'BIN\x00') + data
    (directory / (name+'.glb')).write_bytes(glb)
    print(name, len(indices)//3,'triangles',len(glb),'bytes')
    if studio.get("library"):
        center = Vector([(max(axis)+min(axis))*.5 for axis in bounds])
        studio["library"]["collect"](studio["s"], name, atan(slope), center, (surface,roughness,metal))


def detail(name, studio):
    ball,wire,disc,box = (studio[k] for k in ('ball','wire','disc','box'))
    ink,cream,butter,teal,red = (studio[k] for k in ('ink','cream','butter','teal','red'))
    if name=='duck':
        ball(-1.238,-.36,.226,red,.432,.519,.087)
        wire([(-.944,-.775,1.024),(-.841,-.815,1.08),(-.734,-.825,1.058)],ink,.023)
        for j in range(3):
            ball(.23+j*.22,-.875,-.585+j*.074,butter,.19,.04,.08,-.4)
    if name=='car':
        for i in (-1,1):
            disc(i*.91,.637,-.74,ink,.536,.55)
            disc(i*.91,.934,-.74,cream,.305,.129)
            disc(i*.91,1.01,-.74,butter,.147,.084)
            box(-.22+i*.414,.624,.669,studio["blue"],.708,.166,.635,.08)
            disc(i*.91,-1.056,-.74,red,.063,.049)
        box(.721,0,.616,studio["blue"],.103,.82,.556,.052)
    if name.startswith('rocket'):
        for i in (-1,1):
            for j in range(3):
                z=-.69+j*.047
                disc(i*(.48+j*.08),-.78,z,teal,.032,.05)

    if name in ('bird','squirrel','bear') or name.startswith('rabbit'):
        x,z = (-.25,.34) if name=='squirrel' else (0,0)
        for i in (-1,1):
            if name=='bird':
                ball(.36*i,-.913,1.016,teal,.129,.039,.045,i*.274)
                for j in range(2):
                    ball(i*(1.008+j*.156),-.495,-.451+.096*j,studio["mint"],.066,.043,.156,-.558*i)
                for j in (-1,1):
                    ball(.44*i+.124*j,-.798,-1.361,butter,.049,.093,.053)
            elif name.startswith('rabbit'):
                wire([(.348*i,-.791,.789),(.44*i,-.777,.831),(.551*i,-.724,.811)],studio['wood'],.026)
                wire([(0,-.971,.181),(.097*i,-.962,.097),(.194*i,-.942,.141)],studio['wood'],.023)
                for j in range(2):
                    ball((.624+j*.101)*i,-.749,.179+.04*j,cream,.027)
                if name!='rabbit0':
                    ball(.325*i,-.691,-1.127,"eca13c",.159,.081,.12)
                    wire([(.21*i,-.751,-1.068),(.321*i,-.777,-1.106),(.442*i,-.723,-1.07)],cream,.029)
                    ball(.481*i,-.595,-.622,studio["orange"],.078)
                if name in ('rabbit3','rabbit4'):
                    disc(.409*i,-.792,-1.564,cream,.076,.058)
            else:
                s=1.29 if name=='bear' else 1
                ball(x+i*.469*s,-.636*s,z+.39,studio["wood"],.113,.04,.036,.29*i)
                for j in (-1,1):
                    ball(x+i*(.632+j*.048)*s,-.63*s,z-.15+.029*j,cream,.024)
        if name=='bird':
            ball(-.092,.08,1.435,studio['blue'],.11,.171,.272,-.72)
        elif name.startswith('rabbit') and name!='rabbit0':
            for j in range(2):disc(0,-.795,-.966-.201*j,red,.055,.047)
        elif name=='squirrel':
            ball(-.25,-.719,-.749,studio['oak'],.289,.231,.379)
            ball(-.25,-.751,-.575,studio['wood'],.297,.252,.157)
            ball(-.226,-.776,-.433,studio['wood'],.041,.045,.098,.157)
        elif name=='bear':
            for j in (-1,1):ball(.241*j,-1.141,-.289,studio['wood'],.032)

    if name in ('glad','sad','surprised','asking'):
        for i in (-1,1):
            for j in (-1,0,1):
                box(1.544*i,-.353,.143*j,ink,.061,.101,.085)
            if name=='glad':
                wire([(.47*i,-.944,.352),(.6*i,-.939,.424),(.749*i,-.925,.374)],studio['mint'],.034)
            if name=='surprised':
                ball(.652*i,-.916,.461,studio['mint'],.113,.065,.075)
            if name=='asking':
                ball(.612*i,-.938,.439,studio['mint'],.154,.05,.047,-.3*i)
        if name=='sad':
            ball(-.53,-.952,-.361,studio["blue"],.074,.053,.121)
        box(0,-.712,-1.081,teal,.432,.114,.069)
        ball(-.063,-.192,1.49,cream,.051)
    if name=='dino':
        wire([(-.659,-.655,.917),(-.482,-.709,.976),(-.316,-.694,.914)],teal,.052)
        for j in range(3):
            ball(-.78-j*.118,-.643,.374+.117*j,cream,.045)
        for j in range(3):
            ball(.188+j*.167,-.623,.37-j*.04,studio['jade'],.054)
    if name=='fish':
        ball(.25,-.706,-.152,red,.292,.155,.215,.39)
        wire([(.169,-.85,-.218),(.28,-.861,-.165),(.402,-.834,-.093)],butter,.027)
        for j in range(2):
            ball(.55+j*.147,-.518,-.397+j*.101,butter,.061)
    if name=='catfish':
        ball(.26,-.467,-.268,studio['jade'],.359,.17,.162,.51)
        ball(.074,.032,.657,studio['mint'],.451,.168,.302,.722)
        smile=studio['smile']
        smile(-.874,-.721,-.211,.126)
    if name in ('bus','train'):
        for x in ([-.9,.35,1.09] if name=="train" else [-.91,.91]):
            a=.557 if x<0 and name=="train" else .361
            disc(x,.63,a-1.337,ink,a,.392)
            disc(x,.838,a-1.337,cream,a*.544,.115)
            disc(x,-.921,a-1.337,red,a*.222,.06)
        if name=='train':
            box(.729,-.942,-.967,studio['oak'],.826,.076,.088)
        else:
            for i in range(4):
                box(-1.127+.745*i,.671,.436,studio['blue'],.582,.142,.713,.067)
                box(-1.127+.745*i,-.739,.615,cream,.311,.026,.046)
            box(1.609,0,.419,studio["blue"],.089,.907,.699)
    if name in ('house','smoke'):
        z=-.764 if name=='smoke' else -.184
        for w,h in ((.051,.698),(.684,.051)):
            box(.563,-1.051,z,cream,w,.071,h)
        disc(0,-1.081,z+1.163,cream,.199,.045)
        disc(0,-1.117,z+1.163,teal,.133,.041)
    if name=='ship':
        for x in (-.017,.372,.698):
            box(x,-.415,.452,ink,.212,.069,.342)



def dress(name,studio):
    ball,wire,disc,box,rod,star,ring = (studio[k] for k in ('ball','wire','disc','box','rod','star','ring'))
    ink,cream,butter,teal,red,orange,blue,mint,navy = (studio[k] for k in ('ink','cream','butter','teal','red','orange','blue','mint','navy'))
    if name=='cap':
        ball(-.232,.14,.196,red,1.236,.999,.967)
        rod(-.232,.14,-.172,"b93840",1.174,.282,e=.136).scale.y=.846
        ball(.396,-.546,-.289,"c44438",1.29,.891,.154,.088)
        ball(-.232,.14,1.13,"b93840",.204,.177,.137)
        for i in (-1,1):
            wire([(-.232,.036,1.12),(-.232+i*.563,-.49,.818),(-.232+i*.84,-.598,.223)],"d34d40",.027)
        disc(-.234,-.83,.34,cream,.314,.108)
        star(-.231,-.898,.354,orange,.26)
    elif name=='scarf':
        for i in (-1,1):
            x=i*.641
            h=1.56-i*.221
            box(x,0,.354-h*.5,red,.695,.396,h,.162,-.192*i)
            for j in (.191,.389):
                box(x+.083*i,-.024,.354-h+j,cream,.71,.422,.104,.05,-.19*i)
            for j in range(-2,3):
                ball(x+.116*i+.126*j,0,.354-h-.069+j*i*.021,orange,.059,.126,.192,-.191*i)
        box(0,0,.648,"ff7e4e",3.18,1.33,1.16,.54)
        for i in (-1,0,1):
            box(i*.807,-.019,.648,cream,.197,1.33,1.17,.09)
    elif name=='coat':
        ball(0,.153,.777,butter,.854,.689,.882)
        ball(0,-.372,.827,"b06232",.652,.379,.653)
        rod(0,0,-.434,butter,1.004,1.918,t=.684,e=.108).scale.y=.71
        rod(0,0,-1.115,cream,.996,.163,t=.967,e=.034).scale.y=.716
        box(0,-.651,-.381,cream,.074,.142,1.899).rotation_euler[0]=-.131
        for i in (-1,1):
            box(1.031*i,0,-.14,butter,.645,.674,1.753,.283,-i*.617)
            box(1.384*i,0,-.641,cream,.689,.687,.194,.086,-i*.617)
            box(1.461*i,0,-.761,orange,.643,.671,.186,.076,-i*.617)
            box(.482*i,-.538,-.632,orange,.481,.173,.47,.077,.257*i)
            box(.482*i,-.607,-.515,"ffe386",.504,.176,.133,.056,.257*i)
            ball(.243*i,-.645,.339,"ffd759",.343,.226,.172,-i*.419)
        for j in range(3):disc(0,-.689-j*.039,.074-j*.408,red,.077,.087)
    elif name=='pack':
        box(0,0,-.048,navy,2.446,1.171,2.803,.556)
        box(0,-.256,-.074,blue,2.311,1.041,2.638,.499)
        wire([(-.431,0,1.133),(-.34,0,1.558),(.341,0,1.558),(.431,0,1.133)],ink,.104)
        box(0,-.765,-.642,butter,1.988,.609,1.077,.281)
        box(0,-1.062,-.52,studio['wood'],1.651,.099,.071)
        box(.61,-1.143,-.614,cream,.127,.083,.298)
        disc(0,-.754,.614,cream,.407,.126)
        star(0,-.836,.623,navy,.315)
        for i in (-1,1):
            box(1.16*i,0,-.691,ink,.568,.941,1.034,.24)
            box(1.165*i,-.018,-.331,navy,.589,.967,.226,.089)
            box(.722*i,.614,-.073,navy,.416,.412,2.306,.203)
    elif name=='socks':
        for i in (-1,1):
            x=i*.81-.213
            box(x,0,.248,teal,.924,.858,2.334,.322)
            box(x+.211,0,-.877,teal,1.331,.878,.988,.404)
            for z in (.377,.954):
                box(x,0,z,mint,.952,.93,.19,.074)
            box(x,0,1.308,mint,1.014,.941,.338,.146)
            box(x+.815,0,-.877,mint,.574,.892,1.003,.284)
            star(x,-.445,-.294,butter,.321)
    else:
        boots=name=='boots'
        sandals=name=='sandals'
        for i in (-1,1):
            x=i*.897
            floor=-1.22 if boots else -.572
            if boots:
                box(x,0,floor,"275372",1.58,1.547,.294,.143)
                box(x,0,floor+.178,cream,1.55,1.536,.195,.091)
            else:
                for z,c,a,h in ((floor,"275372",.831,.211),(floor+.14,cream,.813,.157)):
                    rod(x,0,z,c,a,h,e=.069).scale.y=.69
            if boots:
                box(x-.261,.12,-.007,orange,.989,1.274,2.437,.337)
                box(x-.261,.12,1.076,red,1.098,1.386,.41,.192)
                ball(x-.261,.12,1.273,ink,.438,.534,.044)
                box(x+.017,-.091,-.745,orange,1.445,1.371,.788,.36)
                star(x-.273,-.522,.173,cream,.31)
            elif sandals:
                rod(x,0,floor+.224,teal,.773,.127,e=.059).scale.y=.685
                for j in (-1,1):
                    u=x+.28*j
                    wire([(u,-.46,-.325),(u,-.434,.073),(u,0,.335),(u,.434,.073),(u,.46,-.325)],mint,.113)
                wire([(x-.286,-.451,.066),(x-.624,-.245,.091),(x-.732,.017,.103),(x-.614,.253,.091),(x-.286,.451,.066)],teal,.096)
                disc(x-.31,-.537,.054,orange,.121,.094)
            else:
                ball(x,-.046,-.036,blue,.756,.542,.503)
                ball(x-.284,.047,.373,navy,.396,.527,.143)
                ring(x-.284,.047,.382,mint,.426,.106,0).scale.y=1.2
                ball(x+.192,-.254,.326,butter,.258)


def glyph(name, scale, depth, color, studio):
    wire = studio['wire']
    def stroke(*points, width=.226):
        wire([(x*scale,depth,z*scale) for x,z in points],color,width*scale)
    def line(*points):
        for i,(a,b) in enumerate(zip(points,points[1:])):
            # Keep only one round cap where strokes touch.
            stroke(a,b)
            if i < len(points)-2:
                bpy.data.objects.remove(bpy.context.object,do_unlink=True)
    if name=="em":
        line((-1,-1.08),(-1,1.08),(0,-.27),(1,1.08),(1,-1.08))
    if name=="es":
        stroke((.843,.763),(.21,1.102),(-.584,.879),(-.956,.012),(-.636,-.805),(.154,-1.093),(.85,-.753))
    if name=="de":
        line((-1.083,-1.146),(-1.083,-.696),(1.083,-.696),(1.083,-1.146))
        line((-.837,-.698),(-.419,1.073),(.729,1.073),(.729,-.694))
    if name=="one":
        line((-.54,.657),(.096,1.093),(.096,-1.071))
        stroke((-.573,-1.071),(.693,-1.071))
    if name=="two":
        stroke((-.692,.616),(-.436,1.001),(.102,1.104),(.612,.803),(.629,.229),(.19,-.257),(-.71,-1.061))
        stroke((-.71,-1.061),(.725,-1.061))
    if name=="three":
        stroke((-.646,.799),(-.267,1.08),(.425,1.026),(.643,.671),(.493,.227),(-.12,.044))
        stroke((-.12,.044),(.528,-.147),(.699,-.566),(.429,-1.018),(-.207,-1.096),(-.71,-.846))
    if name=="four":
        line((.088,1.088),(-.838,-.346),(.853,-.346))
        stroke((.46,.633),(.46,-1.113))
    if name=="five":
        line((.594,1.061),(-.517,1.061),(-.642,.118))
        stroke((-.642,.118),(-.187,.268),(.436,.168),(.699,-.413),(.396,-.997),(-.195,-1.107),(-.684,-.867))


def symbol(name, studio):
    ball,wire,disc,box,rod,prism,ring = (studio[k] for k in ('ball','wire','disc','box','rod','prism','ring'))
    ink,white,cream,butter,teal,red,orange,blue,mint,navy = (studio[k] for k in ('ink','white','cream','butter','teal','red','orange','blue','mint','navy'))
    if name in digits or name in ("em","es","de"):
        glyph(name,1.19,0,"11686b" if name in digits else "674199",studio)
    elif name.startswith("price"):
        disc(0,0,0,"e68e1a",1.622,.385)
        disc(0,-.173,0,"ffdc73",1.558,.166)
        ring(0,-.266,0,butter,1.43,.099)
        ring(0,-.243,0,"e19b21",1.289,.047)
        glyph(digits[int(name[-1])-1],.776,-.309,"814116",studio)
        for i in (-1,1):
            disc(i*1.041,-.265,0,"dc8b1f",.095,.041)
    elif name=="quiet":
        box(-1.089,0,0,teal,.872,.869,1.147,.201)
        prism([(-.914,.49),(-.153,1.34),(-.153,-1.34),(-.914,-.491)],0,0,0,studio["teal"],.884,.133)
        box(-.167,0,0,"206775",.259,1.037,2.697,.119)
        for x in (.486,.997):
            wire([(x,0,x*.879),(x*1.409,0,0),(x,0,-x*.879)],ink,.102)
        wire([(-1.196,-.727,1.292),(1.218,-.727,-1.292)],"dc4235",.164)
    elif name=="drink":
        rod(0,0,0,"c6ecf9",1.029,2.75,t=1.36,e=.112)
        rod(0,0,-.369,"409fd5",1.054,1.821,t=1.281,e=.058)
        ring(0,0,1.307,"378ab1",1.314,.08,0)
        ring(0,0,-1.311,"3887a2",1.012,.065,0)
        wire([(-.593,-1.206,.881),(-.547,-1.169,.316),(-.456,-1.057,-.752)],white,.072)
        for x,z,r in ((.338,-.504,.193),(.684,-.083,.107),(.102,.067,.094)):
            radius=1.054+(.227/1.821)*(z+1.28)
            ball(x,-sqrt(radius**2-x*x),z,"a2e5ff",r,r*.39,r)
    elif name=="help":
        box(0,0,.172,mint,3.293,.852,2.612,.412)
        prism([(-1.031,-.911),(-.101,-.911),(-1.196,-1.618)],0,0,0,mint,.517,.135)
        wire([(-.493,-.502,.685),(-.187,-.502,.984),(.299,-.502,.963),(.491,-.502,.64),(.316,-.502,.298),(0,-.502,.012)],ink,.166)
        disc(0,-.448,-.536,ink,.196,.194)
    elif name=="rest":
        box(0,0,-.598,teal,3.176,1.256,.313,.122)
        box(0,0,-.263,cream,2.89,1.19,.392,.156)
        box(-.892,0,.103,butter,1.11,1.228,.458,.192,-.12)
        box(.535,0,.045,"9474d4",1.773,1.384,1.038,.239)
        box(-.156,0,.092,"b89cf0",.364,1.394,.982,.158)
        for i in (-1,1):
            h=2.26 if i<0 else 1.593
            box(1.492*i,0,h*.5-1.126,teal,.344,1.384,h,.145)
            ball(1.492*i,-.536,h-1.174,mint,.159)
    elif name in ("friend","nearby"):
        for i in (-1,1):
            x=.748*i
            ball(x,0,.646,blue if i<0 else "ffb271",.631,.582,.654)
            for j in (-1,1):studio['eye'](x+.239*j,-.533,.698,.087)
            studio["smile"](x,-.554,.457,.14)
            box(x,0,-.751,teal if i<0 else orange,1.507,1.023,1.598,.504)
            if name=="friend":
                wire([(i*1.32,0,1.084),(i*1.57,0,1.339)],"bc6524",.087)
        if name=="friend":wire([(0,0,1.179),(0,0,1.547)],"bc6524",.087)
        else:
            points=[]
            for j in range(32):
                a=2*pi*j/32
                points.append((.709*sin(a)**3,.043*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))))
            for c,z,k in [(cream,-.563,1.17),("db3753",-.678,1)]:
                prism([(x*k,y*k) for x,y in points],0,z,-.805,c,.184,.032)
