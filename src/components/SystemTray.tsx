import { useEffect, useRef, useState } from 'react'
import type { AppId } from '../types'
import { WinIcon } from './WinIcon'
import { TrayCalendar } from './TrayCalendar'
import aero from './AeroGlass.module.css'
import './SystemTray.css'

type Popup = 'clock' | 'network' | 'volume' | 'hidden'
const popupNames: Record<Popup, string> = { clock: 'Date and time', network: 'Network status', volume: 'Portfolio volume', hidden: 'Hidden notification icons' }

export function SystemTray({ onLaunch, onOpen }: { onLaunch: (id: AppId) => void; onOpen: () => void }) {
  const [now, setNow] = useState(new Date())
  const [popup, setPopup] = useState<Popup | null>(null)
  const [online, setOnline] = useState(navigator.onLine)
  const [hour24, setHour24] = useState(() => localStorage.getItem('portfolio-clock-format') === '24')
  const [audio, setAudio] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('portfolio-audio') ?? 'null')
      return { volume: typeof saved?.volume === 'number' ? Math.max(0, Math.min(100, saved.volume)) : 50, muted: saved?.muted === true }
    } catch { return { volume: 50, muted: false } }
  })
  const [mediaCount, setMediaCount] = useState(0)
  const trayRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const lastVolume = useRef(audio.volume || 50)

  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer) }, [])
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update); window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  useEffect(() => { localStorage.setItem('portfolio-clock-format', hour24 ? '24' : '12') }, [hour24])
  useEffect(() => {
    localStorage.setItem('portfolio-audio', JSON.stringify(audio))
    const apply = () => {
      const media = document.querySelectorAll<HTMLMediaElement>('audio, video')
      media.forEach(element => { element.volume = audio.volume / 100; element.muted = audio.muted || audio.volume === 0 })
      setMediaCount(media.length)
    }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(document.getElementById('root')!, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [audio])
  useEffect(() => {
    if (!popup) return
    panelRef.current?.focus()
    const outside = (event: PointerEvent) => {
      if (!trayRef.current?.contains(event.target as Node)) setPopup(null)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setPopup(null); triggerRef.current?.focus() }
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', escape) }
  }, [popup])

  const toggle = (next: Popup, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger
    if (popup === next) { setPopup(null); return }
    onOpen()
    setPopup(next)
  }
  const launch = (id: AppId) => { setPopup(null); onLaunch(id) }
  const mute = () => setAudio(current => {
    if (current.muted || current.volume === 0) return { volume: current.volume || lastVolume.current, muted: false }
    return { ...current, muted: true }
  })
  const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: !hour24 })
  const date = now.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', year: 'numeric' })
  return <div className="tray interactive-tray" ref={trayRef}>
    <button type="button" className={`tray-control tray-chevron ${popup === 'hidden' ? 'selected' : ''}`} aria-label="Show hidden icons" title="Show hidden icons" aria-haspopup="dialog" aria-expanded={popup === 'hidden'} aria-controls={popup === 'hidden' ? 'tray-flyout' : undefined} onClick={event => toggle('hidden', event.currentTarget)}>▴</button>
    <div className="tray-icons">
      <button type="button" className={`tray-control ${popup === 'network' ? 'selected' : ''}`} aria-label="Network status" title={online ? 'Network: browser online' : 'Network: browser offline'} aria-haspopup="dialog" aria-expanded={popup === 'network'} onClick={event => toggle('network', event.currentTarget)}><WinIcon name="network"/>{!online && <span className="tray-status-badge" aria-hidden="true">×</span>}</button>
      <button type="button" className={`tray-control ${popup === 'volume' ? 'selected' : ''}`} aria-label="Volume" title={`Portfolio volume: ${audio.muted || !audio.volume ? 'muted' : `${audio.volume}%`}`} aria-haspopup="dialog" aria-expanded={popup === 'volume'} onClick={event => toggle('volume', event.currentTarget)}><WinIcon name="volume"/>{(audio.muted || !audio.volume) && <span className="tray-status-badge" aria-hidden="true">×</span>}</button>
    </div>
    <button type="button" className={`tray-control tray-clock-button ${popup === 'clock' ? 'selected' : ''}`} aria-label="Date and time" aria-describedby="tray-clock-readout" title={now.toLocaleDateString(undefined, { dateStyle: 'full' })} aria-haspopup="dialog" aria-expanded={popup === 'clock'} onClick={event => toggle('clock', event.currentTarget)}><time id="tray-clock-readout" dateTime={now.toISOString()}><span>{time}</span><span>{date}</span></time></button>

    {popup && <div id="tray-flyout" className={`tray-flyout tray-flyout-${popup}`} ref={panelRef} role="dialog" aria-label={popupNames[popup]} tabIndex={-1}>
      <span className={aero.surface} aria-hidden="true"/>
      <div className="tray-flyout-content">
        {popup === 'clock' && <TrayCalendar now={now} hour24={hour24} onHour24={setHour24}/>}
        {popup === 'network' && <><h2>Network</h2><div className="tray-network-summary"><WinIcon name="network"/><div><strong>{online ? 'Browser online' : 'Browser offline'}</strong><p>{online ? 'Your browser reports a network connection.' : 'Your browser reports no network connection.'}</p></div></div><p className="tray-note">This portfolio cannot inspect Wi-Fi networks or change your computer’s connection.</p><div className="tray-panel-footer"><button type="button" className="tray-link" onClick={() => launch('computer')}>Open Computer</button></div></>}
        {popup === 'volume' && <><h2>Speakers</h2><WinIcon name="volume" className="tray-speaker"/><label className="tray-volume-label" htmlFor="portfolio-volume">Portfolio volume: {audio.volume}%</label><div className="is-vertical tray-volume-track"><input id="portfolio-volume" type="range" min="0" max="100" value={audio.volume} aria-label="Portfolio volume" aria-orientation="vertical" onChange={event => { const volume = Number(event.target.value); if (volume) lastVolume.current = volume; setAudio({ volume, muted: volume === 0 }) }}/></div><button type="button" className="tray-mute-button" aria-pressed={audio.muted || audio.volume === 0} onClick={mute}><WinIcon name="volume"/>{audio.muted || !audio.volume ? 'Unmute' : 'Mute'}</button><p className="tray-note">Site media only. {mediaCount ? `${mediaCount} media element${mediaCount === 1 ? '' : 's'} connected.` : 'No audio or video is loaded.'}</p></>}
        {popup === 'hidden' && <><div className="tray-hidden-grid"><button type="button" className="tray-flat" aria-label="Network status" title="Network status" onClick={() => setPopup('network')}><WinIcon name="network"/></button><button type="button" className="tray-flat" aria-label="Volume" title="Volume" onClick={() => setPopup('volume')}><WinIcon name="volume"/></button><button type="button" className="tray-flat" aria-label="Personalization" title="Personalization" onClick={() => launch('personalize')}><WinIcon name="personalize"/></button><button type="button" className="tray-flat" aria-label="Command Prompt" title="Command Prompt" onClick={() => launch('cmd')}><WinIcon name="cmd"/></button><button type="button" className="tray-flat" aria-label="About Windows" title="About Windows" onClick={() => launch('winver')}><WinIcon name="windows"/></button><button type="button" className="tray-flat" aria-label="System Properties" title="System Properties" onClick={() => launch('properties')}><WinIcon name="properties"/></button></div><div className="tray-panel-footer"><button type="button" className="tray-link" onClick={() => launch('personalize')}>Personalize…</button></div></>}
      </div>
    </div>}
  </div>
}
