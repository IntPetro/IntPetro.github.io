import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import type { Bounds, WindowState } from '../types'
import { WinIcon } from './WinIcon'

type Props = {
  state: WindowState
  active: boolean
  children: ReactNode
  onFocus: () => void
  onClose: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  onMove: (bounds: Pick<Bounds, 'x' | 'y'>) => void
}

export function Window({ state, active, children, onFocus, onClose, onMinimize, onToggleMaximize, onMove }: Props) {
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null)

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

  if (state.minimized) return null
  const style = state.maximized
    ? { left: 0, top: 0, width: '100vw', height: 'calc(100vh - 46px)', zIndex: state.z }
    : { left: state.x, top: state.y, width: state.width, height: state.height, zIndex: state.z }

  return (
    <section
      className={`window glass aero-window ${active ? 'active active-window' : 'inactive'}`}
      style={style}
      onMouseDown={onFocus}
      role="dialog"
      aria-label={state.title}
      aria-modal="false"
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
