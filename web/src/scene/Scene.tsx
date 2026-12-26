import { Suspense, useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { useScrollStore } from '../store'

/* --------------------------------------------------------------------------
   Light editorial gallery scene — Victor's sculpted 3D bust staged on warm
   off-white studio paper (#F2F1EC). Every look constant lives right here.
   -------------------------------------------------------------------------- */
const CAMERA = {
  home: new THREE.Vector3(0, 0.15, 10.8), // resting camera (hero framing)
  look: new THREE.Vector3(0, 0.15, 0),
  damping: 3.0, // how quickly the camera settles on its pose
  parallax: 0.34, // cursor parallax strength (world units)
  parallaxEase: 4.0, // cursor smoothing
  fov: 36,
  mobileBreak: 640,
}

// The cutout is a square 1024×1024 texture with the bust centred on its
// content bbox, so the plane simply sits on the figure's centre.
const AVATAR_URL = `${import.meta.env.BASE_URL}images/victor-3d-avatar.png`
const AVATAR_PLANE = 4.2 // world units — figure spans ≈ 3.6 units tall

type AvatarPose = {
  x: number
  y: number
  z: number
  s: number // scale
  ry: number // rotation facing the timeline (turns the bust right)
  rx: number
  o: number // opacity — softens the bust behind the project rail
}

// Scroll beats (see App.tsx measure()):
//   0   hero · 1 timeline start · 2 timeline end · 2.25 projects settled · 3 projects end
const POSES: { at: number; pose: AvatarPose }[] = [
  // Hero: bust centred, large, floating above the "Victor Elere" title with
  // clean breathing room under the top frame line.
  { at: 0, pose: { x: 0, y: 1.6, z: 0, s: 0.92, ry: 0, rx: 0, o: 1 } },
  // Timeline: bust glides left, angled slightly right toward the copy.
  { at: 1, pose: { x: -2.25, y: 0.36, z: 0, s: 1, ry: 0.3, rx: 0, o: 1 } },
  // Timeline end: drifts a touch further left and settles back.
  { at: 2, pose: { x: -2.45, y: 0.5, z: -0.3, s: 0.99, ry: 0.22, rx: 0, o: 1 } },
  // Projects: scaled and softened behind the left rail, cards glide on the right.
  { at: 2.25, pose: { x: -3.02, y: 0.52, z: -1.3, s: 0.86, ry: 0.16, rx: 0, o: 0.55 } },
  { at: 3, pose: { x: -3.14, y: 0.6, z: -1.55, s: 0.82, ry: 0.12, rx: 0, o: 0.42 } },
]

function samplePose(beat: number): AvatarPose {
  const b = THREE.MathUtils.clamp(beat, POSES[0].at, POSES[POSES.length - 1].at)
  let i = 0
  while (i < POSES.length - 2 && b > POSES[i + 1].at) i++
  const a = POSES[i]
  const c = POSES[i + 1]
  const raw = THREE.MathUtils.clamp((b - a.at) / (c.at - a.at), 0, 1)
  const u = raw * raw * (3 - 2 * raw) // smoothstep — gentle dwell at each beat
  const mix = (k: keyof AvatarPose) => a.pose[k] + (c.pose[k] - a.pose[k]) * u
  return { x: mix('x'), y: mix('y'), z: mix('z'), s: mix('s'), ry: mix('ry'), rx: mix('rx'), o: mix('o') }
}

// Shared cursor state (normalised −1…1, plus smoothed values).
const pointer = { x: 0, y: 0, sx: 0, sy: 0 }

/* --------------------------------------------------------------------------
   Optional personal model hook
   --------------------------------------------------------------------------
   Later, if you export your own rigged character from Blender / intro3d as
   `web/public/models/me.glb`, drop the file into public/models/, set the flag
   below to true, and the bust plane is swapped for your own model. Nothing is
   fetched while the flag is false.
   -------------------------------------------------------------------------- */
const USE_PERSONAL_MODEL = false
const PERSONAL_MODEL_URL = `${import.meta.env.BASE_URL}models/me.glb`

function PersonalModel() {
  const { scene } = useGLTF(PERSONAL_MODEL_URL)
  const model = useMemo(() => scene.clone(true), [scene])
  return (
    <group position={[0, -0.1, 0.4]} scale={1.05}>
      <primitive object={model} />
    </group>
  )
}

/* --------------------------------------------------------------------------
   Light studio backdrop: warm paper gradient sphere (#F5F4F0 → #E9E8E3)
   with a soft white gallery pool behind the bust, barely-there architectural
   wall bands, and a gentle vignette toward the studio floor tone.
   -------------------------------------------------------------------------- */
function StudioBackdrop() {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#F5F4F0') },
      uBottom: { value: new THREE.Color('#E8E7E2') },
      uGlow: { value: new THREE.Color('#FDFCF9') },
    }),
    []
  )

  return (
    <mesh scale={60}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={/* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={/* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uBottom;
          uniform vec3 uGlow;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float t = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 c = mix(uBottom, uTop, smoothstep(0.05, 0.95, t));

            // Soft studio pool of light centred behind the bust
            float spot = pow(max(dot(d, normalize(vec3(0.0, 0.02, -1.0))), 0.0), 3.2);
            c = mix(c, uGlow, spot * 0.5);

            // Faint architectural wall bands either side of the pool
            float band = smoothstep(0.055, 0.0, abs(abs(d.x) - 0.36));
            c += vec3(0.011) * band * (1.0 - spot);

            // Gentle edge vignette toward the paper floor tone
            float vig = smoothstep(0.55, 1.0, abs(d.x));
            c = mix(c, uBottom, vig * 0.3);

            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }
        `}
      />
    </mesh>
  )
}

/* --------------------------------------------------------------------------
   Soft elliptical studio shadow, drawn once into a canvas texture.
   -------------------------------------------------------------------------- */
function useShadowTexture() {
  return useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 128
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, 256, 128)
    ctx.save()
    ctx.translate(128, 64)
    ctx.scale(1, 0.5)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 128)
    g.addColorStop(0, 'rgba(17,17,16,0.30)')
    g.addColorStop(0.42, 'rgba(17,17,16,0.14)')
    g.addColorStop(0.75, 'rgba(17,17,16,0.04)')
    g.addColorStop(1, 'rgba(17,17,16,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, 128, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  }, [])
}

/* --------------------------------------------------------------------------
   One ultra-thin orbital hairline ring: a full ellipse drawn behind the bust
   (renderOrder 1) plus its front arc drawn over the bust (renderOrder 3),
   so the ring visibly weaves around him.
     kind 'xz' — ring lies flat in the horizontal plane (chest orbit)
     kind 'xy' — ring faces the camera (tilted halo around the head)
   -------------------------------------------------------------------------- */
function OrbitRing({
  kind,
  radius,
  tube,
  position,
  rotation,
  scale,
  opacity,
  frontOpacity,
  backRef,
  frontRef,
}: {
  kind: 'xz' | 'xy'
  radius: number
  tube: number
  position: [number, number, number]
  rotation: [number, number, number]
  scale?: [number, number, number]
  opacity: number
  frontOpacity: number
  backRef: RefObject<THREE.MeshBasicMaterial>
  frontRef: RefObject<THREE.MeshBasicMaterial>
}) {
  const backGeo = useMemo(() => new THREE.TorusGeometry(radius, tube, 6, 240), [radius, tube])
  const frontGeo = useMemo(
    () => new THREE.TorusGeometry(radius, tube * 1.25, 6, 140, Math.PI),
    [radius, tube]
  )
  const backRot: [number, number, number] = kind === 'xz' ? [Math.PI / 2, 0, 0] : [0, 0, 0]
  const frontRot: [number, number, number] = kind === 'xz' ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI]

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={backGeo} rotation={backRot} renderOrder={1}>
        <meshBasicMaterial
          ref={backRef}
          color="#2e2e2a"
          transparent
          opacity={opacity}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={frontGeo} rotation={frontRot} renderOrder={3}>
        <meshBasicMaterial
          ref={frontRef}
          color="#2e2e2a"
          transparent
          opacity={frontOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

/* --------------------------------------------------------------------------
   The 3D avatar bust — textured plane with genuine spatial depth:
   orbital hairline rings, sparse charcoal dust motes and a soft studio shadow.
   -------------------------------------------------------------------------- */
function AvatarStage() {
  const poseGroup = useRef<THREE.Group>(null!)
  const tiltGroup = useRef<THREE.Group>(null!)
  const dust = useRef<THREE.Points>(null!)
  const bustMat = useRef<THREE.MeshBasicMaterial>(null!)
  const ringBackA = useRef<THREE.MeshBasicMaterial>(null!)
  const ringFrontA = useRef<THREE.MeshBasicMaterial>(null!)
  const ringBackB = useRef<THREE.MeshBasicMaterial>(null!)
  const ringFrontB = useRef<THREE.MeshBasicMaterial>(null!)
  const shadowMat = useRef<THREE.MeshBasicMaterial>(null!)
  const reduced = useRef(false)
  const isMobile = useRef(false)

  const tex = useTexture(AVATAR_URL)
  useEffect(() => {
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    tex.magFilter = THREE.LinearFilter
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
  }, [tex])

  const shadowTex = useShadowTexture()

  useEffect(() => {
    reduced.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    const update = () => {
      isMobile.current = window.innerWidth <= CAMERA.mobileBreak
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  // Sparse charcoal dust behind the bust, seeded so the composition is stable.
  const dustGeo = useMemo(() => {
    const count = 140
    const positions = new Float32Array(count * 3)
    let seed = 20260526
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 12
      positions[i * 3 + 1] = (rand() - 0.5) * 7.4
      positions[i * 3 + 2] = -1.0 - rand() * 3.6
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [])

  const cur = useRef<AvatarPose>({ ...POSES[0].pose })
  const rest = { ringBackA: 0.44, ringFrontA: 0.5, ringBackB: 0.26, ringFrontB: 0.46, shadow: 1 }

  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05)
    const t = clock.elapsedTime
    const idle = reduced.current ? 0.2 : 1
    const beat = useScrollStore.getState().beat
    const target = samplePose(beat)
    const mobileK = isMobile.current ? 0.22 : 1 // phones: keep the bust centred
    target.x *= mobileK
    if (isMobile.current) {
      target.s *= 0.78
      // phones: tuck the hero bust lower, clear of the corner metadata
      target.y -= 0.5 * (1 - THREE.MathUtils.clamp(beat, 0, 1))
    }

    // Settle the stage pose smoothly toward the scroll-scrubbed target.
    const e = 1 - Math.exp(-CAMERA.damping * d)
    const c = cur.current
    c.x += (target.x - c.x) * e
    c.y += (target.y - c.y) * e
    c.z += (target.z - c.z) * e
    c.s += (target.s - c.s) * e
    c.ry += (target.ry - c.ry) * e
    c.rx += (target.rx - c.rx) * e
    c.o += (target.o - c.o) * e

    const g = poseGroup.current
    g.position.set(c.x, c.y, c.z)
    g.scale.setScalar(c.s)
    g.rotation.set(c.rx, c.ry, 0)

    // Breathing bob + 3D cursor tilt on the inner group.
    const tg = tiltGroup.current
    tg.position.y = Math.sin(t * 0.7 * idle) * 0.045
    tg.rotation.y = pointer.sx * 0.26 + Math.sin(t * 0.32 * idle) * 0.022
    tg.rotation.x = -pointer.sy * 0.1 + Math.sin(t * 0.43 * idle) * 0.012
    tg.scale.setScalar(1 + Math.sin(t * 0.95 * idle) * 0.006)

    // Opacity softening (hero/timeline stay crisp; projects fade back).
    const o = c.o
    if (bustMat.current) bustMat.current.opacity = o
    if (ringBackA.current) ringBackA.current.opacity = rest.ringBackA * o
    if (ringFrontA.current) ringFrontA.current.opacity = rest.ringFrontA * o
    if (ringBackB.current) ringBackB.current.opacity = rest.ringBackB * o
    if (ringFrontB.current) ringFrontB.current.opacity = rest.ringFrontB * o
    if (shadowMat.current) shadowMat.current.opacity = rest.shadow * o

    // Slow orbital drift on the dust.
    if (dust.current) {
      dust.current.rotation.y = t * 0.014 * idle
      dust.current.rotation.x = Math.sin(t * 0.08 * idle) * 0.04
    }
  })

  return (
    <>
      {/* Sparse floating charcoal dust (always behind the bust) */}
      <points ref={dust} geometry={dustGeo} renderOrder={1}>
        <pointsMaterial
          color="#3d3d39"
          size={0.022}
          sizeAttenuation
          transparent
          opacity={0.45}
          depthWrite={false}
          toneMapped={false}
        />
      </points>

      <group ref={poseGroup} position={[POSES[0].pose.x, POSES[0].pose.y, POSES[0].pose.z]} scale={POSES[0].pose.s}>
        <group ref={tiltGroup}>
          {/* Soft elliptical studio shadow disc beneath the bust */}
          <mesh position={[0, -1.9, -0.04]} renderOrder={0}>
            <planeGeometry args={[3.9, 0.72]} />
            <meshBasicMaterial
              ref={shadowMat}
              map={shadowTex}
              transparent
              opacity={1}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>

          {/* Orbit 1 — wide hairline ring around the shoulders (horizontal plane) */}
          <OrbitRing
            kind="xz"
            radius={2.35}
            tube={0.0075}
            position={[0, -1.25, 0]}
            rotation={[0.22, 0, -0.05]}
            scale={[1, 1, 0.95]}
            opacity={0.44}
            frontOpacity={0.5}
            backRef={ringBackA}
            frontRef={ringFrontA}
          />

          {USE_PERSONAL_MODEL ? (
            <Suspense fallback={null}>
              <PersonalModel />
            </Suspense>
          ) : (
            /* The sculpted bust — textured plane, depth-transparent so the rings weave */
            <mesh position={[0, 0, 0]} renderOrder={2}>
              <planeGeometry args={[AVATAR_PLANE, AVATAR_PLANE]} />
              <meshBasicMaterial
                ref={bustMat}
                map={tex}
                transparent
                opacity={1}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          )}

          {/* Orbit 2 — tilted halo hugging the head, its front arc weaving over the face */}
          <OrbitRing
            kind="xy"
            radius={1.42}
            tube={0.0065}
            position={[0, 0.12, 0]}
            rotation={[-0.16, 0, -0.22]}
            scale={[1.03, 0.97, 1]}
            opacity={0.26}
            frontOpacity={0.46}
            backRef={ringBackB}
            frontRef={ringFrontB}
          />
        </group>
      </group>
    </>
  )
}

/* --------------------------------------------------------------------------
   Cursor parallax camera: a gentle lateral sway around the resting framing.
   Reads cursor state smoothed in CameraRig; never triggers a React render.
   -------------------------------------------------------------------------- */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const pe = 1 - Math.exp(-CAMERA.parallaxEase * d)
    pointer.sx += (pointer.x - pointer.sx) * pe
    pointer.sy += (pointer.y - pointer.sy) * pe

    const a = 1 - Math.exp(-CAMERA.damping * d)
    const px = CAMERA.home.x + pointer.sx * CAMERA.parallax
    const py = CAMERA.home.y + pointer.sy * CAMERA.parallax * 0.55
    camera.position.x += (px - camera.position.x) * a
    camera.position.y += (py - camera.position.y) * a
    camera.position.z += (CAMERA.home.z - camera.position.z) * a
    camera.lookAt(CAMERA.look)
  })

  return null
}

export default function Scene() {
  return (
    <>
      <StudioBackdrop />
      <AvatarStage />
      <CameraRig />
    </>
  )
}

export { AVATAR_URL, AVATAR_PLANE }
