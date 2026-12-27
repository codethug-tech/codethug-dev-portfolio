// Project detail content spec: one markdown file per project in
// src/content/works/<slug>.md (English) and src/content/works/es/<slug>.md
// (Spanish). When a Spanish file is missing, the English one is used.
//
// Optional frontmatter (between the --- lines):
//   title    detail title (falls back to the row name in works.ts)
//   banner   banner image path, e.g. /works/bioasistencia/banner.jpg
//            (when omitted the detail banner uses the generated monochrome cover)
//   year     year
//   role     role / contribution
//   tags     tag list: [React, Supabase]
//   link     external link (rendered as the "Open link" button)
//
// The body after the frontmatter is standard markdown (text, lists, images
// ![](...), tables, <video>). Media placed under public/works/<slug>/ can be
// referenced with /works/... paths.

import type { Lang } from '../i18n'

export interface WorkDoc {
  slug: string
  title?: string
  banner?: string
  year?: string
  role?: string
  tags?: string[]
  link?: string
  body: string
}

// Inline every markdown file as a raw string at build time
const enFiles = import.meta.glob('../content/works/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const esFiles = import.meta.glob('../content/works/es/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

// Tiny frontmatter parser (key: value, arrays as [a, b]) — no extra dependency
function parseFrontmatter(raw: string): {
  data: Record<string, string | string[]>
  body: string
} {
  const m = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/.exec(raw)
  if (!m) return { data: {}, body: raw }
  const data: Record<string, string | string[]> = {}
  for (const line of m[1].split('\n')) {
    const mm = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line.trim())
    if (!mm) continue
    const rawVal = mm[2].trim()
    let val: string | string[]
    if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      val = rawVal
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    } else {
      val = rawVal.replace(/^['"]|['"]$/g, '')
    }
    data[mm[1]] = val
  }
  return { data, body: m[2].trim() }
}

function loadDocs(files: Record<string, string>): Record<string, WorkDoc> {
  const out: Record<string, WorkDoc> = {}
  for (const path in files) {
    const slug = path.split('/').pop()!.replace(/\.md$/, '')
    const { data, body } = parseFrontmatter(files[path])
    out[slug] = { slug, ...data, body } as WorkDoc
  }
  return out
}

const DOCS: Record<Lang, Record<string, WorkDoc>> = {
  en: loadDocs(enFiles),
  es: loadDocs(esFiles),
}

export function getWorkDoc(slug?: string, lang: Lang = 'en'): WorkDoc | null {
  if (!slug) return null
  return DOCS[lang][slug] || DOCS.en[slug] || null
}
