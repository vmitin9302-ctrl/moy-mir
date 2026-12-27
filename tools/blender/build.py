"""Editable mascots in Blender Z-up. Front faces -Y, exported as +Z."""
import bpy
import bmesh
from types import SimpleNamespace
import sys
sys.dont_write_bytecode = True
import re
from math import cos, sin, pi, tau, asin, atan, hypot, sqrt, exp
from mathutils import Vector, Euler
from mathutils.bvhtree import BVHTree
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


def rgb(color):
    def srgb(v):
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    return Vector([srgb(v/255) for v in bytes.fromhex(color)])


def material(color):
    if color not in bpy.data.materials:
        mat = bpy.data.materials.new(color)
        mat.diffuse_color = (*rgb(color), 1)
        shader = mat.node_tree.nodes.get('Principled BSDF').inputs
        shader['Base Color'].default_value = mat.diffuse_color
        rough, metal = finishes.get(color,(.72,0))
        if name not in ('tosha','bip') and color in (orange,teal,cream,cocoa):
            rough,metal=.76,0
        if color==white: rough=.29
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


def portrait(width, height, c, softness=.105):
    rings=[]
    for row in range(1,20):
        u=-pi/2+row*pi/20
        h=sin(u)
        a=cos(u)*(1-softness*h+.061*exp(-((h+.35)/.33)**2))
        front=(.705 if name=='luchik' else .686)*cos(u)
        ring=[]
        for column in range(36):
            t=column*tau/36
            # Broaden the cheeks, then taper the chin and ease the brow into the temples.
            cheek=exp(-((h+.165)/.33)**2)
            x=width*a*cos(t)
            y=front*sin(t)*(1+.083*cheek*cos(t)**2)
            ring.append(Vector((x,y,2.213+height*h)))
        rings.append(ring)
    loft(rings,c,'head')


def pads(s,x,y,z,joint,cloth):
    oval((s*x,y,z),(.091,.024,.067),cloth,joint,-.093*s,taper=-.22,n=12)
    for j in [-1,0,1]:
        oval((s*(x+.074*j),y+.009+.007*abs(j),z-.09+.019*abs(j)),(.032,.027,.037),
             cloth,joint,s*j*.34,n=8)


def stitch(path, c, joint):
    for a,b in zip(path,path[1:]):
        p,q=Vector(a),Vector(b)
        sweep([(*p.lerp(q,t),r) for t,r in [(.15,.005),(.45,.009),(.85,.005)]],c,joint,n=6)


def enamel_star(x,y,z,r,c,joint):
    def section(scale,depth):
        return [Vector((x+scale*d*sin(t),y+depth,z+scale*d*cos(t)))
                for t,d in [(i*pi/5,r if not i%2 else r*.57) for i in range(10)]]
    loft([section(.92,.021),section(1,0),section(.86,-.011),section(.34,-.024)],c,joint)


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


def jewel_eye(x,y,z,r,s,tint):
    rings=[]
    base=len(vertices)
    # The pupil, limbal ring and stroma share a single curved surface.
    palette=rgb(tint)
    pupil=rgb('1b1026')
    for row,(size,depth,level) in enumerate([
        (.826,.069,0),(.872,.099,0),(.857,.123,0),(.798,.132,.54),
        (.72,.144,1),(.636,.15,.86),(.604,.152,0),(.359,.159,0),(.084,.16,0)
    ]):
        ring=[]
        for col in range(30):
            a=tau*col/30
            ring.append(Vector((x+r*(size*cos(a)-s*.046),y-depth,z+r*(1.102*size*sin(a)+.064*(1-row/8)))))
            lit=(.69-.6*sin(a))*(1+.177*cos(13*a))
            color=pupil.lerp(palette,level*lit)
            if row>5: color=pupil.lerp(rgb('452245'),max(0,-sin(a))*.49)
            paint[base+row*30+col]=color
        rings.append(ring)
    loft(rings,white,'gaze')
    for dx,dz,scale in [(-.277,.344,.266),(.341,-.259,.115),(.131,.499,.073)]:
        rad=r*scale
        oval((x+dx*r,y-.159,z+dz*r),(rad,min(.014,rad),rad*1.05),white,'gaze',n=12 if scale>.2 else 8)


