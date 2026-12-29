import {
  DoubleSide, HalfFloatType, LinearFilter, Mesh, MeshBasicMaterial, MeshLambertMaterial, InstancedMesh, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, type Material, type Texture, type WebGLRenderer,
} from 'three'
import { YARD } from './layout'
import { bloomTexture, foliageTexture, grassTexture, leafTexture, shingleTexture, soilTexture, stoneTexture, woodTexture } from './textures'
import { SUN } from './sun'

const SHADE_SIZE = 1024
const SHADE_CENTER = new Vector2(0, (YARD.minZ + YARD.maxZ) / 2)
const SHADE_HALF = 21

const target = (size: number) =>
  new WebGLRenderTarget(size, size, { depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter, type: HalfFloatType })
const sharp = target(SHADE_SIZE)
const soft = target(SHADE_SIZE)
const shadeUniforms = { uShade: { value: soft.texture }, uCenter: { value: SHADE_CENTER }, uHalf: { value: SHADE_HALF } }

/**
 * Yer materiali: soya xaritasi bir marta chizilib, shu yerda rangga ko'paytiriladi.
 * `macro` — takrorlanish sezilmasligi uchun tekstura katta o'lchamda ham qo'shiladi.
 */
function onGround(material: MeshLambertMaterial, macro = false): MeshLambertMaterial {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shadeUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 groundAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          groundAt = instanceMatrix * groundAt;
        #endif
        vGround = (modelMatrix * groundAt).xz;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nuniform sampler2D uShade;\nuniform vec2 uCenter;\nuniform float uHalf;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${macro ? 'diffuseColor.rgb *= 0.72 + 1.9 * texture2D(map, vGround * 0.023).g;' : ''}
        float shade = texture2D(uShade, (vGround - uCenter) / uHalf * 0.5 + 0.5).r;
        vec2 rim = abs(vGround - uCenter) / uHalf;
        shade *= 1.0 - smoothstep(0.9, 0.99, max(rim.x, rim.y));
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.34, 0.43, 0.5), shade);`)
  }
  material.customProgramCacheKey = () => `ground-${macro}`
  return material
}

/** Shaffof piksellar qora: mip'larda chet qoraymasligi uchun rang alfa bo'yicha tiklanadi. */
const UNFRINGE = '#include <map_fragment>\ndiffuseColor.rgb /= max(diffuseColor.a, 0.15);'

function cutout<T extends Material & { map: Texture | null }>(material: T, billboard = false): T {
  material.alphaTest = 0.4
  material.alphaToCoverage = true
  material.side = DoubleSide
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', UNFRINGE)
    // Barg kartasining orqa yuzi ham old yuzidek yoritiladi.
    shader.fragmentShader = shader.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;')
    if (billboard) {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        mvPosition.xy += position.xy * length(instanceMatrix[0].xyz);
        gl_Position = projectionMatrix * mvPosition;`)
    }
  }
  material.customProgramCacheKey = () => `cutout-${billboard}`
  return material
}

export const lawnMaterial = onGround(new MeshLambertMaterial({ map: grassTexture, vertexColors: true }), true)
export const stoneMaterial = onGround(new MeshLambertMaterial({ map: stoneTexture }))
export const soilMaterial = onGround(new MeshLambertMaterial({ map: soilTexture }))
export const bladeMaterial = onGround(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }))
export const deckMaterial = onGround(new MeshLambertMaterial({ map: woodTexture, vertexColors: true }))

export const woodMaterial = new MeshLambertMaterial({ map: woodTexture, vertexColors: true })
/** Uy ichidagi yog'och: yorug'ligi `indoorShade` bilan singdirilgan. */
export const indoorWoodMaterial = new MeshBasicMaterial({ map: woodTexture, vertexColors: true })
export const shingleMaterial = new MeshLambertMaterial({ map: shingleTexture, vertexColors: true })
export const foliageMaterial = new MeshLambertMaterial({ map: foliageTexture })
export const leafMaterial = cutout(new MeshLambertMaterial({ map: leafTexture, vertexColors: true }))
export const bloomMaterial = cutout(new MeshBasicMaterial({ map: bloomTexture }), true)
export const lavenderMaterial = cutout(new MeshBasicMaterial({ map: bloomTexture }))

const casterShader = (map: Texture | null) => new ShaderMaterial({
  side: DoubleSide,
  depthTest: false,
  depthWrite: false,
  uniforms: { uSun: { value: new Vector2(SUN.x / SUN.y, SUN.z / SUN.y) }, uCenter: { value: SHADE_CENTER }, uHalf: { value: SHADE_HALF }, uMap: { value: map } },
  vertexShader: `
    uniform vec2 uSun; uniform vec2 uCenter; uniform float uHalf; varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 at = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      at = modelMatrix * at;
      at.xz -= uSun * max(at.y, 0.0);
      gl_Position = vec4((at.xz - uCenter) / uHalf, 0.0, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D uMap; varying vec2 vUv;
    void main() {
      ${map ? 'if (texture2D(uMap, vUv).a < 0.4) discard;' : ''}
      gl_FragColor = vec4(1.0);
    }`,
})

const blurShader = () => new ShaderMaterial({
  depthTest: false,
  uniforms: { uMap: { value: sharp.texture } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D uMap; varying vec2 vUv;
    void main() {
      float sum = 0.0;
      for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++)
        sum += texture2D(uMap, vUv + vec2(x, y) * ${(1.3 / SHADE_SIZE).toFixed(6)}).r;
      gl_FragColor = vec4(sum / 25.0);
    }`,
})

/** `castShadow` belgili narsalarning yerdagi soyasini bir marta chizadi. Kadrda hech qanday ortiqcha ish qolmaydi. */
export function bakeGroundShade(gl: WebGLRenderer, scene: Scene): void {
  const solid = casterShader(null)
  const leafy = casterShader(leafTexture)
  const stage = new Scene()
  scene.updateMatrixWorld()
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || !object.castShadow) return
    const material = object.material === leafMaterial ? leafy : solid
    let copy: Mesh
    if (object instanceof InstancedMesh) {
      const many = new InstancedMesh(object.geometry, material, object.count)
      many.instanceMatrix = object.instanceMatrix
      copy = many
    } else copy = new Mesh(object.geometry, material)
    copy.matrixAutoUpdate = false
    copy.matrix.copy(object.matrixWorld)
    copy.frustumCulled = false
    stage.add(copy)
  })
  const camera = new OrthographicCamera()
  const before = gl.getRenderTarget()
  gl.setRenderTarget(sharp)
  gl.setClearColor(0x000000, 0)
  gl.clear()
  gl.render(stage, camera)
  const blur = blurShader()
  const quad = new Mesh(new PlaneGeometry(2, 2), blur)
  quad.frustumCulled = false
  gl.setRenderTarget(soft)
  gl.render(new Scene().add(quad), camera)
  gl.setRenderTarget(before)
  quad.geometry.dispose()
  for (const m of [solid, leafy, blur]) m.dispose()
  sharp.dispose()
}
