import { useEffect, useMemo, useRef, useState } from 'react'
import { apps } from '../data/apps'
import type { AppId } from '../types'
import { WinIcon } from './WinIcon'
import aero from './AeroGlass.module.css'

type Props = { onLaunch: (id: AppId) => void; onClose: () => void }

export function StartMenu({ onLaunch, onClose }: Props) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus() }, [])
  const results = useMemo(() => apps.filter((app) => !query || `${app.title} ${app.keywords}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8), [query])
  return (
    <aside className="start-menu" role="menu" aria-label="Start menu" onClick={(event) => event.stopPropagation()}>
      <span className={aero.surface} aria-hidden="true" />
      <div className="start-menu-main">
        <div className="start-programs">
          {results.length ? results.map((app) => (
            <button key={app.id} type="button" role="menuitem" onClick={() => { onLaunch(app.id); onClose() }}>
              <WinIcon name={app.icon} className="menu-icon" /><span><b>{app.title}</b><small>{app.keywords.split(' ').slice(0, 3).join(' ')}</small></span>
            </button>
          )) : <p className="no-results">No items match your search.</p>}
        </div>
        <div className="start-search"><input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search programs and files" aria-label="Search programs and files" /></div>
      </div>
      <div className="start-menu-side">
        <div className="user-tile"><WinIcon name="about" /></div><strong>Ishan</strong>
        <button type="button" onClick={() => onLaunch('about')}>Documents</button>
        <button type="button" onClick={() => onLaunch('projects')}>Recent Items</button>
        <button type="button" onClick={() => onLaunch('computer')}>Computer</button>
        <button type="button" onClick={() => onLaunch('skills')}>Control Panel</button>
        <button type="button" onClick={() => onLaunch('cmd')}>Command Prompt</button>
        <button type="button" onClick={() => onLaunch('run')}>Run…</button>
        <div className="shutdown-row"><button type="button" onClick={onClose}>Shut down</button><button type="button" aria-label="More shutdown options">▸</button></div>
      </div>
    </aside>
  )
}
