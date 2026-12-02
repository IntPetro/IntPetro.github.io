import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { FsAction, FsNode } from '../data/filesystem'
import { appPaths, resolvePath, welcomeDoc } from '../data/filesystem'
import { portfolio } from '../data/portfolio'
import type { WindowState } from '../types'
import { useShell } from '../shell/shell'
import { ContextMenu, type MenuItem } from '../components/ContextMenu'
import { WinIcon } from '../components/WinIcon'
import './Explorer.css'

const userPath = `Computer\\Local Disk (C:)\\Users\\${portfolio.profile.name}`
const navTree: { heading: string; icon: Parameters<typeof WinIcon>[0]['name']; path: string; items: { label: string; icon: Parameters<typeof WinIcon>[0]['name']; path: string }[] }[] = [
  { heading: 'Favorites', icon: 'favorites', path: `${userPath}\\Desktop`, items: [
    { label: 'Desktop', icon: 'desktopFolder', path: `${userPath}\\Desktop` },
    { label: 'Downloads', icon: 'downloads', path: `${userPath}\\Downloads` },
    { label: 'Projects', icon: 'folder', path: appPaths.projects! },
  ] },
  { heading: 'Libraries', icon: 'libraries', path: 'Libraries', items: [
    { label: 'Documents', icon: 'documentsLibrary', path: 'Libraries\\Documents' },
    { label: 'Music', icon: 'music', path: 'Libraries\\Music' },
    { label: 'Pictures', icon: 'picturesLibrary', path: 'Libraries\\Pictures' },
    { label: 'Videos', icon: 'videos', path: 'Libraries\\Videos' },
  ] },
  { heading: 'Homegroup', icon: 'homegroup', path: 'Homegroup', items: [] },
  { heading: 'Computer', icon: 'computer', path: 'Computer', items: [{ label: 'Local Disk (C:)', icon: 'driveSystem', path: 'Computer\\Local Disk (C:)' }] },
  { heading: 'Network', icon: 'networkPlaces', path: 'Network', items: [] },
]

const isFolder = (node: FsNode) => Array.isArray(node.children)

/** Win7's travel buttons: a glossy blue orb (grey when disabled) with a white arrow. */
function NavOrb() {
  return (
    <svg viewBox="0 0 25 25" width="25" height="25" aria-hidden="true">
      <circle className="orb-body" cx="12.5" cy="12.5" r="11.6" />
      <circle className="orb-rim" cx="12.5" cy="12.5" r="10.6" />
      <ellipse className="orb-gloss" cx="12.5" cy="7.3" rx="8.4" ry="5.2" />
      <ellipse className="orb-glow" cx="12.5" cy="21.5" rx="7.5" ry="3.6" />
      <path className="orb-arrow" d="M5.2 12.5 11.4 6.4v4h8.4v4.3h-8.4v4z" />
    </svg>
  )
}

/** Shared paint servers for the orbs (ids are unique enough: identical in every window). */
function ExplorerDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="ex-orb-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8aa3d8" /><stop offset=".42" stopColor="#5a7cc0" /><stop offset=".5" stopColor="#3a6cb8" />
          <stop offset=".66" stopColor="#2a64b2" /><stop offset=".8" stopColor="#1f86c6" /><stop offset=".92" stopColor="#3fc6fb" /><stop offset="1" stopColor="#7af0ff" />
        </linearGradient>
        <linearGradient id="ex-orb-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".88" /><stop offset=".55" stopColor="#fff" stopOpacity=".45" /><stop offset="1" stopColor="#fff" stopOpacity=".05" />
        </linearGradient>
        <radialGradient id="ex-orb-glow" cx=".5" cy=".75" r=".6">
          <stop offset="0" stopColor="#a6ffff" stopOpacity=".95" /><stop offset="1" stopColor="#4fd8ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ex-orb-off" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7fafc" /><stop offset=".48" stopColor="#e7f0f7" /><stop offset=".52" stopColor="#d6e3ee" /><stop offset=".85" stopColor="#c5d6e6" /><stop offset="1" stopColor="#d4e8fb" />
        </linearGradient>
        <linearGradient id="ex-arrow-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#fff" /><stop offset="1" stopColor="#c6c6c6" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function RefreshGlyph() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M2.4 7.2A5.4 5.4 0 0 1 11.6 3.4l1.3-1.3v4.4H8.5l1.6-1.6A3.4 3.4 0 0 0 4.4 7.2z" fill="#2f6fb8" stroke="#1c4f8d" strokeWidth=".6" strokeLinejoin="round" />
      <path d="M13.6 8.8a5.4 5.4 0 0 1-9.2 3.8l-1.3 1.3V9.5h4.4l-1.6 1.6a3.4 3.4 0 0 0 5.7-2.3z" fill="#3d86cf" stroke="#1c4f8d" strokeWidth=".6" strokeLinejoin="round" />
    </svg>
  )
}

