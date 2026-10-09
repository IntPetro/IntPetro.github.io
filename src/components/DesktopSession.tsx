import { useEffect, useRef, useState } from 'react'
import { App } from '../App'
import type { PowerAction } from '../types'
import { WinIcon } from './WinIcon'
import styles from './DesktopSession.module.css'

type Phase = 'booting' | 'welcome' | 'desktop' | 'shutting-down' | 'restarting' | 'off'

// This is a browser-local power cycle. It never closes the tab or controls
// the visitor's device. Mounting a fresh desktop resets only open windows.
export function DesktopSession() {
  const [phase, setPhase] = useState<Phase>('booting')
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
      booting: { phase: 'welcome', delay: reducedMotion ? 250 : 2800 },
      welcome: { phase: 'desktop', delay: reducedMotion ? 150 : 650 },
      'shutting-down': { phase: 'off', delay: reducedMotion ? 250 : 1400 },
      restarting: { phase: 'booting', delay: reducedMotion ? 250 : 1100 },
    }
    const transition = next[phase]
    if (!transition) return
    const timer = window.setTimeout(() => setPhase(transition.phase), transition.delay)
    return () => window.clearTimeout(timer)
  }, [phase, reducedMotion])

  useEffect(() => {
    if (phase === 'desktop') document.querySelector<HTMLButtonElement>('.start-orb')?.focus({ preventScroll: true })
    else actionRef.current?.focus({ preventScroll: true })
    const skipWithEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (phase === 'booting' || phase === 'welcome')) setPhase('desktop')
    }
    window.addEventListener('keydown', skipWithEscape)
    return () => window.removeEventListener('keydown', skipWithEscape)
  }, [phase])

  const power = (action: PowerAction) => setPhase(action === 'restart' ? 'restarting' : 'shutting-down')
  if (phase === 'desktop') return <App onPower={power} />

  if (phase === 'off') return (
    <main className={`${styles.screen} ${styles.off}`} aria-label="Desktop powered off">
      <div className={styles.offContent}>
        <p role="status">The portfolio desktop is shut down.</p>
        <button ref={actionRef} type="button" onClick={() => setPhase('booting')}>Power on</button>
        <small>Your computer is still running. This only controls the portfolio.</small>
      </div>
    </main>
  )

  const booting = phase === 'booting'
  const message = booting ? 'Starting Windows' : phase === 'welcome' ? 'Welcome' : phase === 'restarting' ? 'Restarting…' : 'Shutting down…'
  return (
    <main key={booting ? 'boot' : 'session'} className={`${styles.screen} ${booting ? styles.boot : styles.session}`} aria-label={booting ? 'Windows-style boot screen' : 'Desktop power screen'}>
      {booting ? <>
        <div className={styles.bootCenter}>
          <div className={styles.bootMark} aria-hidden="true">
            <span className={`${styles.spark} ${styles.red}`} />
            <span className={`${styles.spark} ${styles.green}`} />
            <span className={`${styles.spark} ${styles.blue}`} />
            <span className={`${styles.spark} ${styles.gold}`} />
            <WinIcon name="windowsLogo" className={styles.bootLogo} />
          </div>
          <p role="status">{message}</p>
        </div>
        <div className={styles.bootFooter}>Microsoft Corporation</div>
      </> : <>
        <div className={styles.sessionCenter}><span className={styles.spinner} aria-hidden="true" /><p role="status">{message}</p></div>
        <div className={styles.sessionBrand}><WinIcon name="windowsLogo" /><span>Windows <b>7</b></span></div>
      </>}
      {(booting || phase === 'welcome') && <button ref={actionRef} type="button" className={styles.skip} onClick={() => setPhase('desktop')}>Skip startup</button>}
    </main>
  )
}
