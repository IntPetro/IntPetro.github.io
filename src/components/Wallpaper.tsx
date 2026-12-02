import { WallpaperRibbons } from './WallpaperRibbons'
import { WinIcon } from './WinIcon'

export const wallpapers = [
  { id: 'aero', name: 'Windows 7', colors: ['#0b4c9f', '#5fc3f5', '#0f5db4'] },
  { id: 'dusk', name: 'Architecture', colors: ['#172850', '#ef9d63', '#38152e'] },
  { id: 'night', name: 'Night sky', colors: ['#07142e', '#315383', '#061019'] },
  { id: 'harmony', name: 'Harmony', colors: ['#3b0f4f', '#d8557b', '#f3c36a'] },
]

/*
  The stock Windows 7 background ("img0.jpg") is Microsoft's artwork, so it is
  not shipped here. Put your own copy in src/assets/wallpapers/ (img0.jpg, or
  any .jpg/.png) and the "Windows 7" theme uses it automatically; until then
  the desktop shows the CSS composition below. Vite resolves the glob at build
  time, so a missing file costs nothing (no request, no 404).
*/
const customWallpapers = import.meta.glob<string>('../assets/wallpapers/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default', query: '?url' })
const custom: string | null = customWallpapers['../assets/wallpapers/img0.jpg'] ?? Object.values(customWallpapers)[0] ?? null

export function Wallpaper({ current }: { current: string }) {
  return <>
    {wallpapers.map((theme) => {
      const photo = theme.id === 'aero' && custom
      return (
        <div key={theme.id} className={`wallpaper-layer wallpaper-${theme.id} ${current === theme.id ? 'current-wallpaper' : ''} ${photo ? 'wallpaper-photo' : ''}`}
          style={photo ? { backgroundImage: `url("${custom}")` } : undefined} aria-hidden="true">
          {!photo && <div className="wallpaper-glow">
            <span className="light-beam beam-one" /><span className="light-beam beam-two" />
            {theme.id === 'aero' ? <span className="light-beam beam-three" /> : <WallpaperRibbons active={current === theme.id} />}
            {theme.id === 'aero' && <WinIcon name="windowsLogo" className="wallpaper-logo" />}
          </div>}
        </div>
      )
    })}
  </>
}
