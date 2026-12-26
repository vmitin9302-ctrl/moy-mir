import type { Object3D } from 'three'

export const yaw = -0.55
export const pitch = Math.asin(0.232)

// The orthographic view projects the tractor's local +Z onto the screen.
// Measure distance back from the parking spot to avoid drift after resizing.
export function approach(remainingX: number) {
  const distance = remainingX / -Math.sin(yaw)
  return { distance, rise: distance * Math.cos(yaw) * Math.sin(pitch) }
}

export function bindWheels(model: Object3D) {
  const front = model.getObjectByName('wheel_front')
  const rear = model.getObjectByName('wheel_rear')
  if (!front || !rear) return

  // The Blender rig places each axle one tyre radius above the ground.
  // Apply AFTER AnimationMixer.update, since exported clips key all bones.
  const steer = model.getObjectByName('steer_front')
  const trailer = model.getObjectByName('trailer')
  const wheel = model.getObjectByName('wheel_trailer')
  const cab = model.getObjectByName('body')
  const height = cab?.position.y ?? 0
  return (distance: number, entry = 0, nod = 0) => {
    front.rotation.x = -distance / (model.scale.x * 0.456)
    rear.rotation.x = -distance / (model.scale.x * 0.712)
    if (wheel) wheel.rotation.x = -distance / (model.scale.x * 0.37)
    const turn = Math.sin(entry * Math.PI) * 0.16
    if (steer) steer.rotation.y = turn
    if (trailer) trailer.rotation.y = -turn * 0.65
    if (cab) {
      const bump = (offset: number) =>
        Math.sin((distance + offset) * 3.4) * 0.027 * Math.sin(entry * Math.PI)
      cab.position.y = height + (bump(0.85) + bump(-0.62)) * 0.5
      cab.rotation.x = nod + (bump(-0.62) - bump(0.85)) / 1.47
    }
  }
}
