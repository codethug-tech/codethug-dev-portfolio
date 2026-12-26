import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, RoundedBox, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { useScrollStore } from '../store'

/* --------------------------------------------------------------------------
   Scene tuning — every look constant lives right here.
   -------------------------------------------------------------------------- */
const CAMERA = {
  damping: 3.2, // how quickly the camera settles on its scroll pose
  parallax: 0.6, // cursor parallax strength (world units)
  parallaxEase: 4.0, // cursor smoothing
  mobilePullback: 1.3, // phones: pull the camera back so the piece stays small
  mobileLookScale: 0.55, // phones: soften the horizontal offset
  fov: 36,
}

// Scroll beats: 0 = hero · 1 = timeline start · 2 = timeline end · 3 = projects end.
// Positions orbit the centrepiece; the look target shifts +X to push the
// monolith into the left column while the timeline copy sits on the right.
const CAMERA_KEYS: { pos: [number, number, number]; look: [number, number, number] }[] = [
  // Hero: camera tilted slightly down so the centrepiece floats in the upper
  // half, clear of the name and about copy sitting along the bottom.
  { pos: [0, 1.3, 10.6], look: [0, -0.55, 0] },
  { pos: [4.3, 0.75, 8.5], look: [1.65, 0.1, 0] },
  { pos: [5.0, 2.05, 7.6], look: [1.75, -0.15, 0] },
  { pos: [6.0, 0.5, 6.7], look: [2.35, 0.25, 0] },
]

// Shared cursor state (normalised −1…1, plus smoothed values).
const pointer = { x: 0, y: 0, sx: 0, sy: 0 }

/* --------------------------------------------------------------------------
   Optional personal model hook
   --------------------------------------------------------------------------
   Later, if you export your own character or set piece from Blender / intro3d
   as `web/public/models/me.glb`, drop the file into public/models/, set the
   flag below to true, and the procedural centrepiece is swapped for your own
   model. Nothing is fetched while the flag is false.
   -------------------------------------------------------------------------- */
const USE_PERSONAL_MODEL = false
const PERSONAL_MODEL_URL = `${import.meta.env.BASE_URL}models/me.glb`

function PersonalModel() {
  const { scene } = useGLTF(PERSONAL_MODEL_URL)
  const model = useMemo(() => scene.clone(true), [scene])
  return (
    <group position={[0.35, 0.1, 0.9]} scale={1.3}>
      <primitive object={model} />
    </group>
  )
}

/* --------------------------------------------------------------------------
   Studio backdrop: matte #0A0A0A → #141414 gradient sphere with a soft
   vertical glow, so there is never a flat black void behind the piece.
   -------------------------------------------------------------------------- */
