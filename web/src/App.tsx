import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import * as THREE from 'three'
import Scene, { AVATAR_URL } from './scene/Scene'
import NoiseOverlay from './ui/NoiseOverlay'
import Resume from './ui/Resume'
import Works from './ui/Works'
import LoadingScreen from './ui/LoadingScreen'
import LanguageToggle from './ui/LanguageToggle'
import { useLang, type Lang } from './i18n'
import { useScrollStore } from './store'

const COPY: Record<
  Lang,
  {
    kicker: string
    title: string
    brand: string
    paragraphs: string[]
    scroll: string
    chrome: { name: string; byline: string; portfolio: string; location: string; motto: string }
  }
> = {
  en: {
    kicker: 'Cybersecurity · Linux · Agentic AI',
    title: 'Victor Elere',
    brand: 'Codethug × Ọlọ́runlékè',
    paragraphs: [
      'I study Systems Engineering at UNEFA in Caracas. I work in cybersecurity and on Linux, and I build software: BioAsistencia, a facial-recognition attendance system for my university, and VentaFácil, a point-of-sale platform for Venezuelan businesses — shipping with agentic AI workflows.',
    ],
    scroll: 'Scroll',
    chrome: {
      name: 'Elere Olorunleke Victor',
      byline: 'Victor Elere — Codethug',
      portfolio: 'Portfolio — 2026',
      location: 'Caracas, Venezuela · ccs · ng / ve',
      motto: 'god first — ọlọ́runlékè',
    },
  },
  es: {
    kicker: 'Ciberseguridad · Linux · IA Agéntica',
    title: 'Victor Elere',
    brand: 'Codethug × Ọlọ́runlékè',
    paragraphs: [
      'Estudio Ingeniería de Sistemas en la UNEFA, en Caracas. Trabajo en ciberseguridad y Linux, y desarrollo software: BioAsistencia, un sistema de asistencia con reconocimiento facial para mi universidad, y VentaFácil, una plataforma de punto de venta para negocios venezolanos — construyendo con flujos de trabajo de IA agéntica.',
    ],
    scroll: 'Deslizar',
    chrome: {
      name: 'Elere Olorunleke Victor',
      byline: 'Victor Elere — Codethug',
      portfolio: 'Portafolio — 2026',
      location: 'Caracas, Venezuela · ccs · ng / ve',
      motto: 'dios primero — ọlọ́runlékè',
    },
  },
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

// Quick WebGL capability probe so browsers without a GPU fall back to a
// CSS-only monochrome silhouette instead of crashing the canvas.
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    )
  } catch {
    return false
  }
}

function SceneFallback() {
  return (
    <div className="scene-fallback" aria-hidden="true">
      <div className="sf-halo" />
      <div className="sf-ring sf-ring-b" />
      <div className="sf-ring sf-ring-a" />
      <img className="sf-bust" src={AVATAR_URL} alt="" draggable={false} />
      <div className="sf-shadow" />
    </div>
  )
}

// Catches any WebGL / renderer error thrown inside <Canvas> and swaps in the
// static fallback so the rest of the page keeps working.
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <SceneFallback /> : this.props.children
  }
}

function Hero({ cueOpacity }: { cueOpacity: MotionValue<number> }) {
  const { lang } = useLang()
  const copy = COPY[lang]
  // Window-scroll driven so the copy is always crisp at rest (scrollY = 0)
  // and lifts, widens and blurs away over the first screen of scrolling.
  const { scrollY } = useScroll()
  const blur = useTransform(scrollY, [0, 420], ['blur(0px)', 'blur(14px)'])
  const opacity = useTransform(scrollY, [0, 360], [1, 0])
  const titleY = useTransform(scrollY, [0, 560], [0, -96])
  const bodyY = useTransform(scrollY, [0, 560], [0, -50])
  const titleSpacing = useTransform(scrollY, [0, 560], ['0.005em', '0.22em'])

  return (
    <section className="hero" aria-label="Introduction">
      <motion.div className="about" style={{ filter: blur, opacity }}>
        <div className="about-intro">
          <motion.p className="hero-kicker" style={{ y: bodyY }}>
            {copy.kicker}
          </motion.p>
          <motion.h1 className="about-title" style={{ y: titleY, letterSpacing: titleSpacing }}>
            {copy.title}
          </motion.h1>
          <motion.p className="hero-brand" style={{ y: bodyY }}>
            {copy.brand}
          </motion.p>
          {copy.paragraphs.map((p, i) => (
            <motion.p key={i} className="about-body" style={{ y: bodyY }}>
              {p}
            </motion.p>
          ))}
        </div>
      </motion.div>
      <motion.div className="scroll-cue" style={{ opacity: cueOpacity }} aria-hidden="true">
        <span className="scroll-cue-label">{copy.scroll}</span>
        <span className="scroll-cue-track">
          <span className="scroll-cue-dot" />
        </span>
      </motion.div>
    </section>
  )
}

