import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import { WORKS, type WorkListItem, type WorkSection, type WorksData } from '../data/works'
import { getWorkDoc } from '../data/workDocs'
import { useLang } from '../i18n'

const EASE = [0.22, 1, 0.36, 1]

// ── Generated monochrome cover art (inline SVG — no image files to go missing) ──
const COVER_MOTIFS: Record<string, ReactNode> = {
  bioasistencia: (
    <>
      <g fill="none" stroke="rgba(17,17,16,0.68)" strokeWidth="1.2">
        <circle cx="200" cy="150" r="88" stroke="rgba(17,17,16,0.3)" />
        <circle cx="200" cy="150" r="62" stroke="rgba(17,17,16,0.2)" strokeDasharray="2 6" />
        <ellipse cx="200" cy="140" rx="25" ry="31" />
        <path d="M166 212c7-24 20-36 34-36s27 12 34 36" />
        <path d="M101 90h30M101 90v30M299 90h-30M299 90v30M101 210h30M101 210v-30M299 210h-30M299 210v-30" stroke="rgba(17,17,16,0.5)" />
        <path d="M52 150h48M300 150h48" stroke="rgba(17,17,16,0.22)" />
        <path d="M166 158h68" stroke="rgba(17,17,16,0.35)" />
      </g>
      <g fill="rgba(17,17,16,0.42)">
        {Array.from({ length: 5 }).map((_, r) =>
          Array.from({ length: 6 }).map((_, c) => (
            <circle key={`${r}-${c}`} cx={64 + c * 8} cy={124 + r * 8} r="1.1" />
          ))
        )}
      </g>
    </>
  ),
  ventafacil: (
    <>
      <g fill="none" stroke="rgba(17,17,16,0.65)" strokeWidth="1.2">
        <rect x="132" y="64" width="136" height="164" />
        <path
          d="M132 228l12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 12 8 12-8 16 8"
          stroke="rgba(17,17,16,0.45)"
        />
        <path d="M152 90h96M152 108h70M152 126h84" stroke="rgba(17,17,16,0.4)" />
        <path d="M152 150h42M214 150h34" />
        <path d="M152 168h96" stroke="rgba(17,17,16,0.2)" />
      </g>
      <g stroke="rgba(17,17,16,0.68)">
        {[0, 3, 7, 10, 13, 17, 20, 24, 27, 31, 34, 38, 41, 45, 48, 52, 55, 59, 62].map((x) => (
          <line key={x} x1={152 + x} y1={186} x2={152 + x} y2={206} strokeWidth={x % 4 === 0 ? 2 : 1} />
        ))}
      </g>
    </>
  ),
  'cac-digital': (
    <g fill="none" stroke="rgba(17,17,16,0.65)" strokeWidth="1.2">
      <path d="M146 236V152a54 54 0 0 1 108 0v84" />
      <path d="M168 236V154a32 32 0 0 1 64 0v82" stroke="rgba(17,17,16,0.28)" />
      <circle cx="200" cy="168" r="15" stroke="rgba(17,17,16,0.55)" />
      <path d="M200 92V68M182 100l-13-18M218 100l13-18M158 120l-21-11M242 120l21-11" stroke="rgba(17,17,16,0.4)" />
      <path d="M114 236h172" stroke="rgba(17,17,16,0.35)" />
    </g>
  ),
  'security-lab': (
    <g fill="none" stroke="rgba(17,17,16,0.65)" strokeWidth="1.2">
      <rect x="80" y="74" width="240" height="152" />
      <path d="M80 98h240" stroke="rgba(17,17,16,0.24)" />
      <path d="M102 122l12 12-12 12M124 146h22" strokeLinecap="round" />
      <path d="M102 174h82M102 190h58" stroke="rgba(17,17,16,0.3)" />
      <path d="M254 118l32 13v28c0 21-14 36-32 44-18-8-32-23-32-44v-28z" stroke="rgba(17,17,16,0.55)" />
      <path d="M242 150l9 9 17-19" stroke="rgba(17,17,16,0.62)" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
}

function CoverArt({ id }: { id: string }) {
  const gid = `wk-cover-${id.replace(/[^a-z0-9-]/gi, '')}`
  return (
    <svg className="wk-cover-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id={gid} cx="34%" cy="28%" r="88%">
          <stop offset="0%" stopColor="#fbfaf7" />
          <stop offset="52%" stopColor="#f0efe9" />
          <stop offset="100%" stopColor="#e3e1d9" />
        </radialGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${gid})`} />
      {COVER_MOTIFS[id] ?? COVER_MOTIFS.bioasistencia}
      <rect x="12.5" y="12.5" width="375" height="275" fill="none" stroke="rgba(17,17,16,0.28)" strokeWidth="1" />
    </svg>
  )
}

// One slim index row: project name left, meta/tags right; the whole row opens the detail.
function WorkLine({
  item,
  openLabel,
  onOpen,
}: {
  item: WorkListItem
  openLabel: string
  onOpen: (item: WorkListItem) => void
}) {
  const hasMeta = item.meta || (item.tags && item.tags.length)
  return (
    <li className="wk-line">
      <button className="wk-line-btn" onClick={() => onOpen(item)} aria-label={`${openLabel} ${item.name}`}>
        <span className="wk-line-name">{item.name}</span>
        {hasMeta && (
          <span className="wk-line-meta">
            {item.meta && <span className="wk-line-num">{item.meta}</span>}
            {item.tags &&
              item.tags.map((t, i) => (
                <span key={i} className="wk-line-tag">
                  {t}
                </span>
              ))}
          </span>
        )}
      </button>
    </li>
  )
}

// One full-height gallery card: index + title + tagline, generated cover, work list.
function SectionCard({
  section,
  openLabel,
  onOpen,
}: {
  section: WorkSection
  openLabel: string
  onOpen: (item: WorkListItem) => void
}) {
  return (
    <div className="wk-card">
      <div className="wk-card-head">
        <span className="wk-card-no">{section.no}</span>
        <h3 className="wk-card-title">{section.title}</h3>
        <span className="wk-card-tagline">{section.tagline}</span>
      </div>
      <div className="wk-card-cover">
        <CoverArt id={section.id} />
      </div>
      <div className="wk-card-body">
        <ul className="wk-list">
          {section.items.map((it, i) => (
            <WorkLine key={i} item={it} openLabel={openLabel} onOpen={onOpen} />
          ))}
        </ul>
        {section.footer && (
          <div className="wk-foot">
            <p className="wk-foot-line">{section.footer}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// Full-screen detail: renders the project's markdown (banner + title + body + link).
function WorkDetail({
  item,
  data,
  onClose,
}: {
  item: WorkListItem
  data: WorksData
  onClose: () => void
}) {
  const { lang } = useLang()
  const [bannerError, setBannerError] = useState(false)
  const doc = getWorkDoc(item.slug, lang)
  const title = (doc && doc.title) || item.name
  const banner = doc && doc.banner
  const link = doc ? doc.link || item.link : item.link
  const tags = doc ? doc.tags || item.tags : item.tags
  const sub = doc ? [doc.role, doc.year].filter(Boolean).join(' · ') : item.meta || ''

  return (
    <>
      <motion.div
        className="wk-detail-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      />
      <motion.div
        className="wk-detail"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, scale: 0.985, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.99, y: 6 }}
        transition={{ duration: 0.42, ease: EASE }}
      >
        <button className="wk-detail-close" onClick={onClose} aria-label={data.closeLabel}>
          ✕
        </button>

        {banner && !bannerError ? (
          <div className="wk-detail-banner">
            <img src={banner} alt={title} onError={() => setBannerError(true)} />
          </div>
        ) : (
          <div className="wk-detail-banner is-ph" aria-hidden="true">
            <CoverArt id={item.slug || 'bioasistencia'} />
            <span className="wk-detail-ph-text">{title}</span>
          </div>
        )}

        <article className="wk-detail-article">
          <header className="wk-detail-head">
            <h3 className="wk-detail-title">{title}</h3>
            {sub && <div className="wk-detail-sub">{sub}</div>}
            {tags && tags.length > 0 && (
              <div className="wk-detail-tags">
                {tags.map((t, i) => (
                  <span key={i} className="wk-badge">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </header>

          {doc && doc.body ? (
            <div className="wk-md">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                {doc.body}
              </ReactMarkdown>
            </div>
          ) : (
            <>
              <p className="wk-detail-desc">{data.detailPlaceholder}</p>
            </>
          )}

          {link && (
            <a className="wk-detail-link" href={link} target="_blank" rel="noopener noreferrer">
              {data.visitLabel} <span aria-hidden="true">↗</span>
            </a>
          )}
        </article>
      </motion.div>
    </>
  )
}

export default function Works({ innerRef }: { innerRef: Ref<HTMLElement> }) {
  const { lang } = useLang()
  const data = WORKS[lang]
  const sections = data.sections
  const count = sections.length

  const [active, setActive] = useState<WorkListItem | null>(null)
  // Resolve the open item against the current language so the modal follows the
  // EN / ES switch live instead of keeping the language it was opened in.
  const activeItem = active
    ? sections.flatMap((s) => s.items).find((it) => it.slug === active.slug) ?? active
    : null

  // Vertical scroll pins the gallery and translates the track horizontally.
  const galleryRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: galleryRef,
    offset: ['start start', 'end end'],
  })

  // Horizontal travel = track width − viewport width; re-measured on resize.
  const [scrollRange, setScrollRange] = useState(0)
  useEffect(() => {
    const el = trackRef.current
    if (!el) return
    const measure = () => setScrollRange(Math.max(0, el.scrollWidth - window.innerWidth))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [count])

  const x = useTransform(scrollYProgress, [0, 1], [0, -scrollRange])
  const hintOpacity = useTransform(scrollYProgress, [0.85, 1], [1, 0])

  // Lock scroll + close on Escape while a detail is open.
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setActive(null)
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [active])

  return (
    <section className="works" ref={innerRef} aria-label={data.sectionLabel}>
      <div
        className="wk-gallery"
        ref={galleryRef}
        style={{ height: `calc(100vh + ${scrollRange}px)` }}
      >
        <div className="wk-gallery-sticky">
          <span className="wk-gallery-eyebrow">{data.eyebrow}</span>
          <span className="wk-gallery-title">{data.title}</span>

          <motion.div className="wk-track" ref={trackRef} style={{ x }}>
            {sections.map((s) => (
              <SectionCard key={s.id} section={s} openLabel={data.openLabel} onOpen={setActive} />
            ))}
          </motion.div>

          <div className="wk-progress" aria-hidden="true">
            <motion.div className="wk-progress-fill" style={{ scaleX: scrollYProgress }} />
          </div>
          <motion.span className="wk-hint" style={{ opacity: hintOpacity }} aria-hidden="true">
            {data.hint}
          </motion.span>
        </div>
      </div>

      <AnimatePresence>
        {activeItem && (
          <WorkDetail
            key={activeItem.slug || activeItem.name}
            item={activeItem}
            data={data}
            onClose={() => setActive(null)}
          />
        )}
      </AnimatePresence>
    </section>
  )
}