def smile(skull,sy,sz,w):
    # One continuous mouth. Skin the upper lip to the muzzle, bend the lower
    # lip into the jaw and let the two corners pull both edges into a smile.
    # The tongue is painted directly into the inside of the lower lip.
    inside,lip,tongue,light=map(rgb,('30162b','5d2533','f46577','ffada0'))
    rows=[(1,.028),(.97,-.001),(.76,-.004),(.52,-.003),(.37,-.004),
          (.17,-.005),(.08,-.004),(.025,-.002),(0,.009),(.12,.047),(.78,.047)]
    count=32
    rings=[]
    for i in range(count+1):
        u=2*i/count-1
        top=.023+(.33*w-.014)*u*u
        bottom=-.014+(.33*w)*u**4
        middle=(top+bottom)*.5
        taper=sqrt(1-.987*u**8)
        ring=[]
        for j,(v,depth) in enumerate(rows):
            zz=middle+taper*((bottom+(top-bottom)*v)-middle)
            y=sy+.014*u*u+depth
            ring.append(Vector((u*w,y,sz+zz)))
            color=inside.lerp(lip,abs(v-.68))
            if 3<=j<=5:
                amount=max(0,min(1,(.74-abs(u))*6))*(.21 if j==3 else .99)
                color=color.lerp(tongue.lerp(light,.44 if j==4 else 0),amount)
            paint[len(vertices)+i*len(rows)+j]=color
        rings.append(ring)
    def weight(v):
        u=abs(v.x)/w
        corner=min(1,u**1.83)
        hinge=max(0,min(1,(sz+.012-v.z)/.019))
        return {skull:(1-corner)*(1-hinge),'jaw':(1-corner)*hinge,
                'corner1' if v.x>0 else 'corner-1':corner}
    loft(rings,white,weight)


