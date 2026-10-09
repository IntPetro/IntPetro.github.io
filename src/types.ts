import type { IconName } from './data/icons'

export type PowerAction = 'shutdown' | 'restart'

export type AppId = 'about' | 'projects' | 'experience' | 'skills' | 'resume' | 'contact' | 'computer' | 'cmd' | 'run' | 'winver' | 'properties' | 'personalize'

export type Bounds = { x: number; y: number; width: number; height: number }

export type WindowState = Bounds & {
  id: AppId
  title: string
  icon: IconName
  minimized: boolean
  closing?: boolean
  maximized: boolean
  restoreBounds?: Bounds
  z: number
}

export type AppMeta = {
  id: AppId
  title: string
  icon: IconName
  keywords: string
  desktop?: boolean
  size: { width: number; height: number }
}
