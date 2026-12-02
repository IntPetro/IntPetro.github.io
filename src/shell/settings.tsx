import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { defaultPinned } from '../data/apps'

export const glassColors = [
  { id: 'sky', name: 'Sky', hex: '#74b8fc' },
  { id: 'twilight', name: 'Twilight', hex: '#3767b8' },
  { id: 'sea', name: 'Sea', hex: '#2ea6a6' },
  { id: 'leaf', name: 'Leaf', hex: '#4fae35' },
  { id: 'lime', name: 'Lime', hex: '#a3d13a' },
  { id: 'sun', name: 'Sun', hex: '#f2c93b' },
  { id: 'pumpkin', name: 'Pumpkin', hex: '#f0913a' },
  { id: 'ruby', name: 'Ruby', hex: '#c8352f' },
  { id: 'fuchsia', name: 'Fuchsia', hex: '#d33aa6' },
  { id: 'blush', name: 'Blush', hex: '#e8799a' },
  { id: 'violet', name: 'Violet', hex: '#9c4bd0' },
  { id: 'lavender', name: 'Lavender', hex: '#b3a2e8' },
  { id: 'taupe', name: 'Taupe', hex: '#a08c74' },
  { id: 'chocolate', name: 'Chocolate', hex: '#704632' },
  { id: 'slate', name: 'Slate', hex: '#5c5f63' },
  { id: 'frost', name: 'Frost', hex: '#f4f6f8' },
] as const

export type IconSize = 'large' | 'medium' | 'small'

export type Settings = {
  wallpaper: string
  glass: string
  intensity: number
  transparency: boolean
  iconSize: IconSize
  showIcons: boolean
  showGadgets: boolean
  pinned: string[]
  /** Tray clock format: Win7 keeps this in Region settings; here the Date and Time dialog sets it. */
  hour24: boolean
}

const defaults: Settings = {
  wallpaper: 'aero', glass: 'sky', intensity: 45, transparency: true,
  iconSize: 'medium', showIcons: true, showGadgets: true, pinned: defaultPinned, hour24: false,
}

/** Browser storage can be missing, full or blocked; it is only a convenience here. */
export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? fallback : JSON.parse(raw) as T
    } catch { return fallback }
  },
  set(key: string, value: unknown) {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* ignore */ }
  },
}

const svgBackdrop = typeof navigator !== 'undefined' && /(Chrome|Chromium|Edg)\/\d/.test(navigator.userAgent)

type SettingsApi ={ settings: Settings; update: (patch: Partial<Settings>) => void }
const SettingsContext = createContext<SettingsApi | null>(null)

export const hexToRgb = (hex: string) => {
  const value = parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255] as const
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => {
    const saved = storage.get<Partial<Settings>>('w7-settings', {})
    const legacyWallpaper = (() => { try { return localStorage.getItem('portfolio-wallpaper') } catch { return null } })()
    const legacyClock = storage.get<string>('portfolio-clock-format', '12') === '24'
    return { ...defaults, hour24: legacyClock, ...(legacyWallpaper ? { wallpaper: legacyWallpaper } : {}), ...saved }
  })
  useEffect(() => { storage.set('w7-settings', settings) }, [settings])
  useEffect(() => {
    const color = glassColors.find((item) => item.id === settings.glass)?.hex ?? glassColors[0].hex
    const [r, g, b] = hexToRgb(color)
    const root = document.documentElement
    const t = settings.intensity / 100
    root.style.setProperty('--glass-rgb', `${r}, ${g}, ${b}`)
    // Intensity mixes more of the colour in; the frame never becomes fully opaque.
    root.style.setProperty('--glass-a', (settings.transparency ? 0.08 + t * 0.62 : 0.9).toFixed(3))
    root.style.setProperty('--glass-a-inactive', (settings.transparency ? 0.04 + t * 0.32 : 0.75).toFixed(3))
    root.classList.toggle('no-transparency', !settings.transparency)
    // Chromium can run an SVG colour matrix on the backdrop (see AeroGlass);
    // other engines get a close CSS-only approximation.
    root.classList.toggle('svg-glass', svgBackdrop)
  }, [settings.glass, settings.intensity, settings.transparency])
  const api = useMemo<SettingsApi>(() => ({ settings, update: (patch) => setSettings((current) => ({ ...current, ...patch })) }), [settings])
  return <SettingsContext.Provider value={api}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const api = useContext(SettingsContext)
  if (!api) throw new Error('useSettings must be used inside SettingsProvider')
  return api
}
