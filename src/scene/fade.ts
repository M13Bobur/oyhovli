import { Mesh, MeshBasicMaterial, type Material, type Object3D } from 'three'

const copies = new WeakMap<Material, Material>()
const owned = new WeakSet<Material>()
const depthTwins = new WeakMap<Mesh, Mesh>()

/** Faqat chuqurlikni yozadi. `transparent` — dunyo chizilgandan keyin navbat kelishi uchun. */
const depthOnly = new MeshBasicMaterial({ colorWrite: false, transparent: true })

/** Umumiy materialga tegmaslik uchun nusxa oladi: sherikning personaji xiralashmaydi. */
function ownMaterial(source: Material): Material {
  if (owned.has(source)) return source
  let copy = copies.get(source)
  if (!copy) {
    copy = source.clone()
    copies.set(source, copy)
    owned.add(copy)
  }
  return copy
}

function depthTwin(mesh: Mesh): Mesh {
  let twin = depthTwins.get(mesh)
  if (!twin) {
    twin = new Mesh(mesh.geometry, depthOnly)
    twin.renderOrder = 4
    depthTwins.set(mesh, twin)
    mesh.add(twin)
  }
  return twin
}

/** Avval chuqurlik, keyin rang chiziladi: xiralashganda faqat tashqi yuza ko'rinadi, ichi emas. */
export function applyFade(root: Object3D, opacity: number): void {
  root.visible = opacity > 0.03
  if (!root.visible) return
  const meshes: Mesh[] = []
  root.traverse((node) => {
    if (node instanceof Mesh && node.visible && node.material !== depthOnly) meshes.push(node)
  })
  const faded = opacity < 1
  for (const mesh of meshes) {
    if (Array.isArray(mesh.material)) continue
    const material = ownMaterial(mesh.material)
    mesh.material = material
    mesh.renderOrder = faded ? 5 : 0
    if (material.transparent !== faded) {
      material.transparent = faded
      material.needsUpdate = true
    }
    material.opacity = opacity
    depthTwin(mesh).visible = faded
  }
}
