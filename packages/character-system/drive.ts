import type { Object3D } from 'three'

export const yaw = -0.55
export const pitch = 0.06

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
  return (distance: number) => {
    front.rotation.x = -distance / (model.scale.x * 0.456)
    rear.rotation.x = -distance / (model.scale.x * 0.712)
  }
}
