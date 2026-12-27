// Selected projects data. Pure data: Works.tsx only renders it.
//
// Each section is one full-height gallery card:
//   id       unique id (also the slug of its markdown detail + its cover art key)
//   no       editorial index '01'…'04'
//   title    project name
//   tagline  one-line descriptor under the title
//   items[]  rows inside the card: { name, meta?, tags?, link?, slug? }
//            clicking a row opens the full-screen detail for its `slug`
//            (detail markdown lives in src/content/works/<slug>.md, Spanish
//            translations in src/content/works/es/<slug>.md)
//   footer   stack / technology line at the bottom of the card
//
// Every visible string has an English and a Spanish version under WORKS.en / WORKS.es.

import type { Lang } from '../i18n'

export interface WorkListItem {
  name: string
  meta?: string
  tags?: string[]
  link?: string
  slug?: string
}

export interface WorkSection {
  id: string
  no: string
  title: string
  tagline: string
  items: WorkListItem[]
  footer?: string
}

export interface WorksData {
  title: string
  eyebrow: string
  closeLabel: string
  hint: string
  visitLabel: string
  detailPlaceholder: string
  openLabel: string
  sectionLabel: string
  sections: WorkSection[]
}

export const WORKS: Record<Lang, WorksData> = {
  en: {
    title: 'Projects',
    eyebrow: '02 — Selected work',
    closeLabel: 'Close',
    hint: 'Keep scrolling',
    visitLabel: 'Open link',
    detailPlaceholder: 'Field notes for this project are on the way.',
    openLabel: 'Open',
    sectionLabel: 'Selected projects',
    sections: [
      {
        id: 'bioasistencia',
        no: '01',
        title: 'BioAsistencia',
        tagline: 'Facial-recognition attendance · UNEFA · Flutter + Supabase',
        items: [
          {
            name: 'On-device face recognition & blink liveness',
            meta: 'MobileFaceNet · TFLite',
            tags: ['ML Kit'],
            slug: 'bioasistencia',
          },
          {
            name: 'Rotating QR attendance token',
            meta: 'Supabase Edge Function',
            tags: ['qr-token'],
            slug: 'bioasistencia',
          },
          {
            name: 'Offline queue, reports & CI pipeline',
            meta: 'Flutter · GitHub Actions',
            tags: ['82 tests'],
            slug: 'bioasistencia',
          },
        ],
        footer: 'Flutter · MobileFaceNet TFLite · ML Kit · Supabase · GitHub Actions',
      },
      {
        id: 'ventafacil',
        no: '02',
        title: 'VentaFácil',
        tagline: 'Point of sale for Venezuelan businesses · Supabase + Vercel',
        items: [
          {
            name: 'VentaFácil — point-of-sale web platform',
            meta: 'Live · ventafacil-vz.vercel.app',
            tags: ['Supabase', 'Vercel'],
            link: 'https://ventafacil-vz.vercel.app',
            slug: 'ventafacil',
          },
          {
            name: 'PostgreSQL schema & PL/pgSQL logic',
            meta: 'ventafacil-vz',
            tags: ['SQL'],
            link: 'https://github.com/codethug-tech/ventafacil-vz',
            slug: 'ventafacil',
          },
        ],
        footer: 'Supabase · Vercel · PostgreSQL · JavaScript',
      },
      {
        id: 'cac-digital',
        no: '03',
        title: 'CAC Digital',
        tagline: 'Church web presence & digital security · CAC Peace Tabernacle',
        items: [
          {
            name: 'Church web application',
            meta: 'cac-webapp',
            tags: ['TypeScript', 'Vercel'],
            slug: 'cac-digital',
          },
          {
            name: 'Digital security & social media management',
            meta: '2023 — Present',
            tags: ['Security', 'Social media'],
            slug: 'cac-digital',
          },
        ],
        footer: 'TypeScript · Vercel · Digital security · Social media',
      },
      {
        id: 'security-lab',
        no: '04',
        title: 'Linux & Security Lab',
        tagline: 'Omarchy (Arch Linux) · self-study · open-source tooling',
        items: [
          {
            name: 'Omarchy workstation',
            meta: 'Arch Linux',
            tags: ['QML', 'Python'],
            slug: 'security-lab',
          },
          {
            name: 'Open-source desktop tooling',
            meta: 'omarchy-island · skwd-bar',
            tags: ['GitHub'],
            link: 'https://github.com/codethug-tech/omarchy-island',
            slug: 'security-lab',
          },
          {
            name: 'Cybersecurity self-study',
            meta: 'Ongoing',
            tags: ['Labs', 'Notes'],
            slug: 'security-lab',
          },
        ],
        footer: 'Arch Linux · Omarchy · QML · Python · Open source',
      },
    ],
  },
  es: {
    title: 'Proyectos',
    eyebrow: '02 — Trabajo seleccionado',
    closeLabel: 'Cerrar',
    hint: 'Sigue deslizando',
    visitLabel: 'Abrir enlace',
    detailPlaceholder: 'Las notas de este proyecto están en camino.',
    openLabel: 'Abrir',
    sectionLabel: 'Proyectos seleccionados',
    sections: [
      {
        id: 'bioasistencia',
        no: '01',
        title: 'BioAsistencia',
        tagline: 'Asistencia con reconocimiento facial · UNEFA · Flutter + Supabase',
        items: [
          {
            name: 'Reconocimiento facial en el dispositivo y detección de parpadeo',
            meta: 'MobileFaceNet · TFLite',
            tags: ['ML Kit'],
            slug: 'bioasistencia',
          },
          {
            name: 'Token QR rotativo para asistencia',
            meta: 'Supabase Edge Function',
            tags: ['qr-token'],
            slug: 'bioasistencia',
          },
          {
            name: 'Cola sin conexión, reportes y canal de CI',
            meta: 'Flutter · GitHub Actions',
            tags: ['82 pruebas'],
            slug: 'bioasistencia',
          },
        ],
        footer: 'Flutter · MobileFaceNet TFLite · ML Kit · Supabase · GitHub Actions',
      },
      {
        id: 'ventafacil',
        no: '02',
        title: 'VentaFácil',
        tagline: 'Punto de venta para negocios venezolanos · Supabase + Vercel',
        items: [
          {
            name: 'VentaFácil — plataforma web de punto de venta',
            meta: 'En línea · ventafacil-vz.vercel.app',
            tags: ['Supabase', 'Vercel'],
            link: 'https://ventafacil-vz.vercel.app',
            slug: 'ventafacil',
          },
          {
            name: 'Esquema PostgreSQL y lógica PL/pgSQL',
            meta: 'ventafacil-vz',
            tags: ['SQL'],
            link: 'https://github.com/codethug-tech/ventafacil-vz',
            slug: 'ventafacil',
          },
        ],
        footer: 'Supabase · Vercel · PostgreSQL · JavaScript',
      },
      {
        id: 'cac-digital',
        no: '03',
        title: 'CAC Digital',
        tagline: 'Presencia web y seguridad digital de la iglesia · CAC Peace Tabernacle',
        items: [
          {
            name: 'Aplicación web de la iglesia',
            meta: 'cac-webapp',
            tags: ['TypeScript', 'Vercel'],
            slug: 'cac-digital',
          },
          {
            name: 'Seguridad digital y gestión de redes sociales',
            meta: '2023 — Presente',
            tags: ['Seguridad', 'Redes sociales'],
            slug: 'cac-digital',
          },
        ],
        footer: 'TypeScript · Vercel · Seguridad digital · Redes sociales',
      },
      {
        id: 'security-lab',
        no: '04',
        title: 'Linux y Laboratorio de Seguridad',
        tagline: 'Omarchy (Arch Linux) · autoestudio · herramientas de código abierto',
        items: [
          {
            name: 'Estación de trabajo Omarchy',
            meta: 'Arch Linux',
            tags: ['QML', 'Python'],
            slug: 'security-lab',
          },
          {
            name: 'Herramientas de escritorio de código abierto',
            meta: 'omarchy-island · skwd-bar',
            tags: ['GitHub'],
            link: 'https://github.com/codethug-tech/omarchy-island',
            slug: 'security-lab',
          },
          {
            name: 'Autoestudio en ciberseguridad',
            meta: 'En curso',
            tags: ['Laboratorios', 'Notas'],
            slug: 'security-lab',
          },
        ],
        footer: 'Arch Linux · Omarchy · QML · Python · Código abierto',
      },
    ],
  },
}