def face(fox, eyes=None, mouth=None, lid_color=None, iris=None):
    skull='head' if fox else 'body'
    spacing,y,z,r=eyes or ((.356,-.604,2.315,.207) if fox else (.312,-.345,1.976,.187))
    surface=BVHTree.FromPolygons(vertices,polygons)
    bones={'eyes':((0,y,z),skull),'gaze':((0,y-.1,z),skull),
           'lid_upper':((0,y,z),skull),'lid_lower':((0,y,z),skull)}
    for s in [-1,1]:
        x=s*spacing
        brow=f'brow{s}'
        bz=z+1.495*r+(.054 if name=='sonya' else .008)
        bones[brow]=((x,y,bz),skull)
        oval((x,y+.004,z),(r*1.054,.109,r*1.192),cocoa if fox else dark,'eyes',n=24)
        oval((x,y-.016,z-.003),(r,.106,r*1.15),white,skull,n=24)
        jewel_eye(x,y,z,r,s,iris or ('e2873a' if fox else '429c94'))
        # Two spherical caps pivot about the eyeball. The pupil, whites
        # and glints retain their own size even at full closure.
        for side, lid in [(1,'lid_upper'),(-1,'lid_lower')]:
            def point(i,angle):
                t=(i/16-.5)*pi*.988
                arc=1.29*r*cos(t)
                return Vector((x+1.113*r*sin(t),y-arc*cos(angle),z+arc*sin(angle)+.009*sin(t)**2))
            start=side*1.296
            rings=[[point(i,start+side*j*.282) for i in range(17)] for j in range(8)]
            # Extend each cap behind the eyeball at full closure.
            verts=[v for ring in rings for v in ring]
            faces=[(a,a+1,a+18,a+17) for j in range(7) for a in range(17*j,17*j+16)]
            if side<0: faces=[tuple(reversed(f)) for f in faces]
            add(verts,faces,lid_color or (orange if fox else cream),lid)
            if side>0:
                sweep([(*point(i,start),.004+.019*sin(i*pi/16)**.7) for i in range(17)],ink,lid,n=8)
        # Project the brow ridge onto the individual forehead. Leave a deep root for raised poses.
        path=[]
        for dx,dz,h in curve([(-.119,-.005,.009),(-.08,.019,.033),(-.015,.031,.038),
                              (.074,.009,.029),(.141,-.031,.003)],2):
            bx=x+s*dx
            hit=surface.ray_cast(Vector((bx,-3,bz+dz)),Vector((0,1,0)))[0]
            by=hit.y if hit else y
            path.append((bx,by+.025,bz+dz,h))
        sweep(path,ink if name in ('bip','ponya','tosha') else cocoa,brow,2.2,n=10)
    sy,sz,w=mouth or ((-.821,1.893,.189) if fox else (-1.43,1.113,.259))
    bones['jaw']=((0,sy,sz+.009),skull)
    for s in [-1,1]:
        bones[f'corner{s}']=((s*w,sy,sz+.29*w),skull)
    smile(skull,sy,sz,w)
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
    portrait(.902,.826,orange)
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
        oval((s*.365,-.445,1.928),(.494,.286,.311),cream,'head',-s*.245,n=26)
        oval((s*.573,-.681,1.988),(.138,.042,.064),peach,'head',-s*.17)
        for i in range(3):
            oval((s*(.515+.047*i),-.716+.005*i,2.001+.021*(i%2)),(.017,.016,.017),cream,'head',n=8)
        oval((s*.441,-.009,1.207),(.145,.148,.159),orange,'chest',n=12)
        # Lagged elbow deformation across a single bent sleeve.
        sweep([(s*.445,0,1.298,.08),(s*.527,-.009,1.19,.162),(s*.63,-.031,1.019,.159),
              (s*.682,-.092,.866,.139),(s*.694,-.123,.76,.143)],orange,
              lambda v:blend(arm,elbow,(1.11-v.z)/.23),1.06,18)
        oval((s*.699,-.132,.738),(.168,.17,.184),cocoa,paw,n=20)
        oval((s*.572,-.228,.778),(.076,.087,.092),cocoa,paw,n=12)
        for dx in [-1,0,1]:
            oval((s*(.699+.082*dx),-.206,.647+.015*abs(dx)),(.073,.09,.086),cocoa,paw,n=12)
        pads(s,.7,-.287,.744,paw,brown)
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
        sweep([(x-.1,-.239,2.825,.144),(x,-.316,2.97,.146),
               (x+.122,-.263,3.095-.072*k,.09),(x+.299,-.166,3.148-.09*k,.008)],orange,'head',1.2)
    oval((0,-.627,1.961),(.362,.19,.24),cream,'head',n=26)
    oval((0,-.822,2.079),(.14,.082,.089),ink,'head',taper=-.26,n=24)
    oval((-.029,-.902,2.111),(.046,.007,.014),white,'head',n=12)
    enamel_star(.355,-.639,1.359,.069,cream,'scarf')
    stitch([(x,-.559+.9*x*x,1.425-.12*x) for x in [i*.082 for i in range(-5,4)]],cream,'chest')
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
        box((s*.756,.649,1.726),(.033,.098,.026),gold,.024,steps=2)
        for i in range(2):
            sweep([(s*.751,.062+i*.127,1.778,.012),(s*.751,.314+i*.127,2.202,.018)],
                  cream,'body',.5,n=6)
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
        loft([[(s*1.126+dx,.619+r*sin(t),.712+r*cos(t))
               for dx,r in [(.021*cos(a),.799+.021*sin(a)) for a in [i*tau/8 for i in range(8)]]]
              for t in [j/12 for j in range(-11,12)]],sun,'body')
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
        oval((s*.509,-1.416,1.066),(.084,.027,.036),peach,n=12)
        for j in [-1,0,1]:
            oval((s*(.509+.04*j),-1.441,1.067+.011*cos(j*2)),(.009,.007,.009),cream,n=8)
        box((s*.66,-1.506,.762),(.064,.034,.032),gold,.022,steps=2)
    # Narrow sun visor and inset crest echo the hero's wheels.
    box((0,-.453,2.448),(.633,.177,.044),gold,.039,steps=3)
    box((0,-.547,2.423),(.624,.084,.024),dark,.022,steps=2)
    oval((0,-.518,2.547),(.136,.046,.129),teal,n=16)
    enamel_star(0,-.567,2.549,.096,cream,'body')
    enamel_star(0,-1.421,1.431,.083,gold,'body')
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
            sweep([(x,y,z+.188,.019),(x+.019,y+.01,z+.295,.012)],cocoa,'trailer',n=7)
            oval((x+.082,y,z+.264),(.099,.048,.044),'62a84e','trailer',-.49,n=10)
    bones.update(face(False))
    return bones


