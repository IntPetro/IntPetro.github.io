import type { IconName } from './data/icons'

export type PowerAction = 'shutdown' | 'restart' | 'logoff' | 'lock' | 'sleep' | 'switch'

export type AppId =
  | 'about' | 'projects' | 'experience' | 'skills' | 'resume' | 'contact'
  | 'computer' | 'documents' | 'recycle' | 'cmd' | 'run' | 'winver'
  | 'properties' | 'personalize' | 'notepad' | 'minesweeper' | 'datetime'

export type Bounds = { x: number; y: number; width: number; height: number }

export type SnapSide = 'left' | 'right'

/** Arguments an app can be launched with, e.g. an Explorer path or a Notepad document. */
export type LaunchArgs = { path?: string; doc?: NotepadDoc }

export type NotepadDoc = { name: string; text: string }

export type WindowState = Bounds & {
  id: AppId
  title: string
  icon: IconName
  minimized: boolean
  closing?: boolean
  maximized: boolean
  snapped?: SnapSide
  /** Size and place to return to after maximize or snap. */
  restoreBounds?: Bounds
  args?: LaunchArgs
  /** Bumps when the window is relaunched with new args, so apps can react. */
  launchKey: number
  z: number
}

export type AppMeta = {
  id: AppId
  title: string
  icon: IconName
  keywords: string
  /** Taskbar group. Explorer windows share one button, like Windows 7. */
  group: string
  desktop?: boolean
  /** Explorer windows draw their toolbar into the glass and hide the caption. */
  chrome?: 'explorer' | 'dialog'
  resizable?: boolean
  size: { width: number; height: number }
}
