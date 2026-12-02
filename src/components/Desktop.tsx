import { memo, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { DesktopFolder } from '../data/filesystem'
import { portfolio } from '../data/portfolio'
import type { IconName } from '../data/icons'
import type { AppId } from '../types'
import { useShell } from '../shell/shell'
import { storage, useSettings, type IconSize } from '../shell/settings'
import { ContextMenu, type MenuItem } from './ContextMenu'
import { WinIcon } from './WinIcon'

export type RecycledItem = { id: string; name: string; icon: IconName; from: string }

type Item = { id: string; title: string; icon: IconName; kind: 'app' | 'recycle' | 'folder'; app?: AppId }
type Cell = { c: number; r: number }

const cells: Record<IconSize, { w: number; h: number }> = { large: { w: 104, h: 116 }, medium: { w: 80, h: 86 }, small: { w: 78, h: 66 } }
const builtIns: Item[] = [
  { id: 'computer', title: 'Computer', icon: 'computer', kind: 'app', app: 'computer' },
  { id: 'recycle', title: 'Recycle Bin', icon: 'recycleEmpty', kind: 'recycle', app: 'recycle' },
  { id: 'about', title: 'About Me', icon: 'about', kind: 'app', app: 'about' },
  { id: 'projects', title: 'Projects', icon: 'projects', kind: 'app', app: 'projects' },
  { id: 'experience', title: 'Experience', icon: 'experience', kind: 'app', app: 'experience' },
  { id: 'skills', title: 'Skills', icon: 'skills', kind: 'app', app: 'skills' },
  { id: 'resume', title: 'Resume', icon: 'resume', kind: 'app', app: 'resume' },
  { id: 'contact', title: 'Contact', icon: 'contact', kind: 'app', app: 'contact' },
]

type Props = {
  recycled: RecycledItem[]
  userFolders: DesktopFolder[]
  onRename: (id: string, name: string) => void
  onDelete: (items: RecycledItem[]) => void
  renameRequest: string | null
  onRenameHandled: () => void
}

export const Desktop = memo(DesktopIcons)

function DesktopIcons({ recycled, userFolders, onRename, onDelete, renameRequest, onRenameHandled }: Props) {
  const { openApp, newFolder, emptyRecycleBin } = useShell()
  const { settings, update } = useSettings()
  const [selected, setSelected] = useState<string[]>([])
  const [menu, setMenu] = useState<{ x: number; y: number; target?: string } | null>(null)
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const [dragDelta, setDragDelta] = useState<{ dx: number; dy: number } | null>(null)
  const [positions, setPositions] = useState<Record<string, Cell>>(() => storage.get('w7-icon-positions', {}))
  const [renaming, setRenaming] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [rows, setRows] = useState(() => Math.max(3, Math.floor((window.innerHeight - 48) / cells[settings.iconSize].h)))
  const iconRefs = useRef(new Map<string, HTMLElement>())
  const surfaceRef = useRef<HTMLDivElement>(null)
  const cell = cells[settings.iconSize]

  useEffect(() => { storage.set('w7-icon-positions', positions) }, [positions])
  useEffect(() => {
    const onResize = () => setRows(Math.max(3, Math.floor((window.innerHeight - 48) / cells[settings.iconSize].h)))
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [settings.iconSize])
  useEffect(() => {
    if (!renameRequest) return
    setSelected([renameRequest]); setRenaming(renameRequest); onRenameHandled()
  }, [renameRequest, onRenameHandled])

  const items = useMemo<Item[]>(() => [
    ...builtIns.map((item) => item.kind === 'recycle' ? { ...item, icon: (recycled.length ? 'recycleFull' : 'recycleEmpty') as IconName } : item),
    ...userFolders.map((folder): Item => ({ id: folder.id, title: folder.name, icon: 'folder', kind: 'folder' })),
  ], [recycled.length, userFolders])

  // Saved spots win; everything else fills the first free cell, column by column.
  const layout = useMemo(() => {
    const taken = new Set<string>()
    const result = new Map<string, Cell>()
    const key = (p: Cell) => `${p.c},${p.r}`
    for (const item of items) {
      const p = positions[item.id]
      if (p && p.r < rows && !taken.has(key(p))) { result.set(item.id, p); taken.add(key(p)) }
    }
    let n = 0
    for (const item of items) {
      if (result.has(item.id)) continue
      let p: Cell
      do { p = { c: Math.floor(n / rows), r: n % rows }; n += 1 } while (taken.has(key(p)))
      result.set(item.id, p); taken.add(key(p))
    }
    return result
  }, [items, positions, rows])

  const open = (item: Item) => {
    if (item.app) openApp(item.app)
    else openApp('computer', { path: `Computer\\Local Disk (C:)\\Users\\${portfolio.profile.name}\\Desktop\\${item.title}` })
  }

  // ---- marquee selection ----
  const onSurfaceDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.target !== event.currentTarget) return
    setMenu(null)
    setRenaming(null)
    if (!event.ctrlKey) setSelected([])
    setMarquee({ x0: event.clientX, y0: event.clientY, x1: event.clientX, y1: event.clientY })
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onSurfaceMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!marquee) return
    const next = { ...marquee, x1: event.clientX, y1: event.clientY }
    setMarquee(next)
    const left = Math.min(next.x0, next.x1), right = Math.max(next.x0, next.x1)
    const top = Math.min(next.y0, next.y1), bottom = Math.max(next.y0, next.y1)
    const hits: string[] = []
    iconRefs.current.forEach((element, id) => {
      const r = element.getBoundingClientRect()
      if (r.left < right && r.right > left && r.top < bottom && r.bottom > top) hits.push(id)
    })
    setSelected(hits)
  }
  const onSurfaceUp = () => setMarquee(null)

  // ---- dragging icons ----
  const drag = useRef<{ id: number; sx: number; sy: number; moved: boolean; ids: string[] } | null>(null)
  const onIconDown = (event: ReactPointerEvent<HTMLButtonElement>, item: Item) => {
    event.stopPropagation()
    setMenu(null)
    if (event.button !== 0) return
    if (renaming && renaming !== item.id) setRenaming(null)
    let ids = selected
    if (event.ctrlKey) { setSelected((current) => current.includes(item.id) ? current.filter((id) => id !== item.id) : [...current, item.id]); return }
    if (!selected.includes(item.id)) { ids = [item.id]; setSelected(ids) }
    drag.current = { id: event.pointerId, sx: event.clientX, sy: event.clientY, moved: false, ids }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onIconMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const dx = event.clientX - d.sx, dy = event.clientY - d.sy
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    setDragDelta({ dx, dy })
  }
  const onIconUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    setDragDelta(null)
    if (!d.moved) return
    const dc = Math.round((event.clientX - d.sx) / cell.w)
    const dr = Math.round((event.clientY - d.sy) / cell.h)
    if (!dc && !dr) return
    const maxC = Math.max(0, Math.floor((window.innerWidth - 8) / cell.w) - 1)
    const next: Record<string, Cell> = {}
    layout.forEach((p, id) => { next[id] = p })
    const occupied = new Set(Array.from(layout).filter(([id]) => !d.ids.includes(id)).map(([, p]) => `${p.c},${p.r}`))
    for (const id of d.ids) {
      const from = layout.get(id)!
      let c = Math.max(0, Math.min(maxC, from.c + dc)), r = Math.max(0, Math.min(rows - 1, from.r + dr))
      while (occupied.has(`${c},${r}`)) { r += 1; if (r >= rows) { r = 0; c += 1 } }
      occupied.add(`${c},${r}`)
      next[id] = { c, r }
    }
    setPositions(next)
  }

  const deleteSelected = (ids = selected) => {
    const folders = userFolders.filter((folder) => ids.includes(folder.id))
    if (folders.length) onDelete(folders.map((folder) => ({ id: folder.id, name: folder.name, icon: 'folder', from: 'Desktop' })))
    setSelected([])
  }

  const sortBy = (kind: 'name' | 'type') => {
    const sorted = [...items].sort((a, b) => kind === 'name' ? a.title.localeCompare(b.title) : a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title))
    setPositions(Object.fromEntries(sorted.map((item, n) => [item.id, { c: Math.floor(n / rows), r: n % rows }])))
  }

  const desktopMenu: MenuItem[] = [
    { label: 'View', submenu: [
      ...(['large', 'medium', 'small'] as IconSize[]).map((size): MenuItem => ({ label: `${size[0].toUpperCase()}${size.slice(1)} icons`, mark: settings.iconSize === size ? 'radio' : undefined, onClick: () => update({ iconSize: size }) })),
      { divider: true },
      { label: 'Auto arrange icons', onClick: () => sortBy('name') },
      { label: 'Align icons to grid', mark: 'check', disabled: true },
      { divider: true },
      { label: 'Show desktop icons', mark: settings.showIcons ? 'check' : undefined, onClick: () => update({ showIcons: !settings.showIcons }) },
      { label: 'Show desktop gadgets', mark: settings.showGadgets ? 'check' : undefined, onClick: () => update({ showGadgets: !settings.showGadgets }) },
    ] },
    { label: 'Sort by', submenu: [{ label: 'Name', onClick: () => sortBy('name') }, { label: 'Size', onClick: () => sortBy('type') }, { label: 'Item type', onClick: () => sortBy('type') }, { label: 'Date modified', onClick: () => sortBy('name') }] },
    { label: 'Refresh', onClick: () => setRefreshKey((key) => key + 1) },
    { divider: true },
    { label: 'Paste', disabled: true },
    { label: 'Paste shortcut', disabled: true },
    { divider: true },
    { label: 'New', submenu: [
      { label: 'Folder', icon: 'folder', onClick: newFolder },
      { label: 'Shortcut', disabled: true },
      { divider: true },
      { label: 'Text Document', icon: 'textfile', onClick: () => openApp('notepad', { doc: { name: 'New Text Document.txt', text: '' } }) },
    ] },
    { divider: true },
    { label: 'Screen resolution', icon: 'monitor', onClick: () => openApp('properties') },
    { label: 'Gadgets', icon: 'window', onClick: () => update({ showGadgets: !settings.showGadgets }) },
    { label: 'Personalize', icon: 'personalize', onClick: () => openApp('personalize') },
  ]

  const itemMenu = (item: Item): MenuItem[] => [
    { label: 'Open', bold: true, onClick: () => open(item) },
    ...(item.kind === 'recycle' ? [{ label: 'Empty Recycle Bin', disabled: !recycled.length, onClick: emptyRecycleBin } as MenuItem] : []),
    { divider: true },
    { label: 'Cut', disabled: true },
    { label: 'Copy', disabled: true },
    { divider: true },
    { label: 'Create shortcut', disabled: true },
    { label: 'Delete', disabled: item.kind !== 'folder', onClick: () => deleteSelected([item.id]) },
    { label: 'Rename', disabled: item.kind !== 'folder', onClick: () => setRenaming(item.id) },
    { divider: true },
    { label: 'Properties', onClick: () => item.kind === 'app' && item.id === 'computer' ? openApp('properties') : open(item) },
  ]

  const menuTarget = menu?.target ? items.find((item) => item.id === menu.target) : undefined

  return (
    <div ref={surfaceRef} className={`desktop-surface icons-${settings.iconSize}`} onPointerDown={onSurfaceDown} onPointerMove={onSurfaceMove} onPointerUp={onSurfaceUp} onPointerCancel={onSurfaceUp}
      onContextMenu={(event) => { event.preventDefault(); setMenu({ x: event.clientX, y: event.clientY }) }}
      onKeyDown={(event) => {
        if (renaming) return
        if (event.key === 'Delete') deleteSelected()
        if (event.key === 'F2' && selected.length === 1 && userFolders.some((folder) => folder.id === selected[0])) setRenaming(selected[0])
      }}>
      {settings.showIcons && <div key={refreshKey} className="desktop-icons" role="listbox" aria-label="Desktop" aria-multiselectable="true">
        {items.map((item) => {
          const p = layout.get(item.id)!
          const isSelected = selected.includes(item.id)
          const moving = dragDelta && isSelected
          return (
            <button key={item.id} type="button" ref={(element) => { if (element) iconRefs.current.set(item.id, element); else iconRefs.current.delete(item.id) }}
              className={`desktop-icon ${isSelected ? 'selected' : ''} ${moving ? 'moving' : ''}`} role="option" aria-selected={isSelected}
              style={{ left: 4 + p.c * cell.w + (moving ? dragDelta.dx : 0), top: 4 + p.r * cell.h + (moving ? dragDelta.dy : 0), width: cell.w - 4 }}
              onPointerDown={(event) => onIconDown(event, item)} onPointerMove={onIconMove} onPointerUp={onIconUp} onPointerCancel={onIconUp}
              onDoubleClick={() => { if (renaming !== item.id) open(item) }}
              onKeyDown={(event) => { if (event.key === 'Enter' && renaming !== item.id) open(item) }}
              onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); if (!isSelected) setSelected([item.id]); setMenu({ x: event.clientX, y: event.clientY, target: item.id }) }}
              aria-label={`${item.title}. Double-click to open.`}>
              <WinIcon name={item.icon} className="desktop-icon-image" />
              {renaming === item.id
                ? <RenameBox value={item.title} onDone={(name) => { setRenaming(null); if (name && name !== item.title) onRename(item.id, name) }} />
                : <span className="desktop-icon-label">{item.title}</span>}
            </button>
          )
        })}
      </div>}
      {marquee && <div className="marquee" aria-hidden="true" style={{ left: Math.min(marquee.x0, marquee.x1), top: Math.min(marquee.y0, marquee.y1), width: Math.abs(marquee.x1 - marquee.x0), height: Math.abs(marquee.y1 - marquee.y0) }} />}
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menuTarget ? itemMenu(menuTarget) : desktopMenu} onClose={() => setMenu(null)} label={menuTarget ? `${menuTarget.title} menu` : 'Desktop menu'} />}
    </div>
  )
}

function RenameBox({ value, onDone }: { value: string; onDone: (value: string) => void }) {
  const [text, setText] = useState(value)
  const ref = useRef<HTMLTextAreaElement>(null)
  const done = useRef(false)
  useEffect(() => { ref.current?.focus(); ref.current?.select() }, [])
  const finish = (name: string) => { if (done.current) return; done.current = true; onDone(name.replace(/[\\/:*?"<>|\n]/g, '').trim()) }
  return <textarea ref={ref} className="rename-box" value={text} aria-label="New name" rows={2} data-no-drag
    onPointerDown={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}
    onChange={(event) => setText(event.target.value)} onBlur={() => finish(text)}
    onKeyDown={(event) => {
      event.stopPropagation()
      if (event.key === 'Enter') { event.preventDefault(); finish(text) }
      if (event.key === 'Escape') finish(value)
    }} />
}
