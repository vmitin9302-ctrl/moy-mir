import sharp from 'sharp'
function bytes(input: unknown, max: number) {
  if (typeof input !== 'string' || input.length > 4 * Math.ceil(max / 3)) throw Error()
  const data = Buffer.from(input, 'base64')
  if (!data.length || data.length > max || data.toString('base64') !== input) throw Error()
  return data
}
export async function normalizeMedia(photo: unknown, pcm: unknown) {
  let audio = null,
    image = null
  if (pcm != null) {
    audio = bytes(pcm, 480000)
    if (audio.length % 2) throw Error()
  }
  if (photo != null) {
    const source = bytes(photo, 300000)
    if (source[0] !== 255 || source[1] !== 216) throw Error()
    image = await sharp(source, { limitInputPixels: 1024 * 1024 })
      .rotate()
      .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer()
    if (image.length > 196608) throw Error()
  }
  return { audio, image }
}
