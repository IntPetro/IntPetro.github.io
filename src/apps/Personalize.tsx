import { useRef, useState, type CSSProperties } from 'react'
import { glassColors, useSettings, type Settings } from '../shell/settings'
import { useShell } from '../shell/shell'
import { wallpapers } from '../components/Wallpaper'
import { WinIcon } from '../components/WinIcon'
import { ControlPanelChrome } from './Explorer'

const themeColor: Record<string, string> = { aero: 'sky', dusk: 'pumpkin', night: 'twilight', harmony: 'fuchsia' }
const swatch = (id: string) => glassColors.find((color) => color.id === id)?.hex ?? '#74b8fc'
const wallpaperStyle = (id: string): CSSProperties => {
  const colors = wallpapers.find((item) => item.id === id)?.colors ?? wallpapers[0].colors
  return { background: `radial-gradient(ellipse at 35% 70%, ${colors[1]}cc, transparent 55%), linear-gradient(150deg, ${colors[0]}, ${colors[2]})` }
}

export function Personalize() {
  const { settings, update } = useSettings()
  const { openApp } = useShell()
  const [page, setPage] = useState<'home' | 'color' | 'background'>('home')
  const saved = useRef<Pick<Settings, 'glass' | 'intensity' | 'transparency' | 'wallpaper'> | null>(null)

  const enter = (next: 'color' | 'background') => {
    saved.current = { glass: settings.glass, intensity: settings.intensity, transparency: settings.transparency, wallpaper: settings.wallpaper }
    setPage(next)
  }
  const cancel = () => { if (saved.current) update(saved.current); setPage('home') }

  const crumbs = [
    { label: 'Control Panel', onClick: () => openApp('skills') },
    { label: 'Appearance and Personalization', onClick: () => setPage('home') },
    { label: 'Personalization', onClick: () => setPage('home') },
    ...(page === 'color' ? [{ label: 'Window Color and Appearance' }] : page === 'background' ? [{ label: 'Desktop Background' }] : []),
  ]
  return (
    <ControlPanelChrome crumbs={crumbs}>
    <div className="cpl">
      <nav className="cpl-tasks" aria-label="Tasks">
        <button type="button" className="cpl-home" onClick={() => setPage('home')}>Control Panel Home</button>
        <button type="button" disabled>Change desktop icons</button>
        <button type="button" onClick={() => enter('color')}>Change window glass colors</button>
        <button type="button" onClick={() => enter('background')}>Change desktop background</button>
        <div className="cpl-see-also"><span>See also</span><button type="button" onClick={() => openApp('properties')}>Display</button><button type="button" onClick={() => openApp('skills')}>Control Panel</button></div>
      </nav>
      <div className="cpl-main">
        {page === 'home' && <>
          <h2>Change the visuals and sounds on your computer</h2>
          <p className="cpl-sub">Click a theme to change the desktop background, window color, and glass all at once.</p>
          <div className="cpl-themes">
            <h3>Aero Themes ({wallpapers.length})</h3>
            <div className="cpl-theme-grid">
              {wallpapers.map((theme) => (
                <button key={theme.id} type="button" className={`cpl-theme ${settings.wallpaper === theme.id ? 'selected' : ''}`} aria-pressed={settings.wallpaper === theme.id}
                  onClick={() => update({ wallpaper: theme.id, glass: themeColor[theme.id] ?? 'sky' })}>
                  <span className="cpl-theme-shot" style={wallpaperStyle(theme.id)}>
                    <i className="cpl-theme-window" style={{ background: `${swatch(themeColor[theme.id])}aa` }} />
                    <i className="cpl-theme-chip" style={{ background: swatch(themeColor[theme.id]) }} />
                  </span>
                  <b>{theme.name}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="cpl-bottom">
            <button type="button" onClick={() => enter('background')}><span className="cpl-bottom-shot" style={wallpaperStyle(settings.wallpaper)} /><b>Desktop Background</b><small>{wallpapers.find((w) => w.id === settings.wallpaper)?.name}</small></button>
            <button type="button" onClick={() => enter('color')}><span className="cpl-bottom-shot color" style={{ background: swatch(settings.glass) }} /><b>Window Color</b><small>{glassColors.find((c) => c.id === settings.glass)?.name}</small></button>
            <button type="button" disabled><WinIcon name="volume" className="cpl-bottom-icon" /><b>Sounds</b><small>Windows Default</small></button>
            <button type="button" disabled><WinIcon name="monitor" className="cpl-bottom-icon" /><b>Screen Saver</b><small>None</small></button>
          </div>
        </>}

        {page === 'color' && <>
          <h2>Change the color of your window borders, Start menu, and taskbar</h2>
          <div className="cpl-swatches" role="radiogroup" aria-label="Window color">
            {glassColors.map((color) => (
              <button key={color.id} type="button" role="radio" aria-checked={settings.glass === color.id} title={color.name} aria-label={color.name}
                className={`cpl-swatch ${settings.glass === color.id ? 'selected' : ''}`} style={{ '--swatch': color.hex } as CSSProperties}
                onClick={() => update({ glass: color.id })} />
            ))}
          </div>
          <p className="cpl-current">Current color: <b>{glassColors.find((c) => c.id === settings.glass)?.name}</b></p>
          <div className="cpl-check"><input id="cpl-transparency" type="checkbox" checked={settings.transparency} onChange={(event) => update({ transparency: event.target.checked })} /><label htmlFor="cpl-transparency">Enable transparency</label></div>
          <label className="cpl-slider">Color intensity:
            <input type="range" min={0} max={100} value={settings.intensity} onChange={(event) => update({ intensity: Number(event.target.value) })} />
          </label>
          <div className="dialog-buttons cpl-actions"><button type="button" onClick={() => setPage('home')}>Save changes</button><button type="button" onClick={cancel}>Cancel</button></div>
        </>}

        {page === 'background' && <>
          <h2>Choose your desktop background</h2>
          <p className="cpl-sub">Click a picture to make it your desktop background.</p>
          <div className="cpl-wallpapers">
            {wallpapers.map((item) => (
              <button key={item.id} type="button" className={`cpl-wallpaper ${settings.wallpaper === item.id ? 'selected' : ''}`} aria-pressed={settings.wallpaper === item.id} onClick={() => update({ wallpaper: item.id })}>
                <span style={wallpaperStyle(item.id)} /><b>{item.name}</b>
              </button>
            ))}
          </div>
          <div className="dialog-buttons cpl-actions"><button type="button" onClick={() => setPage('home')}>Save changes</button><button type="button" onClick={cancel}>Cancel</button></div>
        </>}
      </div>
    </div>
    </ControlPanelChrome>
  )
}
