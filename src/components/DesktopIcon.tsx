import type { AppMeta } from '../types'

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
      <span className={`app-icon app-icon-${app.id}`} aria-hidden="true">{app.icon}</span>
      <span>{app.title}</span>
    </button>
  )
}
