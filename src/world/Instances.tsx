import { useLayoutEffect, useRef } from 'react'
import type { BufferGeometry, InstancedMesh, Material, Matrix4 } from 'three'

interface Props {
  geometry: BufferGeometry
  material: Material
  matrices: readonly Matrix4[]
  renderOrder?: number
}

/** Takroriy obyektlar. Bosishni ushlamaydi, bosish ostidagi yerga o'tadi. */
export function Instances({ geometry, material, matrices, renderOrder = 0 }: Props) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [matrices])
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, matrices.length]}
      renderOrder={renderOrder}
      raycast={() => null}
    />
  )
}
