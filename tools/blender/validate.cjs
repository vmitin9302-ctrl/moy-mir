const fs = require('node:fs')
const path = require('node:path')
const validator = require('gltf-validator')
const assert = require('node:assert/strict')
const sharp = require('sharp')

async function checkSprite(bytes, id) {
  const { data, info } = await sharp(bytes)
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true })
  assert.equal(info.width, 640)
  assert.equal(info.height, id === 'tosha' ? 504 : 640)
  assert.equal(info.channels, 1)
  assert.ok(data.includes(255), id + ' blank sprite')
  // A fully transparent border prevents the silhouette from ending at the image edge.
  const margin = 6
  for (let y = 0; y < info.height; y++) {
    const line = data.subarray(y * info.width, (y + 1) * info.width)
    const cropped =
      y < margin || y >= info.height - margin
        ? line.some(Boolean)
        : line.subarray(0, margin).some(Boolean) || line.subarray(-margin).some(Boolean)
    assert.ok(!cropped, id + ' quiet.webp touches the image edge')
  }
}

async function check(id, name, clips) {
  const folder = path.resolve(__dirname, '../../art/characters', id)
  const data = fs.readFileSync(path.join(folder, id + '.glb'))
  const { issues, info } = await validator.validateBytes(new Uint8Array(data))
  console.log(
    id,
    issues.numErrors,
    'errors',
    issues.numWarnings,
    'warnings',
    info.totalTriangleCount,
    'triangles',
  )
  if (issues.numWarnings || issues.numErrors) console.log(issues.messages.slice(0, 6))
  assert.equal(issues.numErrors, 0)
  assert.equal(issues.numWarnings, 0)
  const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  assert.equal(json.skins.length, 1)
  for (const mesh of json.meshes)
    for (const { attributes } of mesh.primitives) {
      assert.ok('COLOR_0' in attributes, id + ' missing contact bake')
      assert.equal(
        json.accessors[attributes.COLOR_0].count,
        json.accessors[attributes.POSITION].count,
      )
    }
  const bones = json.skins[0].joints.map((i) => json.nodes[i].name)
  for (const b of [
    'eyes',
    'lid_upper',
    'lid_lower',
    'gaze',
    'jaw',
    'corner1',
    'corner-1',
    'brow1',
    'brow-1',
  ])
    assert.ok(bones.includes(b))
  assert.ok(info.totalTriangleCount <= (id === 'luchik' ? 32000 : 43000), 'triangle budget')
  assert.ok(data.length < 2 * 1024 * 1024, 'GLB budget')
  assert.deepEqual(json.animations.map((a) => a.name).sort(), clips.sort())
  for (const clip of json.animations) {
    assert.ok(clip.channels.length)
    assert.ok(clip.samplers.some((s) => json.accessors[s.input].count > 1))
  }
  const meta = {
    id,
    name,
    version: '0.17.0',
    author: 'Мой мир',
    license: 'NOASSERTION',
    animations: clips,
    bytes: data.length,
    dependencies: [],
    quality: ['standard', 'quiet'],
    triangles: info.totalTriangleCount,
    bones: bones.length,
    preview: ['front.png', 'side.png', 'back.png', 'pose.png', 'quiet.webp'],
  }
  for (const file of [...meta.preview, id + '.blend', id + '.glb']) {
    const bytes = fs.readFileSync(path.join(folder, file))
    if (file === 'quiet.webp') await checkSprite(bytes, id)
    if (file.endsWith('.png')) {
      const { width, height, hasAlpha } = await sharp(bytes).metadata()
      assert.deepEqual([width, height, hasAlpha], [640, 640, true], id + ' ' + file)
    }
    assert.ok(!/[a-z]:[\\/]Users[\\/]|\/home\/|\/Users\//i.test(bytes.toString('latin1')))
  }
  const target = path.join(folder, 'asset.json')
  const content = JSON.stringify(meta, null, 2) + '\n'
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content)
    fs.writeFileSync(target, content)
}
async function props() {
  const root = path.resolve(__dirname, '../../art/workshop')
  const files = fs.readdirSync(root).filter((f) => f.endsWith('.glb'))
  let triangles = 0,
    bytes = 0
  assert.ok(files.length >= 70)
  for (const file of files) {
    const data = fs.readFileSync(path.join(root, file))
    const { issues, info } = await validator.validateBytes(new Uint8Array(data))
    assert.equal(issues.numErrors + issues.numWarnings, 0, file)
    const asset = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
    assert.equal(asset.meshes.length, 1, file)
    assert.equal(asset.meshes[0].primitives.length, 1, file)
    assert.ok('COLOR_0' in asset.meshes[0].primitives[0].attributes, file)
    assert.ok(!asset.buffers.some((part) => part.uri), file)
    triangles += info.totalTriangleCount
    bytes += data.length
  }
  console.log('Workshop', files.length, 'models', triangles, 'triangles', bytes, 'bytes')
}
async function main() {
  await props()
  for (const [id, name] of Object.entries({
    sonya: 'Соня',
    plyusha: 'Плюша',
    pryg: 'Прыг',
    bip: 'Бип',
    murchik: 'Мурчик',
    shurshik: 'Шуршик',
    iskorka: 'Искорка',
    ponya: 'Поня',
  })) {
    await check(
      id,
      name,
      'idle breathing blink wave talk happy smile give_hint goodbye point_left point_right point_down look_left look_right think surprise celebrate'.split(
        ' ',
      ),
    )
  }
  await check(
    'luchik',
    'Лучик',
    'idle breathing blink look_left look_right look_at_object walk run sit stand_up wave talk smile happy think surprise point_left point_right point_down clap celebrate give_hint goodbye'.split(
      ' ',
    ),
  )
  await check(
    'tosha',
    'Тоша',
    'idle blink happy talk smile look_left look_right wave surprise drive'.split(' '),
  )
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
