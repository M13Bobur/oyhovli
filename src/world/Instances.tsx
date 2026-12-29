import { useLayoutEffect, useRef } from 'react'
import { Color, type BufferGeometry, type InstancedMesh, type Material, type Matrix4 } from 'three'

interface Props {
  geometry: BufferGeometry
  material: Material
  matrices: readonly Matrix4[]
  renderOrder?: number
  /** Har nusxaning rangi. */
  colors?: readonly string[]
  /** Yerdagi soya xaritasiga tushadi. */
  castShadow?: boolean
  /** Kuchsiz telefonda faqat yarmi chiziladi. */
  half?: boolean
}

/** Takroriy obyektlar bitta chizish buyrug'ida. */
export function Instances({ geometry, material, matrices, renderOrder = 0, half = false, colors, castShadow = false }: Props) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    colors?.forEach((c, i) => mesh.setColorAt(i, new Color(c)))
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [matrices, colors])
  useLayoutEffect(() => {
    if (ref.current) ref.current.count = half ? Math.ceil(matrices.length / 2) : matrices.length
  }, [half, matrices])
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, matrices.length]}
      renderOrder={renderOrder}
      castShadow={castShadow}
    />
  )
}
