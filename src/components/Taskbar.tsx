import type { AppId, WindowState } from '../types'
import { WinIcon } from './WinIcon'
import aero from './AeroGlass.module.css'
import { SystemTray } from './SystemTray'

type Props = {
  windows: WindowState[]
  activeId?: AppId
  startOpen: boolean
  onStart: () => void
  onWindowClick: (id: AppId) => void
  onShowDesktop: () => void
  onLaunch: (id: AppId) => void
  onTrayOpen: () => void
}

export function Taskbar({ windows, activeId, startOpen, onStart, onWindowClick, onShowDesktop, onLaunch, onTrayOpen }: Props) {
  return (
    <footer className="taskbar" aria-label="Taskbar" onClick={(event) => event.stopPropagation()}>
      <span className={aero.surface} aria-hidden="true" />
      <button className={`start-orb ${startOpen ? 'pressed' : ''}`} type="button" onClick={onStart} aria-label="Start"><WinIcon name="windows" /></button>
      <div className="task-buttons" aria-label="Open applications">
        {windows.map((win) => (
          <button
            key={win.id}
            data-window-id={win.id}
            type="button"
            className={`task-button running ${activeId === win.id && !win.minimized ? 'active' : 'inactive'} ${win.minimized ? 'minimized' : ''}`}
            onClick={() => onWindowClick(win.id)}
            title={win.title}
            aria-label={`${win.title}${win.minimized ? ', minimized' : ''}`}
          >
            <WinIcon name={win.icon} /><span className="task-label">{win.title}</span>
          </button>
        ))}
      </div>
      <SystemTray onLaunch={onLaunch} onOpen={onTrayOpen} />
      <button type="button" className="show-desktop" onClick={onShowDesktop} aria-label="Show desktop" title="Show desktop" />
    </footer>
  )
}
