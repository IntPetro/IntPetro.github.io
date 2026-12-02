import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import type { IconName } from '../data/icons'
import { WinIcon } from './WinIcon'

export type MenuItem =
  | { divider: true }
  | {
    divider?: false
    label: string
    icon?: IconName
    onClick?: () => void
    disabled?: boolean
    bold?: boolean
    /** A check mark or a radio dot beside the label. */
    mark?: 'check' | 'radio'
    submenu?: MenuItem[]
    shortcut?: string
  }

type Props = { items: MenuItem[]; x: number; y: number; onClose: () => void; className?: string; label?: string }

/** A Windows 7 style menu. Rendered into <body>: glass windows use
 * backdrop-filter, which would otherwise trap a fixed-position menu. */
export function ContextMenu(props: Props) {
  const close = useRef(props.onClose)
  close.current = props.onClose
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!(event.target as Element | null)?.closest?.('.w7-menu-root')) close.current() }
    const onBlur = () => close.current()
    document.addEventListener('pointerdown', outside, true)
    window.addEventListener('blur', onBlur)
    return () => { document.removeEventListener('pointerdown', outside, true); window.removeEventListener('blur', onBlur) }
  }, [])
  return createPortal(<div className="w7-menu-root"><MenuList {...props} /></div>, document.body)
}

function MenuList({ items, x, y, onClose, className = '', label = 'Context menu' }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y, flip: false })
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const { width, height } = element.getBoundingClientRect()
    const nx = x + width > innerWidth ? Math.max(0, x - width) : x
    const ny = y + height > innerHeight - 40 ? Math.max(0, Math.min(y - height, innerHeight - 40 - height)) : y
    setPos({ x: nx, y: ny, flip: nx + width * 2 > innerWidth })
  }, [x, y])

  // Like Win7, a menu opened with the mouse highlights nothing until the keyboard is used.
  useLayoutEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])

  const hover = (index: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpenIndex(index), 220)
  }

  const style: CSSProperties = { left: pos.x, top: pos.y }
  return (
    <div ref={ref} className={`w7-menu ${className}`} style={style} role="menu" aria-label={label} tabIndex={-1}
      onPointerDown={(event) => event.stopPropagation()} onContextMenu={(event) => { event.preventDefault(); event.stopPropagation() }}
      onKeyDown={(event) => {
        const buttons = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>(':scope > div > button:not(:disabled)') ?? [])
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); event.stopPropagation()
          const next = index < 0 ? (event.key === 'ArrowDown' ? 0 : buttons.length - 1) : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
          buttons[next]?.focus()
        } else if (event.key === 'Escape') { event.stopPropagation(); onClose() }
      }}>
      {items.map((item, index) => item.divider
        ? <div key={index} className="w7-menu-divider" role="separator" />
        : <div key={index} role="none" className={item.submenu ? 'has-sub' : undefined} onPointerEnter={() => hover(index)}>
          <button type="button" role="menuitem" disabled={item.disabled} className={item.bold ? 'bold' : undefined}
            aria-haspopup={item.submenu ? 'menu' : undefined} aria-expanded={item.submenu ? openIndex === index : undefined}
            onClick={() => {
              if (item.submenu) { setOpenIndex(index); return }
              item.onClick?.(); onClose()
            }}
            onKeyDown={(event) => { if (item.submenu && event.key === 'ArrowRight') { event.preventDefault(); setOpenIndex(index) } }}>
            <span className="w7-menu-gutter">
              {item.icon && <WinIcon name={item.icon} />}
              {item.mark === 'check' && <span className="w7-check" aria-label="Selected">✓</span>}
              {item.mark === 'radio' && <span className="w7-radio" aria-label="Selected" />}
            </span>
            <span className="w7-menu-label">{item.label}</span>
            {item.shortcut && <span className="w7-menu-shortcut">{item.shortcut}</span>}
            {item.submenu && <span className="w7-menu-arrow" aria-hidden="true" />}
          </button>
          {item.submenu && openIndex === index && (
            <SubMenu items={item.submenu} flip={pos.flip} onClose={onClose} onBack={() => setOpenIndex(null)} />
          )}
        </div>)}
    </div>
  )
}

function SubMenu({ items, flip, onClose, onBack }: { items: MenuItem[]; flip: boolean; onClose: () => void; onBack: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState(0)
  useLayoutEffect(() => {
    const rect = ref.current?.getBoundingClientRect()
    if (rect && rect.bottom > innerHeight - 40) setOffset(innerHeight - 40 - rect.bottom)
  }, [])
  return <div ref={ref} className={`w7-submenu ${flip ? 'flip' : ''}`} style={{ top: offset - 3 }}
    onKeyDown={(event) => { if (event.key === 'ArrowLeft' || event.key === 'Escape') { event.stopPropagation(); onBack() } }}>
    <MenuList items={items} x={0} y={0} onClose={onClose} className="nested" label="Submenu" />
  </div>
}
