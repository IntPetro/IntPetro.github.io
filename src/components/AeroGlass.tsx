import { glassColors, hexToRgb, useSettings } from '../shell/settings'

/*
  Windows 7's DWM does not simply lay a tinted sheet over a blur. Each glass
  pixel is a mix of three things (HKCU\Software\Microsoft\Windows\DWM):
    blurred backdrop            × ColorizationBlurBalance       (49%)
    colour × backdrop luminance × ColorizationAfterglowBalance  (43%)
    colour                      × ColorizationColorBalance       (8%)
  for the default "Sky" colour 0x74B8FC. That is linear in the backdrop, so a
  single feColorMatrix after the blur reproduces it exactly: over white it gives
  rgb(184,218,253), over Harmony's deep blue it stays a deep, readable blue
  instead of turning milky. The window, taskbar and Start menu glass all read
  these filters (#w7-glass, #w7-glass-inactive, #w7-shell-glass).
*/

const LUMA = [0.299, 0.587, 0.114]

export function balances(intensity: number) {
  // Win7's colour-intensity slider; 45 is the shipping default.
  const t = Math.max(0, Math.min(1, intensity / 100))
  const t0 = 0.45
  if (t <= t0) {
    const s = t / t0
    return { blur: 1 - 0.51 * s, glow: 0.43 * s, color: 0.08 * s }
  }
  const s = (t - t0) / (1 - t0)
  return { blur: 0.49 - 0.39 * s, glow: 0.43 - 0.03 * s, color: 0.08 + 0.42 * s }
}

// The taskbar's theme art darkens the glass further, more in blue than red:
// over white the shell glass reads rgb(153,175,198), over Harmony's navy it
// barely changes. Measured as a per-channel gain plus offset on top of DWM.
const SHELL_GAIN = [0.81, 0.73, 0.67]
const SHELL_OFFSET = [3 / 255, 15 / 255, 28 / 255]

function matrix(rgb: readonly number[], mix: { blur: number; glow: number; color: number }, shell = false) {
  const c = rgb.map((v) => v / 255)
  const rows = c.map((ci, i) => [
    ...[0, 1, 2].map((j) => ((i === j ? mix.blur : 0) + mix.glow * ci * LUMA[j]) * (shell ? SHELL_GAIN[i] : 1)),
    0,
    mix.color * ci * (shell ? SHELL_GAIN[i] : 1) + (shell ? SHELL_OFFSET[i] : 0),
  ])
  rows.push([0, 0, 0, 1, 0])
  return rows.map((row) => row.map((v) => +v.toFixed(4)).join(' ')).join('  ')
}

export function AeroGlass() {
  const { settings } = useSettings()
  const hex = glassColors.find((item) => item.id === settings.glass)?.hex ?? glassColors[0].hex
  const rgb = hexToRgb(hex)
  const active = balances(settings.intensity)
  // Inactive frames show more of what is behind them and less colour.
  const inactive = { blur: active.blur + (1 - active.blur) * 0.25, glow: active.glow * 0.7, color: active.color * 0.5 }
  return (
    <svg className="aero-filters" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="w7-glass" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={matrix(rgb, active)} />
      </filter>
      <filter id="w7-glass-inactive" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={matrix(rgb, inactive)} />
      </filter>
      <filter id="w7-shell-glass" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={matrix(rgb, active, true)} />
      </filter>
    </svg>
  )
}
