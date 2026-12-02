import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { portfolio } from '../data/portfolio'
import { groupMeta, appById } from '../data/apps'
import { win7Icons, type IconName } from '../data/icons'
import type { AppId, WindowState } from '../types'
import { useShell } from '../shell/shell'
import { useSettings } from '../shell/settings'
import { WinIcon } from './WinIcon'
import { SystemTray } from './SystemTray'
import { CaptionGlyph } from './Window'

export type PeekTarget = { kind: 'desktop' } | { kind: 'window'; id: AppId } | null

type Props = {
  windows: WindowState[]
  activeId?: AppId
  startOpen: boolean
  onStart: () => void
  onFocusWindow: (id: AppId) => void
  onMinimizeWindow: (id: AppId) => void
  onCloseWindow: (id: AppId) => void
  onPeek: (target: PeekTarget) => void
  onShowDesktop: () => void
  onMenuOpen: () => void
}

// ---- the colour that lights a button up when you hover it ----
const colorCache = new Map<string, string>()
function useHotColor(icon: IconName) {
  const src = win7Icons[icon]
  const [color, setColor] = useState(() => colorCache.get(src) ?? '120, 190, 255')
  useEffect(() => {
    if (colorCache.has(src)) { setColor(colorCache.get(src)!); return }
    const image = new Image()
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 24
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(image, 0, 0, 24, 24)
        const data = ctx.getImageData(0, 0, 24, 24).data
        let r = 0, g = 0, b = 0, total = 0
        for (let i = 0; i < data.length; i += 4) {
          const max = Math.max(data[i], data[i + 1], data[i + 2]), min = Math.min(data[i], data[i + 1], data[i + 2])
          const weight = (data[i + 3] / 255) * ((max - min) / 255 + 0.05)
          r += data[i] * weight; g += data[i + 1] * weight; b += data[i + 2] * weight; total += weight
        }
        if (!total) return
        // Push the average toward a brighter, more saturated tone, like the real hot-track.
        const avg = [r / total, g / total, b / total]
        const peak = Math.max(...avg) || 1
        const value = avg.map((channel) => Math.round(Math.min(255, (channel / peak) * 255 * 0.92 + 18))).join(', ')
        colorCache.set(src, value)
        setColor(value)
      } catch { /* keep the default colour */ }
    }
    image.src = src
  }, [src])
  return color
}

// ---- live thumbnail: a scaled copy of the real window ----
function ThumbPreview({ win }: { win: WindowState }) {
  const holder = useRef<HTMLDivElement>(null)
  const width = win.maximized ? window.innerWidth : win.width
  const height = win.maximized ? window.innerHeight - 40 : win.height
  const scale = Math.min(190 / width, 112 / height)
  useLayoutEffect(() => {
    const paint = () => {
      const source = document.querySelector<HTMLElement>(`section[data-win="${win.id}"]`)
      const target = holder.current
      if (!source || !target) return
      const clone = source.cloneNode(true) as HTMLElement
      clone.removeAttribute('hidden')
      clone.removeAttribute('data-win')
      clone.className = `${clone.className.replace(/\bpeek-\w+\b/g, '')} thumb-clone`
      Object.assign(clone.style, { left: '0', top: '0', width: `${width}px`, height: `${height}px`, transform: `scale(${scale})`, transformOrigin: '0 0', zIndex: '0' })
      clone.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'))
      clone.querySelectorAll('iframe, video, audio').forEach((element) => element.replaceWith(Object.assign(document.createElement('div'), { className: 'thumb-media' })))
      clone.querySelectorAll('.aw-resize').forEach((element) => element.remove())
      clone.setAttribute('aria-hidden', 'true')
      clone.inert = true
      target.replaceChildren(clone)
    }
    paint()
    const timer = window.setInterval(paint, 1000)
    return () => window.clearInterval(timer)
  }, [win.id, width, height, scale])
  return <div className="thumb-preview" style={{ width: Math.round(width * scale), height: Math.round(height * scale) }} ref={holder} />
}

/** Keeps a flyout that is centred over its button inside the viewport. */
function useClamp<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    element.style.marginLeft = '0px'
    const rect = element.getBoundingClientRect()
    const shift = rect.left < 6 ? 6 - rect.left : rect.right > window.innerWidth - 6 ? window.innerWidth - 6 - rect.right : 0
    element.style.marginLeft = `${shift}px`
  })
  return ref
}

type Group = { key: string; title: string; icon: IconName; pinned: boolean; windows: WindowState[] }

