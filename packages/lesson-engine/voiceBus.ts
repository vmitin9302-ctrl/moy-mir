// One output across lessons, personal recordings, communication and local synthesis.
// A delayed finish callback may release only its own lease.
let owner: (() => void) | undefined
export function claimVoice(stop: () => void): () => void {
  const previous = owner
  const lease = () => stop()
  owner = lease
  previous?.()
  return () => {
    if (owner === lease) owner = undefined
  }
}
