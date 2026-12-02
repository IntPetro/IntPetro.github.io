import { useEffect, useMemo, useRef, useState } from 'react'
import { apps, appById } from '../data/apps'
import type { FsAction, FsNode } from '../data/filesystem'
import type { IconName } from '../data/icons'
import { portfolio } from '../data/portfolio'
import type { AppId, PowerAction } from '../types'
import { useShell } from '../shell/shell'
import { welcomeDoc } from '../data/filesystem'
import { ContextMenu } from './ContextMenu'
import { WinIcon } from './WinIcon'

type Props = { onClose: () => void; onPower: (action: PowerAction) => void }

type Entry = { label: string; icon: IconName; app: AppId; args?: Parameters<ReturnType<typeof useShell>['openApp']>[1]; hint?: string }

const pinned: AppId[] = ['about', 'projects', 'resume']
const recent: AppId[] = ['experience', 'skills', 'contact', 'cmd', 'notepad', 'minesweeper']
const allPrograms: { folder?: string; icon?: IconName; items: AppId[] }[] = [
  { items: ['about', 'projects', 'experience', 'skills', 'resume', 'contact'] },
  { folder: 'Accessories', items: ['cmd', 'notepad', 'run', 'computer'] },
  { folder: 'Games', icon: 'games', items: ['minesweeper'] },
  { folder: 'Maintenance', items: ['winver', 'properties', 'recycle'] },
]

function flatten(node: FsNode, path: string[] = []): { node: FsNode; path: string }[] {
  const here = node.open ? [{ node, path: path.join('\\') }] : []
  return [...here, ...(node.children ?? []).flatMap((child) => flatten(child, [...path, child.name]))]
}