export default function App() {
  const { lang } = useLang()
  const copy = COPY[lang]
  const [hasWebGL] = useState<boolean>(() => detectWebGL())
  const worksRef = useRef<HTMLElement>(null)
  const { scrollY } = useScroll()

  // Works fog: dims the 3D stage as the projects gallery arrives.
  const { scrollYProgress: worksProgress } = useScroll({
    target: worksRef,
    offset: ['start end', 'start center'],
  })
  const fogBg = useTransform(worksProgress, [0, 1], ['rgba(242, 241, 236, 0)', 'rgba(242, 241, 236, 0.55)'])
  // Reading scrim (right column only) fades in once the hero leaves.
  const scrimOpacity = useTransform(scrollY, [0, 520], [0, 1])
  const cueOpacity = useTransform(scrollY, [0, 160], [1, 0])
  const heroShadeOpacity = useTransform(scrollY, [0, 240], [1, 0])
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const railOpacity = useTransform(scrollY, [vh * 0.5, vh * 1.1], [0, 1])
  const heroChromeOpacity = useTransform(scrollY, [0, 280], [1, 0])

  // Measure the scroll beats and hand them to the 3D scene. Runs once per
  // animation frame at most, and the scene reads it inside useFrame without
  // re-rendering React.
  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const y = window.scrollY
      const viewport = window.innerHeight
      const resume = document.querySelector<HTMLElement>('.resume')
      const works = document.querySelector<HTMLElement>('.works')
      const gallery = document.querySelector<HTMLElement>('.wk-gallery')
      const resumeTop = resume ? resume.getBoundingClientRect().top + y : viewport
      const worksTop = works ? works.getBoundingClientRect().top + y : resumeTop + viewport * 3
      const galleryH = gallery ? gallery.offsetHeight : viewport

      let beat: number
      const rampStart = Math.max(0, resumeTop - viewport * 0.6)
      const worksT = clamp01((y - worksTop) / Math.max(1, galleryH - viewport))
      if (y < resumeTop) {
        beat = clamp01((y - rampStart) / Math.max(1, resumeTop - rampStart))
      } else if (y < worksTop) {
        beat = 1 + clamp01((y - resumeTop) / Math.max(1, worksTop - resumeTop))
      } else {
        beat = 2 + worksT
      }
      useScrollStore.getState().setScroll({ beat: Math.min(3, beat), worksT, scrollY: y })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    // Re-measure once fonts settle and after the gallery has measured its
    // horizontal travel (both change section heights).
    const settle = setTimeout(measure, 1200)
    document.fonts?.ready.then(() => measure()).catch(() => undefined)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      clearTimeout(settle)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <>
      <LoadingScreen />

      {/* Fixed 3D stage */}
      <div className="scene-bg">
        {hasWebGL ? (
          <SceneBoundary>
            <Canvas
              dpr={[1, 1.75]}
              camera={{ position: [0, 0.15, 10.8], fov: 36, near: 0.1, far: 200 }}
              gl={{
                antialias: true,
                alpha: false,
                stencil: false,
                powerPreference: 'high-performance',
                failIfMajorPerformanceCaveat: false,
                toneMapping: THREE.NoToneMapping,
              }}
              fallback={<SceneFallback />}
            >
              <color attach="background" args={['#f2f1ec']} />
              <Suspense fallback={null}>
                <Scene />
              </Suspense>
            </Canvas>
          </SceneBoundary>
        ) : (
          <SceneFallback />
        )}
      </div>

      {/* Reading scrim (right column) */}
      <motion.div className="scrim" style={{ opacity: scrimOpacity }} aria-hidden="true" />

      {/* Soft dark foot under the hero copy */}
      <motion.div className="hero-shade" style={{ opacity: heroShadeOpacity }} aria-hidden="true" />

      {/* Stage fog while the pinned projects gallery crosses the screen */}
      <motion.div className="stage-fog" style={{ background: fogBg }} aria-hidden="true" />

      {/* Frosted right rail behind the timeline copy */}
      <motion.div className="glass-rail" style={{ opacity: railOpacity }} aria-hidden="true" />

      {/* Editorial frame + corner metadata (fades out on scroll) */}
      <motion.div className="hero-chrome" style={{ opacity: heroChromeOpacity }} aria-hidden="true">
        <div className="hero-frame" />
        <span className="hero-mark tl">+</span>
        <span className="hero-mark tr">+</span>
        <span className="hero-mark bl">+</span>
        <span className="hero-mark br">+</span>
        <div className="hero-meta hm-tl">
          <span className="hm-name">{copy.chrome.name}</span>
          <span>{copy.chrome.byline}</span>
        </div>
        <div className="hero-meta hm-bl">{copy.chrome.location}</div>
        <div className="hero-meta hm-right">{copy.chrome.motto}</div>
      </motion.div>

      {/* Top-right corner meta + the language switch (the switch stays put on scroll) */}
      <div className="top-right">
        <motion.span className="top-right-meta" style={{ opacity: heroChromeOpacity }}>
          {copy.chrome.portfolio}
        </motion.span>
        <LanguageToggle />
      </div>

      {/* Subtle monochrome film grain */}
      <NoiseOverlay />

      {/* Scrollable editorial content */}
      <main className="content">
        <Hero cueOpacity={cueOpacity} />
        <Resume />
        <Works innerRef={worksRef} />
      </main>
    </>
  )
}
