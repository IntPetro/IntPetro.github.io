import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { appById } from './data/apps'
import { appPaths, buildFileSystem, type DesktopFolder } from './data/filesystem'
import type { IconName } from './data/icons'
import type { AppId, Bounds, LaunchArgs, PowerAction, WindowState } from './types'
import { Window, type BoundsPatch } from './components/Window'
import { Taskbar, type PeekTarget } from './components/Taskbar'
import { StartMenu } from './components/StartMenu'
import { ApplicationContent } from './components/Applications'
import { Desktop, type RecycledItem } from './components/Desktop'
import { Wallpaper } from './components/Wallpaper'
import { AeroGlass } from './components/AeroGlass'
import { Gadgets } from './components/Gadgets'
import { ShellContext, type ShellApi } from './shell/shell'
import { storage, useSettings } from './shell/settings'

const TASKBAR = 40
type SnapZone = 'max' | 'left' | 'right'
type SnapPreview = { zone: SnapZone; from: { x: number; y: number } }

const deepLinks: AppId[] = ['about', 'projects', 'experience', 'skills', 'resume', 'contact', 'computer', 'documents', 'notepad', 'minesweeper', 'cmd']

function cascade(index: number, width: number, height: number) {
  const x = Math.max(12, Math.min(window.innerWidth - width - 12, 110 + (index % 8) * 30))
  const y = Math.max(8, Math.min(window.innerHeight - height - TASKBAR - 8, 40 + (index % 8) * 26))
  return { x, y }
}

function zoneBounds(zone: SnapZone): Bounds {
  const w = window.innerWidth
  const h = window.innerHeight - TASKBAR
  if (zone === 'left') return { x: 0, y: 0, width: Math.floor(w / 2), height: h }
  if (zone === 'right') return { x: Math.ceil(w / 2), y: 0, width: Math.floor(w / 2), height: h }
  return { x: 0, y: 0, width: w, height: h }
}

