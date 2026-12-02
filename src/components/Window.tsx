import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { AppMeta, Bounds, WindowState } from '../types'
import { WinIcon } from './WinIcon'
import './Window.css'

export type BoundsPatch = Partial<Pick<WindowState, 'x' | 'y' | 'width' | 'height' | 'maximized' | 'snapped' | 'restoreBounds'>>

type Props = {
  state: WindowState
  meta: AppMeta
  active: boolean
  peek?: 'hide' | 'show'
  children: ReactNode
  onFocus: () => void
  onClose: () => void
  onClosed: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  onBounds: (patch: BoundsPatch) => void
  onDragMove: (x: number, y: number) => void
  onDragEnd: (x: number, y: number) => void
  onShake: () => void
}

type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
const edges: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
const MIN_W = 300
const MIN_H = 180
const TASKBAR = 40
const isMobile = () => window.innerWidth <= 720
const interactive = 'button, input, textarea, select, a, [contenteditable], [data-no-drag]'

export function CaptionGlyph({ kind }: { kind: 'min' | 'max' | 'restore' | 'close' }) {
  // White glyphs with a dark outline, like the Aero caption buttons.
  const common = { fill: '#fff', stroke: '#1b2a3a', strokeWidth: 1, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const }
  if (kind === 'close') return <svg viewBox="0 0 13 12" width="13" height="12" aria-hidden="true"><path d="M2 1.5h2.4L6.5 4.4 8.6 1.5H11L7.8 6l3.2 4.5H8.6L6.5 7.6 4.4 10.5H2L5.2 6z" {...common} /></svg>
  if (kind === 'min') return <svg viewBox="0 0 11 10" width="11" height="10" aria-hidden="true"><rect x="1.5" y="6.5" width="8" height="2.5" {...common} /></svg>
  if (kind === 'max') return <svg viewBox="0 0 11 10" width="11" height="10" aria-hidden="true"><path d="M1 1h9v8H1zM2.8 3.4v3.9h5.4V3.4z" fillRule="evenodd" {...common} /></svg>
  return <svg viewBox="0 0 12 11" width="12" height="11" aria-hidden="true"><path d="M3.5 .8h7.5v6.4H9.2V2.5H3.5z" {...common} /><path d="M1 3.6h7.5V10H1zM2.6 5.3v3.1h4.3V5.3z" fillRule="evenodd" {...common} /></svg>
}

