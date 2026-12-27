import { motion } from 'framer-motion'
import { GithubIcon, InstagramIcon, MailIcon } from './SocialIcons'
import { TIMELINE_POINTS } from '../data/focusPoints'

interface ResumeEntry {
  period: string
  place: string
  role: string
  points?: string[]
}

const SOCIAL_ICONS = {
  github: GithubIcon,
  instagram: InstagramIcon,
  mail: MailIcon,
} as const

const SOCIAL_LINKS: { id: keyof typeof SOCIAL_ICONS; label: string; href: string }[] = [
  { id: 'github', label: 'github.com/codethug-tech', href: 'https://github.com/codethug-tech' },
  { id: 'instagram', label: '@yo.victorelere', href: 'https://www.instagram.com/yo.victorelere/' },
  { id: 'mail', label: 'elerevictor@gmail.com', href: 'mailto:elerevictor@gmail.com' },
]

// Timeline entries, in the same order as TIMELINE_POINTS (the scene reads the
// count to pace its scroll-scrubbed camera beats).
const RESUME_ENTRIES: ResumeEntry[] = [
  {
    period: '2023 · Mar — Sep',
    place: 'Nigerian Embassy in Caracas',
    role: 'Web Security & Management Specialist',
  },
  {
    period: '2023',
    place: 'Prospect English Consultants',
    role: 'English Teacher',
  },
  {
    period: '2023 — Present',
    place: 'CAC Peace Tabernacle',
    role: 'Digital Security & Social Media Manager',
  },
  {
    period: 'Agentic AI · Workflows',
    place: 'Agentic AI Engineering',
    role: 'Independent Builder',
    points: [
      'Building software, automating engineering tasks, and running daily development workflows with agentic AI tools on Linux.',
    ],
  },
  {
    period: 'UNEFA · Caracas',
    place: 'Systems Engineering',
    role: '7th Semester · Software Development Track',
    points: [
      'Capstone coursework: BioAsistencia, a facial-recognition attendance system built for university classes.',
    ],
  },
]

const EASE = [0.22, 1, 0.36, 1]
const containerV = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.04 } },
}
const itemV = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE } },
}

function Entry({ entry, index }: { entry: ResumeEntry; index: number }) {
  return (
    <motion.div
      className="tl-entry"
      data-point={TIMELINE_POINTS[index]}
      variants={containerV}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-12% 0px -12% 0px' }}
    >
      <motion.span className="tl-dot" variants={itemV} aria-hidden="true" />
      <div className="tl-body">
        <motion.div className="tl-period" variants={itemV}>
          {entry.period}
        </motion.div>
        <motion.div className="tl-head" variants={itemV}>
          <h3 className="tl-place">{entry.place}</h3>
        </motion.div>
        <motion.div className="tl-role" variants={itemV}>
          {entry.role}
        </motion.div>
        {entry.points && (
          <motion.ul className="tl-points" variants={itemV}>
            {entry.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </motion.ul>
        )}
      </div>
    </motion.div>
  )
}

export default function Resume() {
  return (
    <section className="resume" aria-label="Résumé">
      <motion.header
        className="sec-head"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-10% 0px' }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <span className="sec-no">01</span>
        <h2 className="resume-title">Résumé</h2>
        <span className="sec-note">Experience · Education</span>
      </motion.header>

      <div className="timeline">
        {RESUME_ENTRIES.map((entry, i) => (
          <Entry key={entry.place} entry={entry} index={i} />
        ))}
      </div>

      <motion.div
        className="resume-links"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-8% 0px' }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <span className="resume-links-label">Elsewhere</span>
        {SOCIAL_LINKS.map((link) => {
          const Icon = SOCIAL_ICONS[link.id]
          return (
            <a
              key={link.id}
              className="resume-link"
              href={link.href}
              target={link.id === 'mail' ? undefined : '_blank'}
              rel={link.id === 'mail' ? undefined : 'noopener noreferrer'}
            >
              <Icon />
              <span>{link.label}</span>
            </a>
          )
        })}
      </motion.div>
    </section>
  )
}
