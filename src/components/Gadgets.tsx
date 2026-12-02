import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { storage } from '../shell/settings'

type Pos = { x: number; y: number }

function Gadget({ id, initial, label, children, onClose }: { id: string; initial: Pos; label: string; children: ReactNode; onClose: () => void }) {
  const [pos, setPos] = useState<Pos>(() => storage.get(`w7-gadget-${id}`, initial))
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number } | null>(null)
  useEffect(() => { storage.set(`w7-gadget-${id}`, pos) }, [id, pos])
  const x = Math.max(0, Math.min(window.innerWidth - 150, window.innerWidth + pos.x))
  const down = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return
    drag.current = { id: event.pointerId, sx: event.clientX, sy: event.clientY, ox: pos.x, oy: pos.y }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.stopPropagation()
  }
  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    // Stored from the right edge, so gadgets stay docked there when the window resizes.
    setPos({ x: Math.min(-140, d.ox + event.clientX - d.sx), y: Math.max(0, Math.min(window.innerHeight - 200, d.oy + event.clientY - d.sy)) })
  }
  return (
    <div className="gadget" style={{ left: x, top: pos.y }} role="group" aria-label={label}
      onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null }} onContextMenu={(event) => event.stopPropagation()}>
      {children}
      <div className="gadget-tools"><button type="button" aria-label={`Close ${label}`} title="Close" onClick={onClose}>✕</button></div>
    </div>
  )
}

function ClockGadget() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer) }, [])
  const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60
  return (
    <svg className="clock-gadget" viewBox="0 0 140 140" role="img" aria-label={`Clock: ${now.toLocaleTimeString()}`}>
      <defs>
        <radialGradient id="g-face" cx=".45" cy=".35" r=".75"><stop offset="0" stopColor="#ffffff" /><stop offset=".7" stopColor="#eef2f5" /><stop offset="1" stopColor="#c9d3db" /></radialGradient>
        <linearGradient id="g-bezel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdfdfd" /><stop offset=".45" stopColor="#8d99a4" /><stop offset=".55" stopColor="#5d6873" /><stop offset="1" stopColor="#e9eef2" /></linearGradient>
        <linearGradient id="g-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <circle cx="70" cy="70" r="66" fill="url(#g-bezel)" />
      <circle cx="70" cy="70" r="59" fill="url(#g-face)" stroke="#7d8a95" strokeWidth=".8" />
      {Array.from({ length: 60 }, (_, i) => <line key={i} x1="70" y1={i % 5 ? 15 : 14} x2="70" y2={i % 5 ? 18 : 22} stroke={i % 5 ? '#9aa4ad' : '#2d3a46'} strokeWidth={i % 5 ? 1 : 2.2} transform={`rotate(${i * 6} 70 70)`} />)}
      <text x="70" y="96" textAnchor="middle" fontSize="8" fill="#6a7681" letterSpacing="1">PORTFOLIO</text>
      <line x1="70" y1="76" x2="70" y2="40" stroke="#1d2731" strokeWidth="4.5" strokeLinecap="round" transform={`rotate(${h * 30} 70 70)`} />
      <line x1="70" y1="78" x2="70" y2="24" stroke="#1d2731" strokeWidth="3" strokeLinecap="round" transform={`rotate(${m * 6} 70 70)`} />
      <g transform={`rotate(${s * 6} 70 70)`}><line x1="70" y1="84" x2="70" y2="20" stroke="#c8281f" strokeWidth="1.3" /><circle cx="70" cy="70" r="3.4" fill="#c8281f" /></g>
      <circle cx="70" cy="70" r="1.4" fill="#fff" />
      <ellipse cx="70" cy="44" rx="44" ry="26" fill="url(#g-gloss)" opacity=".55" />
    </svg>
  )
}

