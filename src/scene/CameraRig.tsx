import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { GAME } from '../config/game'
import { mover } from '../stores/player'

const PITCH = 0.9
const FOV = 32
/** Personaj atrofida ko'rinishi shart bo'lgan yarim kenglik va yarim balandlik, metr. */
const HALF_WIDTH = 2.6
const HALF_HEIGHT = 3.8

const offset = new Vector3(
  Math.sin(GAME.cameraYaw) * Math.cos(PITCH),
  Math.sin(PITCH),
  Math.cos(GAME.cameraYaw) * Math.cos(PITCH),
)

const focusX = () => MathUtils.clamp(mover.x, -1.9, 1.9)
const focusZ = () => MathUtils.clamp(mover.z, -4.6, 6.2)

export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const focus = useRef(new Vector3(focusX(), 0.5, focusZ()))
  const distance = useRef(20)

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    const slope = Math.tan(MathUtils.degToRad(FOV / 2))
    distance.current = Math.max(HALF_WIDTH / (slope * (width / height)), HALF_HEIGHT / slope)
    camera.fov = FOV
    camera.near = 1
    camera.far = 120
    camera.updateProjectionMatrix()
  }, [camera, width, height])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const f = focus.current
    f.x = MathUtils.damp(f.x, focusX(), 4, dt)
    f.z = MathUtils.damp(f.z, focusZ(), 4, dt)
    camera.position.copy(offset).multiplyScalar(distance.current).add(f)
    camera.lookAt(f)
  })
  return null
}
