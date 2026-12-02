import { useEffect, useRef, useState, type FormEvent } from 'react'
import { portfolio } from '../data/portfolio'
import type { PowerAction } from '../types'
import { ContextMenu } from './ContextMenu'
import { WinIcon } from './WinIcon'

type Props = { mode: 'logon' | 'locked'; onSubmit: () => void; onPower: (action: PowerAction) => void }

/** The Windows 7 logon screen. There is no password: any text, or none, signs in. */
export function Logon({ mode, onSubmit, onPower }: Props) {
  const [password, setPassword] = useState('')
  const [welcome, setWelcome] = useState(false)
  const [powerMenu, setPowerMenu] = useState<{ x: number; y: number } | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!welcome) return
    const quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(onSubmit, quick ? 150 : mode === 'locked' ? 700 : 1400)
    return () => window.clearTimeout(timer)
  }, [welcome, onSubmit, mode])

  const submit = (event?: FormEvent) => { event?.preventDefault(); setWelcome(true) }

  return (
    <main className={`logon ${mode === 'locked' ? 'logon-locked' : ''}`} aria-label={mode === 'locked' ? 'Computer locked' : 'Log on'}>
      <div className="logon-streaks" aria-hidden="true"><i /><i /><i /></div>
      {welcome
        ? <div className="logon-welcome"><span className="logon-spinner" aria-hidden="true" /><p role="status">Welcome</p></div>
        : <form className="logon-user" onSubmit={submit}>
          <button type="button" className="logon-tile" onClick={() => submit()} aria-label={`Log on as ${portfolio.profile.name}`}>
            <span className="logon-picture"><WinIcon name="about" /></span>
          </button>
          <h1>{portfolio.profile.name}</h1>
          {mode === 'locked' && <p className="logon-status">Locked</p>}
          <div className="logon-field">
            <input ref={inputRef} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" aria-label="Password (anything works)" autoComplete="off" />
            <button type="submit" className="logon-go" aria-label="Log on"><span aria-hidden="true" /></button>
          </div>
          <p className="logon-hint">Hint: there&rsquo;s no password. Just press Enter.</p>
        </form>}
      <button type="button" className="logon-ease" aria-label="Ease of access" title="Ease of access" disabled><span aria-hidden="true" /></button>
      <div className="logon-power">
        <button type="button" className="logon-power-btn" aria-label="Shut down" title="Shut down" onClick={() => onPower('shutdown')}><span aria-hidden="true" /></button>
        <button type="button" className="logon-power-more" aria-label="Shut down options" aria-haspopup="menu"
          onClick={(event) => { const r = event.currentTarget.getBoundingClientRect(); setPowerMenu({ x: r.left - 110, y: r.top - 70 }) }}><span aria-hidden="true" /></button>
      </div>
      {powerMenu && <ContextMenu x={powerMenu.x} y={powerMenu.y} label="Shut down options" onClose={() => setPowerMenu(null)}
        items={[{ label: 'Restart', onClick: () => onPower('restart') }, { label: 'Shut down', onClick: () => onPower('shutdown') }]} />}
      <div className="logon-brand" aria-hidden="true"><WinIcon name="windowsLogo" /><span>Windows<b>7</b> <small>Ultimate</small></span></div>
    </main>
  )
}
