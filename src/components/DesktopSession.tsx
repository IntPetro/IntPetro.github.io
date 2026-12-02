import { useEffect, useRef, useState } from 'react'
import { App } from '../App'
import { appById } from '../data/apps'
import type { AppId, PowerAction } from '../types'
import { WinIcon } from './WinIcon'
import { Logon } from './Logon'
import styles from './DesktopSession.module.css'

type Phase = 'booting' | 'logon' | 'desktop' | 'logging-off' | 'shutting-down' | 'restarting' | 'off'

const hasDeepLink = () => Boolean(appById[window.location.hash.slice(1).toLowerCase() as AppId])

// A browser-local power cycle. It never closes the tab or touches the
// visitor's device; mounting a fresh desktop only resets open windows.
export function DesktopSession() {
  const [phase, setPhase] = useState<Phase>(() => hasDeepLink() ? 'desktop' : 'booting')
  const [locked, setLocked] = useState(false)
  const [asleep, setAsleep] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const actionRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const next: Partial<Record<Phase, { phase: Phase; delay: number }>> = {
      booting: { phase: 'logon', delay: reducedMotion ? 250 : 3300 },
      'logging-off': { phase: 'logon', delay: reducedMotion ? 250 : 1500 },
      'shutting-down': { phase: 'off', delay: reducedMotion ? 250 : 1800 },
      restarting: { phase: 'booting', delay: reducedMotion ? 250 : 1600 },
    }
    const transition = next[phase]
    if (!transition) return
    const timer = window.setTimeout(() => setPhase(transition.phase), transition.delay)
    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion])

  useEffect(() => {
    if (phase === 'off') actionRef.current?.focus({ preventScroll: true })
    const skip = (event: KeyboardEvent) => { if (event.key === 'Escape' && phase === 'booting') setPhase('logon') }
    window.addEventListener('keydown', skip)
    return () => window.removeEventListener('keydown', skip)
  }, [phase])

  useEffect(() => {
    if (!asleep) return
    const wake = () => { setAsleep(false); setLocked(true) }
    const timer = window.setTimeout(() => {
      window.addEventListener('pointerdown', wake, { once: true })
      window.addEventListener('keydown', wake, { once: true })
    }, 400)
    return () => { window.clearTimeout(timer); window.removeEventListener('pointerdown', wake); window.removeEventListener('keydown', wake) }
  }, [asleep])

  const power = (action: PowerAction) => {
    if (action === 'lock' || action === 'switch') setLocked(true)
    else if (action === 'sleep') setAsleep(true)
    else { setLocked(false); setPhase(action === 'restart' ? 'restarting' : action === 'logoff' ? 'logging-off' : 'shutting-down') }
  }

  if (phase === 'desktop') return <>
    <App onPower={power} locked={locked} />
    {locked && <Logon mode="locked" onSubmit={() => setLocked(false)} onPower={power} />}
    {asleep && <div className={styles.sleep} role="status" aria-label="Asleep. Press any key or click to wake." />}
  </>

  if (phase === 'logon') return <Logon mode="logon" onSubmit={() => setPhase('desktop')} onPower={power} />

  if (phase === 'off') return (
    <main className={`${styles.screen} ${styles.off}`} aria-label="Desktop powered off">
      <div className={styles.offContent}>
        <p role="status">It&rsquo;s now safe to close this tab.</p>
        <button ref={actionRef} type="button" className={styles.powerOn} onClick={() => setPhase('booting')} aria-label="Power on"><span aria-hidden="true" /></button>
        <small>Or press the power button to boot it again. Only the portfolio turned off — your computer is fine.</small>
      </div>
    </main>
  )

  if (phase === 'booting') return (
    <main key="boot" className={`${styles.screen} ${styles.boot}`} aria-label="Windows-style boot screen" onClick={() => setPhase('logon')}>
      <div className={styles.bootCenter}>
        <div className={styles.bootMark} aria-hidden="true">
          <span className={`${styles.spark} ${styles.red}`} />
          <span className={`${styles.spark} ${styles.green}`} />
          <span className={`${styles.spark} ${styles.blue}`} />
          <span className={`${styles.spark} ${styles.gold}`} />
          <WinIcon name="windowsLogo" className={styles.bootLogo} />
        </div>
        <p role="status">Starting Windows</p>
      </div>
      <div className={styles.bootFooter}>&copy; Microsoft Corporation</div>
      <button type="button" className={styles.skip} onClick={() => setPhase('logon')}>Skip startup</button>
    </main>
  )

  const message = phase === 'restarting' ? 'Restarting...' : phase === 'logging-off' ? 'Logging off...' : 'Shutting down...'
  return (
    <main className={`${styles.screen} ${styles.session}`} aria-label="Session screen">
      <div className={styles.sessionCenter}><span className={styles.spinner} aria-hidden="true" /><p role="status">{message}</p></div>
      <div className={styles.sessionBrand}><WinIcon name="windowsLogo" /><span>Windows<b>7</b> <small>Ultimate</small></span></div>
    </main>
  )
}