def velvet(geo):
    # A short contact bake inside a single skin. Exclude the moving eye and brow from fixed shadows.
    dynamic={i for (k,_),ids in weights.items() if k.startswith(('gaze','brow','lid_','jaw','corner')) for i in ids}
    tree=BVHTree.FromPolygons(vertices,[face for face in polygons if face[0] not in dynamic])
    rays=[]
    for i in range(32):
        a=pi*(3-sqrt(5))*i
        u=(i+.5)/32
        rays.append(Vector((sqrt(u)*cos(a),sqrt(u)*sin(a),sqrt(1-u))))
    colors=geo.color_attributes.new(name='Studio',type='BYTE_COLOR',domain='POINT')
    top=Vector((0,0,1))
    for i,vertex in enumerate(geo.vertices):
        tint=paint.get(i,(1,1,1))
        if i not in dynamic:
            normal=vertex.normal
            origin=vertex.co+normal*.002
            rotation=top.rotation_difference(normal)
            blocked=0
            for ray in rays:
                distance=tree.ray_cast(origin,rotation @ ray,.198)[3]
                if distance is not None: blocked+=(1-distance/.198)**1.45
            x,y,z=vertex.co
            warm=1-max(0,min(1,(z-.18)/2.92))
            factor=(1-.69*blocked/32)*(.926+.074*normal.z)
            tint=tuple(a*b for a,b in zip(tint,(factor,factor*(1-.043*warm),factor*(1-.058*warm))))
        colors.data[i].color=(*tint,1)


def studio_materials(geo):
    for mat in geo.materials:
        tree=mat.node_tree
        shader=tree.nodes['Principled BSDF']
        attr=tree.nodes.new('ShaderNodeVertexColor')
        attr.layer_name='Studio'
        attr.location=(-770,320)
        multiply=tree.nodes.new('ShaderNodeMixRGB')
        multiply.blend_type='MULTIPLY'
        multiply.location=(-520,320)
        multiply.inputs[0].default_value=1
        multiply.inputs[1].default_value=mat.diffuse_color
        tree.links.new(attr.outputs['Color'],multiply.inputs[2])
        tree.links.new(multiply.outputs[0],shader.inputs['Base Color'])
        if name not in ('bip','tosha') and shader.inputs['Roughness'].default_value>.65:
            shader.inputs['Sheen Weight'].default_value=.106
            noise=tree.nodes.new('ShaderNodeTexNoise')
            noise.location=(-780,-105)
            noise.inputs['Scale'].default_value=107
            noise.inputs['Detail'].default_value=1.8
            bump=tree.nodes.new('ShaderNodeBump')
            bump.location=(-502,-92)
            bump.inputs['Distance'].default_value=.014
            bump.inputs['Strength'].default_value=.27
            tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
            tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])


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
    velvet(geo)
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


def channel_target(arm,channel):
    bone,code=channel.split()
    prop={'r':'rotation_euler','s':'scale','p':'location'}[code[0]]
    return arm.pose.bones[bone],prop,'xyz'.index(code[1])


def animate(arm,name,channels):
    ad=arm.animation_data_create()
    ad.action=bpy.data.actions.new(name)
    for target in arm.pose.bones:
        target.rotation_mode='XYZ'
        target.rotation_euler=(0,0,0)
        target.location=(0,0,0)
        target.scale=(1,1,1)
    for channel,values in channels.items():
        target,prop,axis=channel_target(arm,channel)
        for i,v in enumerate(values):
            getattr(target,prop)[axis]=v
            target.keyframe_insert(data_path=prop,index=axis,frame=1+i*(END-1)/(len(values)-1))
    action=ad.action
    ad.action=None
    track=ad.nla_tracks.new()
    track.name=name
    track.strips.new(name,1,action)
    track.mute=True


def independent_tracks(arm,clips):
    # Blender retains the previous evaluated value for channels missing from a newly unmuted strip.
    data=arm.animation_data
    keys=sorted(set().union(*clips.values()))
    for track in data.nla_tracks:
        data.action=track.strips[0].action
        for channel in keys:
            if channel in clips[track.name]: continue
            target,prop,axis=channel_target(arm,channel)
            getattr(target,prop)[axis]=int(prop=='scale')
            target.keyframe_insert(data_path=prop,index=axis,frame=1)
    data.action=None


