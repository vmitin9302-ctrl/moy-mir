import type { GuideId } from '../../packages/character-system/guideData'
import { finishActor } from './surfaces'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import luchik from '../../art/characters/luchik/luchik.web.glb?url'
import tosha from '../../art/characters/tosha/tosha.web.glb?url'
export { luchik, tosha }
// Start the decoder once. Restricted browsers keep the illustrated version.
const available = MeshoptDecoder.supported
  ? MeshoptDecoder.ready.then(
      () => true,
      () => false,
    )
  : Promise.resolve(false)
export function loadActor(
  url: string,
  render: (asset: GLTF) => void,
  fail: () => void,
  id?: GuideId,
  detail = true,
) {
  void available.then((ready) => {
    if (!ready) {
      fail()
      return
    }
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
      url,
      (asset) => {
        finishActor(asset.scene, url === luchik, id, detail)
        render(asset)
      },
      undefined,
      fail,
    )
  })
}
