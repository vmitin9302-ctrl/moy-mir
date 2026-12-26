from pathlib import Path
import json
import sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def free_surfaces(mesh,vertices,faces):
    # Adjacent faces form a shell. A stud or a patch must touch at least one attached shell.
    parent=list(range(len(vertices)))
    def root(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for edge in mesh.edges:
        a,b=edge.vertices
        parent[root(a)]=root(b)
    ids={}
    for i in range(len(vertices)):
        ids.setdefault(root(i),[]).append(i)
    polys={key:[] for key in ids}
    for face in faces:
        polys[root(face[0])].append(face)
    trees={}
    for key,indices in ids.items():
        lookup={i:k for k,i in enumerate(indices)}
        trees[key]=BVHTree.FromPolygons([vertices[i] for i in indices],
                                      [tuple(lookup[i] for i in f) for f in polys[key]])
    first=max(ids,key=lambda k:len(ids[k]))
    left=set(ids)-{first}
    active=[first]
    while active:
        tree=trees[active.pop()]
        linked=[k for k in left if tree.overlap(trees[k])]
        left.difference_update(linked)
        active.extend(linked)
    return len(left)


def check(file):
    bpy.ops.wm.open_mainfile(filepath=str(file))
    actor=file.stem
    scene=bpy.context.scene
    model=bpy.data.objects['Model']
    arm=bpy.data.objects['Rig']
    bones=arm.data.bones
    tracks=arm.animation_data.nla_tracks
    assert scene.render.fps==24 and scene.frame_end==49
    assert model.modifiers['Pose'].object==arm
    assert not bpy.data.libraries and not bpy.utils.blend_paths(absolute=False)
    assert len(tracks)==(23 if actor=='luchik' else 10 if actor=='tosha' else 17)
    for t in tracks:
        t.mute=True
        assert len(t.strips)==1 and t.strips[0].frame_start==1 and t.strips[0].frame_end==49
    for clip,frame in [('talk',13),('blink',25),('idle',1)]:
        tracks[clip].mute=False
        scene.frame_set(frame)
        tracks[clip].mute=True
    stale=abs(arm.pose.bones['jaw'].scale.y-1)>.0001 or abs(arm.pose.bones['lid_upper'].rotation_euler.x)>.0001
    groups={v.index:{model.vertex_groups[g.group].name for g in v.groups} for v in model.data.vertices}
    faces=[tuple(f.vertices) for f in model.data.polygons]
    rest=[v.co.copy() for v in model.data.vertices]

    def part(bone):
        ids=[i for i,names in groups.items() if names=={bone}]
        indices={i:k for k,i in enumerate(ids)}
        polygons=[tuple(indices[i] for i in f) for f in faces if all(i in indices for i in f)]
        assert ids and polygons
        return [rest[i] for i in ids],polygons

    def matrix(bone):
        return arm.pose.bones[bone].matrix @ bones[bone].matrix_local.inverted()

    def cast(tree,x,z):
        idx=tree.ray_cast(Vector((x,-4,z)),Vector((0,1,0)))[2]
        if idx is None: return set()
        return set.union(*(groups[v] for v in faces[idx]))

    tree=BVHTree.FromPolygons(rest,faces)
    w,_,z=bones['corner1'].head_local
    sz=bones['jaw'].head_local.z
    mouth=sum(bool(cast(tree,w*i/10,sz+(z-sz)*(i/10)**2) & {'jaw','corner1','corner-1'}) for i in range(-9,10))
    skull='body' if actor=='tosha' else 'head'
    head=BVHTree.FromPolygons(*part(skull))
    brows={k:part(k) for k in ('brow1','brow-1')}
    hands={k:part(k) for k in ('hand1','hand-1') if k in bones}
    hits={}
    detached={}
    open_eye=0
    for track in tracks:
        track.mute=False
        for f in range(1,50):
            scene.frame_set(f)
            relative=matrix(skull).inverted()
            def moved(name,data):
                points,polygons=data
                local=relative@matrix(name)
                return BVHTree.FromPolygons([local@v for v in points],polygons)
            if any(head.overlap(moved(k,data)) for k,data in hands.items()):
                hits.setdefault(track.name,[]).append(f-1)
            for k,data in brows.items():
                if not head.overlap(moved(k,data)):
                    detached[k]=detached.get(k,0)+1
            if track.name=='blink' and f in (25,26):
                posed=model.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
                blink=BVHTree.FromPolygons([v.co.copy() for v in posed.vertices],faces)
                z=bones['gaze'].head_local.z
                for k in brows:
                    x=bones[k].head_local.x
                    open_eye+=sum('gaze' in cast(blink,x+i*.01,z+j*.01) for i in range(-20,21) for j in range(-24,25))
        track.mute=True
    return dict(actor=actor,clips=len(tracks),smile=mouth,stale=stale,free=free_surfaces(model.data,rest,faces),
                detached=detached,exposed=open_eye,intersections=hits)


folder=Path(sys.argv[-1]).resolve() if '--' in sys.argv else Path(__file__).resolve().parents[2]/'art'/'characters'
report=[]
for file in sorted(folder.glob('*/*.blend')):
    row=check(file)
    print('SKIN',json.dumps(row),flush=True)
    report.append(row)
assert len(report)==10 and sum(r['clips'] for r in report)==169
assert all(r['smile']==19 and not r['stale'] and not r['free'] and not r['detached'] and not r['exposed'] and
           not r['intersections'] for r in report)
