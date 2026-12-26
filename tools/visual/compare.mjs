import sharp from 'sharp'

const dir = 'docs/screens/'
const rows = [
  ['orchard', 'worlds/orchard'],
  ['routine', 'routine'],
  ['shapes', 'shapes'],
  ['market', 'market'],
]
const cell = { width: 960, height: 540 }
const width = 1992,
  height = 2330
const images = []
const title = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1992" height="92"><g font-family="Arial, sans-serif" font-size="37" font-weight="700"><text x="28" y="59" fill="#d4e9e6">До · Мой мир 0.14</text><text x="1010" y="59" fill="#ffdd87">После · Мой мир 0.15.1</text></g></svg>',
)
for (const [i, pair] of rows.entries()) {
  for (const [j, name] of pair.entries()) {
    const source = dir + (j ? '' : 'after/') + name + '.png'
    const input = await sharp(source)
      .resize({ ...cell, fit: 'contain', background: '#fffdf5' })
      .png()
      .toBuffer()
    images.push({ input, top: 92 + i * 558, left: 24 + j * 984 })
  }
}
await sharp({ create: { width, height, channels: 3, background: '#15364b' } })
  .composite([{ input: title, top: 0, left: 0 }, ...images])
  .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
  .toFile(dir + 'worlds/comparison.jpg')
