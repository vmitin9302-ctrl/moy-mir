"""Editable mascots in Blender Z-up. Front faces -Y, exported as +Z."""
import bpy
import bmesh
import sys
sys.dont_write_bytecode = True
import re
from math import cos, sin, pi, tau, asin, atan, hypot
from mathutils import Vector, Euler
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / 'art' / 'characters'
FPS, DUR, SIZE = 24, 2, 640
END = FPS * DUR + 1
cream, teal, ink = 'fff0ce', '0cb6a4', '22213c'
orange, peach, cocoa, gold = 'f97824', 'ff9981', '74392b', 'ffbd32'
dark, white, brown, sun = '135a63', 'fffdfa', 'ad5027', 'ffdb65'
rubber, steel, glass, red = '30344b', '768b9d', '79cddc', 'ed5140'
finishes = {steel:(.24,.68), ink:(.24,.05), rubber:(.76,0), teal:(.32,.13),
            glass:(.19,.22), gold:(.32,.15), orange:(.76,0), cream:(.7,0)}


def material(color):
    if color not in bpy.data.materials:
        mat = bpy.data.materials.new(color)
        mat.use_nodes = True
        def srgb(v):
            return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
        mat.diffuse_color = (*(srgb(int(color[i:i+2],16)/255) for i in (0,2,4)), 1)
        shader = mat.node_tree.nodes.get('Principled BSDF').inputs
        shader['Base Color'].default_value = mat.diffuse_color
        rough, metal = finishes.get(color,(.5,0))
        shader['Roughness'].default_value = rough
        shader['Metallic'].default_value = metal
    return bpy.data.materials[color]


def add(verts, faces, color, joint, flat=False):
    base = len(vertices)
    vertices.extend(verts)
    polygons.extend(tuple(i+base for i in f) for f in faces)
    if color not in colors:
        colors.append(color)
    surfaces.extend([(colors.index(color),not flat)]*len(faces))
    for i,v in enumerate(verts):
        mix = joint(v) if callable(joint) else {joint:1}
        for name,w in mix.items():
            if w>0:
                weights.setdefault((name,round(w,4)),[]).append(base+i)


def loft(rings, color, bone, closed=False):
    n = len(rings[0])
    end = len(rings)*n
    faces=[]
    for a in range(0,end if closed else end-n,n):
        for i in range(n):
            j=(i+1)%n
            faces.append((a+i,a+j,(a+n+j)%end,(a+n+i)%end))
    if not closed:
        faces.extend([tuple(reversed(range(n))),tuple(range(end-n,end))])
    add([v for ring in rings for v in ring],faces,color,bone)


def banded(draw, color, test):
    """Colour polygon rows on the same skin, with no intersecting stripe meshes."""
    begin=len(surfaces)
    draw()
    if color not in colors: colors.append(color)
    index=colors.index(color)
    for i in range(begin,len(surfaces)):
        face=polygons[i]
        if test(sum(vertices[j].z for j in face)/len(face)):
            surfaces[i]=(index,True)


