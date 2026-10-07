import { useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { Bounds, WindowState } from '../types'
import { WinIcon } from './WinIcon'

type Props = {
  state: WindowState
  active: boolean
  children: ReactNode
  onFocus: () => void
  onClose: () => void
  onClosed: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  onMove: (bounds: Pick<Bounds, 'x' | 'y'>) => void
}

export function Window({ state, active, children, onFocus, onClose, onClosed, onMinimize, onToggleMaximize, onMove }: Props) {
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null)
  const windowRef = useRef<HTMLElement>(null)
  const animationRef = useRef<Animation | null>(null)
  const previousRef = useRef<{ minimized: boolean; maximized: boolean; bounds: DOMRect } | null>(null)
  const closedRef = useRef(onClosed)
  closedRef.current = onClosed
  const appearanceRef = useRef(active)
  if (!state.closing) appearanceRef.current = active
  const visuallyActive = state.closing ? appearanceRef.current : active

  useLayoutEffect(() => () => {
    animationRef.current?.cancel()
    previousRef.current = null
  }, [])

  useLayoutEffect(() => {
    const element = windowRef.current
    if (!element) return
    // Presentation only: the manager's state changes immediately. Cancel an
    // interrupted animation so rapid taskbar clicks cannot leave a ghost window.
    const interrupted = animationRef.current?.playState === 'running'
      ? { opacity: getComputedStyle(element).opacity, transform: getComputedStyle(element).transform }
      : null
    animationRef.current?.cancel()
    animationRef.current = null
    const wasHidden = element.hidden
    element.hidden = false
    const bounds = element.getBoundingClientRect()
    const previous = previousRef.current
    previousRef.current = { minimized: state.minimized, maximized: state.maximized, bounds }
    const finish = () => {
      if (state.closing) {
        // Removing an animation restores its underlying opacity/transform.
        // Hide first, since React may commit the unmount on a later frame.
        element.hidden = true
        closedRef.current()
      }
      else if (state.minimized) element.hidden = true
    }
    if (state.closing && wasHidden) {
      finish()
      return
    }
    if (state.minimized && previous?.minimized && !state.closing) {
      finish()
      return
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !element.animate) {
      finish()
      return
    }

    const normal = { opacity: 1, transform: 'translate(0, 0) scale(1)' }
    const opening = { opacity: 0, transform: 'translate(0, 12px) scale(.94)' }
    let frames: Keyframe[] | undefined
    let duration = 180
    if (state.closing) {
      duration = 140
      const from = interrupted ?? normal
      const pose = from.transform === 'none' ? normal.transform : from.transform
      // Shrink from the current visual pose, including an interrupted restore;
      // never expand a partly restored window back to full size while closing.
      frames = [from, { opacity: 0, transform: `${pose} translate(0, 6px) scale(.96)` }]
    } else if (state.minimized || previous?.minimized) {
      const slot = document.querySelector(`[data-window-id="${state.id}"]`)?.getBoundingClientRect()
      const x = (slot ? slot.x + slot.width / 2 : bounds.x + bounds.width / 2) - (bounds.x + bounds.width / 2)
      const y = (slot ? slot.y + slot.height / 2 : innerHeight) - (bounds.y + bounds.height / 2)
      const atTaskbar = { opacity: 0, transform: `translate(${x}px, ${y}px) scale(.12, .06)` }
      duration = 220
      frames = state.minimized ? [interrupted ?? normal, atTaskbar] : [interrupted ?? atTaskbar, normal]
    } else if (!previous) {
      frames = [opening, normal]
    } else if (previous.maximized !== state.maximized) {
      const old = previous.bounds
      const x = old.x + old.width / 2 - (bounds.x + bounds.width / 2)
      const y = old.y + old.height / 2 - (bounds.y + bounds.height / 2)
      duration = 220
      frames = [{ opacity: 1, transform: `translate(${x}px, ${y}px) scale(${old.width / bounds.width}, ${old.height / bounds.height})` }, normal]
    }
    if (!frames) return
    const animation = element.animate(frames, { duration, easing: 'cubic-bezier(.2,.65,.3,1)', fill: 'both' })
    animationRef.current = animation
    void animation.finished.then(() => {
      if (animationRef.current !== animation) return
      finish()
      animation.cancel()
      animationRef.current = null
    }, () => { /* Superseded by another window action or unmount. */ })
  }, [state.id, state.minimized, state.maximized, state.closing, state.x, state.y, state.width, state.height])

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (state.maximized || window.innerWidth <= 720 || (event.target as HTMLElement).closest('.title-bar-controls')) return
    onFocus()
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: state.x, originY: state.y }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const taskbarHeight = 46
    const x = Math.max(0, Math.min(window.innerWidth - state.width, drag.originX + event.clientX - drag.startX))
    const y = Math.max(0, Math.min(window.innerHeight - taskbarHeight - 34, drag.originY + event.clientY - drag.startY))
    onMove({ x, y })
  }

  const stopDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  const style = state.maximized
    ? { left: 0, top: 0, width: '100vw', height: 'calc(100vh - 46px)', zIndex: state.z }
    : { left: state.x, top: state.y, width: state.width, height: state.height, zIndex: state.z }

  return (
    <section
      ref={windowRef}
      className={`window glass aero-window ${visuallyActive ? 'active active-window' : 'inactive'}`}
      style={style}
      onMouseDown={onFocus}
      role="dialog"
      aria-label={state.title}
      aria-modal="false"
      aria-hidden={state.minimized || state.closing || undefined}
      inert={state.minimized || state.closing || undefined}
    >
      <div
        className="title-bar"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onDoubleClick={onToggleMaximize}
      >
        <div className="title-bar-text"><WinIcon name={state.icon} className="tiny-title-icon" />{state.title}</div>
        <div className="title-bar-controls" onDoubleClick={(event) => event.stopPropagation()}>
          <button type="button" aria-label="Minimize" onClick={onMinimize} />
          <button type="button" aria-label={state.maximized ? 'Restore' : 'Maximize'} onClick={onToggleMaximize} />
          <button type="button" aria-label="Close" onClick={onClose} />
        </div>
      </div>
      <div className="window-body app-window-body">{children}</div>
    </section>
  )
}