export function App({ onPower, locked }: { onPower: (action: PowerAction) => void; locked: boolean }) {
  const { settings } = useSettings()
  const [windows, setWindows] = useState<WindowState[]>([])
  const [startOpen, setStartOpen] = useState(false)
  const [peek, setPeek] = useState<PeekTarget>(null)
  const [snap, setSnap] = useState<SnapPreview | null>(null)
  const [userFolders, setUserFolders] = useState<DesktopFolder[]>(() => storage.get('w7-folders', []))
  const [recycled, setRecycled] = useState<RecycledItem[]>(() => storage.get('w7-recycled', []))
  const [renameRequest, setRenameRequest] = useState<string | null>(null)
  const zRef = useRef(20)
  const shakeRef = useRef<AppId[] | null>(null)
  const desktopRestore = useRef<AppId[]>([])
  const windowsRef = useRef(windows)
  windowsRef.current = windows

  useEffect(() => { storage.set('w7-folders', userFolders) }, [userFolders])
  useEffect(() => { storage.set('w7-recycled', recycled) }, [recycled])

  const patchWindow = useCallback((id: AppId, patch: Partial<WindowState>) => {
    setWindows((current) => {
      const target = current.find((win) => win.id === id)
      if (!target || (Object.keys(patch) as (keyof WindowState)[]).every((key) => target[key] === patch[key])) return current
      return current.map((win) => win === target ? { ...win, ...patch } : win)
    })
  }, [])

  const focusWindow = useCallback((id: AppId) => {
    const target = windowsRef.current.find((win) => win.id === id)
    if (!target) return
    const top = Math.max(...windowsRef.current.filter((win) => !win.closing).map((win) => win.z))
    if (target.z === top && !target.minimized) return
    zRef.current += 1
    patchWindow(id, { z: zRef.current, minimized: false })
  }, [patchWindow])

  const openApp = useCallback((id: AppId, args?: LaunchArgs) => {
    setStartOpen(false)
    setPeek(null)
    const app = appById[id]
    if (!app) return
    zRef.current += 1
    const z = zRef.current
    setWindows((current) => {
      const existing = current.find((win) => win.id === id && !win.closing)
      if (existing) return current.map((win) => win === existing ? { ...win, minimized: false, z, ...(args ? { args, launchKey: win.launchKey + 1 } : {}) } : win)
      const width = Math.min(app.size.width, Math.max(300, window.innerWidth - 24))
      const height = Math.min(app.size.height, Math.max(220, window.innerHeight - TASKBAR - 16))
      const pos = app.chrome === 'dialog'
        ? { x: Math.round((window.innerWidth - width) / 2), y: Math.round((window.innerHeight - TASKBAR - height) / 2.4) }
        : cascade(current.filter((win) => !win.closing).length, width, height)
      const path = args?.path ?? appPaths[id]
      return [...current.filter((win) => win.id !== id), {
        id, title: app.title, icon: app.icon, width, height, ...pos, z, launchKey: 0,
        args: path ? { ...args, path } : args, minimized: false, maximized: window.innerWidth <= 720,
      }]
    })
    if (deepLinks.includes(id)) history.replaceState(null, '', `#${id}`)
  }, [])

  // Deep links: #projects opens Projects.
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
    let metaAlone = false
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setStartOpen(false); setPeek(null) }
      metaAlone = event.key === 'Meta'
    }
    // On systems where the browser sees the Windows/Command key on its own, it opens Start.
    const onKeyUp = (event: KeyboardEvent) => { if (event.key === 'Meta' && metaAlone && !locked) setStartOpen((open) => !open); metaAlone = false }
    const onResize = () => setWindows((current) => current.map((win) => {
      if (window.innerWidth <= 720) return { ...win, maximized: true }
      if (win.snapped) return { ...win, ...zoneBounds(win.snapped) }
      return { ...win, x: Math.max(80 - win.width, Math.min(win.x, window.innerWidth - 80)), y: Math.max(0, Math.min(win.y, window.innerHeight - TASKBAR - 30)) }
    }))
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('resize', onResize) }
  }, [locked])

  const visible = windows.filter((win) => !win.minimized && !win.closing)
  const activeId = visible.length ? visible.reduce((a, b) => a.z > b.z ? a : b).id : undefined

  const closeWindow = useCallback((id: AppId) => {
    patchWindow(id, { closing: true })
    if (window.location.hash === `#${id}`) history.replaceState(null, '', window.location.pathname)
  }, [patchWindow])
  const finishClose = (id: AppId) => setWindows((current) => current.filter((win) => win.id !== id || !win.closing))
  const minimizeWindow = (id: AppId) => patchWindow(id, { minimized: true })
  const toggleMaximize = (id: AppId) => setWindows((current) => current.map((win) => {
    if (win.id !== id) return win
    if (win.maximized) return { ...win, maximized: false, ...(win.restoreBounds ?? {}), restoreBounds: undefined }
    const restoreBounds = win.snapped && win.restoreBounds ? win.restoreBounds : { x: win.x, y: win.y, width: win.width, height: win.height }
    return { ...win, maximized: true, snapped: undefined, restoreBounds }
  }))

  // ---- Aero Snap ----
  const zoneAt = (x: number, y: number): SnapZone | null => {
    if (window.innerWidth <= 720) return null
    if (y <= 1) return 'max'
    if (x <= 1) return 'left'
    if (x >= window.innerWidth - 2) return 'right'
    return null
  }
  const onDragMove = (id: AppId, x: number, y: number) => {
    const zone = appById[id].resizable === false || appById[id].chrome === 'dialog' ? null : zoneAt(x, y)
    setSnap((current) => current?.zone === zone ? current : zone ? { zone, from: { x, y } } : null)
  }
  const onDragEnd = (id: AppId, x: number, y: number) => {
    setSnap(null)
    const zone = appById[id].resizable === false || appById[id].chrome === 'dialog' ? null : zoneAt(x, y)
    if (!zone) return
    setWindows((current) => current.map((win) => {
      if (win.id !== id) return win
      const restoreBounds = { x: win.x, y: win.y, width: win.width, height: win.height }
      if (zone === 'max') return { ...win, maximized: true, snapped: undefined, restoreBounds }
      return { ...win, ...zoneBounds(zone), snapped: zone, maximized: false, restoreBounds }
    }))
  }

  // ---- Aero Shake ----
  const onShake = (id: AppId) => {
    const others = windowsRef.current.filter((win) => win.id !== id && !win.closing)
    if (shakeRef.current && others.every((win) => win.minimized)) {
      const restore = shakeRef.current
      shakeRef.current = null
      setWindows((current) => current.map((win) => restore.includes(win.id) ? { ...win, minimized: false } : win))
      return
    }
    const open = others.filter((win) => !win.minimized).map((win) => win.id)
    if (!open.length) return
    shakeRef.current = open
    setWindows((current) => current.map((win) => open.includes(win.id) ? { ...win, minimized: true } : win))
  }

  const showDesktop = () => {
    setPeek(null)
    const open = windows.filter((win) => !win.minimized && !win.closing)
    if (open.length) {
      desktopRestore.current = open.map((win) => win.id)
      setWindows((current) => current.map((win) => ({ ...win, minimized: true })))
    } else {
      const restore = desktopRestore.current
      desktopRestore.current = []
      setWindows((current) => current.map((win) => restore.includes(win.id) ? { ...win, minimized: false } : win))
    }
  }

  // ---- desktop items & recycle bin ----
  const deleteItems = useCallback((items: RecycledItem[]) => setRecycled((current) => [...current, ...items.filter((item) => !current.some((existing) => existing.id === item.id))]), [])
  const renameFolder = useCallback((id: string, name: string) => setUserFolders((current) => current.map((folder) => folder.id === id ? { ...folder, name } : folder)), [])
  const renameHandled = useCallback(() => setRenameRequest(null), [])
  const restoreItem = useCallback((id: string) => setRecycled((current) => current.filter((item) => item.id !== id)), [])
  const emptyRecycleBin = useCallback(() => {
    setUserFolders((current) => current.filter((folder) => !recycled.some((item) => item.id === folder.id)))
    setRecycled([])
  }, [recycled])
  const foldersRef = useRef(userFolders)
  foldersRef.current = userFolders
  const newFolder = useCallback(() => {
    const names = new Set(foldersRef.current.map((folder) => folder.name))
    let name = 'New folder'
    for (let i = 2; names.has(name); i += 1) name = `New folder (${i})`
    const id = `folder-${Date.now().toString(36)}`
    setUserFolders((current) => [...current, { id, name }])
    setRenameRequest(id)
  }, [])

  const liveFolders = useMemo(() => userFolders.filter((folder) => !recycled.some((item) => item.id === folder.id)), [userFolders, recycled])
  const fs = useMemo(() => buildFileSystem({ userFolders: liveFolders, recycled }), [liveFolders, recycled])
  const setWindowTitle = useCallback((id: AppId, title: string, icon: IconName) => {
    setWindows((current) => current.some((win) => win.id === id && (win.title !== title || win.icon !== icon))
      ? current.map((win) => win.id === id ? { ...win, title, icon } : win)
      : current)
  }, [])
  const setWindowSize = useCallback((id: AppId, width: number, height: number) => {
    setWindows((current) => current.map((win) => {
      if (win.id !== id || (win.width === width && win.height === height)) return win
      const w = Math.min(width, window.innerWidth), h = Math.min(height, window.innerHeight - TASKBAR)
      return { ...win, width: w, height: h, x: Math.max(0, Math.min(win.x, window.innerWidth - w)), y: Math.max(0, Math.min(win.y, window.innerHeight - TASKBAR - h)) }
    }))
  }, [])
  const shell = useMemo<ShellApi>(() => ({ openApp, closeWindow, setWindowTitle, fs, restoreItem, emptyRecycleBin, newFolder, setWindowSize }), [openApp, closeWindow, setWindowTitle, fs, restoreItem, emptyRecycleBin, newFolder, setWindowSize])

  const powerAction = (action: PowerAction) => {
    setStartOpen(false)
    if (action !== 'lock' && action !== 'switch' && action !== 'sleep') history.replaceState(null, '', window.location.pathname + window.location.search)
    onPower(action)
  }

  const peekFor = (id: AppId): 'hide' | 'show' | undefined => {
    if (!peek) return undefined
    if (peek.kind === 'desktop') return 'hide'
    return peek.id === id ? 'show' : 'hide'
  }
  const snapRect = snap ? zoneBounds(snap.zone) : null

  return (
    <ShellContext.Provider value={shell}>
      <div className={`desktop ${peek ? 'is-peeking' : ''}`} onPointerDown={() => setStartOpen(false)}>
        <AeroGlass />
        <Wallpaper current={settings.wallpaper} />
        <Desktop recycled={recycled} userFolders={liveFolders} onRename={renameFolder} onDelete={deleteItems} renameRequest={renameRequest} onRenameHandled={renameHandled} />
        {settings.showGadgets && <Gadgets windowCount={visible.length} />}
        <div className="window-layer">
          {windows.map((win) => (
            <Window key={win.id} state={win} meta={appById[win.id]} active={activeId === win.id && !peek} peek={peekFor(win.id)}
              onFocus={() => focusWindow(win.id)} onClose={() => closeWindow(win.id)} onClosed={() => finishClose(win.id)}
              onMinimize={() => minimizeWindow(win.id)} onToggleMaximize={() => toggleMaximize(win.id)}
              onBounds={(patch: BoundsPatch) => patchWindow(win.id, patch)}
              onDragMove={(x, y) => onDragMove(win.id, x, y)} onDragEnd={(x, y) => onDragEnd(win.id, x, y)} onShake={() => onShake(win.id)}>
              <ApplicationContent window={win} />
            </Window>
          ))}
          {snapRect && snap && <div key={snap.zone} className="snap-preview" aria-hidden="true"
            style={{ left: snapRect.x, top: snapRect.y, width: snapRect.width, height: snapRect.height, '--from-x': `${snap.from.x - snapRect.x}px`, '--from-y': `${snap.from.y - snapRect.y}px` } as CSSProperties} />}
        </div>
        {startOpen && <StartMenu onClose={() => setStartOpen(false)} onPower={powerAction} />}
        <Taskbar windows={windows.filter((win) => !win.closing)} activeId={activeId} startOpen={startOpen}
          onStart={() => setStartOpen((open) => !open)} onFocusWindow={(id) => { setPeek(null); focusWindow(id) }}
          onMinimizeWindow={minimizeWindow} onCloseWindow={closeWindow} onPeek={setPeek} onShowDesktop={showDesktop}
          onMenuOpen={() => setStartOpen(false)} />
      </div>
    </ShellContext.Provider>
  )
}
