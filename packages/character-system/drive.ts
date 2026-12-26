import type { Object3D } from 'three'

export const yaw = -0.55
export const pitch = Math.asin(0.232)

// The orthographic view projects the tractor's local +Z onto the screen.
// Measure distance back from the parking spot to avoid drift after resizing.
export function approach(remainingX: number) {
  const distance = remainingX / -Math.sin(yaw)
  return { distance, rise: distance * Math.cos(yaw) * Math.sin(pitch) }
}

const wheelbase = 1.47,
  halfGauge = 0.893
// Follow an arc measured at the centre of the rear axle. The tangent eases
// from the approach road into the parked heading. Integrating the wheel
// paths also accounts for the longer path of the outside front tyre.
export function driveway(entry: number, width: number, scale: number) {
  const length = approach(width * 0.41).distance / scale
  const angle = Math.min(0.291, (0.159 * 2 * length) / (wheelbase * Math.PI))
  const heading = (u: number) => yaw - angle * (1 - Math.cos(Math.PI * u)) * 0.5
  const bend = (u: number) => (Math.sin(Math.PI * u) * angle * Math.PI) / (2 * length)
  const distance = length * entry
  const turn = heading(entry)
  const samples = 20,
    step = distance / samples
  let x = 0,
    z = 0,
    left = 0,
    right = 0
  for (let i = 0; i < samples && entry > 0; i++) {
    const u = (entry * (i + 0.5)) / samples
    const a = heading(u),
      k = bend(u)
    x -= step * Math.sin(a)
    z -= step * Math.cos(a)
    left += step * Math.hypot(1 + k * halfGauge, k * wheelbase)
    right += step * Math.hypot(1 - k * halfGauge, k * wheelbase)
  }
  // The front and rear pivots are offset from the exported model's origin.
  x += 0.619 * (Math.sin(turn) - Math.sin(yaw))
  z += 0.619 * (Math.cos(turn) - Math.cos(yaw))
  const lag = entry + Math.sin(Math.PI * entry) * Math.min(0.143, 1.12 / length)
  return {
    x: x * scale,
    z: z * scale,
    heading: turn,
    distance,
    left,
    right,
    curvature: bend(entry),
    hitch: -Math.atan(2.041 * bend(lag)),
  }
}

export function bindWheels(model: Object3D) {
  const front = model.getObjectByName('wheel_front')
  const rear = model.getObjectByName('wheel_rear')
  if (!front || !rear) return

  // The Blender rig places each axle one tyre radius above the ground.
  // Apply AFTER AnimationMixer.update, since exported clips key all bones.
  const steer = model.getObjectByName('steer_front')
  const left = model.getObjectByName('steer_l'),
    right = model.getObjectByName('steer_r')
  const leftTyre = model.getObjectByName('wheel_l'),
    rightTyre = model.getObjectByName('wheel_r')
  const trailer = model.getObjectByName('trailer')
  const wheel = model.getObjectByName('wheel_trailer')
  const cab = model.getObjectByName('body')
  const height = cab?.position.y ?? 0
  return (distance: number, entry = 0, nod = 0, path?: ReturnType<typeof driveway>) => {
    front.rotation.x = -distance / (model.scale.x * 0.456)
    rear.rotation.x = -distance / (model.scale.x * 0.712)
    if (wheel) wheel.rotation.x = -distance / (model.scale.x * 0.37)
    const turn = Math.sin(entry * Math.PI) * 0.16
    const k = path?.curvature ?? Math.tan(turn) / wheelbase
    if (steer) steer.rotation.y = path && left && right ? 0 : turn
    if (left && right) {
      left.rotation.y = path ? Math.atan2(k * wheelbase, 1 + k * halfGauge) : 0
      right.rotation.y = path ? Math.atan2(k * wheelbase, 1 - k * halfGauge) : 0
    }
    if (leftTyre) leftTyre.rotation.x = -(path?.left ?? distance) / (model.scale.x * 0.456)
    if (rightTyre) rightTyre.rotation.x = -(path?.right ?? distance) / (model.scale.x * 0.456)
    if (trailer) trailer.rotation.y = path?.hitch ?? -turn * 0.65
    if (cab) {
      const bump = (offset: number) =>
        Math.sin((distance + offset) * 3.4) * 0.027 * Math.sin(entry * Math.PI)
      cab.position.y = height + (bump(0.85) + bump(-0.62)) * 0.5
      cab.rotation.x = nod + (bump(-0.62) - bump(0.85)) / 1.47
    }
  }
}
