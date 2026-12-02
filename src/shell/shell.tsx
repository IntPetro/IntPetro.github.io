import { createContext, useContext } from 'react'
import type { FsNode } from '../data/filesystem'
import type { IconName } from '../data/icons'
import type { AppId, LaunchArgs } from '../types'

export type ShellApi = {
  openApp: (id: AppId, args?: LaunchArgs) => void
  closeWindow: (id: AppId) => void
  setWindowTitle: (id: AppId, title: string, icon: IconName) => void
  fs: FsNode
  restoreItem: (id: string) => void
  emptyRecycleBin: () => void
  newFolder: () => void
  setWindowSize: (id: AppId, width: number, height: number) => void
}

export const ShellContext = createContext<ShellApi | null>(null)

export function useShell() {
  const api = useContext(ShellContext)
  if (!api) throw new Error('useShell must be used inside the desktop shell')
  return api
}
