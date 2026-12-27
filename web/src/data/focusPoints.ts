// Timeline anchors, in the same order as the entries in Resume.tsx.
// Resume renders each entry with `data-point={TIMELINE_POINTS[index]}` and the
// 3D scene uses the entry count to pace its scroll-scrubbed camera beats.
// When you add or remove a résumé entry, update this list and Resume.tsx together.
export const TIMELINE_POINTS = ['embassy', 'prospect', 'cac', 'agentic', 'unefa'] as const

export type TimelinePoint = (typeof TIMELINE_POINTS)[number]
