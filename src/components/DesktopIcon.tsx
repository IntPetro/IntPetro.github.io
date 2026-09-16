import type { AppMeta } from '../types'
import { WinIcon } from './WinIcon'

type Props = {
  app: AppMeta
  selected: boolean
  onSelect: () => void
  onOpen: () => void
}

export function DesktopIcon({ app, selected, onSelect, onOpen }: Props) {
  return (
    <button
      type="button"
      className={`desktop-icon ${selected ? 'selected' : ''}`}
      onClick={(event) => { event.stopPropagation(); onSelect() }}
      onDoubleClick={(event) => { event.stopPropagation(); onOpen() }}
      onKeyDown={(event) => { if (event.key === 'Enter') onOpen() }}
      aria-label={`${app.title}. Double-click to open.`}
    >
      <WinIcon name={app.icon} className={`app-icon app-icon-${app.id}`} />
      <span>{app.title}</span>
    </button>
  )
}
