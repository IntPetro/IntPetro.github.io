import { useId, useLayoutEffect, useRef, useState } from 'react'

// Matching Bézier commands let the browser gently morph the curves without
// a frame loop or React renders. Each loop ends at its starting shape.
const ribbons = [
  {
    duration: '24s',
    frames: [
      'M -80 835 C 260 835 480 650 850 690 C 1200 730 1350 465 1680 480',
      'M -80 835 C 300 810 480 720 850 735 C 1200 750 1330 520 1680 480',
      'M -80 835 C 280 860 520 615 850 645 C 1180 685 1380 420 1680 480',
    ],
  },
  {
    duration: '31s',
    frames: [
      'M -80 890 C 330 780 540 745 900 775 C 1230 805 1350 565 1680 580',
      'M -80 890 C 300 835 560 665 900 710 C 1240 750 1350 610 1680 580',
      'M -80 890 C 360 765 530 805 900 800 C 1200 800 1380 515 1680 580',
    ],
  },
  {
    duration: '38s',
    frames: [
      'M -80 760 C 360 820 580 850 980 805 C 1340 765 1450 700 1680 760',
      'M -80 760 C 330 800 600 775 980 760 C 1300 740 1460 800 1680 760',
      'M -80 760 C 390 850 550 880 980 835 C 1350 790 1430 660 1680 760',
    ],
  },
]

export function WallpaperRibbons({ active }: { active: boolean }) {
  const id = useId().replace(/:/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useLayoutEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const updatePlayback = () => {
      if (!active || reducedMotion || document.hidden) svg.pauseAnimations()
      else svg.unpauseAnimations()
    }
    updatePlayback()
    document.addEventListener('visibilitychange', updatePlayback)
    return () => {
      document.removeEventListener('visibilitychange', updatePlayback)
      svg.pauseAnimations()
    }
  }, [active, reducedMotion])

  return (
    <svg ref={svgRef} className="wallpaper-ribbons" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b5f1ff" stopOpacity="0" />
          <stop offset=".28" stopColor="#b5f1ff" stopOpacity=".2" />
          <stop offset=".62" stopColor="#f0fdff" stopOpacity=".9" />
          <stop offset="1" stopColor="#b5f1ff" stopOpacity=".25" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-10%" y="-30%" width="120%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      {ribbons.map((ribbon, index) => (
        <g key={index} className={`wallpaper-wave wallpaper-wave-${index + 1}`} fill="none" stroke={`url(#${id}-light)`}>
          {['glow', 'edge'].map((layer) => (
            <path key={layer} className={`wave-${layer}`} d={ribbon.frames[0]} vectorEffect="non-scaling-stroke" filter={layer === 'glow' ? `url(#${id}-glow)` : undefined}>
              {!reducedMotion && <animate attributeName="d" dur={ribbon.duration} repeatCount="indefinite" values={[...ribbon.frames, ribbon.frames[0]].join(';')} calcMode="spline" keyTimes="0;.333333;.666667;1" keySplines=".4 0 .6 1;.4 0 .6 1;.4 0 .6 1" />}
            </path>
          ))}
        </g>
      ))}
    </svg>
  )
}