export function Window({ state, meta, active, peek, children, onFocus, onClose, onClosed, onMinimize, onToggleMaximize, onBounds, onDragMove, onDragEnd, onShake }: Props) {
  const windowRef = useRef<HTMLElement>(null)
  const animationRef = useRef<Animation | null>(null)
  const previousRef = useRef<{ minimized: boolean; maximized: boolean; snapped?: string; bounds: DOMRect } | null>(null)
  const draggingRef = useRef(false)
  const closedRef = useRef(onClosed)
  closedRef.current = onClosed
  const appearanceRef = useRef(active)
  if (!state.closing) appearanceRef.current = active
  const visuallyActive = state.closing ? appearanceRef.current : active
  const resizable = meta.resizable !== false && meta.chrome !== 'dialog'
  const dialog = meta.chrome === 'dialog'

  useLayoutEffect(() => () => {
    animationRef.current?.cancel()
    previousRef.current = null
  }, [])

  // Presentation only. The window manager's state changes at once; these
  // animations never hold up state, and an interrupted one is cancelled.
  useLayoutEffect(() => {
    const element = windowRef.current
    if (!element) return
    const running = animationRef.current?.playState === 'running'
    const firstLayer = element.firstElementChild ?? element
    const interrupted = running ? { opacity: getComputedStyle(firstLayer).opacity, transform: getComputedStyle(element).transform } : null
    animationRef.current?.cancel()
    animationRef.current = null
    const wasHidden = element.hidden
    element.hidden = false
    const bounds = element.getBoundingClientRect()
    const previous = previousRef.current
    previousRef.current = { minimized: state.minimized, maximized: state.maximized, snapped: state.snapped, bounds }
    const finish = () => {
      if (state.closing) { element.hidden = true; closedRef.current() }
      else if (state.minimized) element.hidden = true
    }
    if ((state.closing && wasHidden) || (state.minimized && previous?.minimized && !state.closing)) { finish(); return }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !element.animate) { finish(); return }

    const normal = { opacity: 1, transform: 'none' }
    let frames: Keyframe[] | undefined
    let duration = 190
    let easing = 'cubic-bezier(.2,.7,.3,1)'
    if (state.closing) {
      duration = 160
      const from = interrupted && interrupted.transform !== 'none' ? interrupted : normal
      frames = [from, { opacity: 0, transform: `${from.transform === 'none' ? '' : from.transform} perspective(900px) translateZ(-60px) translateY(10px)` }]
    } else if (state.minimized || previous?.minimized) {
      const slot = document.querySelector(`[data-task-group="${meta.group}"]`)?.getBoundingClientRect()
      const x = (slot ? slot.x + slot.width / 2 : bounds.x + bounds.width / 2) - (bounds.x + bounds.width / 2)
      const y = (slot ? slot.y : innerHeight) - (bounds.y + bounds.height / 2)
      const atTaskbar = { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.18, .1)` }
      duration = 240
      easing = 'cubic-bezier(.35,.1,.25,1)'
      frames = state.minimized ? [interrupted ?? normal, atTaskbar] : [interrupted ?? atTaskbar, normal]
    } else if (!previous) {
      frames = [{ opacity: 0, transform: 'perspective(900px) translateZ(-70px) translateY(8px)' }, normal]
      duration = 210
    } else if (!draggingRef.current && (previous.maximized !== state.maximized || previous.snapped !== state.snapped)) {
      const old = previous.bounds
      const x = old.x - bounds.x
      const y = old.y - bounds.y
      duration = 200
      frames = [{ transformOrigin: '0 0', transform: `translate(${x}px, ${y}px) scale(${old.width / bounds.width}, ${old.height / bounds.height})` }, { transformOrigin: '0 0', transform: 'none' }]
    }
    if (!frames) return
    // Fade the layers, not the window: opacity on the window itself would make
    // it a backdrop root, and the glass would go blank for the whole animation.
    const timing: KeyframeAnimationOptions = { duration, easing, fill: 'both' }
    const moves = frames.map(({ opacity: _opacity, ...rest }) => rest)
    const fades = frames.some((frame) => frame.opacity !== undefined) ? frames.map((frame) => ({ opacity: frame.opacity ?? 1 })) : null
    const parts = [element.animate(moves, timing), ...(fades ? Array.from(element.children).map((layer) => layer.animate(fades, timing)) : [])]
    const animation = parts[0]
    animation.addEventListener('cancel', () => parts.slice(1).forEach((part) => part.cancel()))
    animationRef.current = animation
    void animation.finished.then(() => {
      if (animationRef.current !== animation) return
      finish()
      animation.cancel()
      animationRef.current = null
    }, () => { /* superseded */ })
  }, [state.id, state.minimized, state.maximized, state.snapped, state.closing, state.x, state.y, state.width, state.height, meta.group])

  // Aero Peek can show a minimized window for a moment.
  useLayoutEffect(() => {
    const element = windowRef.current
    if (!element || peek !== 'show' || !state.minimized || animationRef.current) return
    element.hidden = false
    return () => { if (windowRef.current && state.minimized) windowRef.current.hidden = true }
  }, [peek, state.minimized])

  // ---- moving, snapping and shaking ----
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number; moved: boolean; restore: boolean; lastX: number; dir: number; turns: number[]; shaken: boolean } | null>(null)

  const beginDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (event.button !== 0 || isMobile()) return
    if (!target.closest('.w7win-caption, [data-drag-region]') || target.closest(interactive) || target.closest('.aw-resize')) return
    // Capture only once the pointer really moves: capturing on press would
    // retarget the double-click that maximizes the window.
    drag.current = { id: event.pointerId, sx: event.clientX, sy: event.clientY, ox: state.x, oy: state.y, moved: false, restore: state.maximized || !!state.snapped, lastX: event.clientX, dir: 0, turns: [], shaken: false }
  }

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const dx = event.clientX - d.sx
    const dy = event.clientY - d.sy
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4) return
      d.moved = true
      draggingRef.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      windowRef.current?.classList.add('dragging')
      if (d.restore) {
        // Pull a maximized or snapped window off the edge, keeping the cursor
        // at the same relative spot on the title bar.
        const element = windowRef.current!.getBoundingClientRect()
        const restore: Bounds = state.restoreBounds ?? { x: state.x, y: state.y, width: meta.size.width, height: meta.size.height }
        const ratio = (d.sx - element.left) / element.width
        const x = Math.round(event.clientX - restore.width * ratio)
        const y = Math.max(0, Math.round(event.clientY - (d.sy - element.top)))
        onBounds({ maximized: false, snapped: undefined, restoreBounds: undefined, x, y, width: restore.width, height: restore.height })
        Object.assign(d, { sx: event.clientX, sy: event.clientY, ox: x, oy: y, restore: false })
        return
      }
    }
    const x = Math.max(80 - state.width, Math.min(window.innerWidth - 80, d.ox + dx))
    const y = Math.max(0, Math.min(window.innerHeight - TASKBAR - 28, d.oy + dy))
    onBounds({ x, y })
    onDragMove(event.clientX, event.clientY)

    // Aero Shake: several quick direction reversals with real travel.
    const step = event.clientX - d.lastX
    if (Math.abs(step) > 6) {
      const dir = Math.sign(step)
      if (d.dir && dir !== d.dir) {
        const now = performance.now()
        d.turns = [...d.turns.filter((time) => now - time < 1200), now]
        if (d.turns.length >= 4 && !d.shaken) { d.shaken = true; onShake() }
      }
      d.dir = dir
      d.lastX = event.clientX
    }
  }

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    windowRef.current?.classList.remove('dragging')
    if (d.moved) onDragEnd(event.clientX, event.clientY)
    requestAnimationFrame(() => { draggingRef.current = false })
  }

  // ---- resizing ----
  const resize = useRef<{ id: number; edge: Edge; sx: number; sy: number; b: Bounds } | null>(null)
  const beginResize = (edge: Edge) => (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || state.maximized) return
    event.stopPropagation()
    onFocus()
    draggingRef.current = true
    resize.current = { id: event.pointerId, edge, sx: event.clientX, sy: event.clientY, b: { x: state.x, y: state.y, width: state.width, height: state.height } }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const moveResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const r = resize.current
    if (!r || r.id !== event.pointerId) return
    const dx = event.clientX - r.sx
    const dy = event.clientY - r.sy
    let { x, y, width, height } = r.b
    const maxH = window.innerHeight - TASKBAR
    if (r.edge.includes('e')) width = Math.max(MIN_W, Math.min(window.innerWidth - x, r.b.width + dx))
    if (r.edge.includes('s')) height = Math.max(MIN_H, Math.min(maxH - y, r.b.height + dy))
    if (r.edge.includes('w')) { width = Math.max(MIN_W, r.b.width - dx); x = r.b.x + r.b.width - width }
    if (r.edge.includes('n')) { const top = Math.max(0, Math.min(r.b.y + r.b.height - MIN_H, r.b.y + dy)); height = r.b.y + r.b.height - top; y = top }
    onBounds({ x, y, width, height, snapped: undefined })
  }
  const endResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (resize.current?.id !== event.pointerId) return
    resize.current = null
    requestAnimationFrame(() => { draggingRef.current = false })
  }

  const style = state.maximized
    ? { left: 0, top: 0, width: '100%', height: '100%', zIndex: state.z }
    : { left: state.x, top: state.y, width: state.width, height: state.height, zIndex: state.z }

  const className = [
    'w7win', visuallyActive ? 'active' : 'inactive', state.maximized && 'maximized', state.snapped && `snapped snapped-${state.snapped}`,
    meta.chrome && `chrome-${meta.chrome}`, peek && `peek-${peek}`,
  ].filter(Boolean).join(' ')

  return (
    <section
      ref={windowRef}
      className={className}
      style={style}
      data-win={state.id}
      onPointerDownCapture={onFocus}
      onPointerDown={beginDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={(event) => {
        const target = event.target as HTMLElement
        if (resizable && target.closest('.w7win-caption, [data-drag-region]') && !target.closest(interactive)) onToggleMaximize()
      }}
      role="region"
      aria-label={state.title}
      aria-hidden={state.minimized || state.closing || undefined}
      inert={state.minimized || state.closing || undefined}
    >
      {/* Layers, bottom to top: DWM glass (blur + colorization), the frame
          art (reflection, borders, highlights), then caption and client. */}
      <div className="w7win-glass" aria-hidden="true" />
      <div className="w7win-frame" aria-hidden="true" />
      <div className="w7win-caption">
        <div className="w7win-title">
          <WinIcon name={state.icon} className="w7win-icon" small />
          <span>{state.title}</span>
        </div>
      </div>
      <div className="w7win-buttons">
        {!dialog && <button type="button" className="w7cap w7cap-min" aria-label="Minimize" title="Minimize" onClick={onMinimize}><i /></button>}
        {!dialog && <button type="button" className={`w7cap ${state.maximized ? 'w7cap-restore' : 'w7cap-max'}`} aria-label={state.maximized ? 'Restore' : 'Maximize'} title={state.maximized ? 'Restore Down' : 'Maximize'} disabled={!resizable} onClick={onToggleMaximize}><i /></button>}
        <button type="button" className="w7cap w7cap-close" aria-label="Close" title="Close" onClick={onClose}><i /></button>
      </div>
      <div className="w7win-client">{children}</div>
      {resizable && !state.maximized && edges.map((edge) => (
        <div key={edge} className={`aw-resize aw-resize-${edge}`} aria-hidden="true" onPointerDown={beginResize(edge)} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} />
      ))}
    </section>
  )
}
