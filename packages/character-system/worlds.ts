import type { WorldId } from '../../content/lessons/library'
export const environments: Record<WorldId, string> = {
  farm: 'fields',
  forest: 'habitats',
  letters: 'letters',
  numbers: 'counting',
  space: 'shapes',
  sea: 'reef',
  jobs: 'market',
  home: 'routine',
  feelings: 'emotions',
  transport: 'travel',
  studio: 'palette',
  calm: 'lagoon',
}
const backgrounds = import.meta.glob<string>('../../art/posters/worlds/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
const portraits = import.meta.glob<string>('../../art/posters/portrait/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export const portraitPic = (w: WorldId) => portraits['../../art/posters/portrait/' + w + '.webp']
const pictures = import.meta.glob<string>('../../art/posters/toys/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})
export const worldPics = Object.fromEntries(
  Object.keys(environments).map((w) => [w, backgrounds['../../art/posters/worlds/' + w + '.webp']]),
) as Record<WorldId, string>
export const toyPic = (name: string) => pictures['../../art/posters/toys/' + name + '.webp']