function StudioBackdrop() {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color('#161616') },
      uBottom: { value: new THREE.Color('#080808') },
      uGlow: { value: new THREE.Color('#1c1c1c') },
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
            vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, t));
            float spot = pow(max(dot(d, normalize(vec3(-0.08, 0.16, -1.0))), 0.0), 2.4);
            c += uGlow * spot;
            gl_FragColor = vec4(c, 1.0);
          }
        `}
      />
    </mesh>
  )
}

/* --------------------------------------------------------------------------
   Monochrome studio lighting: neutral white key + stone fill + a procedural
   light-former environment (no external HDR file needed).
   -------------------------------------------------------------------------- */
function Lights() {
  return (
    <>
      <hemisphereLight args={['#f4f4f1', '#0a0a0a', 0.45]} />
      <directionalLight position={[6, 9, 7]} intensity={2.15} color="#ffffff" />
      <directionalLight position={[-7, 4, -5]} intensity={1.15} color="#d5d5d0" />
      <directionalLight position={[0, -6, 3]} intensity={0.35} color="#b5b5b0" />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#f4f4f1"
          position={[0, 6, 3]}
          scale={[12, 5, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#b5b5b0"
          position={[-7, 1, 1]}
          scale={[4, 9, 1]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#ffffff"
          position={[7, 0, -2]}
          scale={[4, 10, 1]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer form="ring" intensity={0.6} color="#f4f4f1" position={[0, 0.5, -8]} scale={[8, 8, 1]} />
      </Environment>
    </>
  )
}

/* --------------------------------------------------------------------------
   Hero centrepiece: a dark matte monolith slab, a layered faceted
   icosahedron core in front of it, a hairline wireframe shell, two orbital
   rings and sparse floating monochrome dust.
   -------------------------------------------------------------------------- */
function Centerpiece() {
  const group = useRef<THREE.Group>(null!)
  const core = useRef<THREE.Mesh>(null!)
  const shell = useRef<THREE.LineSegments>(null!)
  const ringA = useRef<THREE.Mesh>(null!)
  const ringB = useRef<THREE.Mesh>(null!)
  const dust = useRef<THREE.Points>(null!)
  const reduced = useRef(false)

  useEffect(() => {
    reduced.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  }, [])

  // Sparse monochrome dust, seeded so the composition is stable between visits.
  const dustGeo = useMemo(() => {
    const count = 150
    const positions = new Float32Array(count * 3)
    let seed = 20260526
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 11
      positions[i * 3 + 1] = (rand() - 0.5) * 7.6
      positions[i * 3 + 2] = (rand() - 0.5) * 6 - 0.5
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return geo
  }, [])

  // Hairline wireframe shell: edges of a slightly larger icosahedron.
  const shellGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.72, 1)), [])
  // Hairline outline around the monolith's front face.
  const slabEdgeGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.94, 4.94)), [])

  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05)
    const t = clock.elapsedTime
    const idle = reduced.current ? 0.25 : 1

    core.current.rotation.y += d * 0.14 * idle
    core.current.rotation.x += d * 0.045 * idle
    core.current.position.y = Math.sin(t * 0.55 * idle) * 0.07

    shell.current.rotation.y -= d * 0.055 * idle
    shell.current.rotation.x += d * 0.03 * idle
    shell.current.position.y = Math.sin(t * 0.55 * idle + 0.4) * 0.07

    ringA.current.rotation.z += d * 0.04 * idle
    ringB.current.rotation.y += d * 0.045 * idle
    dust.current.rotation.y = t * 0.012 * idle

    // Gentle cursor tilt (smoothed pointer values written by CameraRig)
    const tilt = 1 - Math.exp(-3 * d)
    group.current.rotation.y += (pointer.sx * 0.16 - group.current.rotation.y) * tilt
    group.current.rotation.x += (-pointer.sy * 0.07 - group.current.rotation.x) * tilt
  })

  return (
    <group ref={group}>
      {/* Monolith slab + plinth + hairline light slit */}
      <group position={[-0.35, 0.15, -0.6]}>
        <RoundedBox args={[2.0, 5.0, 0.6]} radius={0.055} smoothness={4}>
          <meshStandardMaterial color="#191919" roughness={0.48} metalness={0.4} />
        </RoundedBox>
        {/* Hairline edge so the slab silhouette reads against the dark backdrop */}
        <lineSegments position={[0, 0, 0.302]} geometry={slabEdgeGeo}>
          <lineBasicMaterial color="#f4f4f1" transparent opacity={0.16} depthWrite={false} />
        </lineSegments>
        {/* Recessed obsidian face panel catches a soft sheen */}
        <mesh position={[0, 0, 0.315]}>
          <planeGeometry args={[1.62, 4.6]} />
          <meshStandardMaterial color="#0d0d0d" roughness={0.36} metalness={0.6} />
        </mesh>
        {/* Vertical hairline light slit */}
        <mesh position={[-0.84, 0.1, 0.34]}>
          <boxGeometry args={[0.012, 4.0, 0.012]} />
          <meshBasicMaterial color="#f4f4f1" transparent opacity={0.55} />
        </mesh>
        {/* Thin plinth */}
        <mesh position={[0, -2.62, 0.08]}>
          <boxGeometry args={[2.6, 0.07, 1.04]} />
          <meshStandardMaterial color="#0b0b0b" roughness={0.6} metalness={0.3} />
        </mesh>
      </group>

      {/* Layered faceted icosahedron core + hairline wireframe shell */}
      <group position={[0.55, 0.5, 1.15]}>
        <mesh ref={core}>
          <icosahedronGeometry args={[1.1, 1]} />
          <meshStandardMaterial color="#deded9" roughness={0.3} metalness={0.52} flatShading />
        </mesh>
        <lineSegments ref={shell} geometry={shellGeo}>
          <lineBasicMaterial color="#f4f4f1" transparent opacity={0.22} depthWrite={false} />
        </lineSegments>
      </group>

      {/* Two hairline orbital rings */}
      <mesh ref={ringA} rotation={[Math.PI * 0.46, 0.18, 0.35]} position={[0.35, 0.25, 0.55]}>
        <torusGeometry args={[2.35, 0.0075, 8, 220]} />
        <meshBasicMaterial color="#f4f4f1" transparent opacity={0.42} />
      </mesh>
      <mesh ref={ringB} rotation={[Math.PI * 0.18, 0.9, -0.28]} position={[0.35, 0.25, 0.55]}>
        <torusGeometry args={[2.85, 0.006, 8, 240]} />
        <meshBasicMaterial color="#f4f4f1" transparent opacity={0.22} />
      </mesh>

      {/* Sparse floating dust */}
      <points ref={dust} geometry={dustGeo}>
        <pointsMaterial
          color="#d8d8d3"
          size={0.024}
          sizeAttenuation
          transparent
          opacity={0.5}
          depthWrite={false}
        />
      </points>
    </group>
  )
}

/* --------------------------------------------------------------------------
   Scroll-driven camera orbit + cursor parallax.
   Reads the shared `beat` written by App — never triggers a React render.
   -------------------------------------------------------------------------- */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const isMobile = useRef(false)

  useEffect(() => {
    const update = () => {
      isMobile.current =
        window.innerWidth <= 640 || window.matchMedia?.('(pointer: coarse)').matches === true
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  const keyPos = useMemo(() => CAMERA_KEYS.map((k) => new THREE.Vector3(...k.pos)), [])
  const keyLook = useMemo(() => CAMERA_KEYS.map((k) => new THREE.Vector3(...k.look)), [])
  const posTarget = useRef(new THREE.Vector3(...CAMERA_KEYS[0].pos))
  const lookTarget = useRef(new THREE.Vector3(...CAMERA_KEYS[0].look))
  const lookCur = useRef(new THREE.Vector3(...CAMERA_KEYS[0].look))

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const beat = THREE.MathUtils.clamp(useScrollStore.getState().beat, 0, keyPos.length - 1)
    const i = Math.min(Math.floor(beat), keyPos.length - 2)
    const raw = beat - i
    const u = raw * raw * (3 - 2 * raw) // smoothstep: gentle dwell at each beat

    posTarget.current.lerpVectors(keyPos[i], keyPos[i + 1], u)
    lookTarget.current.lerpVectors(keyLook[i], keyLook[i + 1], u)
    if (isMobile.current) {
      posTarget.current.multiplyScalar(CAMERA.mobilePullback)
      lookTarget.current.multiplyScalar(CAMERA.mobileLookScale)
    }

    // Smooth the cursor, then add a subtle camera parallax
    const pe = 1 - Math.exp(-CAMERA.parallaxEase * d)
    pointer.sx += (pointer.x - pointer.sx) * pe
    pointer.sy += (pointer.y - pointer.sy) * pe

    const a = 1 - Math.exp(-CAMERA.damping * d)
    const px = posTarget.current.x + pointer.sx * CAMERA.parallax
    const py = posTarget.current.y + pointer.sy * CAMERA.parallax * 0.55
    camera.position.x += (px - camera.position.x) * a
    camera.position.y += (py - camera.position.y) * a
    camera.position.z += (posTarget.current.z - camera.position.z) * a
    lookCur.current.lerp(lookTarget.current, a)
    camera.lookAt(lookCur.current)
  })

  return null
}

export default function Scene() {
  return (
    <>
      <StudioBackdrop />
      <Lights />
      {USE_PERSONAL_MODEL ? (
        <Suspense fallback={null}>
          <PersonalModel />
        </Suspense>
      ) : (
        <Centerpiece />
      )}
      <CameraRig />
    </>
  )
}
