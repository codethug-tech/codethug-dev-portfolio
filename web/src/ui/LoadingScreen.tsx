import { useEffect, useState } from 'react'

// Brief editorial curtain over the first paint. It lifts as soon as the fonts
// are ready and the page has painted (never waiting on the old glb loader),
// with a hard timeout so a slow device can never trap the page behind it.
export default function LoadingScreen() {
  const [hiding, setHiding] = useState(false)
  const [removed, setRemoved] = useState(false)

  useEffect(() => {
    let cancelled = false
    let removeTimer: ReturnType<typeof setTimeout> | undefined

    const fontsReady = (document as any).fonts?.ready ?? Promise.resolve()
    const minShow = new Promise((resolve) => setTimeout(resolve, 420))
    const maxShow = new Promise((resolve) => setTimeout(resolve, 1600))

    Promise.race([Promise.all([fontsReady, minShow]), maxShow]).then(() => {
      if (cancelled) return
      setHiding(true)
      removeTimer = setTimeout(() => {
        if (!cancelled) setRemoved(true)
      }, 650)
    })

    return () => {
      cancelled = true
      if (removeTimer) clearTimeout(removeTimer)
    }
  }, [])

  if (removed) return null

  return (
    <div className={`loading-screen${hiding ? ' is-hidden' : ''}`} aria-hidden="true">
      <div className="loading-inner">
        <span className="loading-name">Victor Elere</span>
        <span className="loading-sub">codethug.dev</span>
        <span className="loading-line">
          <span className="loading-line-fill" />
        </span>
      </div>
    </div>
  )
}
