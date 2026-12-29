import { useLayoutEffect, useRef } from 'react'
import type { BufferGeometry, InstancedMesh, Material, Matrix4 } from 'three'

interface Props {
  geometry: BufferGeometry
  material: Material
  matrices: readonly Matrix4[]
  renderOrder?: number
  /** Kuchsiz telefonda faqat yarmi chiziladi. */
  half?: boolean
}

/** Takroriy obyektlar bitta chizish buyrug'ida. */
export function Instances({ geometry, material, matrices, renderOrder = 0, half = false }: Props) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [matrices])
  useLayoutEffect(() => {
    if (ref.current) ref.current.count = half ? Math.ceil(matrices.length / 2) : matrices.length
  }, [half, matrices])
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, matrices.length]}
      renderOrder={renderOrder}
    />
  )
}