def oval(p, size, c, b='body', tilt=0, taper=0, n=16):
    vec=Vector(p)
    rot=Euler((0,tilt,0)).to_matrix()
    x,y,z=size
    rings=[]
    for j in range(1,n//2+2):
        t=pi*(j/(n//2+2)-.5)
        r=cos(t)
        rings.append([vec+rot@Vector((x*r*cos(a)*(1-taper*sin(t)),y*r*sin(a),z*sin(t)))
                      for a in (tau*i/n for i in range(n))])
    loft(rings,c,b)


def box(p,size,c,r=.03,b='body',angles=(0,0,0),steps=3,order='XYZ'):
    m=bmesh.new()
    bmesh.ops.create_cube(m,size=2)
    for v in m.verts:
        v.co=Vector([v.co[j]*size[j] for j in range(3)])
    if r:
        bmesh.ops.bevel(m,geom=list(m.edges)+list(m.verts),offset=min(min(size)*.96,r),segments=steps,profile=.5,clamp_overlap=True,affect='EDGES')
    m.verts.index_update()
    matrix=Euler(angles, order).to_matrix()
    add([Vector(p)+matrix@v.co for v in m.verts],
        [tuple(v.index for v in face.verts) for face in m.faces],c,b,flat=steps<2)
    m.free()


def sweep(path,c,b,depth=1,n=12):
    # Cross sections normal to a planar spine, with independent depth.
    centers=[Vector(p[:3]) for p in path]
    rings=[]
    for i,center in enumerate(centers):
        t=centers[min(i+1,len(path)-1)]-centers[max(i-1,0)]
        side=Vector((t.z,0,-t.x)).normalized()
        rings.append([center+path[i][3]*(side*cos(a)+Vector((0,depth*sin(a),0)))
                      for a in (tau*j/n for j in range(n))])
    loft(rings,c,b)


def curve(path,steps=3):
    points=[Vector(p) for p in [path[0],*path,path[-1]]]
    out=[]
    for a,b,c,d in zip(points,points[1:],points[2:],points[3:]):
        for j in range(steps):
            t=j/steps
            out.append(tuple(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))))
    return out+[path[-1]]


def blend(a,b,u):
    t=max(0,min(1,u))
    return {a:1-t,b:t}


def face(fox, eyes=None, mouth=None, lid_color=None, iris=None):
    skull='head' if fox else 'body'
    spacing,y,z,r=eyes or ((.339,-.598,2.29,.181) if fox else (.31,-.345,1.973,.158))
    bones={'eyes':((0,y,z),skull),'gaze':((0,y-.1,z),skull),
           'lid_upper':((0,y,z),skull),'lid_lower':((0,y,z),skull)}
    for s in [-1,1]:
        x=s*spacing
        brow=f'brow{s}'
        bones[brow]=((x,y,z+.272),skull)
        # Eyelid lip, ivory sclera, caramel iris, glass pupil and catchlights.
        oval((x,y,z),(r*1.08,.105,r*1.31),brown if fox else dark,'eyes',n=24)
        oval((x,y-.019,z-.005),(r,.105,r*1.22),white,skull,n=22)
        for dy,dx,dz,scale,color in [(.096,-.009,0,.79,cocoa),(.105,-.009,.012,.73,ink),
                                       (.112,-.009,-.062,.41,iris or brown),(.122,-.012,.012,.59,ink)]:
            oval((x+s*dx,y-dy,z+dz),(r*scale,.036,r*scale*1.23),color,'gaze',n=20)
        for dx,dz,rad in [(-.048,.072,.045),(.046,-.035,.018)]:
            oval((x+dx,y-.154,z+dz),(rad,.016,rad),white,'gaze',n=12)
        # Two spherical caps pivot about the eyeball. The pupil, whites
        # and glints retain their own size even at full closure.
        for side, lid in [(1,'lid_upper'),(-1,'lid_lower')]:
            def point(i,angle):
                t=(i/16-.5)*pi*.988
                return Vector((x+1.125*r*sin(t),y-1.38*r*cos(t)*cos(angle),z+1.38*r*cos(t)*sin(angle)))
            start=side*1.325
            rings=[[point(i,start+side*j*.282) for i in range(17)] for j in range(8)]
            # Extend each cap behind the eyeball at full closure.
            verts=[v for ring in rings for v in ring]
            faces=[(a,a+1,a+18,a+17) for j in range(7) for a in range(17*j,17*j+16)]
            if side<0: faces=[tuple(reversed(f)) for f in faces]
            add(verts,faces,lid_color or (orange if fox else cream),lid)
            if side>0:
                sweep([(*point(i,start),.006+.014*sin(i*pi/16)) for i in range(17)],ink,lid,n=8)
        by,bz=(y-.016,2.566) if eyes else (-.555,2.555) if fox else (-.384,2.225)
        sweep([(x+s*dx,by+.30*dx*fox*(not eyes),bz+dz,h) for dx,dz,h in
               [(-.117,-.006,.012),(-.08,.016,.034),(-.01,.028,.038),(.067,.015,.029),(.122,-.022,.007)]],cocoa,brow)
    sy,sz,w=mouth or ((-.811,1.895,.145) if fox else (-1.425,1.093,.248))
    bones['jaw']=((0,sy,sz),skull)
    for s in [-1,1]:
        bones[f'corner{s}']=((s*w,sy,sz+.37*w),skull)
    def smile_weight(v):
        return blend(skull,'corner1' if v.x>0 else 'corner-1',(abs(v.x)/w)**1.7)
    sweep([(u*w,sy+.011*u*u,sz+.37*w*u*u,.019+.005*abs(u)) for u in (i/10 for i in range(-10,11))],ink,smile_weight)
    oval((0,sy,sz+.002),(.104 if fox else .158,.014,.012),ink,'jaw',n=20)
    oval((0,sy-.012,sz-.004),(.058 if fox else .087,.006,.003),peach,'jaw',n=14)
    return bones


def fox():
    bones={'body':((0,0,.29),None),'chest':((0,0,.526),'body'),
           'head':((0,0,1.49),'chest'),
           'tail':((-.16,.28,.48),'body'),'tail_tip':((-.94,.6,.79),'tail'),
           'scarf':((.39,-.44,1.43),'chest')}
    oval((0,.025,.925),(.531,.451,.719),orange,lambda v:blend('body','chest',(v.z-.415)/.36),taper=.16,n=28)
    oval((0,-.328,.91),(.353,.145,.464),cream,'chest',taper=.12,n=24)
    tail=[(-.12,.27,.46,.1),(-.36,.51,.46,.19),(-.65,.656,.517,.269),(-.87,.68,.68,.315),
          (-1.024,.66,.91,.345),(-1.087,.61,1.128,.32),(-1.102,.594,1.225,.298)]
    tip=[(-1.12,.58,1.35,.258),(-1.17,.54,1.49,.18),(-1.26,.49,1.62,.086),
         (-1.39,.46,1.706,.009)]
    first=len(surfaces)
    sweep(curve(tail+tip),orange,lambda v:blend('tail','tail_tip',(v.z-.52)/.56),.9,20)
    # A continuous irregular colour seam through the tip, with no coplanar caps.
    start=len(vertices)-31*20
    original=vertices[start:]
    for j in range(20):
        shift=1.6*cos(j*pi/2)
        for row in range(12,23):
            u=row+shift*(1-abs(row-17)/6)
            i=int(u)
            vertices[start+row*20+j]=original[i*20+j].lerp(original[(i+1)*20+j],u-i)
        for i in range(17,30):
            surfaces[first+i*20+j]=(colors.index(cream),True)
    surfaces[-1]=(colors.index(cream),True)
    # Folded scarf, two trailing ends, brooch and ribbed hems.
    for z,x,y,h,c,a in [(1.345,.56,.515,.132,dark,-.083),(1.426,.608,.558,.152,teal,.087),
                          (1.511,.595,.544,.113,teal,-.05)]:
        oval((0,0,z),(x,y,h),c,'chest',tilt=a,n=28)
    for i in [-1,1]:
        x=.36+i*.113
        sweep([(.348,-.461,1.436,.094),(x,-.493,1.272,.113),
               (x+i*.04,-.506,1.112+i*.056,.118),(x+i*.067,-.491,1.024+i*.066,.092)],teal,'scarf',.52)
        box((x+i*.045,-.553,1.094+i*.054),(.096,.014,.016),cream,.009,'scarf',(0,-i*.21,0),2)
    oval((.355,-.524,1.362),(.167,.082,.136),dark,'scarf')
    oval((.355,-.598,1.362),(.105,.039,.105),gold,'scarf')
    oval((.335,-.63,1.395),(.032,.012,.032),cream,'scarf',n=10)
    oval((0,0,2.201),(.921,.713,.82),orange,'head',taper=.126,n=34)
    for s in [-1,1]:
        ear,arm,elbow,paw,leg,foot=[f'{k}{s}' for k in ['ear','arm','elbow','hand','leg','foot']]
        bones.update({ear:((s*.455,0,2.594),'head'),arm:((s*.457,-.005,1.248),'chest'),
                     elbow:((s*.638,-.032,.99),arm),paw:((s*.687,-.112,.798),elbow),
                     leg:((s*.26,0,.537),'body'),foot:((s*.265,-.01,.208),'body')})
        for layer,c in enumerate([brown,orange,peach,cream]):
            h=.997-layer*.117
            a,b0=(.51,.045) if layer<3 else (.472,-.225)
            path=[(s*(a+x*h),b0-layer*.071 if layer<3 else b0,2.62+z*h,r*h)
                  for x,z,r in [(-.06,-.185,.218),(.01,.025,.345),(.093,.253,.311),
                                (.204,.57,.211),(.28,.818,.11),(.324,.93,.021)]]
            if layer==3:path=path[:2]+[(s*.66,-.208,2.967,.025)]
            sweep(curve(path),c,ear,.54,18)
        # Flared fur at the cheek edge.
        for x,z,k in [(.982,2.064,1),(.881,1.873,.79)]:
            sweep([(s*.404,-.236,1.94,.18*k),(s*.667,-.278,z-.06,.23*k),
                   (s*.81,-.248,z-.056,.157*k),(s*x,-.155,z+.083,.009)],cream,'head',1.37)
        oval((s*.365,-.445,1.914),(.497,.286,.327),cream,'head',-s*.245,n=26)
        oval((s*.573,-.666,1.988),(.128,.053,.056),peach,'head',-s*.17)
        for i in range(3):
            oval((s*(.515+.047*i),-.716+.005*i,2.001+.021*(i%2)),(.015,.016,.015),cream,'head',n=10)
        oval((s*.441,-.009,1.207),(.145,.148,.159),orange,'chest',n=12)
        # Lagged elbow deformation across a single bent sleeve.
        sweep([(s*.445,0,1.298,.08),(s*.527,-.009,1.19,.162),(s*.63,-.031,1.019,.159),
              (s*.682,-.092,.866,.139),(s*.694,-.123,.76,.143)],orange,
              lambda v:blend(arm,elbow,(1.11-v.z)/.23),1.06,18)
        oval((s*.699,-.132,.738),(.168,.17,.184),cocoa,paw,n=20)
        oval((s*.572,-.228,.778),(.076,.087,.092),cocoa,paw,n=12)
        for dx in [-1,0,1]:
            oval((s*(.699+.082*dx),-.206,.647+.015*abs(dx)),(.073,.09,.086),cocoa,paw,n=12)
        oval((s*.26,0,.393),(.197,.21,.291),orange,leg,n=18)
        oval((s*.265,-.074,.166),(.221,.303,.164),cocoa,foot,n=20)
        for i in [-1,0,1]:
            oval((s*(.265+.119*i),-.274,.126),(.096,.117-.029*abs(i),.103),cocoa,foot,n=12)
        # Downy tufts follow each ear. A chest ruff softens the edge of the scarf.
        for k in range(2):
            x=.463+k*.091
            sweep([(s*x,-.222,2.719,.069),(s*(x+.027),-.259,2.801,.068),
                   (s*(x+.086),-.237,2.962-.068*k,.007)],cream,ear,.74,10)
            sweep([(s*(.24+.091*k),-.351,1.327,.069),(s*(.33+.074*k),-.352,1.213,.073),
                   (s*(.403+.089*k),-.312,1.167+.082*k,.009)],cream,'chest',.69,10)
        # Scarf tassels, attached to the moving end rather than the torso.
        for j in [-1,0,1]:
            x=.36+s*.18+.044*j
            z=1.038+s*.066
            sweep([(x,-.502,z,.019),(x+s*.01,-.491,z-.051,.018),
                   (x+s*.021,-.485,z-.076-.013*cos(j),.007)],dark,'scarf',.9,7)
    for k in range(3):
        x=.14-.144*k
        sweep([(x-.1,-.239,2.802,.126),(x,-.194,2.953,.129),
               (x+.103,-.113,3.051-.063*k,.074),(x+.248,-.08,3.117-.078*k,.009)],orange,'head',1.2)
    oval((0,-.627,1.961),(.344,.19,.24),cream,'head',n=26)
    oval((0,-.822,2.079),(.133,.082,.086),ink,'head',taper=-.26,n=24)
    oval((-.029,-.902,2.111),(.046,.007,.014),white,'head',n=12)
    bones.update(face(True))
    return bones

def axle(joint, y, r, x, half):
    def lathe(profile,c):
        n=32 if c==rubber else 24
        loft([[(a,y+size*sin(tau*k/n),r+size*cos(tau*k/n)) for k in range(n)]
              for a,size in profile],c,joint)
    lathe([(-x,.082),(x,.082)],steel)
    shaft=joint
    for s in [-1,1]:
        if shaft=='wheel_front':
            joint='wheel_l' if s<0 else 'wheel_r'
        lathe([(s*(x+a*half),k*r) for a,k in [(-1,.5),(-1,.706),(-.95,.81),(-.76,.903),
             (-.53,.94),(0,.95),(.53,.94),(.76,.903),(.95,.81),(1,.706),(1,.5)]],rubber)
        for profile,c in [([(.97,.52),(1,.604),(1.07,.604),(1.12,.552),(1.088,.481)],gold),
                          ([(1.07,.478),(1.09,.464)],sun),
                          ([(1.09,.282),(1.24,.255),(1.27,.193)],teal)]:
            lathe([(s*(x+a*half),k*r) for a,k in profile],c)
        for i in range(6):
            a=tau*i/6
            oval((s*(x+half*1.114),y+.365*r*sin(a),r+.365*r*cos(a)),(.024,.06*r,.06*r),cream,joint,n=10)
        for i in range(16):
            for side in [-1,1]:
                a=tau*i/16
                # First cant the tread locally, then wrap it around X. Keep every
                # outer corner on or inside the rolling radius.
                tangent=half*.515*sin(.343)+.066*r*cos(.343)
                distance=(r*r-tangent*tangent)**.5-.049*r
                box((s*x+side*half*.414,y+distance*sin(a),r+distance*cos(a)),
                    (half*.515,.066*r,.049*r),ink,0,joint,(-a,0,side*.343),1,'ZYX')


def tractor():
    bones={'root':((0,0,0),None),'body':((0,0,.025),'root'),
           'steer_front':((0,-.851,.456),'root'),'wheel_front':((0,-.851,.456),'steer_front'),
           'wheel_rear':((0,.619,.712),'root'),'trailer':((0,1.32,.46),'root'),
           'wheel_trailer':((0,2.66,.37),'trailer'),'pipe':((-.66,-.64,1.46),'body')}
    for suffix,x in [('l',-.893),('r',.893)]:
        center=(x,-.851,.456)
        bones['steer_'+suffix]=(center,'steer_front')
        bones['wheel_'+suffix]=(center,'steer_'+suffix)
    for p,size,c,r in [
        ((0,0,.7),(.71,1.21,.218),dark,.119),
        ((0,.376,1.564),(.727,.692,.887),teal,.19),
        ((0,.376,1.935),(.745,.701,.453),glass,.181),
        ((0,-.291,1.964),(.69,.086,.409),cream,.083),
        ((0,.371,2.398),(.847,.828,.082),dark,.08),
        ((0,.358,2.513),(.894,.864,.143),gold,.134),
        ((0,-.818,1.147),(.684,.6,.417),teal,.189),
        ((0,-.875,1.55),(.482,.404,.044),teal,.041),
        ((0,-1.415,.733),(.785,.119,.117),dark,.091),
        ((0,-1.522,.76),(.572,.039,.046),steel,.036),
        ((0,-1.35,.912),(.298,.062,.067),dark,.036),
        ((0,1.079,1.377),(.484,.042,.11),dark,.034)]:
        box(p,size,c,r,steps=5 if size[1]>.45 else 3)
    for j in range(3):
        box((0,-1.412,.881+j*.034),(.221,.012,.007),steel,.005,steps=1)
    for s in [-1,1]:
        for y in [-.12,.85]:
            box((s*.705,y,1.944),(.057,.076,.426),teal,.042)
        box((s*.716,.314,1.539),(.069,.649,.061),dark,.038)
        box((s*.591,1.054,1.36),(.084,.06,.079),red,.045)
        box((s*.799,-.23,.693),(.125,.172,.039),steel,.028)
        for j in range(4):
            box((s*.682,-.667-.097*j,1.267),(.022,.028,.159),dark,.018,angles=(.17,0,0))
        # One continuous curved wheel arch.
        loft([[(s*.893+dx,.619+rad*sin(a),.712+rad*cos(a))
                for dx,rad in [(-.219,.749),(-.238,.766),(-.238,.806),(-.204,.837),
                               (.204,.837),(.238,.806),(.238,.766),(.219,.749)]]
              for a in [j*.1 for j in range(-10,11)]],teal,'body')
        for y,d,c in [(-1.373,.184,dark),(-1.412,.153,gold),(-1.461,.122,'fca53c'),
                      (-1.497,.098,'ffeca4')]:
            oval((s*.461,y,1.237),(d,.062,d),c,n=16)
        # Side mirror with a rounded enamel casing and cool reflective inset.
        sweep([(s*.685,-.153,2.295,.031),(s*.857,-.207,2.295,.034),
               (s*.914,-.224,2.197,.032)],steel,'body',n=8)
        box((s*.936,-.225,2.103),(.103,.054,.147),dark,.052,steps=3)
        box((s*.936,-.277,2.108),(.079,.02,.116),glass,.019,steps=2)
        box((s*.941,-.301,2.144),(.034,.006,.015),cream,.005,angles=(0,-.49,0),steps=1)
        # Rounded running lights, front lens sparkle and roof seam.
        box((s*.643,-.494,2.501),(.101,.041,.048),sun,.031,steps=2)
        oval((s*.432,-1.559,1.275),(.033,.014,.027),white,n=10)
        oval((s*.509,-1.391,1.066),(.074,.026,.035),peach,n=12)
    for z,w,h,c in [(1.701,.082,.341,steel),(1.55,.111,.115,dark),
                    (2.008,.112,.093,dark),(2.098,.145,.055,gold)]:
        box((-.681,-.664,z),(w,w,h),c,.052,'pipe')
    box((0,-.022,2.647),(.646,.392,.024),sun,.021,steps=2)
    # Hitch pin and safety collar remain at the trailer pivot while turning.
    oval((0,1.331,.562),(.087,.087,.048),gold,'trailer',n=12)
    axle('wheel_front',-.851,.456,.893,.181)
    axle('wheel_rear',.619,.712,.901,.222)
    axle('wheel_trailer',2.66,.37,.862,.145)
    for p,size,c in [((0,1.326,.456),(.151,.167,.083),steel),
                     ((0,1.765,.464),(.072,.44,.056),dark),
                     ((0,2.663,.568),(.774,.737,.139),dark),
                     ((0,2.663,.742),(.833,.783,.072),teal)]:
        box(p,size,c,.037,'trailer')
    for s in [-1,1]:
        for j in range(2):
            box((s*.766,2.66,.87+.185*j),(.063,.749,.083),gold,.029,'trailer',steps=2)
            box((0,2.66+s*.697,.87+.185*j),(.712,.05,.083),gold,.029,'trailer',steps=2)
        for q in [-1,1]:
            box((s*.786,2.66+q*.617,.977),(.066,.065,.23),teal,.026,'trailer',steps=2)
        box((s*.603,3.44,.692),(.129,.042,.075),red,.029,'trailer')
    for ix in range(3):
        for iy in range(3):
            x,y=(ix-1)*.453,2.66+(iy-1)*.433
            z=1.053+.06*((ix+iy)%2)
            oval((x,y,z),(.23,.226,.241),red if (ix+iy)%3 else sun,'trailer',taper=-.136,n=12)
            oval((x+.067,y,z+.241),(.099,.048,.044),'62a84e','trailer',-.49,n=10)
    bones.update(face(False))
    return bones


def rig(parts):
    geo=bpy.data.meshes.new('Silhouette')
    geo.from_pydata(vertices,[],polygons)
    geo.update()
    for c in colors:
        geo.materials.append(material(c))
    for face,(i,smooth) in zip(geo.polygons,surfaces):
        face.material_index=i
        face.use_smooth=smooth
    m=bmesh.new()
    m.from_mesh(geo)
    bmesh.ops.recalc_face_normals(m,faces=list(m.faces))
    m.to_mesh(geo)
    m.free()
    mesh=bpy.data.objects.new('Model',geo)
    bpy.context.collection.objects.link(mesh)
    for joint in parts:
        mesh.vertex_groups.new(name=joint)
    for (joint,w),ids in weights.items():
        if w:
            mesh.vertex_groups[joint].add(ids,w,'REPLACE')
    data=bpy.data.armatures.new('Rig')
    arm=bpy.data.objects.new('Rig',data)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm
    arm.show_in_front=True
    data.display_type='STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    for name,(point,parent) in parts.items():
        bone=data.edit_bones.new(name)
        bone.head,bone.tail=point,Vector(point)+Vector((0,0,.19))
        if parent: bone.parent=data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh.parent=arm
    mesh.modifiers.new('Pose','ARMATURE').object=arm
    return arm


def animate(arm,name,channels):
    ad=arm.animation_data_create()
    ad.action=bpy.data.actions.new(name)
    for target in arm.pose.bones:
        target.rotation_mode='XYZ'
        target.rotation_euler=(0,0,0)
        target.location=(0,0,0)
        target.scale=(1,1,1)
    for channel,values in channels.items():
        bone,code=channel.split()
        target=arm.pose.bones[bone]
        prop={'r':'rotation_euler','s':'scale','p':'location'}[code[0]]
        axis='xyz'.index(code[1])
        for i,v in enumerate(values):
            getattr(target,prop)[axis]=v
            target.keyframe_insert(data_path=prop,index=axis,frame=1+i*(END-1)/(len(values)-1))
    action=ad.action
    ad.action=None
    track=ad.nla_tracks.new()
    track.name=name
    track.strips.new(name,1,action)
    track.mute=True


def library(fox):
    def pulse(a):
        return [0,a*.73,a,a*.9,0]
    def both(stem,axis,values):
        return {f'{stem}{s} {axis}':values for s in [-1,1]}
    happy=both('corner','py',pulse(.048))
    raised=both('brow','py',pulse(.038))
    # Close in three frames, hold for one, open over four.
    blink=[0]*21+[.06,.45,.87,1,1,.78,.38,.093]+[0]*20
    clips={
        'blink':{'eyes sy':[1-.945*v for v in blink],
                 'lid_upper rx':[1.491*v for v in blink],
                 'lid_lower rx':[-1.194*v for v in blink]},
        'talk':{'jaw sy':[1,5,2,6,2,4,1,6,3,5,2,6,1],'jaw sx':[1,.73,1.16,.85,1.13,.78,1],
                'brow1 py':pulse(.037)},
        'smile':{**happy,'eyes sy':[1,.88,.91,1]},
        'surprise':{**raised,'eyes sy':[1,.91,1.108,1.05,1],'jaw sy':[1,1,6,4,1],'jaw sx':[1,.62,1]}
    }
    for s,side in [(-1,'left'),(1,'right')]:
        clips['look_'+side]={'gaze px':[0,s*.026,s*.027,s*.027,0],f'brow{s} py':pulse(.033)}
        if fox: clips['look_'+side]['head ry']=pulse(.354*s)
    if not fox:
        distances=[4*t*t*(3-2*t) for t in (i/48 for i in range(49))]
        clips.update({
            'idle':{'pipe rx':[0,.035,-.023,0],'body py':[0,.018,0]},
            'happy':{**happy,'body sy':[1,.948,1.076,.974,1.053,1]},
            'wave':{'pipe rz':[0,.27,.073,.28,.06,.24,0],'brow1 py':pulse(.05)},
            'drive':{'wheel_front rx':[d/.456 for d in distances],
                     'wheel_l rx':[d/.456 for d in distances],
                     'wheel_r rx':[d/.456 for d in distances],
                     'wheel_rear rx':[d/.712 for d in distances],
                     'wheel_trailer rx':[d/.37 for d in distances],
                     'body py':[0,.039,-.022,.03,0],'steer_l ry':pulse(.057),'steer_r ry':pulse(.061),'trailer ry':pulse(-.034)}
        })
        return clips
    clips.update({
        'idle':{'tail rz':[0,.163,0,-.091,0],'tail_tip rx':[0,.047,.151,.029,-.119,-.066,0],
                'head rx':[0,.048,0],'ear1 rz':[0,0,.112,-.023,0]},
        'breathing':{'chest sy':[1,1.024,1],'chest sx':[1,1.013,1],'scarf rz':[0,.031,.068,.041,0], 'scarf rx':[0,.012,-.076,.028,0]},
        'look_at_object':{'head rx':pulse(.243),'head ry':pulse(.142),'gaze py':pulse(-.021)},
        'happy':{**happy,'chest sy':[1,.975,1.037,.989,1.028,1],'ear-1 rz':pulse(.136),
                 'tail rz':[0,.16,-.093,.156,0]},
        'wave':{'arm1 rz':[0,1.13,1.372,1.19,1.395,1.144,0],'arm1 rx':pulse(-.321),'arm1 px':pulse(.024),
                'elbow1 rz':[0,.23,.59,.214,.62,.21,0],'hand1 rz':[0,-.11,.19,-.12,.144,0],
                'head rz':pulse(-.111)},
        'think':{'head rz':pulse(.157),'head ry':pulse(-.183),'brow1 py':pulse(.046),
                 'gaze py':pulse(.015),'arm1 rx':pulse(-1.24),'arm1 ry':pulse(-.641),'elbow1 rx':pulse(-.613)},
        'point_down':{'head rx':pulse(.326),'arm1 rz':pulse(.514),'arm1 rx':pulse(-.369),
                      'hand1 rz':pulse(-.367),'gaze py':pulse(-.02)},
        'celebrate':{**happy,'chest sy':[1,.95,1.075,.978,1.047,1],
                     'arm1 rz':pulse(1.715),'arm-1 rz':pulse(-1.715),
                     'tail rz':[0,.129,0,.176,0],'scarf rz':[0,-.16,0,.121,0]},
        'give_hint':{'head rz':pulse(.145),'brow1 py':pulse(.045),'arm1 rz':pulse(.937),
                     'elbow1 rz':pulse(.45),'gaze px':pulse(.022)},
        'goodbye':{'arm-1 rz':[0,-1.449,-1.407,-1.45,-1.416,0],
                   'elbow-1 rz':[0,-.153,-.639,-.158,-.617,0],'head rx':[0,.16,0,.108,0],**happy},
    })
    for s,side in [(-1,'left'),(1,'right')]:
        clips['point_'+side]={f'arm{s} rz':pulse(s*1.075),f'elbow{s} rz':pulse(.27*s),
                              'head ry':pulse(.32*s),'gaze px':pulse(s*.025)}
        clips.setdefault('clap',{}).update({f'arm{s} rx':[0,-1.22,-1.22,-1.22,-1.22,-1.22,0],
              f'arm{s} ry':[0,-.36*s,-.947*s,-.394*s,-.947*s,-.36*s,0]})
    for name,amplitude,cycles in [('walk',.51,2),('run',.924,3)]:
        gait={}
        for s in [-1,1]:
            phase=[tau*cycles*i/48+(pi if s<0 else 0) for i in range(49)]
            # Constant forward speed during stance. The swing foot returns clear of the ground.
            positions=[.329*sin(amplitude)*(1-2*abs((t/pi)%2-1)) for t in phase]
            angles=[atan(.01/.329)-asin((z+.01)/hypot(.329,.01)) for z in positions]
            gait[f'leg{s} rx']=angles
            # The planted foot has its own translation track. Interpolation
            # follows a straight path even between the baked 24 fps poses.
            lift=[max(0,sin(t))*.135 for t in phase]
            gait[f'foot{s} pz']=positions
            gait[f'foot{s} py']=lift
            gait[f'leg{s} py']=[.329*(cos(a)-1)+.01*sin(a)+h for h,a in zip(lift,angles)]
            gait[f'arm{s} rx']=[-amplitude*.72*cos(t) for t in phase]
        gait['tail rz']=[amplitude*.16*sin(t) for t in phase]
        clips[name]=gait
    angles=[-.5395*(1-cos(pi*i/48)) for i in range(49)]
    crouch={'body py':[.329*(cos(a)-1)+.01*sin(a) for a in angles],
            'body pz':[.329*sin(a)+.01*(1-cos(a)) for a in angles],
            'head rx':[0,.093,.155,.034],
            **both('leg','rx',angles)}
    for coord in ['py','pz']:
        crouch.update(both('foot',coord,[-v for v in crouch['body '+coord]]))
    clips['sit']=crouch
    clips['stand_up']={k:v[::-1] for k,v in crouch.items()}
    return clips


def render(scene, path, frame, angle):
    scene.frame_set(frame)
    cam=scene.camera
    cam.location = (8*sin(angle),target.y-8*cos(angle),3.16)
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


from types import SimpleNamespace
sys.path.insert(0,str(Path(__file__).resolve().parent))
import ensemble
api = SimpleNamespace(**globals())
for name in ['luchik','tosha',*ensemble.PROFILES]:
    if '--' in sys.argv and name not in sys.argv[sys.argv.index('--')+1:] and sys.argv[sys.argv.index('--')+1:]!=['--glb-only']:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    dest = OUT/name
    dest.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.frame_end = END
    scene.render.fps = FPS
    vertices, polygons, weights, colors, surfaces = [], [], {}, [], []
    arm = rig(ensemble.build(api,name) if name in ensemble.PROFILES else fox() if name=='luchik' else tractor())
    clips=ensemble.actions(api,name) if name in ensemble.PROFILES else library(name=='luchik')
    for clip,channels in clips.items():
        animate(arm,clip,channels)
    for bone in arm.pose.bones:
        bone.rotation_euler=(0,0,0)
        bone.location=(0,0,0)
        bone.scale=(1,1,1)
    bpy.context.view_layer.update()
    # Blender keeps the mesh beneath the armature for editing. glTF requires
    # a root-level skinned mesh so its transform cannot be applied twice.
    mesh = bpy.data.objects['Model']
    mesh.parent = None
    bpy.ops.export_scene.gltf(filepath=str(dest/f'{name}.glb'),export_format='GLB',
        export_animation_mode='ACTIONS', export_anim_slide_to_zero=True, export_force_sampling=True, export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False, export_texcoords=False, export_tangents=False)
    mesh.parent = arm
    if '--glb-only' in sys.argv: continue
    scene.render.engine='CYCLES'
    bpy.ops.mesh.primitive_plane_add(size=24,location=(0,0,-.001))
    floor=bpy.context.object
    floor.name='Shadow catcher'
    floor.is_shadow_catcher=True
    floor.hide_select=True
    scene.cycles.samples=18
    scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=SIZE
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.54,.61,.73)
    for loc,power in [((-4,-5,7),510),((3,3,6),550),((3,-4,4),174)]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.data.energy,light.data.size=power,5
        light.rotation_euler=(Vector((0,0,1.5))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add()
    scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO'
    target=Vector((-.075,0,1.77)) if name!='tosha' else Vector((0,.906,1.268))
    scene.camera.data.ortho_scale=4.25 if name!='tosha' else 5.65
    arm.animation_data.nla_tracks['wave' if name!='tosha' else 'happy'].mute=False
    render(scene,dest/'pose.png',17,.39 if name!='tosha' else .89)
    render(scene,dest/'side.png',1,pi/2)
    render(scene,dest/'back.png',1,pi)
    if name=='tosha': scene.camera.data.ortho_scale=3.74
    render(scene,dest/'front.png',1,0)
    # Match the framing of the reduced motion sprites to the live character bounds.
    floor.hide_render=True
    scene.render.image_settings.file_format='WEBP'
    scene.render.image_settings.quality=94
    if name!='tosha':
        scene.camera.data.ortho_scale=3.91
        target=Vector((-.322 if name=='iskorka' else -.144,0,1.76 if name=='pryg' or name=='luchik' else 1.575))
        if name not in ['pryg','luchik','iskorka']: scene.camera.data.ortho_scale=3.58
        render(scene,dest/'quiet.webp',1,-.296)
    else:
        scene.render.resolution_y=504
        scene.camera.data.ortho_scale=4.985
        target=Vector((0,.89,1.297))
        render(scene,dest/'quiet.webp',1,.685)
    floor.hide_render=False
    scene.render.resolution_y=SIZE
    scene.render.image_settings.file_format='PNG'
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
