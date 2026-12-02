import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/*
  Windows 7 tooltips for every `title` in the app. The browser's own tooltip
  is drawn by the host OS (Windows 10/11 style), which gives the game away, so
  while the pointer rests on an element its title is parked in a data
  attribute and this draws the Win7 one instead: grey #767676 border, white to
  #e4e5f0 gradient, 9pt grey text, ~500ms initial delay, gone after 5s.
*/

type Tip = { text: string; x: number; y: number }

const SHOW_DELAY = 500
const RESHOW_DELAY = 100
const AUTOPOP = 5000

export function Tooltips() {
  const [tip, setTip] = useState<Tip | null>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const [placed, setPlaced] = useState<{ left: number; top: number } | null>(null)

  useEffect(() => {
    let owner: HTMLElement | null = null
    let showTimer = 0
    let hideTimer = 0
    let lastHidden = 0
    let pointer = { x: 0, y: 0 }

    const release = () => {
      if (owner?.dataset.w7Title !== undefined) {
        if (!owner.hasAttribute('title')) owner.setAttribute('title', owner.dataset.w7Title)
        delete owner.dataset.w7Title
      }
      owner = null
    }
    const hide = () => {
      window.clearTimeout(showTimer)
      window.clearTimeout(hideTimer)
      setTip((current) => { if (current) lastHidden = performance.now(); return null })
    }
    const over = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const target = (event.target as Element | null)?.closest<HTMLElement>('[title], [data-w7-title]')
      if (target === owner) return
      hide()
      release()
      if (!target) return
      const text = target.getAttribute('title') ?? target.dataset.w7Title ?? ''
      if (!text.trim()) return
      owner = target
      target.dataset.w7Title = text
      target.removeAttribute('title')
      const delay = performance.now() - lastHidden < 400 ? RESHOW_DELAY : SHOW_DELAY
      showTimer = window.setTimeout(() => {
        if (owner !== target || !target.isConnected) return
        setTip({ text, x: pointer.x, y: pointer.y })
        hideTimer = window.setTimeout(hide, AUTOPOP)
      }, delay)
    }
    const move = (event: PointerEvent) => { pointer = { x: event.clientX, y: event.clientY } }
    const leaveWindow = (event: PointerEvent) => { if (!event.relatedTarget) { hide(); release() } }
    const dismiss = () => { hide() }

    document.addEventListener('pointerover', over, true)
    document.addEventListener('pointermove', move, true)
    document.addEventListener('pointerout', leaveWindow, true)
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('keydown', dismiss, true)
    document.addEventListener('wheel', dismiss, { capture: true, passive: true })
    return () => {
      hide(); release()
      document.removeEventListener('pointerover', over, true)
      document.removeEventListener('pointermove', move, true)
      document.removeEventListener('pointerout', leaveWindow, true)
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('keydown', dismiss, true)
      document.removeEventListener('wheel', dismiss, true)
    }
  }, [])

  // Below the cursor like Win7 (the arrow is ~20px tall), kept on screen.
  useEffect(() => {
    if (!tip) { setPlaced(null); return }
    const box = tipRef.current?.getBoundingClientRect()
    if (!box) return
    let left = tip.x
    let top = tip.y + 21
    if (left + box.width > window.innerWidth - 2) left = window.innerWidth - box.width - 2
    if (top + box.height > window.innerHeight - 2) top = tip.y - box.height - 4
    setPlaced({ left: Math.max(2, left), top: Math.max(2, top) })
  }, [tip])

  if (!tip) return null
  return createPortal(
    <div ref={tipRef} className={`w7-tooltip ${placed ? 'shown' : ''}`} role="tooltip"
      style={placed ? { left: placed.left, top: placed.top } : { left: -9999, top: -9999 }}>
      {tip.text}
    </div>,
    document.body,
  )
}