const jumpItems: Record<string, { heading: string; items: { label: string; icon: IconName; app: AppId; args?: { path?: string } }[] }> = {
  explorer: { heading: 'Frequent', items: [
    { label: 'Projects', icon: 'projects', app: 'projects' }, { label: 'Experience', icon: 'experience', app: 'experience' },
    { label: 'Documents', icon: 'documents', app: 'documents' }, { label: 'Computer', icon: 'computer', app: 'computer' }, { label: 'Recycle Bin', icon: 'recycleEmpty', app: 'recycle' },
  ] },
  notepad: { heading: 'Recent', items: [{ label: 'readme.txt', icon: 'textfile', app: 'documents' }] },
  resume: { heading: 'Tasks', items: [{ label: 'Contact me', icon: 'contact', app: 'contact' }] },
  minesweeper: { heading: 'Tasks', items: [{ label: 'Play Minesweeper', icon: 'minesweeper', app: 'minesweeper' }] },
}

export function Taskbar({ windows, activeId, startOpen, onStart, onFocusWindow, onMinimizeWindow, onCloseWindow, onPeek, onShowDesktop, onMenuOpen }: Props) {
  const { settings, update } = useSettings()
  const { openApp } = useShell()
  const [thumbs, setThumbs] = useState<string | null>(null)
  const [jump, setJump] = useState<string | null>(null)
  const hoverTimer = useRef<number | undefined>(undefined)
  const peekTimer = useRef<number | undefined>(undefined)
  const [balloon, setBalloon] = useState(false)

  useEffect(() => {
    const show = window.setTimeout(() => setBalloon(true), 2600)
    const hide = window.setTimeout(() => setBalloon(false), 17000)
    return () => { window.clearTimeout(show); window.clearTimeout(hide) }
  }, [])

  useEffect(() => {
    if (!jump) return
    const close = () => setJump(null)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [jump])

  const groups = useMemo<Group[]>(() => {
    const keys = [...settings.pinned.filter((key) => groupMeta[key])]
    for (const win of windows) {
      const key = appById[win.id].group
      if (!keys.includes(key)) keys.push(key)
    }
    return keys.map((key) => ({
      key, title: groupMeta[key].title, icon: groupMeta[key].icon, pinned: settings.pinned.includes(key),
      windows: windows.filter((win) => appById[win.id].group === key),
    }))
  }, [settings.pinned, windows])

  const scheduleThumbs = (key: string | null, delay: number) => {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => { setThumbs(key); if (!key) { window.clearTimeout(peekTimer.current); onPeek(null) } }, delay)
  }

  const clickGroup = (group: Group) => {
    setJump(null)
    onMenuOpen()
    if (!group.windows.length) { openApp(groupMeta[group.key].launch); return }
    if (group.windows.length > 1) { window.clearTimeout(hoverTimer.current); setThumbs((current) => current === group.key ? null : group.key); return }
    const win = group.windows[0]
    if (activeId === win.id && !win.minimized) onMinimizeWindow(win.id)
    else onFocusWindow(win.id)
  }

  const togglePin = (key: string) => update({ pinned: settings.pinned.includes(key) ? settings.pinned.filter((item) => item !== key) : [...settings.pinned, key] })

  return (
    <footer className="taskbar" aria-label="Taskbar" onPointerDown={(event) => event.stopPropagation()} onContextMenu={(event) => event.preventDefault()}>
      <button className={`start-orb ${startOpen ? 'pressed' : ''}`} type="button" onClick={() => { setJump(null); onStart() }} aria-label="Start" aria-expanded={startOpen} title="Start">
        <WinIcon name="windows" />
      </button>
      <div className="task-buttons" role="toolbar" aria-label="Running and pinned programs">
        {groups.map((group) => (
          <TaskButton key={group.key} group={group} active={group.windows.some((win) => win.id === activeId && !win.minimized)}
            onClick={() => clickGroup(group)}
            onEnter={() => scheduleThumbs(group.windows.length ? group.key : null, thumbs ? 0 : 420)}
            onLeave={() => scheduleThumbs(null, 320)}
            onJump={() => { setThumbs(null); onPeek(null); onMenuOpen(); setJump(group.key) }}>
            {thumbs === group.key && group.windows.length > 0 && (
              <ThumbStrip className="thumb-strip glass-flyout" role="list" aria-label={`${group.title} windows`}
                onPointerEnter={() => window.clearTimeout(hoverTimer.current)} onPointerLeave={() => scheduleThumbs(null, 320)}>
                {group.windows.map((win) => (
                  <div key={win.id} role="listitem" className={`thumb ${win.id === activeId && !win.minimized ? 'current' : ''}`}
                    onPointerEnter={() => { window.clearTimeout(peekTimer.current); peekTimer.current = window.setTimeout(() => onPeek({ kind: 'window', id: win.id }), 380) }}
                    onPointerLeave={() => { window.clearTimeout(peekTimer.current); onPeek(null) }}>
                    <button type="button" className="thumb-main" onClick={() => { window.clearTimeout(peekTimer.current); setThumbs(null); onPeek(null); onFocusWindow(win.id) }}>
                      <span className="thumb-title"><WinIcon name={win.icon} /><span>{win.title}</span></span>
                      <ThumbPreview win={win} />
                    </button>
                    <button type="button" className="thumb-close" aria-label={`Close ${win.title}`} title="Close" onClick={() => { onPeek(null); onCloseWindow(win.id); if (group.windows.length === 1) setThumbs(null) }}><CaptionGlyph kind="close" /></button>
                  </div>
                ))}
              </ThumbStrip>
            )}
            {jump === group.key && (
              <ThumbStrip className="jump-list" role="menu" aria-label={`${group.title} jump list`} onPointerDown={(event) => event.stopPropagation()}>
                {jumpItems[group.key] && <div className="jump-top">
                  <h3>{jumpItems[group.key].heading}</h3>
                  {jumpItems[group.key].items.map((item) => (
                    <button key={item.label} type="button" role="menuitem" onClick={() => { setJump(null); openApp(item.app, item.args) }}><WinIcon name={item.icon} />{item.label}</button>
                  ))}
                </div>}
                <div className="jump-bottom">
                  <button type="button" role="menuitem" onClick={() => { setJump(null); openApp(groupMeta[group.key].launch) }}><WinIcon name={group.icon} />{group.title}</button>
                  <button type="button" role="menuitem" onClick={() => { setJump(null); togglePin(group.key) }}><span className="jump-pin" aria-hidden="true" />{group.pinned ? 'Unpin this program from taskbar' : 'Pin this program to taskbar'}</button>
                  {group.windows.length > 0 && <button type="button" role="menuitem" onClick={() => { setJump(null); group.windows.forEach((win) => onCloseWindow(win.id)) }}><span className="jump-close" aria-hidden="true"><CaptionGlyph kind="close" /></span>{group.windows.length > 1 ? 'Close all windows' : 'Close window'}</button>}
                </div>
              </ThumbStrip>
            )}
          </TaskButton>
        ))}
      </div>
      <SystemTray onLaunch={(id) => openApp(id)} onOpen={() => { setJump(null); onMenuOpen() }} />
      {balloon && (
        <div className="balloon" role="status">
          <button type="button" className="balloon-close" aria-label="Close" onClick={() => setBalloon(false)}>✕</button>
          <strong><WinIcon name="info" />Welcome to {portfolio.profile.name}&rsquo;s PC</strong>
          <p>Drag windows to the screen edges to snap them, shake one to clear the clutter, and hover the taskbar for live previews.</p>
          <button type="button" className="balloon-link" onClick={() => { setBalloon(false); openApp('notepad') }}>Read the readme</button>
        </div>
      )}
      <button type="button" className="show-desktop" onClick={() => { window.clearTimeout(peekTimer.current); onShowDesktop() }} aria-label="Show desktop" title="Show desktop"
        onPointerEnter={() => { window.clearTimeout(peekTimer.current); peekTimer.current = window.setTimeout(() => onPeek({ kind: 'desktop' }), 500) }}
        onPointerLeave={() => { window.clearTimeout(peekTimer.current); onPeek(null) }} />
    </footer>
  )
}