export function StartMenu({ onClose, onPower }: Props) {
  const { openApp, fs } = useShell()
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'programs' | 'all'>('programs')
  const [openFolders, setOpenFolders] = useState<string[]>([])
  const [frame, setFrame] = useState<IconName>('about')
  const [powerMenu, setPowerMenu] = useState<{ x: number; y: number } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus({ preventScroll: true }) }, [])

  const launch = (app: AppId, args?: Entry['args']) => { openApp(app, args); onClose() }
  const runAction = (action: FsAction) => { if ('url' in action) window.open(action.url, '_blank', 'noopener'); else openApp(action.app, action.args); onClose() }

  const q = query.trim().toLowerCase()
  const programResults = useMemo(() => q ? apps.filter((app) => `${app.title} ${app.keywords}`.toLowerCase().includes(q)) : [], [q])
  const fileResults = useMemo(() => q ? flatten(fs).filter(({ node }) => node.name.toLowerCase().includes(q)).slice(0, 6) : [], [q, fs])

  const item = (id: AppId, large = true) => {
    const app = appById[id]
    return <button key={id} type="button" role="menuitem" className={`sm-item ${large ? 'large' : ''}`} onClick={() => launch(id)}>
      <WinIcon name={app.icon} /><span>{app.title}</span>
    </button>
  }

  const right: ({ label: string; icon: IconName; run: () => void; bold?: boolean } | 'divider')[] = [
    { label: portfolio.profile.name, icon: 'about', run: () => launch('about'), bold: true },
    { label: 'Documents', icon: 'documentsLibrary', run: () => launch('documents') },
    { label: 'Pictures', icon: 'picturesLibrary', run: () => launch('computer', { path: 'Libraries\\Pictures' }) },
    { label: 'Music', icon: 'music', run: () => launch('computer', { path: 'Libraries\\Music' }) },
    { label: 'Games', icon: 'games', run: () => launch('minesweeper') },
    { label: 'Computer', icon: 'computer', run: () => launch('computer') },
    'divider',
    { label: 'Control Panel', icon: 'controlPanel', run: () => launch('skills') },
    { label: 'Personalization', icon: 'personalize', run: () => launch('personalize') },
    { label: 'Help and Support', icon: 'help', run: () => launch('notepad', { doc: welcomeDoc }) },
    'divider',
    { label: 'Run...', icon: 'run', run: () => launch('run') },
  ]

  return (
    <aside className="start-menu" aria-label="Start menu" onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
      <div className="sm-left">
        <div className="sm-list" role="menu" aria-label={q ? 'Search results' : view === 'all' ? 'All Programs' : 'Programs'}>
          {q ? <>
            {programResults.length > 0 && <h4 className="sm-heading">Programs ({programResults.length})</h4>}
            {programResults.map((app) => item(app.id, false))}
            {fileResults.length > 0 && <h4 className="sm-heading">Files ({fileResults.length})</h4>}
            {fileResults.map(({ node, path }) => (
              <button key={path} type="button" role="menuitem" className="sm-item" title={path} onClick={() => node.open && runAction(node.open)}>
                <WinIcon name={node.icon} /><span>{node.name}</span>
              </button>
            ))}
            {!programResults.length && !fileResults.length && <p className="sm-empty">No items match your search.</p>}
          </> : view === 'programs' ? <>
            {pinned.map((id) => item(id))}
            <hr className="sm-sep" />
            {recent.map((id) => item(id))}
          </> : <div className="sm-tree">
            {allPrograms.map((section, index) => section.folder
              ? <div key={section.folder}>
                <button type="button" role="menuitem" className="sm-item folder" aria-expanded={openFolders.includes(section.folder)}
                  onClick={() => setOpenFolders((current) => current.includes(section.folder!) ? current.filter((f) => f !== section.folder) : [...current, section.folder!])}>
                  <WinIcon name={section.icon ?? (openFolders.includes(section.folder) ? 'folderOpen' : 'folder')} /><span>{section.folder}</span>
                </button>
                {openFolders.includes(section.folder) && <div className="sm-indent">{section.items.map((id) => item(id, false))}</div>}
              </div>
              : <div key={index}>{section.items.map((id) => item(id, false))}</div>)}
          </div>}
        </div>
        {!q && <>
          <hr className="sm-sep" />
          <button type="button" className={`sm-all ${view === 'all' ? 'back' : ''}`} onClick={() => setView((current) => current === 'all' ? 'programs' : 'all')}>
            {view === 'all' ? <><span className="sm-tri back" aria-hidden="true" /><span>Back</span></> : <><span className="sm-tri" aria-hidden="true" /><span>All Programs</span></>}
          </button>
        </>}
        <div className="sm-search">
          <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search programs and files" aria-label="Search programs and files"
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return
              if (programResults[0]) launch(programResults[0].id)
              else if (fileResults[0]?.node.open) runAction(fileResults[0].node.open)
            }} />
          {query ? <button type="button" className="sm-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus() }}>✕</button> : <svg className="sm-search-glass" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="9.5" cy="6.5" r="3.9" fill="rgba(255,255,255,.6)" stroke="#2d6db5" strokeWidth="1.8" /><path d="M6.7 9.3 3 13" stroke="#1d4f8a" strokeWidth="2.4" strokeLinecap="round" /></svg>}
        </div>
        <div className="sm-mobile-power"><div className="sm-power"><button type="button" className="sm-shutdown" onClick={() => onPower('shutdown')}>Shut down</button><button type="button" className="sm-shutdown-more" aria-label="Restart" title="Restart" onClick={() => onPower('restart')}><span className="sm-tri" aria-hidden="true" /></button></div></div>
      </div>
      <div className="sm-right">
        <div className="sm-frame" aria-hidden="true"><WinIcon key={frame} name={frame} /></div>
        <nav className="sm-places" aria-label="Places" onPointerLeave={() => setFrame('about')}>
          {right.map((entry, index) => entry === 'divider'
            ? <hr key={index} className="sm-places-sep" />
            : <button key={entry.label} type="button" className={entry.bold ? 'bold' : undefined} onPointerEnter={() => setFrame(entry.icon)} onFocus={() => setFrame(entry.icon)} onClick={entry.run}>{entry.label}</button>)}
        </nav>
        <div className="sm-power">
          <button type="button" className="sm-shutdown" onClick={() => onPower('shutdown')}>Shut down</button>
          <button type="button" className="sm-shutdown-more" aria-label="More shut down options" aria-haspopup="menu" aria-expanded={!!powerMenu}
            onClick={(event) => { const r = event.currentTarget.getBoundingClientRect(); setPowerMenu(powerMenu ? null : { x: r.right - 2, y: r.top }) }}>
            <span className="sm-tri" aria-hidden="true" />
          </button>
        </div>
        {powerMenu && <ContextMenu x={powerMenu.x} y={powerMenu.y - 150} label="Shut down options" onClose={() => setPowerMenu(null)} items={[
          { label: 'Switch user', onClick: () => onPower('switch') },
          { label: 'Log off', onClick: () => onPower('logoff') },
          { label: 'Lock', onClick: () => onPower('lock') },
          { divider: true },
          { label: 'Restart', onClick: () => onPower('restart') },
          { label: 'Sleep', onClick: () => onPower('sleep') },
        ]} />}
      </div>
    </aside>
  )
}
