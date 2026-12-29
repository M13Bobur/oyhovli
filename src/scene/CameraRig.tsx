import { useLayoutEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from 'three'
import { CAMERA } from '../config/game'
import { horizontalSpeed } from '../game/movement'
import { stepOrbit } from '../game/orbit'
import { playerSnapshots } from '../game/snapshot'
import { takeLook } from '../input/input'
import { motion, orbit } from '../stores/player'
import { useSettings } from '../stores/settings'
import { CAMERA_BLOCKERS, focusCeiling, isIndoors } from '../world/layout'

/** LocalPlayer'dan keyin turishi kerak: avval personaj, keyin kamera hisoblanadi. */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const portrait = useThree((s) => s.size.width < s.size.height)

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    camera.fov = portrait ? CAMERA.fovPortrait : CAMERA.fovLandscape
    camera.near = 0.1
    camera.far = 260
    camera.updateProjectionMatrix()
  }, [camera, portrait])

  useFrame((_, delta) => {
    const indoors = isIndoors(motion.x, motion.z, motion.y)
    const subject = {
      ...motion,
      y: motion.y - (playerSnapshots.latest?.animation === 'lie' ? CAMERA.lyingDrop : 0),
      speed: horizontalSpeed(motion),
      indoors,
      ceiling: indoors ? focusCeiling(motion.x) : undefined,
    }
    const p = stepOrbit(
      orbit,
      takeLook(),
      useSettings.getState().sensitivity,
      subject,
      Math.min(delta, 0.1),
      CAMERA_BLOCKERS,
    )
    camera.position.set(p.x, p.y, p.z)
    // Burchakdan hisoblanadi: masofa juda qisqa bo'lganda ham qarash yo'nalishi barqaror.
    camera.rotation.set(-orbit.pitch, orbit.yaw, 0, 'YXZ')
  })
  return null
}
