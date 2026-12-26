// Exact WebGL delivery copy for Blender's non-interleaved GLB export.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const ext = 'EXT_meshopt_compression'
const pad = (length) => (4 - (length % 4)) % 4
function chunk(type, data) {
  const block = Buffer.alloc(8 + data.length + pad(data.length), type === 'JSON' ? 32 : 0)
  block.writeUInt32LE(block.length - 8)
  block.write(type, 4, 4, 'ascii')
  data.copy(block, 8)
  return block
}
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
for (const id of [
  'luchik',
  'tosha',
  'sonya',
  'plyusha',
  'pryg',
  'bip',
  'murchik',
  'shurshik',
  'iskorka',
  'ponya',
]) {
  const folder = new URL('../../art/characters/' + id + '/', import.meta.url)
  const src = await readFile(new URL(id + '.glb', folder))
  const end = 20 + src.readUInt32LE(12)
  const doc = JSON.parse(src.toString('utf8', 20, end))
  const bin = src.subarray(end + 8)
  assert.equal(doc.buffers.length, 1)
  const packed = []
  let offset = 0
  for (const [index, view] of doc.bufferViews.entries()) {
    const accessors = doc.accessors.filter((a) => a.bufferView === index)
    assert.equal(accessors.length, 1, 'Expected a separate view per accessor')
    const { count, byteOffset = 0 } = accessors[0]
    assert.equal(byteOffset, 0)
    const mode = view.target === 34963 ? 'INDICES' : 'ATTRIBUTES'
    const byteStride = view.byteLength / count
    const start = view.byteOffset ?? 0
    const raw = bin.subarray(start, start + view.byteLength)
    const compressed = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, count, byteStride, mode))
    const original = Buffer.alloc(raw.length)
    MeshoptDecoder.decodeGltfBuffer(original, count, byteStride, compressed, mode)
    assert.ok(original.equals(raw), 'Round-trip changed view ' + index)
    view.buffer = 1
    view.extensions = {
      ...view.extensions,
      [ext]: { buffer: 0, byteOffset: offset, byteLength: compressed.length, byteStride, count, mode },
    }
    packed.push(compressed, Buffer.alloc(pad(compressed.length)))
    offset += compressed.length + pad(compressed.length)
  }
  doc.extensionsUsed = [...(doc.extensionsUsed ?? []), ext]
  doc.extensionsRequired = [...(doc.extensionsRequired ?? []), ext]
  doc.buffers = [
    { byteLength: offset },
    { ...doc.buffers[0], extensions: { [ext]: { fallback: true } } },
  ]
  const out = Buffer.concat([
    src.subarray(0, 12),
    chunk('JSON', Buffer.from(JSON.stringify(doc))),
    chunk('BIN\0', Buffer.concat(packed)),
  ])
  out.writeUInt32LE(out.length, 8)
  assert.ok(out.length < src.length)
  const result = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(Uint8Array.from(out).buffer, '')
  assert.deepEqual(
    result.animations.map((c) => c.name),
    doc.animations.map((c) => c.name),
  )
  await writeFile(new URL(id + '.web.glb', folder), out)
  console.log(id, src.length, '→', out.length, 'bytes,', doc.bufferViews.length, 'verified views')
}
