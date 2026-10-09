import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { apps } from '../data/apps'
import type { AppId, PowerAction } from '../types'
import { WinIcon } from './WinIcon'
import aero from './AeroGlass.module.css'

type Props = { onLaunch: (id: AppId) => void; onClose: () => void; onPower: (action: PowerAction) => void }

function ShutdownControl({ onPower }: Pick<Props, 'onPower'>) {
  const [optionsOpen, setOptionsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const optionsRef = useRef<HTMLUListElement>(null)
  const menuId = useId()
  useEffect(() => {
    if (optionsOpen) optionsRef.current?.querySelector<HTMLButtonElement>('button')?.focus()
  }, [optionsOpen])
  return <div className="shutdown-row" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => {
    if (event.key === 'Escape' && optionsOpen) {
      event.preventDefault(); event.stopPropagation(); setOptionsOpen(false); buttonRef.current?.focus()
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      if (!optionsOpen) { setOptionsOpen(true); return }
      const items = Array.from(optionsRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])
      const current = items.indexOf(document.activeElement as HTMLButtonElement)
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length
      items[next]?.focus()
    }
  }}>
    <button type="button" title="Shut down this portfolio desktop" onClick={() => onPower('shutdown')}>Shut down</button>
    <button ref={buttonRef} type="button" aria-label="More shutdown options" aria-haspopup="menu" aria-expanded={optionsOpen} aria-controls={optionsOpen ? menuId : undefined} onClick={() => setOptionsOpen((open) => !open)}>▸</button>
    {optionsOpen && <ul ref={optionsRef} id={menuId} className="context-menu shutdown-menu" role="menu" aria-label="Shutdown options">
      <li role="menuitem"><button type="button" onClick={() => onPower('restart')}>Restart</button></li>
      <li role="menuitem"><button type="button" onClick={() => onPower('shutdown')}>Shut down</button></li>
    </ul>}
  </div>
}

export function StartMenu({ onLaunch, onClose, onPower }: Props) {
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
        <div className="mobile-power-row"><ShutdownControl onPower={onPower} /></div>
      </div>
      <div className="start-menu-side">
        <div className="user-tile"><WinIcon name="about" /></div><strong>Ishan</strong>
        <button type="button" onClick={() => onLaunch('about')}>Documents</button>
        <button type="button" onClick={() => onLaunch('projects')}>Recent Items</button>
        <button type="button" onClick={() => onLaunch('computer')}>Computer</button>
        <button type="button" onClick={() => onLaunch('skills')}>Control Panel</button>
        <button type="button" onClick={() => onLaunch('cmd')}>Command Prompt</button>
        <button type="button" onClick={() => onLaunch('run')}>Run…</button>
        <ShutdownControl onPower={onPower} />
      </div>
    </aside>
  )
}
