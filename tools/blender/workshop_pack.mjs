import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const root = new URL('../../art/workshop/', import.meta.url)
const output = new URL('web/', root)
const extension = 'EXT_meshopt_compression'
const pad = (n) => (4 - (n % 4)) % 4
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

function split(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  const end = 20 + bytes.readUInt32LE(12)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  assert.equal(bytes.toString('ascii', end + 4, end + 8), 'BIN\0')
  return { meta: JSON.parse(bytes.toString('utf8', 20, end)), data: bytes.subarray(end + 8) }
}

function chunk(type, bytes) {
  const block = Buffer.alloc(8 + bytes.length + pad(bytes.length), type === 'JSON' ? 32 : 0)
  block.writeUInt32LE(block.length - 8)
  block.write(type, 4, 4, 'ascii')
  bytes.copy(block, 8)
  return block
}

function encode(source, header) {
  const { data } = source
  const meta = structuredClone(source.meta)
  assert.equal(meta.buffers.length, 1)
  assert.equal(meta.bufferViews.length, 2)
  const blocks = []
  let offset = 0
  for (const [index, v] of meta.bufferViews.entries()) {
    const mode = index === 0 ? 'ATTRIBUTES' : 'INDICES'
    const group = meta.accessors.filter((a) => a.bufferView === index)
    const { count } = group[0]
    assert.deepEqual(
      group.map((a) => a.type),
      index === 0 ? ['VEC3', 'VEC3', 'VEC4'] : ['SCALAR'],
    )
    assert.ok(group.every((a) => a.count === count))
    // One interleaved POSITION/NORMAL/COLOR_0 stream. INDICES keeps the exact triangle order.
    const byteStride = index === 0 ? v.byteStride : 2
    assert.equal(byteStride, index === 0 ? 28 : 2)
    assert.equal(v.byteLength, count * byteStride)
    const start = v.byteOffset ?? 0
    const raw = data.subarray(start, start + v.byteLength)
    const packed = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, count, byteStride, mode))
    v.buffer = 1
    v.extensions = {
      [extension]: {
        buffer: 0,
        byteOffset: offset,
        byteLength: packed.length,
        count,
        byteStride,
        mode,
      },
    }
    blocks.push(packed, Buffer.alloc(pad(packed.length)))
    offset += packed.length + pad(packed.length)
  }
  meta.buffers = [
    { byteLength: offset },
    { ...meta.buffers[0], extensions: { [extension]: { fallback: true } } },
  ]
  meta.extensionsUsed = meta.extensionsRequired = [extension]
  const bytes = Buffer.concat([
    header,
    chunk('JSON', Buffer.from(JSON.stringify(meta))),
    chunk('BIN\0', Buffer.concat(blocks)),
  ])
  bytes.writeUInt32LE(bytes.length, 8)
  return bytes
}

async function verify(source, bytes, id) {
  const { meta, data } = split(bytes)
  const decoded = Buffer.alloc(meta.buffers[1].byteLength)
  for (const v of meta.bufferViews) {
    const { byteOffset, byteLength, count, byteStride, mode } = v.extensions[extension]
    const start = v.byteOffset ?? 0
    const target = decoded.subarray(start, start + v.byteLength)
    MeshoptDecoder.decodeGltfBuffer(
      target,
      count,
      byteStride,
      data.subarray(byteOffset, byteOffset + byteLength),
      mode,
    )
  }
  assert.ok(
    decoded.equals(source.data.subarray(0, source.meta.buffers[0].byteLength)),
    id + ' decoded buffer mismatch',
  )
  for (const field of ['accessors', 'materials', 'nodes', 'meshes', 'scenes'])
    assert.deepEqual(meta[field], source.meta[field])
  const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '')
  const mesh = scene.getObjectByName(id)
  assert.ok(mesh?.isMesh && mesh.material.vertexColors)
  assert.equal(mesh.geometry.index.count, meta.accessors[3].count)
  assert.equal(mesh.geometry.attributes.position.count, meta.accessors[0].count)
  mesh.geometry.dispose()
  mesh.material.dispose()
}

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready])
await mkdir(output, { recursive: true })
const files = (await readdir(root)).filter((file) => file.endsWith('.glb')).sort()
assert.equal(files.length, 70)
let total = 0,
  compressed = 0
for (const file of files) {
  const id = file.slice(0, -4)
  const original = await readFile(new URL(file, root))
  const source = split(original)
  const bytes = encode(source, original.subarray(0, 12))
  assert.ok(bytes.length < original.length, id + ' grew in size')
  const destination = new URL(id + '.web.glb', output)
  await verify(source, bytes, id)
  await writeFile(destination, bytes)
  assert.ok(bytes.equals(await readFile(destination)), id + ' changed on disk')
  total += original.length
  compressed += bytes.length
}
console.log({ models: files.length, verifiedViews: files.length * 2, total, compressed })
