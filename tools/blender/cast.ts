import type { Object3D, AnimationClip } from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { loadActor } from './models'
import { bindPerformance } from './performance'
import type { GuideId } from '../../packages/character-system/guideData'
export * from '../../packages/character-system/guideData'

const models = import.meta.glob<string>('../../art/characters/*/*.web.glb', {
  eager: true,
  query: '?url',
  import: 'default',
})
export function loadGuide(id: GuideId, render: (asset: GLTF) => void, fail: () => void, detail = true) {
  const url = models['../../art/characters/' + id + '/' + id + '.web.glb']
  if (!url) {
    fail()
    return
  }
  loadActor(url, render, fail, id, detail)
}

export function bindGuide(model: Object3D, animations: AnimationClip[], id: GuideId) {
  return bindPerformance(model, animations, id !== 'tosha', id)
}