function Dial({ value, label, cx, r }: { value: number; label: string; cx: number; r: number }) {
  const angle = -120 + Math.max(0, Math.min(1, value)) * 240
  return <g>
    <circle cx={cx} cy={r + 6} r={r} fill="#0d1116" stroke="#59626b" strokeWidth="2" />
    <circle cx={cx} cy={r + 6} r={r - 4} fill="url(#cpu-face)" />
    {Array.from({ length: 11 }, (_, i) => <line key={i} x1={cx} y1={10 + 3} x2={cx} y2={10 + (i % 5 ? 7 : 10)} stroke={i > 8 ? '#ff5a4a' : '#cfe8ff'} strokeWidth="1.2" transform={`rotate(${-120 + i * 24} ${cx} ${r + 6})`} />)}
    <text x={cx} y={r + 22} textAnchor="middle" fontSize="11" fill="#e8f6ff" fontWeight="600">{Math.round(value * 100)}%</text>
    <text x={cx} y={r + 33} textAnchor="middle" fontSize="7" fill="#8fb5d6">{label}</text>
    <line x1={cx} y1={r + 6} x2={cx} y2={14} stroke="#ff7a2a" strokeWidth="2" strokeLinecap="round" transform={`rotate(${angle} ${cx} ${r + 6})`} style={{ transition: 'transform .6s cubic-bezier(.3,1.6,.5,1)' }} />
    <circle cx={cx} cy={r + 6} r="4" fill="#3b4652" stroke="#9aa6b2" />
  </g>
}

function CpuGadget({ windowCount }: { windowCount: number }) {
  const [load, setLoad] = useState(0)
  const [memory, setMemory] = useState<number | null>(null)
  useEffect(() => {
    // "CPU" is main-thread pressure: how late animation frames arrive.
    let last = performance.now(), busy = 0, frames = 0, raf = 0
    const tick = (now: number) => { busy += Math.max(0, now - last - 16.7); frames += 1; last = now; raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    const timer = window.setInterval(() => {
      const value = frames ? Math.min(1, 0.04 + busy / (frames * 16.7)) : 0
      setLoad((current) => current * 0.4 + value * 0.6)
      busy = 0; frames = 0
      const mem = (performance as Performance & { memory?: { usedJSHeapSize: number; jsHeapSizeLimit: number } }).memory
      setMemory(mem ? mem.usedJSHeapSize / mem.jsHeapSizeLimit : null)
    }, 1000)
    return () => { cancelAnimationFrame(raf); window.clearInterval(timer) }
  }, [])
  return (
    <svg className="cpu-gadget" viewBox="0 0 150 92" role="img" aria-label={`CPU meter: ${Math.round(load * 100)} percent`}>
      <defs>
        <radialGradient id="cpu-face" cx=".5" cy=".35" r=".8"><stop offset="0" stopColor="#2e4a66" /><stop offset="1" stopColor="#0a1420" /></radialGradient>
        <linearGradient id="cpu-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4c565f" /><stop offset=".5" stopColor="#1d2227" /><stop offset="1" stopColor="#2c3238" /></linearGradient>
      </defs>
      <rect x="2" y="2" width="146" height="88" rx="16" fill="url(#cpu-body)" stroke="#11161b" strokeWidth="2" />
      <rect x="6" y="4" width="138" height="30" rx="12" fill="#fff" opacity=".08" />
      <Dial value={load} label="CPU" cx={44} r={34} />
      <g transform="translate(0 16)"><Dial value={memory ?? Math.min(1, windowCount / 8)} label={memory !== null ? 'MEMORY' : 'WINDOWS'} cx={112} r={26} /></g>
    </svg>
  )
}

export function Gadgets({ windowCount }: { windowCount: number }) {
  const [closed, setClosed] = useState<string[]>([])
  if (window.innerWidth <= 720) return null
  return <div className="gadgets">
    {!closed.includes('clock') && <Gadget id="clock" label="Clock gadget" initial={{ x: -176, y: 24 }} onClose={() => setClosed((c) => [...c, 'clock'])}><ClockGadget /></Gadget>}
    {!closed.includes('cpu') && <Gadget id="cpu" label="CPU meter gadget" initial={{ x: -184, y: 184 }} onClose={() => setClosed((c) => [...c, 'cpu'])}><CpuGadget windowCount={windowCount} /></Gadget>}
  </div>
}
