import {
  AmbientLight, Box3, DirectionalLight, Mesh, OrthographicCamera, Scene, Vector3, WebGLRenderTarget, type WebGLRenderer,
} from 'three'
import { vertexColorMaterial } from './geometry'
import { SPECIES_IDS, type SpeciesId } from './species'
import { speciesGeometry } from './speciesModels'

const SIZE = 144
/** Tanlash oynasidagi rasmlar: hovlida o'sadigan modelning o'zidan olinadi. */
export const thumbnails: Partial<Record<SpeciesId, string>> = {}

const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const SRGB = Uint8ClampedArray.from({ length: 256 }, (_, i) => Math.round(toSrgb(i / 255) * 255))

/** Sahna ochilganda bir marta chaqiriladi. */
export function paintThumbnails(gl: WebGLRenderer): void {
  const target = new WebGLRenderTarget(SIZE, SIZE, { samples: 4 })
  const scene = new Scene()
  const sun = new DirectionalLight('#fff3dc', 2.6)
  sun.position.set(-2, 4, 4)
  scene.add(new AmbientLight('#ffffff', 1.7), sun)
  const view = new Vector3(0.5, 0.75, 2).normalize()
  const pixels = new Uint8Array(SIZE * SIZE * 4)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  const before = gl.getRenderTarget()
  for (const id of SPECIES_IDS) {
    const mesh = new Mesh(speciesGeometry(id, 'bloom').geometry, vertexColorMaterial)
    const box = new Box3().setFromObject(mesh)
    const center = box.getCenter(new Vector3())
    const half = Math.max(...box.getSize(new Vector3()).toArray()) * 0.58
    const camera = new OrthographicCamera(-half, half, half, -half, 0.1, 10)
    camera.position.copy(center).addScaledVector(view, 4)
    camera.lookAt(center)
    scene.add(mesh)
    gl.setRenderTarget(target)
    gl.setClearColor(0x000000, 0)
    gl.clear()
    gl.render(scene, camera)
    gl.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels)
    scene.remove(mesh)
    if (!ctx) continue
    const image = ctx.createImageData(SIZE, SIZE)
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const from = ((SIZE - 1 - y) * SIZE + x) * 4
        const to = (y * SIZE + x) * 4
        const alpha = pixels[from + 3]!
        // Chetdagi yarim shaffof piksellar qoraymasin.
        for (let c = 0; c < 3; c++) image.data[to + c] = SRGB[alpha ? Math.min(255, Math.round((pixels[from + c]! * 255) / alpha)) : 0]!
        image.data[to + 3] = alpha
      }
    }
    ctx.putImageData(image, 0, 0)
    thumbnails[id] = canvas.toDataURL()
  }
  gl.setRenderTarget(before)
  target.dispose()
}