function ThumbStrip({ children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useClamp<HTMLDivElement>()
  return <div ref={ref} {...props}>{children}</div>
}

function TaskButton({ group, active, onClick, onEnter, onLeave, onJump, children }: { group: Group; active: boolean; onClick: () => void; onEnter: () => void; onLeave: () => void; onJump: () => void; children: ReactNode }) {
  const hot = useHotColor(group.icon)
  const [mx, setMx] = useState(30)
  const running = group.windows.length > 0
  const flash = group.windows.length === 0 ? '' : group.windows.length > 1 ? 'stacked' : ''
  return (
    <div className="task-slot" onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <button type="button" data-task-group={group.key}
        className={`task-button ${running ? 'running' : 'pinned-only'} ${active ? 'active' : ''} ${flash}`}
        style={{ '--hot': hot, '--mx': `${mx}px` } as CSSProperties}
        onPointerMove={(event) => setMx(event.clientX - event.currentTarget.getBoundingClientRect().left)}
        onClick={onClick}
        onContextMenu={(event) => { event.preventDefault(); onJump() }}
        aria-label={`${group.title}${running ? `, ${group.windows.length} window${group.windows.length > 1 ? 's' : ''} open` : ''}`}
        aria-pressed={active}>
        <WinIcon name={group.icon} />
      </button>
      {children}
    </div>
  )
}