function SearchGlyph() {
  return (
    <svg className="ex-search-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="9.5" cy="6.5" r="4" fill="rgba(255,255,255,.5)" stroke="#3473b8" strokeWidth="1.9" />
      <path d="M6.6 9.4 2.4 13.6" stroke="#2c62a2" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

/**
 * The address bar's breadcrumbs. When the path is too long for the bar, Win7
 * drops whole crumbs from the front and shows a « in their place.
 */
function Crumbs({ items }: { items: { label: string; onClick?: () => void }[] }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [skip, setSkip] = useState(0)
  const key = items.map((item) => item.label).join('\\')
  useLayoutEffect(() => { setSkip(0) }, [key])
  useLayoutEffect(() => {
    const el = ref.current
    if (el && el.scrollWidth > el.clientWidth + 1 && skip < items.length - 1) setSkip((n) => n + 1)
  })
  useEffect(() => {
    const bar = ref.current?.parentElement
    if (!bar || typeof ResizeObserver === 'undefined') return
    let width = bar.clientWidth
    const observer = new ResizeObserver(() => { if (bar.clientWidth !== width) { width = bar.clientWidth; setSkip(0) } })
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  return (
    <span className="ex-crumbs" ref={ref}>
      {skip > 0 && <span className="ex-crumb ex-crumb-more"><button type="button" aria-label={`Go to ${items[skip - 1].label}`} title={items[skip - 1].label} onClick={items[skip - 1].onClick}>&laquo;</button></span>}
      {items.slice(skip).map((item, index) => (
        <span key={`${skip + index}-${item.label}`} className="ex-crumb">
          <span className="ex-chevron" aria-hidden="true"><i /></span>
          <button type="button" onClick={item.onClick} aria-current={skip + index === items.length - 1 ? 'page' : undefined}>{item.label}</button>
        </span>
      ))}
    </span>
  )
}

/**
 * Control Panel pages are Explorer windows too: the same navigation bar on the
 * glass (crumbs start at the Control Panel icon), no command bar, and a help
 * button in the top-right corner of the page.
 */
export function ControlPanelChrome({ crumbs, children }: { crumbs: { label: string; onClick?: () => void }[]; children: ReactNode }) {
  const { openApp } = useShell()
  const [query, setQuery] = useState('')
  const here = crumbs[crumbs.length - 1]?.label ?? 'Control Panel'
  return (
    <div className="explorer">
      <ExplorerDefs />
      <div className="ex-top" data-drag-region>
        <div className="ex-nav-buttons">
          <button type="button" className="ex-orb" aria-label="Back" title="Back" disabled><NavOrb /></button>
          <button type="button" className="ex-orb forward" aria-label="Forward" title="Forward" disabled><NavOrb /></button>
          <button type="button" className="ex-recent" aria-label="Recent pages" title="Recent Pages" disabled><i /></button>
        </div>
        <div className="ex-address">
          <WinIcon name="controlPanel" className="ex-address-icon" small />
          <Crumbs items={crumbs} />
          <span className="ex-address-fill" />
          <button type="button" className="ex-address-drop" aria-label="Previous locations" tabIndex={-1}><i /></button>
          <button type="button" className="ex-refresh" aria-label="Refresh" title={`Refresh "${here}" (F5)`}><RefreshGlyph /></button>
        </div>
        <label className="ex-search">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Control Panel" aria-label="Search Control Panel" />
          <SearchGlyph />
        </label>
      </div>
      <div className="cpl-frame">
        {children}
        <button type="button" className="cpl-help" aria-label="Get help" title="Get help" onClick={() => openApp('notepad', { doc: welcomeDoc })}><span className="ex-help-glyph" aria-hidden="true">?</span></button>
      </div>
    </div>
  )
}

export function Explorer({ win }: { win: WindowState }) {
  const { fs, openApp, setWindowTitle, restoreItem, emptyRecycleBin, newFolder } = useShell()
  const [history, setHistory] = useState<{ stack: string[]; index: number }>(() => ({ stack: [win.args?.path ?? 'Computer'], index: 0 }))
  const [selected, setSelected] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'tiles' | 'details'>(() => win.id === 'experience' ? 'details' : 'tiles')
  const [previewPane, setPreviewPane] = useState(() => win.id === 'projects' || win.id === 'experience')
  const [editingAddress, setEditingAddress] = useState(false)
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null)
  const [collapsed, setCollapsed] = useState<string[]>([])
  const launchKey = useRef(win.launchKey)

  const path = history.stack[history.index]
  // Like Win7's navigation pane, highlight one entry: the deepest one that contains the current folder.
  const treeCurrent = useMemo(() => navTree.flatMap((section) => [section.path, ...section.items.map((item) => item.path)])
    .filter((entry) => path === entry || path.startsWith(`${entry}\\`)).sort((a, b) => b.length - a.length)[0], [path])
  const node = useMemo(() => resolvePath(fs, path), [fs, path])

  const navigate = (next: string) => {
    if (next === path) return
    setHistory((current) => ({ stack: [...current.stack.slice(0, current.index + 1), next], index: current.index + 1 }))
    setSelected(null); setSearch(''); setEditingAddress(false)
  }
  const go = (delta: number) => {
    setHistory((current) => ({ ...current, index: Math.max(0, Math.min(current.stack.length - 1, current.index + delta)) }))
    setSelected(null); setSearch('')
  }

  // Relaunching the same Explorer window with a new path navigates it.
  useEffect(() => {
    if (win.launchKey === launchKey.current) return
    launchKey.current = win.launchKey
    if (win.args?.path) navigate(win.args.path)
  })

  useEffect(() => { if (node) setWindowTitle(win.id, node.name, node.icon) }, [node, win.id, setWindowTitle])

  const children = (node?.children ?? []).filter((child) => !search || child.name.toLowerCase().includes(search.toLowerCase()))
  const current = children.find((child) => child.name === selected) ?? null
  const currentProject = current?.preview?.type === 'project' ? portfolio.projects[current.preview.index] : null

  const run = (action: FsAction) => { if ('url' in action) window.open(action.url, '_blank', 'noopener'); else openApp(action.app, action.args) }
  const activate = (child: FsNode) => {
    if (child.deleted) return
    if (isFolder(child)) navigate(`${path}\\${child.name}`)
    else if (child.open) run(child.open)
  }

  const inRecycle = path === 'Recycle Bin'
  const onDesktop = path === `${userPath}\\Desktop`
  const groups = Array.from(new Set(children.map((child) => child.group ?? ''))).map((group) => ({ group, items: children.filter((child) => (child.group ?? '') === group) }))
  const parts = path.split('\\')

  const itemMenu = (child: FsNode): MenuItem[] => child.deleted
    ? [{ label: 'Restore', bold: true, onClick: () => restoreItem(child.deleted!.id) }, { divider: true }, { label: 'Delete', disabled: true }, { label: 'Properties', disabled: true }]
    : [
      { label: 'Open', bold: true, disabled: !isFolder(child) && !child.open, onClick: () => activate(child) },
      ...(isFolder(child) ? [{ label: 'Open in new window', onClick: () => openApp('documents', { path: `${path}\\${child.name}` }) } as MenuItem] : []),
      { divider: true },
      { label: 'Cut', disabled: true }, { label: 'Copy', disabled: true },
      { divider: true },
      { label: 'Properties', onClick: () => setPreviewPane(true) },
    ]

  return (
    <div className="explorer">
      <ExplorerDefs />
      <div className="ex-top" data-drag-region>
        <div className="ex-nav-buttons">
          <button type="button" className="ex-orb" aria-label="Back" title="Back" disabled={history.index === 0} onClick={() => go(-1)}><NavOrb /></button>
          <button type="button" className="ex-orb forward" aria-label="Forward" title="Forward" disabled={history.index >= history.stack.length - 1} onClick={() => go(1)}><NavOrb /></button>
          <button type="button" className="ex-recent" aria-label="Recent pages" title="Recent Pages" disabled={history.stack.length < 2} onClick={(event) => {
            const r = event.currentTarget.getBoundingClientRect()
            setMenu({ x: r.left - 40, y: r.bottom + 2, items: history.stack.map((entry, index) => ({ label: entry.split('\\').pop() ?? entry, mark: index === history.index ? 'radio' as const : undefined, onClick: () => { setHistory((h) => ({ ...h, index })); setSelected(null) } })).reverse() })
          }}><i /></button>
        </div>
        <div className="ex-address" onClick={(event) => { if (event.target === event.currentTarget) setEditingAddress(true) }}>
          {editingAddress
            ? <AddressInput value={path} onSubmit={(value) => { const target = value.replace(/\//g, '\\').replace(/\\+$/, ''); if (resolvePath(fs, target)) navigate(target); else setEditingAddress(false) }} onCancel={() => setEditingAddress(false)} />
            : <>
              <WinIcon name={node?.icon ?? 'folder'} className="ex-address-icon" small />
              <Crumbs items={parts.map((part, index) => ({ label: part, onClick: () => navigate(parts.slice(0, index + 1).join('\\')) }))} />
              <span className="ex-address-fill" onClick={() => setEditingAddress(true)} />
            </>}
          <button type="button" className="ex-address-drop" aria-label="Previous locations" tabIndex={-1} onClick={() => setEditingAddress(true)}><i /></button>
          <button type="button" className="ex-refresh" aria-label="Refresh" title={`Refresh "${node?.name ?? ''}" (F5)`} onClick={() => { setSelected(null); setSearch('') }}><RefreshGlyph /></button>
        </div>
        <label className="ex-search">
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${node?.name ?? ''}`} aria-label={`Search ${node?.name ?? ''}`} />
          <SearchGlyph />
        </label>
      </div>

      <div className="ex-commands" role="toolbar" aria-label="Commands">
        <button type="button" onClick={(event) => { const r = event.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: r.bottom, items: [
          { label: 'Preview pane', mark: previewPane ? 'check' : undefined, onClick: () => setPreviewPane((on) => !on) },
          { label: view === 'tiles' ? 'Details view' : 'Tiles view', onClick: () => setView((v) => v === 'tiles' ? 'details' : 'tiles') },
          { divider: true },
          { label: 'Close', onClick: () => document.querySelector<HTMLButtonElement>(`section[data-win="${win.id}"] [aria-label=Close]`)?.click() },
        ] }) }}>Organize <span className="ex-drop" aria-hidden="true" /></button>
        {inRecycle ? <>
          <button type="button" disabled={!children.length} onClick={emptyRecycleBin}>Empty the Recycle Bin</button>
          <button type="button" disabled={!children.length} onClick={() => current?.deleted ? restoreItem(current.deleted.id) : children.forEach((child) => child.deleted && restoreItem(child.deleted.id))}>{current ? 'Restore this item' : 'Restore all items'}</button>
        </> : <>
          {current && (isFolder(current) || current.open) && <button type="button" onClick={() => activate(current)}>Open</button>}
          {currentProject && currentProject.github !== '#' && <button type="button" onClick={() => run({ url: currentProject.github })}>View on GitHub</button>}
          {path === 'Computer' && <><button type="button" onClick={() => openApp('properties')}>System properties</button><button type="button" onClick={() => openApp('skills')}>Open Control Panel</button></>}
          {onDesktop && <button type="button" onClick={newFolder}>New folder</button>}
          {!current && path !== 'Computer' && !onDesktop && <button type="button" disabled>Share with <span className="ex-drop" aria-hidden="true" /></button>}
        </>}
        <span className="spacer" />
        <button type="button" className="ex-icon-btn" aria-label="Change your view" title="Change your view" onClick={() => setView((v) => v === 'tiles' ? 'details' : 'tiles')}><span className={`ex-view-glyph ${view}`} aria-hidden="true" /></button>
        <button type="button" className={`ex-icon-btn ${previewPane ? 'on' : ''}`} aria-label="Show the preview pane" aria-pressed={previewPane} title="Show the preview pane" onClick={() => setPreviewPane((on) => !on)}><span className="ex-preview-glyph" aria-hidden="true" /></button>
        <button type="button" className="ex-icon-btn" aria-label="Get help" title="Get help" onClick={() => openApp('notepad', { doc: welcomeDoc })}><span className="ex-help-glyph" aria-hidden="true">?</span></button>
      </div>

      <div className="ex-main">
        <nav className="ex-tree" aria-label="Navigation pane">
          {navTree.map((section) => {
            const open = !collapsed.includes(section.heading)
            return (
              <div key={section.heading} className="ex-tree-group">
                <button type="button" className={`ex-tree-head ${section.path === treeCurrent ? 'current' : ''}`} onClick={() => navigate(section.path)}>
                  {section.items.length > 0 && (
                    // Win7 draws the expanders only while the pointer is over the pane.
                    <span className={`ex-tree-arrow ${open ? 'open' : ''}`} aria-hidden="true"
                      onClick={(event) => { event.stopPropagation(); setCollapsed((list) => open ? [...list, section.heading] : list.filter((h) => h !== section.heading)) }} />
                  )}
                  <WinIcon name={section.icon} small />{section.heading}
                </button>
                {open && section.items.map((item) => (
                  <button key={item.path} type="button" className={`ex-tree-item ${item.path === treeCurrent ? 'current' : ''}`} onClick={() => navigate(item.path)}>
                    <WinIcon name={item.icon} small />{item.label}
                  </button>
                ))}
              </div>
            )
          })}
        </nav>

        <div className={`ex-content view-${view}`} role="listbox" aria-label={node?.name ?? 'Folder'} tabIndex={0}
          onClick={(event) => { if (event.target === event.currentTarget) setSelected(null) }}
          onKeyDown={(event) => {
            if (event.key === 'Backspace') { event.preventDefault(); go(-1) }
            if (event.key === 'Enter' && current) activate(current)
            if (event.key === 'ArrowDown' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
              event.preventDefault()
              const i = children.findIndex((child) => child.name === selected)
              const next = children[Math.max(0, Math.min(children.length - 1, i + (event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1)))]
              if (next) setSelected(next.name)
            }
          }}>
          {!node ? <p className="ex-empty">Location is not available.<br /><small>{path} could not be found.</small></p>
            : !children.length ? <p className="ex-empty">{search ? 'No items match your search.' : node.emptyText ?? 'This folder is empty.'}</p>
            : <>
              {view === 'details' && <div className="ex-details-head" aria-hidden="true"><span /><span>Name</span><span>Date modified</span><span>Type</span><span>Size</span></div>}
              {groups.map(({ group, items }) => (
                <div key={group} className="ex-group">
                  {group && <h3 className="ex-group-title">{group} ({items.length})</h3>}
                  <div className="ex-items">
                    {items.map((child) => (
                      <button key={child.name} type="button" role="option" aria-selected={selected === child.name}
                        className={`ex-item ${selected === child.name ? 'selected' : ''} ${child.deleted ? 'deleted' : ''}`}
                        onClick={() => setSelected(child.name)} onDoubleClick={() => activate(child)}
                        onContextMenu={(event) => { event.preventDefault(); event.stopPropagation(); setSelected(child.name); setMenu({ x: event.clientX, y: event.clientY, items: itemMenu(child) }) }}>
                        <WinIcon name={child.icon} small={view === 'details'} />
                        {view === 'tiles'
                          ? <span className="ex-item-text"><b>{child.name}</b>{child.kind === 'Local Disk'
                            // Win7's drive tile: name, usage bar, then the free space.
                            ? <><span className="ex-drive-bar"><i /></span><small>39.7 GB free of 63.9 GB</small></>
                            : <small>{child.kind}</small>}</span>
                          : <><span className="ex-col-name">{child.name}</span><span>{child.modified ?? ''}</span><span>{child.kind}</span><span>{child.size ?? ''}</span></>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>}
        </div>

        {previewPane && <aside className="ex-preview" aria-label="Preview pane"><Preview node={current} /></aside>}
      </div>

      <div className="ex-detailsbar">
        <WinIcon name={current?.icon ?? node?.icon ?? 'folder'} className="ex-details-icon" />
        {!current && path === 'Computer'
          // Win7 describes the PC itself here: name, workgroup, memory, processor.
          ? <><div className="ex-details-text"><b>{portfolio.profile.name.toUpperCase()}-PC</b></div>
            <dl className="ex-details-info pc">
              <div><dt>Workgroup:</dt><dd>PORTFOLIO</dd></div>
              <div><dt>Memory:</dt><dd>{(navigator as Navigator & { deviceMemory?: number }).deviceMemory ? `${(navigator as Navigator & { deviceMemory?: number }).deviceMemory} GB` : 'Plenty'}</dd></div>
              <div><dt>Processor:</dt><dd>{navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} logical processors` : 'Fast enough'}</dd></div>
            </dl></>
          : <><div className="ex-details-text">
            <b>{current ? current.name : `${children.length} item${children.length === 1 ? '' : 's'}`}</b>
            <span>{current ? current.kind : node?.kind}</span>
          </div>
          {current?.info && <dl className="ex-details-info">{current.info.map(([key, value]) => <div key={key}><dt>{key}:</dt><dd>{value}</dd></div>)}</dl>}</>}
      </div>
      {menu && <ContextMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
    </div>
  )
}

function AddressInput({ value, onSubmit, onCancel }: { value: string; onSubmit: (value: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(value)
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.select() }, [])
  return <input ref={ref} className="ex-address-input" value={text} aria-label="Address" onChange={(event) => setText(event.target.value)} onBlur={onCancel}
    onKeyDown={(event) => { if (event.key === 'Enter') onSubmit(text); if (event.key === 'Escape') onCancel() }} />
}

function Preview({ node }: { node: FsNode | null }) {
  if (!node?.preview) return <p className="ex-no-preview">{node ? 'No preview available.' : 'Select a file to preview.'}</p>
  const preview = node.preview
  if (preview.type === 'text') return <pre className="ex-text-preview">{preview.doc.text}</pre>
  if (preview.type === 'experience') {
    const item = portfolio.experience[preview.index]
    return <article className="ex-rich">
      <h2>{item.role}</h2><p className="muted">{item.company} · {item.period}</p><hr />
      <p>{item.details}</p>
      <h3>Education</h3>
      {portfolio.education.map((edu, index) => <p key={index}><b>{edu.credential}</b><br />{edu.school} · {edu.period}</p>)}
    </article>
  }
  const project = portfolio.projects[preview.index]
  return <article className="ex-rich">
    <div className="details-title"><WinIcon name="folder" className="folder-large" /><div><h2>{project.name}</h2><p className="muted">{project.kind}</p></div></div>
    <div className="placeholder-shot"><span>Project screenshot placeholder</span><small>Add images to Pictures › Sample Pictures</small></div>
    <h3>Description</h3><p>{project.description}</p>
    <h3>Technologies</h3><div className="tag-row">{project.technologies.map((tech, index) => <span key={`${tech}-${index}`}>{tech}</span>)}</div>
    <dl className="details-grid compact"><dt>Status</dt><dd>{project.status}</dd></dl>
    <div className="dialog-buttons">
      {project.github === '#' ? <button type="button" disabled title="Add a link in src/data/portfolio.ts">GitHub</button> : <a className="win-button-link" href={project.github} target="_blank" rel="noreferrer">GitHub</a>}
      {project.live !== '#' && <a className="win-button-link" href={project.live} target="_blank" rel="noreferrer">Live demo</a>}
    </div>
  </article>
}
