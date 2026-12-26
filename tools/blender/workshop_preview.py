"""Render the saved editable collection and check its contents independently of the exporter."""
import bpy
import re
from pathlib import Path

root = Path(__file__).resolve().parents[2] / 'art/workshop'
path = root / 'workshop.blend'
assert not re.search(rb'(?i)[a-z]:[\\/][ -~]{3,}|/(home|Users)/', path.read_bytes())
bpy.ops.wm.open_mainfile(filepath=str(path))
scene = bpy.context.scene
assert not bpy.data.libraries
assert not [p for p in bpy.utils.blend_paths(absolute=False) if p and p != '//renders/workshop']
assert len(scene.collection.children)==8 and scene.camera
names = {file.stem for file in root.glob('*.glb')}
assert len(names)==70
assert names=={o.get('asset') for o in scene.objects if o.type=='EMPTY'}
for name in names:
    parts = bpy.data.collections[name].objects
    assert len(parts)>1 and name in parts
    assert all(obj.parent == parts[name] for obj in parts if obj.name != name)
assert any(obj.type=='CURVE' for obj in scene.objects)
assert any(obj.modifiers for obj in scene.objects)

# Change only the camera background so the dark numerals are legible on a page.
tree = scene.world.node_tree
back = tree.nodes.get("Background")
shader = tree.nodes.new("ShaderNodeMixRGB")
shader.inputs[1].default_value = back.inputs["Color"].default_value
shader.inputs[2].default_value = (.982,.891,.723,1)
path_node = tree.nodes.new("ShaderNodeLightPath")
tree.links.new(path_node.outputs['Is Camera Ray'], shader.inputs[0])
tree.links.new(shader.outputs[0], back.inputs['Color'])
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=95
scene.render.filepath=str(root/'preview.webp')
bpy.ops.render.render(write_still=True)
print('Checked',len(names),'collections and',len(scene.objects),'objects')
