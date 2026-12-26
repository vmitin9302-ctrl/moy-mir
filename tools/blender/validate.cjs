const fs = require('node:fs')
const path = require('node:path')
const validator = require('gltf-validator')
const assert = require('node:assert/strict')

async function check(id, name, clips) {
  const folder = path.resolve(__dirname, '../../art/characters', id)
  const data = fs.readFileSync(path.join(folder, id + '.glb'))
  const {issues, info} = await validator.validateBytes(new Uint8Array(data))
  console.log(id, issues.numErrors, 'errors', issues.numWarnings, 'warnings', info.totalTriangleCount, 'triangles')
  if (issues.numWarnings || issues.numErrors) console.log(issues.messages.slice(0, 6))
  assert.equal(issues.numErrors, 0)
  const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  assert.ok(json.skins.length)
  assert.deepEqual(json.animations.map(a => a.name).sort(), clips.sort())
  for (const clip of json.animations) {
    assert.ok(clip.channels.length)
    assert.ok(clip.samplers.some(s => json.accessors[s.input].count > 1))
  }
  const meta = {id, name, version: id === 'tosha' ? '0.2.0' : '0.1.0', author: 'Мой мир', license: 'NOASSERTION',
    animations: clips, bytes: data.length, dependencies: [], quality: ['standard'],
    preview: ['front.png', 'side.png', 'back.png', 'pose.png']}
  for (const file of [...meta.preview, id+'.blend', id+'.glb']) {
    const bytes = fs.readFileSync(path.join(folder, file))
    assert.ok(!/[a-z]:[\\/]Users[\\/]|\/home\/|\/Users\//i.test(bytes.toString('latin1')))
  }
  const target = path.join(folder, 'asset.json')
  const content = JSON.stringify(meta, null, 2)+'\n'
  if (!fs.existsSync(target) || fs.readFileSync(target,'utf8') !== content) fs.writeFileSync(target, content)
}
async function main() {
  await check('luchik', 'Лучик', ['blink', 'idle', 'wave'])
  await check('tosha', 'Тоша', ['blink','happy'])
}
main().catch(e=>{ console.error(e); process.exitCode=1 })
