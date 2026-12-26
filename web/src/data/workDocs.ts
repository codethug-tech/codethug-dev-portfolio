// Project detail content spec: one markdown file per project in
// src/content/works/<slug>.md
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
const files = import.meta.glob('../content/works/*.md', {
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

const docs: Record<string, WorkDoc> = {}
for (const path in files) {
  const slug = path.split('/').pop()!.replace(/\.md$/, '')
  const { data, body } = parseFrontmatter(files[path])
  docs[slug] = { slug, ...data, body } as WorkDoc
}

export function getWorkDoc(slug?: string): WorkDoc | null {
  return slug ? docs[slug] || null : null
}
