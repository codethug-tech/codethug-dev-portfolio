// Subtle monochrome film grain, drawn as a CSS SVG-noise layer.
// No second WebGL context and no extra <canvas>: it sits above the page
// (z-index 100) but never blocks input, and the CSS disables its drift for
// visitors who prefer reduced motion.
export default function NoiseOverlay() {
  return <div className="grain-overlay" aria-hidden="true" />
}
