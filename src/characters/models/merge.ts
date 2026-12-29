import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshLambertMaterial, type Object3D } from 'three'

const material = new MeshLambertMaterial({ vertexColors: true })

/**
 * Har bir harakatlanuvchi qismning mayda bo'laklarini bitta shaklga yig'adi: personaj ~35 emas, 10 ta buyruqda chiziladi.
 * Qismlar orasidagi harakatga tegmaydi. Qaytgan funksiya hammasini asl holiga keltiradi.
 */
export function mergePieces(moving: readonly Object3D[]): () => void {
  const stops = new Set(moving)
  const undo: (() => void)[] = []
  for (const part of moving) {
    const pieces: { mesh: Mesh; at: Matrix4 }[] = []
    const collect = (node: Object3D, at: Matrix4) => {
      for (const child of node.children) {
        if (stops.has(child)) continue
        child.updateMatrix()
        const here = at.clone().multiply(child.matrix)
        if (child instanceof Mesh && child.material instanceof MeshLambertMaterial) pieces.push({ mesh: child, at: here })
        collect(child, here)
      }
    }
    collect(part, new Matrix4())
    if (pieces.length === 0) continue

    const shapes = pieces.map(({ mesh, at }) => {
      const source = mesh.geometry as BufferGeometry
      return (source.index ? source.toNonIndexed() : source.clone()).applyMatrix4(at)
    })
    const count = shapes.reduce((n, s) => n + s.getAttribute('position').count, 0)
    const merged = new BufferGeometry()
    const position = new Float32Array(count * 3)
    const normal = new Float32Array(count * 3)
    const color = new Float32Array(count * 3)
    let from = 0
    shapes.forEach((shape, i) => {
      const own = (pieces[i]!.mesh.material as MeshLambertMaterial).color
      const points = shape.getAttribute('position')
      position.set(points.array, from * 3)
      normal.set(shape.getAttribute('normal').array, from * 3)
      for (let v = 0; v < points.count; v++) own.toArray(color, (from + v) * 3)
      from += points.count
      shape.dispose()
    })
    merged.setAttribute('position', new BufferAttribute(position, 3))
    merged.setAttribute('normal', new BufferAttribute(normal, 3))
    merged.setAttribute('color', new BufferAttribute(color, 3))

    const whole = new Mesh(merged, material)
    part.add(whole)
    for (const { mesh } of pieces) mesh.visible = false
    undo.push(() => {
      part.remove(whole)
      merged.dispose()
      for (const { mesh } of pieces) mesh.visible = true
    })
  }
  return () => undo.forEach((step) => step())
}
