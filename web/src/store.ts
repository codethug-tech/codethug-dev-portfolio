import { create } from 'zustand'

// Shared scroll state. App writes it once per scroll frame; the 3D scene reads
// it imperatively inside useFrame, so scrolling never re-renders React.
export interface ScrollState {
  /** 0 = hero · 1 = timeline start · 2 = timeline end · 3 = projects pinned end */
  beat: number
  /** 0..1 progress through the pinned projects gallery */
  worksT: number
  scrollY: number
  setScroll: (s: { beat: number; worksT: number; scrollY: number }) => void
}

export const useScrollStore = create<ScrollState>((set) => ({
  beat: 0,
  worksT: 0,
  scrollY: 0,
  setScroll: (s) => set(s),
}))