def library(fox):
    def pulse(a):
        return [0,a*.32,a*.91,a,a*.987,a*.58,0]
    def both(stem,axis,values):
        return {f'{stem}{s} {axis}':values for s in [-1,1]}
    def glance(dx):
        return [0,dx*.89,dx,dx*.95,dx*.93,dx*.89,dx*.94,dx*.65,0]
    happy=both('corner','py',pulse(.046))
    raised=both('brow','py',pulse(.042))
    blink=[0]*21+[.126,.516,.897,1,1,.85,.474,.161,.028]+[0]*19
    clips={
        'blink':{'eyes sy':[1-.945*v for v in blink],
                 'lid_upper rx':[1.491*v for v in blink],
                 'lid_lower rx':[-1.194*v for v in blink]},
        'talk':{'jaw sy':[1,1.8,4.4,1.31,6.1,3.5,1,1,2.4,5.7,2.3,4.3,1.37,3.95,2.41,1,1],
                'jaw sx':[1,.82,1.14,.82,1,.78,1.22,.94,1],
                'brow1 py':[0,.031,.02,0,.04,.01,0],'brow-1 py':[0,.009,.028,0,.018,.025,0]},
        'smile':{**happy,'eyes sy':[1,.937,.902,.948,1],
                 'lid_lower rx':[0,-.104,-.295,-.223,0],'lid_upper rx':pulse(.086),
                 'brow-1 py':pulse(.014),'brow1 py':pulse(.026)},
        'surprise':{**raised,'eyes sy':[1,.946,1.088,1.037,1],
                    'jaw sy':[1,1,5.7,6,4.22,1.58,1],'jaw sx':[1,.58,.69,1]}
    }
    for s,side in [(-1,'left'),(1,'right')]:
        clips['look_'+side]={'gaze px':glance(.03*s),f'brow{s} py':pulse(.031),
                             'gaze py':[0,.006,0,-.006,0]}
        if fox:
            clips['look_'+side].update({'head ry':pulse(.36*s),'head rz':[0,0,.049*s,.03*s,0]})
    if not fox:
        distances=[4*t*t*(3-2*t) for t in (i/48 for i in range(49))]
        clips.update({
            'idle':{'pipe rx':[0,.035,.013,-.023,0],'body py':[0,.015,0],
                    'gaze px':[0,0,.012,.009,-.004,0]},
            'happy':{**happy,'body sy':[1,.972,1.056,1.014,1.03,.998,1],
                     'pipe rz':[0,-.036,.092,-.011,.043,0],'lid_lower rx':pulse(-.34),**raised},
            'wave':{'pipe rz':[0,.072,.287,.131,.264,.156,.246,.06,0],
                    'body rz':[0,.016,-.028,.011,-.019,0],'brow1 py':pulse(.042),**happy},
            'drive':{'wheel_front rx':[d/.456 for d in distances],
                     'wheel_l rx':[d/.456 for d in distances],
                     'wheel_r rx':[d/.456 for d in distances],
                     'wheel_rear rx':[d/.712 for d in distances],
                     'wheel_trailer rx':[d/.37 for d in distances],
                     'body py':[0,.021,-.014,.016,0],'body rx':[0,-.017,.008,.024,0],
                     'gaze py':[0,-.012,-.021,0]}
        })
        return clips
    clips.update({
        'idle':{'tail rz':[0,.163,0,-.091,0],'tail_tip rx':[0,.047,.151,.029,-.119,-.066,0],
                'head rx':[0,.048,0],'ear1 rz':[0,0,.112,-.023,0]},
        'breathing':{'chest sy':[1,1.024,1],'chest sx':[1,1.013,1],'scarf rz':[0,.031,.068,.041,0], 'scarf rx':[0,.012,-.076,.028,0]},
        'look_at_object':{'head rx':pulse(.243),'head ry':pulse(.142),'gaze py':glance(-.024)},
        'happy':{**happy,'chest sy':[1,.975,1.037,.989,1.028,1],'ear-1 rz':pulse(.136),
                 'tail rz':[0,.16,-.093,.156,0]},
        'wave':{'arm1 rz':[0,.563,1.243,1.151,1.293,1.173,1.205,.718,0],
                'arm1 rx':pulse(-.394),'arm1 px':pulse(.043),
                'elbow1 rz':[0,.064,.434,.122,.456,.151,.372,.137,0],
                'hand1 rz':[0,0,.064,-.186,.234,-.212,.193,-.046,0],
                'head rz':pulse(.103),'brow1 py':pulse(.022),**happy},
        'think':{'head rz':pulse(.157),'head ry':pulse(-.183),'brow1 py':pulse(.046),
                 'gaze py':glance(.021),'gaze px':glance(-.015),
                 'arm1 rx':pulse(-1.13),'arm1 ry':pulse(-.542),'elbow1 rx':pulse(-.526)},
        'point_down':{'head rx':pulse(.326),'arm1 rz':pulse(.429),'arm1 rx':pulse(-.487),
                      'elbow1 rz':pulse(-.492),'hand1 rz':pulse(-.337),
                      'gaze py':glance(-.027),'gaze px':glance(.018),'head ry':pulse(.167)},
        'celebrate':{**happy,'chest sy':[1,.95,1.075,.978,1.047,1],
                     'arm1 rz':pulse(1.557),'arm-1 rz':[0,-.227,-1.337,-1.56,-1.412,-.618,0],
                     'elbow1 rz':pulse(.094),'elbow-1 rz':pulse(-.082),'head rx':pulse(-.062),
                     'lid_lower rx':pulse(-.274),**raised,
                     'tail rz':[0,.129,0,.176,0],'scarf rz':[0,-.16,0,.121,0]},
        'give_hint':{'head rz':pulse(.145),'brow1 py':pulse(.045),'arm1 rz':pulse(.937),
                     'elbow1 rz':pulse(.368),'gaze px':glance(.026),'head ry':pulse(.23),
                     'gaze py':glance(-.014),'hand1 ry':pulse(-.31)},
        'goodbye':{'arm-1 rz':[0,-.76,-1.225,-1.251,-1.213,-.626,0],
                   'elbow-1 rz':[0,-.042,-.448,-.116,-.433,-.152,0],
                   'hand-1 rz':[0,.13,-.23,.146,-.164,.035,0],'head rx':[0,.116,.029,.081,0],**happy},
    })
    clips['talk'].update({'head rx':[0,.016,.072,.024,-.02,.051,.027,0],
                          'head rz':[0,.047,.017,-.039,0],
                          'arm1 rx':pulse(-.643),'arm1 rz':pulse(.187),'elbow1 rx':pulse(-.4)})
    clips['surprise'].update({'head rx':pulse(-.098),'chest sy':[1,.992,1.02,1.012,1],
                              'ear1 rz':pulse(.126),'ear-1 rz':pulse(-.118),
                              'arm1 rz':pulse(.151),'arm-1 rz':pulse(-.16)})
    clips['happy'].update({'lid_lower rx':pulse(-.292),'brow1 py':pulse(.023),
                           'head rx':[0,.102,.018,.074,0],'arm1 rz':pulse(.158),
                           'arm-1 rz':pulse(-.124),'head rz':[0,.046,.009,-.034,0]})
    for s,side in [(-1,'left'),(1,'right')]:
        clips['point_'+side]={f'arm{s} rz':pulse(s*1.075),f'elbow{s} rz':pulse(.27*s),
                              'head ry':pulse(.32*s),'gaze px':glance(s*.03),f'hand{s} rz':pulse(.063*s)}
        clips.setdefault('clap',{}).update({f'arm{s} rx':[0,-1.22,-1.22,-1.22,-1.22,-1.22,0],
              f'arm{s} ry':[0,-.36*s,-.947*s,-.394*s,-.947*s,-.36*s,0]})
    clips['clap'].update({'head rx':[0,0,.062,.027,.054,.023,0],
                          'gaze py':glance(-.014),'ear1 rz':[0,.043,.078,0,.075,.014,0],**happy})
    for name,amplitude,cycles in [('walk',.51,2),('run',.924,3)]:
        gait={}
        for key,offset,gain,n in [('chest py',0,-.024,2),('chest rz',-.38,.051,1),
                                  ('head rz',-.83,-.035,1),('ear1 rx',.4,.078,2),
                                  ('scarf rx',-.2,-.083,2),('tail_tip rx',-.7,.162,1)]:
            gait[key]=[gain*amplitude*sin(tau*n*cycles*i/48+offset) for i in range(49)]
        for s in [-1,1]:
            phase=[tau*cycles*i/48+(pi if s<0 else 0) for i in range(49)]
            # Constant forward speed during stance. The swing foot returns clear of the ground.
            # Cubic swing leaves and meets the ground with exactly the stance velocity.
            positions=[.329*sin(amplitude)*(3-2*u if u>=1 else -1-2*u+4*u*u*(3-2*u))
                       for u in ((t/pi)%2 for t in phase)]
            angles=[atan(.01/.329)-asin((z+.01)/hypot(.329,.01)) for z in positions]
            gait[f'leg{s} rx']=angles
            # The planted foot has its own translation track. Interpolation
            # follows a straight path even between the baked 24 fps poses.
            lift=[max(0,sin(t))**2*(.094+.064*amplitude) for t in phase]
            gait[f'foot{s} pz']=positions
            gait[f'foot{s} py']=lift
            gait[f'foot{s} rx']=[1.15*h*cos(t) for h,t in zip(lift,phase)]
            gait[f'leg{s} py']=[.329*(cos(a)-1)+.01*sin(a)+h for h,a in zip(lift,angles)]
            gait[f'arm{s} rx']=[-amplitude*.72*cos(t) for t in phase]
        gait['tail rz']=[amplitude*.16*sin(t) for t in phase]
        clips[name]=gait
    angles=[-.5395*(1-cos(pi*i/48)) for i in range(49)]
    crouch={'body py':[.329*(cos(a)-1)+.01*sin(a) for a in angles],
            'body pz':[.329*sin(a)+.01*(1-cos(a)) for a in angles],
            'head rx':[0,.093,.155,.034],'tail_tip rx':[0,.043,.162,.21],
            'arm1 rx':[0,-.174,-.375,-.252],'arm-1 rx':[0,-.132,-.335,-.279],
            'chest rx':[0,.014,.048,.015],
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


sys.path.insert(0,str(Path(__file__).resolve().parent))
import ensemble
import acting
api = SimpleNamespace(**globals())
for name in ['luchik','tosha',*ensemble.PROFILES]:
    if '--' in sys.argv and name not in sys.argv[sys.argv.index('--')+1:] and sys.argv[sys.argv.index('--')+1:]!=['--glb-only']:
        continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.context.preferences.filepaths.file_preview_type = 'NONE'
    dest = OUT/name
    dest.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.frame_end = END
    scene.render.fps = FPS
    vertices, polygons, weights, colors, surfaces, paint = [], [], {}, [], [], {}
    arm = rig(ensemble.build(api,name) if name in ensemble.PROFILES else fox() if name=='luchik' else tractor())
    clips=ensemble.actions(api,name) if name in ensemble.PROFILES else library(name=='luchik')
    acting.direct(name,clips)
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
        export_vertex_color='ACTIVE',
        export_animation_mode='ACTIONS', export_anim_slide_to_zero=True, export_force_sampling=True, export_optimize_animation_size=True, export_optimize_animation_keep_anim_armature=False, export_texcoords=False, export_tangents=False)
    mesh.parent = arm
    if '--glb-only' in sys.argv: continue
    independent_tracks(arm,clips)
    studio_materials(mesh.data)
    scene.render.engine='CYCLES'
    bpy.ops.mesh.primitive_plane_add(size=24,location=(0,0,-.001))
    floor=bpy.context.object
    floor.name='Shadow catcher'
    floor.is_shadow_catcher=True
    floor.hide_select=True
    scene.cycles.samples=24
    scene.cycles.max_bounces=4
    scene.cycles.seed=39
    scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=SIZE
    scene.render.resolution_percentage=100
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Khronos PBR Neutral'
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.46,.54,.67)
    for loc,power,size,tint in [
        ((-3.5,-5,6.5),544,5.4,(1,.926,.816)),((3,2,5),698,3.5,(1,.882,.69)),
        ((3,-4,3.2),188,5,(.74,.899,1)),((0,-3,.4),47,3.5,(1,.816,.734))
    ]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.data.energy,light.data.size=power,size
        light.data.shape='DISK'
        light.data.color=tint
        light.rotation_euler=(Vector((0,0,1.5))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add()
    scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO'
    target=Vector((-.075,0,1.77)) if name!='tosha' else Vector((0,.906,1.268))
    scene.camera.data.ortho_scale=4.25 if name!='tosha' else 5.65
    arm.animation_data.nla_tracks['wave' if name!='tosha' else 'happy'].mute=False
    render(scene,dest/'pose.png',25 if name not in ('tosha','ponya') else 17,.39 if name!='tosha' else .89)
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
        if name=='shurshik': target.z=1.651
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
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D': continue
        view=area.spaces.active
        view.region_3d.view_perspective='CAMERA'
        view.region_3d.view_camera_zoom=9
        view.overlay.show_overlays=False
        view.shading.type='MATERIAL'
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
