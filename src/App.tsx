import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { apps, appById } from './data/apps'
import type { AppId, PowerAction, WindowState } from './types'
import { DesktopIcon } from './components/DesktopIcon'
import { Window } from './components/Window'
import { Taskbar } from './components/Taskbar'
import { StartMenu } from './components/StartMenu'
import { ApplicationContent } from './components/Applications'
import { WinIcon } from './components/WinIcon'
import { WallpaperRibbons } from './components/WallpaperRibbons'

type MenuPosition = { x: number; y: number } | null

function nextPosition(index: number, width: number, height: number) {
  const x = Math.max(18, Math.min(window.innerWidth - width - 18, 90 + (index % 7) * 32))
  const y = Math.max(18, Math.min(window.innerHeight - height - 54, 52 + (index % 7) * 28))
  return { x, y }
}

export function App({ onPower }: { onPower: (action: PowerAction) => void }) {
  const [windows, setWindows] = useState<WindowState[]>([])
  const [selectedIcon, setSelectedIcon] = useState<AppId | null>(null)
  const [startOpen, setStartOpen] = useState(false)
  const [contextMenu, setContextMenu] = useState<MenuPosition>(null)
  const [wallpaper, setWallpaperState] = useState(() => localStorage.getItem('portfolio-wallpaper') ?? 'aero')
  const zRef = useRef(20)
  const contextMenuRef = useRef<HTMLUListElement>(null)
  const hiddenForDesktop = useRef<AppId[]>([])

  useLayoutEffect(() => {
    if (!contextMenu || !contextMenuRef.current) return
    const { width, height } = contextMenuRef.current.getBoundingClientRect()
    const taskbarHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--taskbar-height')) || 40
    const x = Math.max(0, Math.min(contextMenu.x, window.innerWidth - width))
    const y = Math.max(0, Math.min(contextMenu.y, window.innerHeight - taskbarHeight - height))
    if (x !== contextMenu.x || y !== contextMenu.y) setContextMenu({ x, y })
  }, [contextMenu])

  const setWallpaper = (value: string) => {
    setWallpaperState(value)
    localStorage.setItem('portfolio-wallpaper', value)
  }

  const focusWindow = useCallback((id: AppId) => {
    zRef.current += 1
    setWindows((current) => current.map((win) => win.id === id ? { ...win, z: zRef.current, minimized: false } : win))
  }, [])

  const openApp = useCallback((id: AppId) => {
    setStartOpen(false)
    setContextMenu(null)
    setWindows((current) => {
      const existing = current.find((win) => win.id === id)
      zRef.current += 1
      if (existing) return current.map((win) => win.id === id ? { ...win, minimized: false, closing: false, z: zRef.current } : win)
      const app = appById[id]
      const width = Math.min(app.size.width, Math.max(320, window.innerWidth - 24))
      const height = Math.min(app.size.height, Math.max(240, window.innerHeight - 58))
      const pos = nextPosition(current.length, width, height)
      return [...current, { id, title: app.title, icon: app.icon, width, height, ...pos, minimized: false, maximized: window.innerWidth <= 720, z: zRef.current }]
    })
    if (['about','projects','experience','skills','resume','contact','computer'].includes(id)) history.replaceState(null, '', `#${id}`)
  }, [])

  useEffect(() => {
    const openHash = () => {
      const id = window.location.hash.slice(1).toLowerCase() as AppId
      if (id && appById[id]) openApp(id)
    }
    openHash()
    window.addEventListener('hashchange', openHash)
    return () => window.removeEventListener('hashchange', openHash)
  }, [openApp])

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { setStartOpen(false); setContextMenu(null); setSelectedIcon(null) }
    }
    const onResize = () => setWindows((current) => current.map((win) => {
      if (window.innerWidth <= 720) return { ...win, maximized: true }
      return { ...win, x: Math.max(0, Math.min(win.x, window.innerWidth - win.width)), y: Math.max(0, Math.min(win.y, window.innerHeight - 90)) }
    }))
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize) }
  }, [])

  const visible = windows.filter((win) => !win.minimized && !win.closing)
  const activeId = visible.length ? visible.reduce((a, b) => a.z > b.z ? a : b).id : undefined

  const closeWindow = (id: AppId) => {
    setWindows((current) => current.map((win) => win.id === id ? { ...win, closing: true } : win))
    if (window.location.hash === `#${id}`) history.replaceState(null, '', window.location.pathname)
  }
  const finishClose = (id: AppId) => setWindows((current) => current.filter((win) => win.id !== id || !win.closing))
  const minimizeWindow = (id: AppId) => setWindows((current) => current.map((win) => win.id === id ? { ...win, minimized: true } : win))
  const toggleMaximize = (id: AppId) => setWindows((current) => current.map((win) => {
    if (win.id !== id) return win
    if (win.maximized) return { ...win, maximized: false, ...(win.restoreBounds ?? {}) }
    return { ...win, maximized: true, restoreBounds: { x: win.x, y: win.y, width: win.width, height: win.height } }
  }))
  const moveWindow = (id: AppId, pos: { x: number; y: number }) => setWindows((current) => current.map((win) => win.id === id ? { ...win, ...pos } : win))
  const taskbarClick = (id: AppId) => {
    const win = windows.find((item) => item.id === id)
    if (!win) return
    if (win.minimized) focusWindow(id)
    else if (activeId === id) minimizeWindow(id)
    else focusWindow(id)
  }
  const showDesktop = () => {
    if (windows.some((win) => !win.minimized)) {
      hiddenForDesktop.current = windows.filter((win) => !win.minimized).map((win) => win.id)
      setWindows((current) => current.map((win) => ({ ...win, minimized: true })))
    } else {
      const windowsToRestore = [...hiddenForDesktop.current]
      setWindows((current) => current.map((win) => windowsToRestore.includes(win.id) ? { ...win, minimized: false } : win))
      hiddenForDesktop.current = []
    }
  }

  const desktopApps = useMemo(() => apps.filter((app) => app.desktop), [])
  const openContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    setStartOpen(false)
    setContextMenu({ x: event.clientX, y: event.clientY })
  }

  const powerAction = (action: PowerAction) => {
    setStartOpen(false)
    setContextMenu(null)
    history.replaceState(null, '', window.location.pathname + window.location.search)
    onPower(action)
  }

  return (
    <div className="desktop" onClick={() => { setSelectedIcon(null); setStartOpen(false); setContextMenu(null) }} onContextMenu={openContextMenu}>
      {['aero', 'dusk', 'night'].map((theme) => <div key={theme} className={`wallpaper-layer wallpaper-${theme} ${wallpaper === theme ? 'current-wallpaper' : ''}`} aria-hidden="true">
        <div className="wallpaper-glow"><span className="light-beam beam-one"/><span className="light-beam beam-two"/><WallpaperRibbons active={wallpaper === theme} />{theme === 'aero' && <WinIcon name="windowsLogo" className="wallpaper-logo" />}</div>
      </div>)}
      <main className="desktop-icons" aria-label="Desktop icons">
        {desktopApps.map((app) => <DesktopIcon key={app.id} app={app} selected={selectedIcon === app.id} onSelect={() => setSelectedIcon(app.id)} onOpen={() => openApp(app.id)} />)}
      </main>
      <div className="window-layer" onContextMenu={(event) => event.stopPropagation()}>
        {windows.map((win) => <Window key={win.id} state={win} active={activeId === win.id} onFocus={() => focusWindow(win.id)} onClose={() => closeWindow(win.id)} onClosed={() => finishClose(win.id)} onMinimize={() => minimizeWindow(win.id)} onToggleMaximize={() => toggleMaximize(win.id)} onMove={(pos) => moveWindow(win.id, pos)}>
          <ApplicationContent appId={win.id} onLaunch={openApp} onClose={() => closeWindow(win.id)} wallpaper={wallpaper} setWallpaper={setWallpaper} />
        </Window>)}
      </div>
      {contextMenu && <ul ref={contextMenuRef} className="context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} role="menu" aria-label="Desktop context menu" onClick={(event) => event.stopPropagation()}>
        <li role="menuitem"><button type="button">View <span className="menu-arrow" aria-hidden="true" /></button></li>
        <li role="menuitem"><button type="button">Sort by <span className="menu-arrow" aria-hidden="true" /></button></li>
        <li role="menuitem" className="has-divider"><button type="button" onClick={() => setContextMenu(null)}>Refresh</button></li>
        <li role="menuitem" aria-disabled="true"><button type="button" disabled>Paste</button></li>
        <li role="menuitem" aria-disabled="true" className="has-divider"><button type="button" disabled>Paste shortcut</button></li>
        <li role="menuitem" className="has-divider"><button type="button">New <span className="menu-arrow" aria-hidden="true" /></button></li>
        <li role="menuitem"><WinIcon name="personalize" className="context-icon" /><button type="button" onClick={() => openApp('personalize')}>Personalize</button></li>
        <li role="menuitem"><WinIcon name="properties" className="context-icon" /><button type="button" onClick={() => openApp('properties')}>Properties</button></li>
      </ul>}
      {startOpen && <StartMenu onLaunch={openApp} onClose={() => setStartOpen(false)} onPower={powerAction} />}
      <Taskbar windows={windows.filter((win) => !win.closing)} activeId={activeId} startOpen={startOpen} onStart={() => { setStartOpen((open) => !open); setContextMenu(null) }} onWindowClick={taskbarClick} onShowDesktop={showDesktop} onLaunch={openApp} onTrayOpen={() => { setStartOpen(false); setContextMenu(null) }} />
    </div>
  )
}
